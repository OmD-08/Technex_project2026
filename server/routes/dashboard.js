const express = require('express');
const { store, getDbMode } = require('../config/db');

const router = express.Router();

router.get('/', async (_req, res) => {
  const [
    profiles,
    medications,
    duties,
    appointments,
    vitals,
    alerts,
    logs,
    members,
  ] = await Promise.all([
    store.find('elderProfile'),
    store.find('medications'),
    store.find('duties'),
    store.find('appointments'),
    store.find('vitals'),
    store.find('emergencyAlerts'),
    store.find('activityLogs'),
    store.find('members'),
  ]);

  const takenMeds = medications.filter((m) => m.status === 'taken').length;
  const pendingMeds = medications.filter((m) => m.status === 'pending').length;
  const missedMeds = medications.filter((m) => m.status === 'missed').length;
  const lowStockMeds = medications.filter((m) => Number(m.stockCount) <= Number(m.refillThreshold)).length;

  const completedDuties = duties.filter((d) => d.status === 'completed').length;
  const pendingDuties = duties.filter((d) => d.status !== 'completed').length;
  const escalatedDuties = duties.filter((d) => d.status === 'escalated' || d.status === 'reassigned').length;

  const upcomingAppointments = appointments.filter((a) => a.status === 'upcoming').length;
  const activeSOS = alerts.filter((a) => a.status === 'active').length;

  const sortedVitals = [...vitals].sort((a, b) => new Date(a.recordedAt) - new Date(b.recordedAt));
  const latestVital = sortedVitals[sortedVitals.length - 1] || null;

  const sortedLogs = [...logs].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  res.json({
    psId: 'R3',
    dbMode: getDbMode(),
    elder: profiles[0] || null,
    counters: {
      totalMeds: medications.length,
      takenMeds,
      pendingMeds,
      missedMeds,
      lowStockMeds,
      totalDuties: duties.length,
      completedDuties,
      pendingDuties,
      escalatedDuties,
      upcomingAppointments,
      activeSOS,
      familyCount: members.length,
    },
    latestVital,
    medications,
    duties,
    routines: appointments.filter((a) => a.type === 'routine'),
    recentActivity: sortedLogs.slice(0, 8),
  });
});

router.put('/elder', async (req, res) => {
  const profiles = await store.find('elderProfile');
  if (!profiles.length) return res.status(404).json({ error: 'Elder profile not found' });
  const updated = await store.updateById('elderProfile', profiles[0]._id, req.body);
  await store.logActivity('Updated elder care profile & insurance details', 'profile', req.user?.name);
  res.json(updated);
});

router.get('/activity', async (_req, res) => {
  const [logs, duties, members] = await Promise.all([
    store.find('activityLogs'),
    store.find('duties'),
    store.find('members'),
  ]);
  const sortedLogs = [...logs].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  const caregiverStats = members.map((m) => {
    const assigned = duties.filter((d) => d.assignedTo === m.name);
    const completed = duties.filter((d) => d.completedBy === m.name || (d.assignedTo === m.name && d.status === 'completed'));
    const actionsCount = logs.filter((l) => l.actor === m.name).length;
    return {
      id: m._id,
      name: m.name,
      role: m.role,
      relation: m.relation,
      avatar: m.avatar,
      assignedDuties: assigned.length,
      completedDuties: completed.length,
      actionsCount,
    };
  });

  res.json({ logs: sortedLogs, caregiverStats });
});

module.exports = router;
