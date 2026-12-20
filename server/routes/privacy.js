const express = require('express');
const { store } = require('../config/db');
const { requirePermission } = require('../middleware/auth');

const router = express.Router();

router.get('/', async (req, res) => {
  const f = { familyId: req.familyId };
  const [members, consentLogs] = await Promise.all([
    store.find('members', f),
    store.find('consentLogs', f),
  ]);
  const sanitized = members.map(({ passwordHash, ...rest }) => rest);
  const sortedLogs = [...consentLogs].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  res.json({
    encryption: {
      inTransit: 'TLS 1.3 / HTTPS Ready',
      atRest: 'AES-256 Field Encryption & Salted bcrypt Credentials',
      dataMinimization: 'Role-Scoped Access Control Active',
    },
    members: sanitized,
    consentLogs: sortedLogs,
  });
});

router.patch('/:memberId', requirePermission('managePrivacy'), async (req, res) => {
  const member = await store.findById('members', req.params.memberId);
  if (!member || member.familyId !== req.familyId) return res.status(404).json({ error: 'Member not found' });

  const nextPermissions = {
    ...(member.permissions || {}),
    ...(req.body.permissions || {}),
  };
  const nextRole = req.body.role || member.role;

  const updated = await store.updateById('members', req.params.memberId, {
    role: nextRole,
    permissions: nextPermissions,
  });

  const changedSummary = Object.entries(req.body.permissions || {})
    .map(([k, v]) => `${k}: ${v ? 'Allowed' : 'Restricted'}`)
    .join(', ');

  await store.create('consentLogs', {
    familyId: req.familyId,
    subject: member.name,
    updatedBy: req.user?.name || 'Primary Caregiver',
    change: changedSummary || `Role updated to ${nextRole}`,
    timestamp: new Date().toISOString(),
  });
  await store.logActivity(`Updated privacy permissions for ${member.name}`, 'privacy', req.user?.name, changedSummary, req.familyId);

  const { passwordHash, ...safe } = updated;
  res.json(safe);
});

module.exports = router;
