const express = require('express');
const { store } = require('../config/db');

const router = express.Router();

async function buildMonthlyReport(familyId) {
  const f = { familyId };
  const [profiles, medications, duties, vitals, alerts, logs, members, vaccinations, dietExercise] = await Promise.all([
    store.find('elderProfile', f),
    store.find('medications', f),
    store.find('duties', f),
    store.find('vitals', f),
    store.find('emergencyAlerts', f),
    store.find('activityLogs', f),
    store.find('members', f),
    store.find('vaccinations', f),
    store.find('dietExercise', f),
  ]);

  const elder = profiles[0] || {};
  const taken = medications.filter((m) => m.status === 'taken').length;
  const missed = medications.filter((m) => m.status === 'missed').length;
  const pending = medications.filter((m) => m.status === 'pending').length;
  const adherenceRate = medications.length ? Math.round((taken / medications.length) * 100) : 100;

  const avg = (arr, field) => {
    const vals = arr.map((x) => Number(x[field])).filter((n) => !Number.isNaN(n) && n > 0);
    if (!vals.length) return 0;
    return Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1));
  };

  const caregiverBreakdown = members.map((m) => {
    const assigned = duties.filter((d) => d.assignedTo === m.name).length;
    const completed = duties.filter((d) => d.status === 'completed' && (d.completedBy === m.name || d.assignedTo === m.name)).length;
    const actions = logs.filter((l) => l.actor === m.name).length;
    return { name: m.name, role: m.role, assigned, completed, actions };
  });

  const completedDuties = duties.filter((d) => d.status === 'completed').length;
  const dietDone = dietExercise.filter((i) => i.completed).length;

  return {
    generatedAt: new Date().toISOString(),
    monthLabel: new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' }),
    psId: 'R3',
    elderName: elder.name || 'Mrs. Savita Deshmukh',
    elderAge: elder.age || 72,
    medicationSummary: {
      total: medications.length,
      taken,
      pending,
      missed,
      adherenceRate,
      lowStockCount: medications.filter((m) => Number(m.stockCount) <= Number(m.refillThreshold)).length,
    },
    vitalsAverages: {
      systolic: avg(vitals, 'systolic'),
      diastolic: avg(vitals, 'diastolic'),
      bloodSugar: avg(vitals, 'bloodSugar'),
      weight: avg(vitals, 'weight'),
      heartRate: avg(vitals, 'heartRate'),
      spo2: avg(vitals, 'spo2'),
      readingsCount: vitals.length,
    },
    dutySummary: {
      total: duties.length,
      completed: completedDuties,
      escalatedOrReassigned: duties.filter((d) => d.status === 'escalated' || d.status === 'reassigned').length,
      completionRate: duties.length ? Math.round((completedDuties / duties.length) * 100) : 100,
    },
    lifestyleSummary: {
      totalItems: dietExercise.length,
      completedItems: dietDone,
      vaccinationsDueSoon: vaccinations.filter((v) => v.status !== 'completed').length,
    },
    emergencySummary: {
      totalSOSAlerts: alerts.length,
      activeSOS: alerts.filter((a) => a.status === 'active').length,
    },
    caregiverBreakdown,
    totalActivityEvents: logs.length,
  };
}

router.get('/monthly', async (req, res) => {
  const report = await buildMonthlyReport(req.familyId);
  res.json(report);
});

router.get('/monthly/csv', async (req, res) => {
  const r = await buildMonthlyReport(req.familyId);
  const rows = [
    ['Care Pilot R3 Monthly Care Report', r.monthLabel],
    ['Elder', `${r.elderName} (Age ${r.elderAge})`],
    ['Generated At', r.generatedAt],
    [],
    ['Metric', 'Value'],
    ['Medication Adherence (%)', r.medicationSummary.adherenceRate],
    ['Medications Taken / Total', `${r.medicationSummary.taken}/${r.medicationSummary.total}`],
    ['Medications Missed', r.medicationSummary.missed],
    ['Average Blood Pressure (mmHg)', `${r.vitalsAverages.systolic}/${r.vitalsAverages.diastolic}`],
    ['Average Blood Sugar (mg/dL)', r.vitalsAverages.bloodSugar],
    ['Average Weight (kg)', r.vitalsAverages.weight],
    ['Duties Completed / Total', `${r.dutySummary.completed}/${r.dutySummary.total}`],
    ['SOS Alerts Triggered', r.emergencySummary.totalSOSAlerts],
    [],
    ['Caregiver', 'Role', 'Assigned Duties', 'Completed Duties', 'Logged Actions'],
    ...r.caregiverBreakdown.map((c) => [c.name, c.role, c.assigned, c.completed, c.actions]),
  ];
  const csv = rows.map((row) => row.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="CarePilot_R3_Monthly_Report.csv"');
  res.send(csv);
});

module.exports = router;
