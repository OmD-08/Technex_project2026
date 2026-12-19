const express = require('express');
const { store } = require('../config/db');
const { detectInteractions } = require('./medications');

const router = express.Router();

router.post('/chat', async (req, res) => {
  const question = (req.body.message || '').trim();
  if (!question) {
    return res.status(400).json({ error: 'Please enter a question for the AI Care Assistant.' });
  }

  const [profiles, medications, duties, vitals, appointments, vaccinations, dietExercise] = await Promise.all([
    store.find('elderProfile'),
    store.find('medications'),
    store.find('duties'),
    store.find('vitals'),
    store.find('appointments'),
    store.find('vaccinations'),
    store.find('dietExercise'),
  ]);

  const elder = profiles[0] || { name: 'Elder', age: 72, conditions: [], allergies: [] };
  const interactions = detectInteractions(medications);
  const lowStock = medications.filter((m) => Number(m.stockCount) <= Number(m.refillThreshold));
  const pendingMeds = medications.filter((m) => m.status === 'pending');
  const missedMeds = medications.filter((m) => m.status === 'missed');
  const pendingDuties = duties.filter((d) => d.status !== 'completed');
  const sortedVitals = [...vitals].sort((a, b) => new Date(a.recordedAt) - new Date(b.recordedAt));
  const latestVital = sortedVitals[sortedVitals.length - 1];
  const dueVaccines = vaccinations.filter((v) => v.status !== 'completed');

  const q = question.toLowerCase();
  const sections = [];

  if (q.includes('interaction') || q.includes('med') || q.includes('pill') || q.includes('refill') || q.includes('missed')) {
    sections.push(
      `Medication Summary for ${elder.name}: ${medications.filter((m) => m.status === 'taken').length} taken, ${pendingMeds.length} pending, ${missedMeds.length} missed today.`
    );
    if (missedMeds.length) {
      sections.push(`Missed: ${missedMeds.map((m) => `${m.name} (${m.schedule})`).join(', ')}. Do not double-dose without checking with ${elder.primaryDoctor?.name || 'the doctor'}.`);
    }
    if (interactions.length) {
      sections.push(`Drug Interaction Alerts: ${interactions.map((i) => `${i.title} — ${i.detail}`).join(' | ')}`);
    } else {
      sections.push('No major drug interactions detected among current active medications.');
    }
    if (lowStock.length) {
      sections.push(`Refill Needed Soon: ${lowStock.map((m) => `${m.name} (${m.stockCount} left)`).join(', ')}.`);
    }
  } else if (q.includes('bp') || q.includes('sugar') || q.includes('vital') || q.includes('weight') || q.includes('health')) {
    if (latestVital) {
      const bpStatus = latestVital.systolic >= 140 || latestVital.diastolic >= 90 ? 'elevated (monitor closely)' : 'well controlled';
      const sugarStatus = latestVital.bloodSugar >= 140 ? 'slightly high' : 'within target range';
      sections.push(
        `Latest Vitals (${latestVital.recordedAt}): BP ${latestVital.systolic}/${latestVital.diastolic} mmHg (${bpStatus}), Blood Sugar ${latestVital.bloodSugar} mg/dL (${sugarStatus}), Weight ${latestVital.weight} kg, SpO2 ${latestVital.spo2 || 98}%, Heart Rate ${latestVital.heartRate || 72} bpm.`
      );
      sections.push(`Known conditions: ${(elder.conditions || []).join(', ')}. Allergies: ${(elder.allergies || []).join(', ')}.`);
    } else {
      sections.push('No vitals logged yet. Please log a BP and blood sugar reading in the Vitals tab.');
    }
  } else if (q.includes('duty') || q.includes('handover') || q.includes('caregiver') || q.includes('who') || q.includes('shift')) {
    sections.push(`Pending Caregiver Duties (${pendingDuties.length}):`);
    pendingDuties.forEach((d) => {
      sections.push(`• ${d.title} — Assigned to ${d.assignedTo} (Backup: ${d.backupCaregiver}) by ${d.deadline}. Note: ${d.handoverNote || 'None'}`);
    });
    if (!pendingDuties.length) sections.push('All caregiver duties for today are completed!');
  } else if (q.includes('diet') || q.includes('food') || q.includes('eat') || q.includes('exercise') || q.includes('walk')) {
    const meals = dietExercise.filter((i) => i.kind === 'diet');
    const exercises = dietExercise.filter((i) => i.kind === 'exercise');
    sections.push(`Diet Plan (${meals.filter((m) => m.completed).length}/${meals.length} done): ${meals.map((m) => `${m.time}: ${m.title}`).join(' | ')}`);
    sections.push(`Exercise Plan (${exercises.filter((e) => e.completed).length}/${exercises.length} done): ${exercises.map((e) => `${e.time}: ${e.title} (${e.caloriesOrDuration})`).join(' | ')}`);
    sections.push('Reminder: Keep sodium under 2g/day for hypertension and avoid high-sugar snacks for Type 2 Diabetes.');
  } else if (q.includes('emergency') || q.includes('sos') || q.includes('hospital') || q.includes('insurance') || q.includes('doctor')) {
    sections.push(`Primary Physician: ${elder.primaryDoctor?.name} (${elder.primaryDoctor?.phone}) at ${elder.primaryDoctor?.hospital}.`);
    sections.push(`Insurance: ${elder.insurance?.provider} | Policy: ${elder.insurance?.policyNumber} | TPA: ${elder.insurance?.tpaHelpline}.`);
    sections.push('Emergency Numbers: Ambulance 108, National Emergency 112, Medical Helpline 102. Open the Emergency tab for one-tap SOS with GPS sharing & offline rescue guides.');
  } else {
    // Holistic daily care briefing
    sections.push(`Daily Care Briefing for ${elder.name} (Age ${elder.age}):`);
    sections.push(`• Medications: ${medications.filter((m) => m.status === 'taken').length}/${medications.length} taken, ${missedMeds.length} missed, ${lowStock.length} low-stock refills, ${interactions.length} interaction warning(s).`);
    if (latestVital) {
      sections.push(`• Latest Vitals: BP ${latestVital.systolic}/${latestVital.diastolic} mmHg, Sugar ${latestVital.bloodSugar} mg/dL, Weight ${latestVital.weight} kg.`);
    }
    sections.push(`• Caregiver Duties: ${pendingDuties.length} remaining today. Next appointment: ${appointments.find((a) => a.status === 'upcoming')?.title || 'None scheduled'}.`);
    if (dueVaccines.length) {
      sections.push(`• Vaccine Reminder: ${dueVaccines.map((v) => `${v.name} (due ${v.nextDueDate})`).join(', ')}.`);
    }
    sections.push('Tip: Ask me about medications, drug interactions, vitals trends, caregiver handover, diet plan, or emergency info!');
  }

  const reply = sections.join('\n\n');
  res.json({
    reply,
    disclaimer: 'Care Pilot AI provides care-coordination insights from your family logs and is not a substitute for professional medical advice.',
    insights: {
      missedMeds: missedMeds.length,
      lowStock: lowStock.length,
      interactions: interactions.length,
      pendingDuties: pendingDuties.length,
    },
  });
});

module.exports = router;
