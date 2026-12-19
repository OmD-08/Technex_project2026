const express = require('express');
const { store } = require('../config/db');
const { detectInteractions } = require('./medications');

const router = express.Router();

async function callGeminiWithContext(question, contextSummary) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;

  const systemInstruction = [
    'You are Care Pilot AI, a calm, concise family elder-care coordination assistant.',
    'Answer strictly using the live family care logs provided below.',
    'Never invent medications, doses, appointments, or vitals that are not in the data.',
    'Never diagnose medical conditions or recommend dosage changes; remind the user to consult the doctor for medical decisions.',
    'Keep answers clear, warm, and scannable (under 140 words unless asked for full details).',
  ].join(' ');

  const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];
  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemInstruction }] },
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `LIVE CARE LOGS:\n${contextSummary}\n\nFAMILY QUESTION:\n${question}`,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.35,
            maxOutputTokens: 320,
          },
        }),
      });

      if (!response.ok) continue;
      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text)
        .filter(Boolean)
        .join('\n')
        .trim();
      if (text) return { text, model };
    } catch {
      // Try next model or fall back to local reasoning
    }
  }
  return null;
}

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
  const takenMeds = medications.filter((m) => m.status === 'taken');
  const pendingDuties = duties.filter((d) => d.status !== 'completed');
  const sortedVitals = [...vitals].sort((a, b) => new Date(a.recordedAt) - new Date(b.recordedAt));
  const latestVital = sortedVitals[sortedVitals.length - 1];
  const dueVaccines = vaccinations.filter((v) => v.status !== 'completed');
  const upcomingAppts = appointments.filter((a) => a.status === 'upcoming');

  const contextSummary = JSON.stringify({
    elder: {
      name: elder.name,
      age: elder.age,
      bloodGroup: elder.bloodGroup,
      conditions: elder.conditions,
      allergies: elder.allergies,
      primaryDoctor: elder.primaryDoctor,
      insurance: elder.insurance,
    },
    medications: medications.map((m) => ({
      name: m.name,
      dosage: m.dosage,
      schedule: m.schedule,
      status: m.status,
      stockCount: m.stockCount,
      refillThreshold: m.refillThreshold,
    })),
    interactions,
    pendingDuties: pendingDuties.map((d) => ({
      title: d.title,
      assignedTo: d.assignedTo,
      backupCaregiver: d.backupCaregiver,
      deadline: d.deadline,
      status: d.status,
      handoverNote: d.handoverNote,
    })),
    latestVital,
    upcomingAppointments: upcomingAppts,
    dueVaccines,
    dietExercise,
  });

  // 1. Try live Gemini API if GEMINI_API_KEY is configured in server/.env
  const geminiResult = await callGeminiWithContext(question, contextSummary);
  if (geminiResult) {
    return res.json({
      reply: geminiResult.text,
      provider: `gemini (${geminiResult.model})`,
      disclaimer: 'Care Pilot AI provides care-coordination insights from your family logs and is not a substitute for professional medical advice.',
      insights: {
        missedMeds: missedMeds.length,
        lowStock: lowStock.length,
        interactions: interactions.length,
        pendingDuties: pendingDuties.length,
      },
    });
  }

  // 2. Smart local care-log reasoning fallback (works even without an API key)
  const q = question.toLowerCase();
  const sections = [];

  if (/^(hi|hello|hey|namaste|good morning|good evening)\b/.test(q)) {
    sections.push(`Hello! Here is a quick check-in for ${elder.name}: ${takenMeds.length}/${medications.length} medications taken today, ${missedMeds.length} missed, and ${pendingDuties.length} pending family duties.`);
    sections.push('Ask me about missed doses, drug interactions, BP/sugar vitals, caregiver handovers, upcoming appointments, or emergency contacts.');
  } else if (q.includes('interaction') || q.includes('med') || q.includes('pill') || q.includes('refill') || q.includes('missed') || q.includes('dose')) {
    sections.push(
      `Medication Summary for ${elder.name}: ${takenMeds.length} taken, ${pendingMeds.length} pending, ${missedMeds.length} missed today.`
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
  } else if (q.includes('bp') || q.includes('sugar') || q.includes('vital') || q.includes('weight') || q.includes('spo2') || q.includes('heart')) {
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
  } else if (q.includes('duty') || q.includes('handover') || q.includes('caregiver') || q.includes('who') || q.includes('shift') || q.includes('task')) {
    sections.push(`Pending Caregiver Duties (${pendingDuties.length}):`);
    pendingDuties.forEach((d) => {
      sections.push(`• ${d.title} — Assigned to ${d.assignedTo} (Backup: ${d.backupCaregiver}) by ${d.deadline}. Note: ${d.handoverNote || 'None'}`);
    });
    if (!pendingDuties.length) sections.push('All caregiver duties for today are completed!');
  } else if (q.includes('appointment') || q.includes('visit') || q.includes('routine') || q.includes('schedule')) {
    if (upcomingAppts.length) {
      sections.push(`Upcoming Appointments & Routines (${upcomingAppts.length}):`);
      upcomingAppts.forEach((a) => {
        sections.push(`• ${a.title} — ${a.date} at ${a.time} (${a.location || 'Home'}) • Assigned: ${a.assignedTo || 'Family'}`);
      });
    } else {
      sections.push('No upcoming appointments are scheduled right now.');
    }
  } else if (q.includes('diet') || q.includes('food') || q.includes('eat') || q.includes('exercise') || q.includes('walk') || q.includes('meal')) {
    const meals = dietExercise.filter((i) => i.kind === 'diet');
    const exercises = dietExercise.filter((i) => i.kind === 'exercise');
    sections.push(`Diet Plan (${meals.filter((m) => m.completed).length}/${meals.length} done): ${meals.map((m) => `${m.time}: ${m.title}`).join(' | ')}`);
    sections.push(`Exercise Plan (${exercises.filter((e) => e.completed).length}/${exercises.length} done): ${exercises.map((e) => `${e.time}: ${e.title} (${e.caloriesOrDuration})`).join(' | ')}`);
    sections.push('Reminder: Keep sodium under 2g/day for hypertension and avoid high-sugar snacks for Type 2 Diabetes.');
  } else if (q.includes('vaccine') || q.includes('booster')) {
    if (dueVaccines.length) {
      sections.push(`Upcoming Vaccinations: ${dueVaccines.map((v) => `${v.name} (due ${v.nextDueDate})`).join(', ')}.`);
    } else {
      sections.push('All tracked vaccinations are up to date.');
    }
  } else if (q.includes('emergency') || q.includes('sos') || q.includes('hospital') || q.includes('insurance') || q.includes('doctor')) {
    sections.push(`Primary Physician: ${elder.primaryDoctor?.name} (${elder.primaryDoctor?.phone}) at ${elder.primaryDoctor?.hospital}.`);
    sections.push(`Insurance: ${elder.insurance?.provider} | Policy: ${elder.insurance?.policyNumber} | TPA: ${elder.insurance?.tpaHelpline}.`);
    sections.push('Emergency Numbers: Ambulance 108, National Emergency 112, Medical Helpline 102. Open the Emergency tab for one-tap SOS with GPS sharing & offline rescue guides.');
  } else {
    sections.push(`Daily Care Briefing for ${elder.name} (Age ${elder.age}):`);
    sections.push(`• Medications: ${takenMeds.length}/${medications.length} taken, ${missedMeds.length} missed, ${lowStock.length} low-stock refills, ${interactions.length} interaction warning(s).`);
    if (latestVital) {
      sections.push(`• Latest Vitals: BP ${latestVital.systolic}/${latestVital.diastolic} mmHg, Sugar ${latestVital.bloodSugar} mg/dL, Weight ${latestVital.weight} kg.`);
    }
    sections.push(`• Caregiver Duties: ${pendingDuties.length} remaining today. Next appointment: ${upcomingAppts[0]?.title || 'None scheduled'}.`);
    if (dueVaccines.length) {
      sections.push(`• Vaccine Reminder: ${dueVaccines.map((v) => `${v.name} (due ${v.nextDueDate})`).join(', ')}.`);
    }
    sections.push('Tip: Ask me about medications, drug interactions, vitals, caregiver handovers, appointments, diet, or emergency contacts.');
  }

  res.json({
    reply: sections.join('\n\n'),
    provider: 'local-care-engine',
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
