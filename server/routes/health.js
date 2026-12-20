const express = require('express');
const { store } = require('../config/db');
const { requirePermission } = require('../middleware/auth');

const router = express.Router();

// Vaccinations
router.get('/vaccinations', async (req, res) => {
  const items = await store.find('vaccinations', { familyId: req.familyId });
  res.json(items);
});

router.post('/vaccinations', requirePermission('editMedications'), async (req, res) => {
  const { name, dateGiven, nextDueDate, provider, status, notes } = req.body;
  if (!name) return res.status(400).json({ error: 'Vaccine name is required.' });
  const item = await store.create('vaccinations', {
    familyId: req.familyId,
    name: name.trim(),
    dateGiven: dateGiven || '',
    nextDueDate: nextDueDate || '',
    provider: provider || 'Primary Clinic',
    status: status || 'completed',
    notes: notes || '',
  });
  await store.logActivity(`Added vaccination record: ${item.name}`, 'health', req.user?.name, '', req.familyId);
  res.status(201).json(item);
});

router.delete('/vaccinations/:id', requirePermission('editMedications'), async (req, res) => {
  const existing = await store.findById('vaccinations', req.params.id);
  if (!existing || existing.familyId !== req.familyId) return res.status(404).json({ error: 'Vaccination record not found' });
  await store.deleteById('vaccinations', req.params.id);
  res.json({ deleted: true });
});

// Diet & Exercise
router.get('/diet-exercise', async (req, res) => {
  const items = await store.find('dietExercise', { familyId: req.familyId });
  res.json(items);
});

router.post('/diet-exercise', requirePermission('manageDuties'), async (req, res) => {
  const { kind, title, time, details, caloriesOrDuration } = req.body;
  if (!title || !kind) return res.status(400).json({ error: 'Kind (diet/exercise) and title are required.' });
  const item = await store.create('dietExercise', {
    familyId: req.familyId,
    kind: kind === 'exercise' ? 'exercise' : 'diet',
    title: title.trim(),
    time: time || '09:00 AM',
    details: details || '',
    caloriesOrDuration: caloriesOrDuration || '',
    completed: false,
  });
  await store.logActivity(`Added ${item.kind} plan item: ${item.title}`, 'health', req.user?.name, '', req.familyId);
  res.status(201).json(item);
});

router.patch('/diet-exercise/:id/toggle', async (req, res) => {
  const existing = await store.findById('dietExercise', req.params.id);
  if (!existing || existing.familyId !== req.familyId) return res.status(404).json({ error: 'Item not found' });
  const updated = await store.updateById('dietExercise', req.params.id, { completed: !existing.completed });
  await store.logActivity(
    `${updated.completed ? 'Completed' : 'Unchecked'} ${existing.kind}: ${existing.title}`,
    'health',
    req.user?.name,
    '',
    req.familyId
  );
  res.json(updated);
});

router.delete('/diet-exercise/:id', requirePermission('manageDuties'), async (req, res) => {
  const existing = await store.findById('dietExercise', req.params.id);
  if (!existing || existing.familyId !== req.familyId) return res.status(404).json({ error: 'Item not found' });
  await store.deleteById('dietExercise', req.params.id);
  res.json({ deleted: true });
});

// Insurance & Hospital details
router.get('/insurance', async (req, res) => {
  const profiles = await store.find('elderProfile', { familyId: req.familyId });
  const elder = profiles[0] || {};
  res.json({
    insurance: elder.insurance || {},
    primaryDoctor: elder.primaryDoctor || {},
    bloodGroup: elder.bloodGroup || '',
    allergies: elder.allergies || [],
  });
});

router.put('/insurance', requirePermission('manageDuties'), async (req, res) => {
  const profiles = await store.find('elderProfile', { familyId: req.familyId });
  if (!profiles.length) return res.status(404).json({ error: 'Profile not found' });
  const updated = await store.updateById('elderProfile', profiles[0]._id, {
    insurance: req.body.insurance ?? profiles[0].insurance,
    primaryDoctor: req.body.primaryDoctor ?? profiles[0].primaryDoctor,
  });
  await store.logActivity('Updated insurance & hospital details', 'health', req.user?.name, '', req.familyId);
  res.json(updated);
});

module.exports = router;
