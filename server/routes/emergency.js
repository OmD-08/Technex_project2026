const express = require('express');
const { store } = require('../config/db');

const router = express.Router();

router.get('/', async (req, res) => {
  const f = { familyId: req.familyId };
  const [contacts, alerts] = await Promise.all([
    store.find('emergencyContacts', f),
    store.find('emergencyAlerts', f),
  ]);
  const sortedAlerts = [...alerts].sort((a, b) => new Date(b.triggeredAt) - new Date(a.triggeredAt));
  res.json({ contacts, alerts: sortedAlerts });
});

router.post('/sos', async (req, res) => {
  const { message, latitude, longitude, locationLabel } = req.body;
  const members = await store.find('members', { familyId: req.familyId });
  const notifiedMembers = members
    .filter((m) => m.permissions?.receiveSOS !== false)
    .map((m) => `${m.name} (${m.phone || m.relation})`);

  const lat = typeof latitude === 'number' ? latitude : 21.1458;
  const lng = typeof longitude === 'number' ? longitude : 79.0882;
  const label = locationLabel || (typeof latitude === 'number' ? 'Live GPS Location' : 'Registered Home');

  const alert = await store.create('emergencyAlerts', {
    familyId: req.familyId,
    triggeredBy: req.user?.name || 'Elder / Caregiver',
    message: message || 'EMERGENCY SOS: Immediate assistance needed at home!',
    latitude: lat,
    longitude: lng,
    locationLabel: label,
    notifiedMembers,
    status: 'active',
    triggeredAt: new Date().toISOString(),
  });

  await store.logActivity(
    `EMERGENCY SOS alerted ${notifiedMembers.length} family members`,
    'sos',
    req.user?.name || 'SOS System',
    `${alert.message} | Location: ${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    req.familyId
  );
  res.status(201).json(alert);
});

router.patch('/sos/:id/resolve', async (req, res) => {
  const existing = await store.findById('emergencyAlerts', req.params.id);
  if (!existing || existing.familyId !== req.familyId) return res.status(404).json({ error: 'SOS alert not found' });
  const updated = await store.updateById('emergencyAlerts', req.params.id, {
    status: 'resolved',
    resolvedAt: new Date().toISOString(),
  });
  await store.logActivity('Marked Emergency SOS alert as resolved', 'sos', req.user?.name, '', req.familyId);
  res.json(updated);
});

router.post('/contacts', async (req, res) => {
  const { name, relation, phone, priority } = req.body;
  if (!name || !phone) return res.status(400).json({ error: 'Contact name and phone are required.' });
  const contact = await store.create('emergencyContacts', {
    familyId: req.familyId,
    name: name.trim(),
    relation: relation || 'Family / Support',
    phone: phone.trim(),
    priority: priority || 'high',
  });
  await store.logActivity(`Added emergency contact: ${contact.name}`, 'sos', req.user?.name, contact.phone, req.familyId);
  res.status(201).json(contact);
});

router.delete('/contacts/:id', async (req, res) => {
  const existing = await store.findById('emergencyContacts', req.params.id);
  if (!existing || existing.familyId !== req.familyId) return res.status(404).json({ error: 'Contact not found' });
  await store.deleteById('emergencyContacts', req.params.id);
  res.json({ deleted: true });
});

module.exports = router;
