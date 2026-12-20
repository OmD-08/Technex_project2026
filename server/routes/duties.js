const express = require('express');
const { store } = require('../config/db');
const { requirePermission } = require('../middleware/auth');

const router = express.Router();

router.get('/', async (req, res) => {
  const [duties, members] = await Promise.all([
    store.find('duties', { familyId: req.familyId }),
    store.find('members', { familyId: req.familyId }),
  ]);
  const accountability = members.map((m) => {
    const assigned = duties.filter((d) => d.assignedTo === m.name);
    const completed = duties.filter((d) => d.status === 'completed' && (d.completedBy === m.name || d.assignedTo === m.name));
    const pending = assigned.filter((d) => d.status !== 'completed');
    return {
      memberId: m._id,
      name: m.name,
      role: m.role,
      relation: m.relation,
      phone: m.phone,
      shiftPreference: m.shiftPreference,
      assignedCount: assigned.length,
      completedCount: completed.length,
      pendingCount: pending.length,
      completionRate: assigned.length ? Math.round((completed.length / assigned.length) * 100) : 100,
    };
  });
  res.json({ duties, accountability });
});

router.post('/', requirePermission('manageDuties'), async (req, res) => {
  const { title, category, assignedTo, backupCaregiver, deadline, priority, handoverNote, escalationMinutes } = req.body;
  if (!title || !assignedTo || !deadline) {
    return res.status(400).json({ error: 'Title, assigned caregiver, and deadline are required.' });
  }
  const duty = await store.create('duties', {
    familyId: req.familyId,
    title: title.trim(),
    category: category || 'Daily Care',
    assignedTo,
    backupCaregiver: backupCaregiver || 'Family Member',
    deadline,
    status: 'pending',
    priority: priority || 'medium',
    handoverNote: handoverNote || '',
    escalationReason: '',
    escalationMinutes: Number(escalationMinutes || 30),
  });
  await store.logActivity(`Assigned duty "${duty.title}" to ${duty.assignedTo}`, 'duty', req.user?.name, `Deadline: ${duty.deadline}`, req.familyId);
  res.status(201).json(duty);
});

router.patch('/:id/complete', requirePermission('manageDuties'), async (req, res) => {
  const existing = await store.findById('duties', req.params.id);
  if (!existing || existing.familyId !== req.familyId) return res.status(404).json({ error: 'Duty not found.' });
  const nextStatus = existing.status === 'completed' ? 'pending' : 'completed';
  const updated = await store.updateById('duties', req.params.id, {
    status: nextStatus,
    handoverNote: req.body.handoverNote ?? existing.handoverNote,
    completedAt: nextStatus === 'completed' ? new Date().toISOString() : '',
    completedBy: nextStatus === 'completed' ? (req.user?.name || existing.assignedTo) : '',
  });
  await store.logActivity(
    `${nextStatus === 'completed' ? 'Completed' : 'Reopened'} duty: ${existing.title}`,
    'duty',
    req.user?.name,
    updated.handoverNote || ''
  );
  res.json(updated);
});

// "Can't do it" — reassign to backup or chosen caregiver
router.patch('/:id/reassign', requirePermission('manageDuties'), async (req, res) => {
  const existing = await store.findById('duties', req.params.id);
  if (!existing || existing.familyId !== req.familyId) return res.status(404).json({ error: 'Duty not found.' });

  const members = await store.find('members', { familyId: req.familyId });
  const caregivers = members.filter((m) => m.role !== 'Doctor / Viewer');
  let newAssignee = req.body.newAssignee;
  if (!newAssignee || newAssignee === existing.assignedTo) {
    if (existing.backupCaregiver && existing.backupCaregiver !== existing.assignedTo) {
      newAssignee = existing.backupCaregiver;
    } else {
      const other = caregivers.find((m) => m.name !== existing.assignedTo);
      newAssignee = other ? other.name : existing.assignedTo;
    }
  }
  const reason = req.body.reason || "Marked 'Can't do it' — handed over to backup caregiver";
  const updated = await store.updateById('duties', req.params.id, {
    assignedTo: newAssignee,
    backupCaregiver: existing.assignedTo,
    status: 'reassigned',
    escalationReason: reason,
    handoverNote: req.body.handoverNote || existing.handoverNote,
  });

  await store.logActivity(
    `Reassigned "${existing.title}" from ${existing.assignedTo} to ${newAssignee}`,
    'escalation',
    req.user?.name,
    reason
  );
  res.json(updated);
});

// No-response escalation alert
router.patch('/:id/escalate', requirePermission('manageDuties'), async (req, res) => {
  const existing = await store.findById('duties', req.params.id);
  if (!existing || existing.familyId !== req.familyId) return res.status(404).json({ error: 'Duty not found.' });

  const members = await store.find('members', { familyId: req.familyId });
  const primary = members.find((m) => m.role === 'Primary Caregiver');
  const escalateTo = existing.backupCaregiver !== existing.assignedTo
    ? existing.backupCaregiver
    : (primary ? primary.name : existing.assignedTo);

  const reason = req.body.reason || `No response from ${existing.assignedTo} within ${existing.escalationMinutes || 30} min — auto-escalated to ${escalateTo}`;
  const updated = await store.updateById('duties', req.params.id, {
    assignedTo: escalateTo,
    status: 'escalated',
    priority: 'high',
    escalationReason: reason,
  });

  await store.logActivity(
    `Escalation Alert: "${existing.title}" escalated to ${escalateTo}`,
    'escalation',
    'Escalation Engine',
    reason
  );
  res.json(updated);
});

router.patch('/:id/handover', requirePermission('manageDuties'), async (req, res) => {
  const existing = await store.findById('duties', req.params.id);
  if (!existing || existing.familyId !== req.familyId) return res.status(404).json({ error: 'Duty not found.' });
  const updated = await store.updateById('duties', req.params.id, {
    handoverNote: req.body.handoverNote || '',
  });
  await store.logActivity(`Updated handover note for "${existing.title}"`, 'duty', req.user?.name, updated.handoverNote);
  res.json(updated);
});

router.delete('/:id', requirePermission('manageDuties'), async (req, res) => {
  const existing = await store.findById('duties', req.params.id);
  if (!existing || existing.familyId !== req.familyId) return res.status(404).json({ error: 'Duty not found.' });
  await store.deleteById('duties', req.params.id);
  await store.logActivity(`Deleted duty: ${existing.title}`, 'duty', req.user?.name, '', req.familyId);
  res.json({ deleted: true, id: req.params.id });
});

module.exports = router;
