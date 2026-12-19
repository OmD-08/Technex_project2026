const express = require('express');
const { store } = require('../config/db');
const { requirePermission } = require('../middleware/auth');

const router = express.Router();

router.get('/', async (_req, res) => {
  const items = await store.find('appointments');
  res.json(items);
});

router.post('/', requirePermission('manageDuties'), async (req, res) => {
  const { title, type, date, time, location, doctorOrPerson, assignedCaregiver, notes } = req.body;
  if (!title || !time) {
    return res.status(400).json({ error: 'Title and time are required.' });
  }
  const item = await store.create('appointments', {
    title: title.trim(),
    type: type === 'routine' ? 'routine' : 'appointment',
    date: date || new Date().toISOString().split('T')[0],
    time: time.trim(),
    location: location || 'Home',
    doctorOrPerson: doctorOrPerson || '',
    assignedCaregiver: assignedCaregiver || req.user?.name || 'Om Deshmukh',
    notes: notes || '',
    status: 'upcoming',
  });
  await store.logActivity(`Scheduled ${item.type}: ${item.title} (${item.time})`, 'routine', req.user?.name, item.location);
  res.status(201).json(item);
});

router.patch('/:id/status', requirePermission('manageDuties'), async (req, res) => {
  const { status } = req.body;
  if (!['upcoming', 'completed', 'missed'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  const existing = await store.findById('appointments', req.params.id);
  if (!existing) return res.status(404).json({ error: 'Item not found' });
  const updated = await store.updateById('appointments', req.params.id, { status });
  await store.logActivity(`Marked ${existing.type} "${existing.title}" as ${status}`, 'routine', req.user?.name);
  res.json(updated);
});

router.delete('/:id', requirePermission('manageDuties'), async (req, res) => {
  const removed = await store.deleteById('appointments', req.params.id);
  if (!removed) return res.status(404).json({ error: 'Item not found' });
  await store.logActivity(`Removed ${removed.type}: ${removed.title}`, 'routine', req.user?.name);
  res.json({ deleted: true, id: req.params.id });
});

module.exports = router;
