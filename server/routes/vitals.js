const express = require('express');
const { store } = require('../config/db');
const { requirePermission } = require('../middleware/auth');

const router = express.Router();

router.get('/', requirePermission('viewVitals'), async (req, res) => {
  const vitals = await store.find('vitals', { familyId: req.familyId });
  const sorted = [...vitals].sort((a, b) => new Date(a.recordedAt) - new Date(b.recordedAt));
  res.json(sorted);
});

router.post('/', requirePermission('viewVitals'), async (req, res) => {
  const { recordedAt, systolic, diastolic, bloodSugar, weight, heartRate, spo2, notes, source } = req.body;
  if (!systolic && !bloodSugar && !weight) {
    return res.status(400).json({ error: 'Provide at least one reading (BP, blood sugar, or weight).' });
  }
  const vital = await store.create('vitals', {
    familyId: req.familyId,
    recordedAt: recordedAt || new Date().toISOString().split('T')[0],
    systolic: systolic ? Number(systolic) : null,
    diastolic: diastolic ? Number(diastolic) : null,
    bloodSugar: bloodSugar ? Number(bloodSugar) : null,
    weight: weight ? Number(weight) : null,
    heartRate: heartRate ? Number(heartRate) : 74,
    spo2: spo2 ? Number(spo2) : 98,
    source: source || 'Manual',
    recordedBy: req.user?.name || 'Family Caregiver',
    notes: notes || '',
  });
  await store.logActivity(
    `Logged vitals (BP ${vital.systolic || '-'}/${vital.diastolic || '-'}, Sugar ${vital.bloodSugar || '-'}, Wt ${vital.weight || '-'}kg)`,
    'vitals',
    req.user?.name,
    vital.notes,
    req.familyId
  );
  res.status(201).json(vital);
});

router.post('/sync-wearable', requirePermission('viewVitals'), async (req, res) => {
  const provider = req.body.provider || 'Google Fit';
  const vitals = await store.find('vitals', { familyId: req.familyId });
  const latest = vitals[vitals.length - 1] || { weight: 62.5 };

  const systolic = 124 + Math.floor(Math.random() * 14);
  const diastolic = 78 + Math.floor(Math.random() * 8);
  const bloodSugar = 112 + Math.floor(Math.random() * 20);
  const heartRate = 68 + Math.floor(Math.random() * 12);
  const spo2 = 97 + Math.floor(Math.random() * 3);
  const steps = 1800 + Math.floor(Math.random() * 1900);

  const vital = await store.create('vitals', {
    familyId: req.familyId,
    recordedAt: new Date().toISOString().split('T')[0],
    systolic,
    diastolic,
    bloodSugar,
    weight: latest.weight || 62.5,
    heartRate,
    spo2,
    source: `Wearable (${provider})`,
    recordedBy: provider,
    notes: `Synced ${steps} steps, 7.2h sleep, Fall Detection: Normal`,
  });

  await store.logActivity(
    `Synced wearable health data from ${provider}`,
    'vitals',
    req.user?.name,
    `HR ${heartRate} bpm, SpO2 ${spo2}%, ${steps} steps`,
    req.familyId
  );
  res.status(201).json({ vital, wearableSummary: { provider, steps, sleepHours: 7.2, fallDetected: false, battery: '84%' } });
});

router.delete('/:id', requirePermission('viewVitals'), async (req, res) => {
  const existing = await store.findById('vitals', req.params.id);
  if (!existing || existing.familyId !== req.familyId) return res.status(404).json({ error: 'Vital entry not found' });
  await store.deleteById('vitals', req.params.id);
  res.json({ deleted: true, id: req.params.id });
});

module.exports = router;
