const express = require('express');
const { store } = require('../config/db');
const { requirePermission } = require('../middleware/auth');

const router = express.Router();

const KNOWN_INTERACTIONS = [
  {
    pair: ['aspirin', 'ibuprofen'],
    severity: 'high',
    title: 'Aspirin + Ibuprofen Interaction',
    detail: 'Ibuprofen can interfere with the heart-protective antiplatelet effect of low-dose Aspirin and increase stomach bleeding risk. Consult Dr. Kulkarni before combining.',
  },
  {
    pair: ['warfarin', 'aspirin'],
    severity: 'high',
    title: 'Warfarin + Aspirin Bleeding Risk',
    detail: 'Combining anticoagulants and aspirin significantly raises internal bleeding risk.',
  },
  {
    pair: ['metformin', 'alcohol'],
    severity: 'medium',
    title: 'Metformin + Alcohol Caution',
    detail: 'Increases risk of lactic acidosis and sudden low blood sugar.',
  },
  {
    pair: ['amlodipine', 'simvastatin'],
    severity: 'medium',
    title: 'Amlodipine + Simvastatin Interaction',
    detail: 'Amlodipine can elevate simvastatin levels and increase muscle pain risk.',
  },
  {
    pair: ['lisinopril', 'ibuprofen'],
    severity: 'medium',
    title: 'ACE Inhibitor + NSAID Warning',
    detail: 'NSAIDs like Ibuprofen can reduce blood pressure medication effectiveness and strain kidneys in seniors.',
  },
  {
    pair: ['metformin', 'ibuprofen'],
    severity: 'low',
    title: 'Metformin + Ibuprofen Renal Watch',
    detail: 'Use NSAIDs sparingly in older adults with diabetes; keep hydrated and monitor kidney function.',
  },
];

function detectInteractions(meds) {
  const tokens = meds.map((m) =>
    `${m.name || ''} ${m.activeIngredient || ''}`.toLowerCase()
  );
  const warnings = [];
  for (const rule of KNOWN_INTERACTIONS) {
    const matched = rule.pair.every((drug) => tokens.some((t) => t.includes(drug)));
    if (matched) {
      warnings.push({
        severity: rule.severity,
        title: rule.title,
        detail: rule.detail,
        drugs: rule.pair,
      });
    }
  }
  return warnings;
}

router.get('/', async (req, res) => {
  const medications = await store.find('medications', { familyId: req.familyId });
  const refillAlerts = medications
    .filter((m) => Number(m.stockCount) <= Number(m.refillThreshold))
    .map((m) => ({
      medicationId: m._id,
      name: m.name,
      stockCount: m.stockCount,
      refillThreshold: m.refillThreshold,
      severity: Number(m.stockCount) <= 3 ? 'critical' : 'warning',
    }));
  const interactions = detectInteractions(medications);
  res.json({ medications, refillAlerts, interactions });
});

router.post('/', requirePermission('editMedications'), async (req, res) => {
  const { name, dosage, schedule, timeSlot, stockCount, refillThreshold, instructions, activeIngredient, prescribedBy } = req.body;
  if (!name || !dosage || !schedule) {
    return res.status(400).json({ error: 'Medicine name, dosage, and schedule are required.' });
  }
  const med = await store.create('medications', {
    familyId: req.familyId,
    name: name.trim(),
    dosage: dosage.trim(),
    schedule: schedule.trim(),
    timeSlot: timeSlot || 'Morning',
    status: 'pending',
    stockCount: Number(stockCount ?? 15),
    refillThreshold: Number(refillThreshold ?? 5),
    instructions: instructions || '',
    activeIngredient: (activeIngredient || name).toLowerCase(),
    prescribedBy: prescribedBy || 'Family Doctor',
    lastUpdatedBy: req.user?.name || 'Family Caregiver',
  });
  await store.logActivity(`Added medication: ${med.name} (${med.dosage})`, 'medication', req.user?.name, med.schedule, req.familyId);
  res.status(201).json(med);
});

router.patch('/:id/status', requirePermission('editMedications'), async (req, res) => {
  const { status } = req.body;
  if (!['taken', 'pending', 'missed'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status. Use taken, pending, or missed.' });
  }
  const existing = await store.findById('medications', req.params.id);
  if (!existing || existing.familyId !== req.familyId) return res.status(404).json({ error: 'Medication not found.' });

  let nextStock = Number(existing.stockCount ?? 0);
  if (status === 'taken' && existing.status !== 'taken' && nextStock > 0) {
    nextStock -= 1;
  }

  const updated = await store.updateById('medications', req.params.id, {
    status,
    stockCount: nextStock,
    lastTakenAt: status === 'taken' ? new Date().toISOString() : existing.lastTakenAt,
    lastUpdatedBy: req.user?.name || 'Family Caregiver',
  });

  await store.logActivity(
    `Marked ${existing.name} as ${status}`,
    'medication',
    req.user?.name,
    `Remaining stock: ${nextStock} units`,
    req.familyId
  );
  res.json(updated);
});

router.patch('/:id/refill', requirePermission('editMedications'), async (req, res) => {
  const addUnits = Number(req.body.units || 15);
  const existing = await store.findById('medications', req.params.id);
  if (!existing || existing.familyId !== req.familyId) return res.status(404).json({ error: 'Medication not found.' });

  const updated = await store.updateById('medications', req.params.id, {
    stockCount: Number(existing.stockCount || 0) + addUnits,
    lastUpdatedBy: req.user?.name || 'Family Caregiver',
  });
  await store.logActivity(
    `Refilled ${existing.name} (+${addUnits} units)`,
    'medication',
    req.user?.name,
    `New stock: ${updated.stockCount}`,
    req.familyId
  );
  res.json(updated);
});

router.delete('/:id', requirePermission('editMedications'), async (req, res) => {
  const existing = await store.findById('medications', req.params.id);
  if (!existing || existing.familyId !== req.familyId) return res.status(404).json({ error: 'Medication not found.' });
  await store.deleteById('medications', req.params.id);
  await store.logActivity(`Removed medication: ${existing.name}`, 'medication', req.user?.name, '', req.familyId);
  res.json({ deleted: true, id: req.params.id });
});

module.exports = router;
module.exports.detectInteractions = detectInteractions;
