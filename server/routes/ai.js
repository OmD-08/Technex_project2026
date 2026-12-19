const express = require('express');
const { store } = require('../config/db');
const { detectInteractions } = require('./medications');

const router = express.Router();

const FIRST_AID_QUICK = {
  cpr: 'CPR Steps: 1) Check responsiveness & call 108/112 immediately. 2) Lay flat on a firm surface. 3) Place heel of hand on center of chest, interlock fingers. 4) Push hard & fast 5–6 cm deep at 100–120 compressions/min until help arrives.',
  'heart attack': 'Heart Attack First Aid: 1) Call 108 immediately—do not let them walk. 2) Seat them half-upright with knees bent and loosen tight clothes. 3) If conscious, not allergic, and doctor-approved, chew 1 aspirin (300mg). 4) Start CPR if unresponsive & not breathing.',
  stroke: 'Stroke (F.A.S.T.): Check Face drooping, Arm weakness, Speech slurring → Time to call 108 immediately. Note exact symptom onset time. Do NOT give food, water, or oral pills.',
  choking: 'Choking First Aid: Lean the person forward and give 5 firm back blows between shoulder blades, then 5 inward-and-upward abdominal thrusts (Heimlich). Alternate until airway clears. Call 108 if unconscious.',
  'low sugar': 'Low Blood Sugar (<70 mg/dL): If awake and able to swallow, give 15g fast sugar (3 glucose tablets, half glass fruit juice, or 1 tbsp honey/sugar in water). Re-check after 15 mins. If unconscious, do NOT give anything by mouth—call 108.',
  hypoglycemia: 'Low Blood Sugar (<70 mg/dL): Give 15g fast-acting sugar (fruit juice, glucose tablets, or sugar water) if conscious. Re-check in 15 mins. Call 108 if unresponsive.',
  seizure: 'Seizure First Aid: Time the seizure, clear sharp objects, cushion head, loosen neckwear. Do NOT restrain or put anything in mouth. Roll onto side once shaking stops. Call 108 if >5 minutes.',
  bleeding: 'Severe Bleeding: Apply firm continuous direct pressure with a clean cloth for 10+ minutes. Do not remove soaked layers—add more on top. Elevate limb if no fracture. Call 108 if bleeding continues (especially on Ecosprin/Aspirin).',
  burn: 'Burns First Aid: Cool immediately under cool running tap water for 15–20 minutes. Remove tight rings/watches before swelling. Never apply ice, toothpaste, oil, or butter. Cover loosely with sterile dressing.',
};

async function tryGeminiAnswer(question, contextSummary) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `You are Care Pilot AI, a helpful, concise home-based elder care assistant. Answer the caregiver's question accurately using ONLY the live family care data below. Keep answers clear, well-structured, and easy to read.\n\nLIVE CARE DATA:\n${contextSummary}\n\nCAREGIVER QUESTION: ${question}`,
                },
              ],
            },
          ],
        }),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
  } catch (_err) {
    return null;
  }
}

router.post('/chat', async (req, res) => {
  const question = (req.body.message || '').trim();
  if (!question) {
    return res.status(400).json({ error: 'Please enter a question for Care Pilot AI.' });
  }

  const [
    profiles,
    medications,
    duties,
    vitals,
    appointments,
    vaccinations,
    dietExercise,
    documents,
    contacts,
    members,
  ] = await Promise.all([
    store.find('elderProfile'),
    store.find('medications'),
    store.find('duties'),
    store.find('vitals'),
    store.find('appointments'),
    store.find('vaccinations'),
    store.find('dietExercise'),
    store.find('documents'),
    store.find('emergencyContacts'),
    store.find('members'),
  ]);

  const elder = profiles[0] || { name: 'Elder', age: 72, bloodGroup: 'B+', conditions: [], allergies: [] };
  const interactions = detectInteractions(medications);
  const lowStock = medications.filter((m) => Number(m.stockCount) <= Number(m.refillThreshold));
  const takenMeds = medications.filter((m) => m.status === 'taken');
  const pendingMeds = medications.filter((m) => m.status === 'pending');
  const missedMeds = medications.filter((m) => m.status === 'missed');
  const pendingDuties = duties.filter((d) => d.status !== 'completed');
  const sortedVitals = [...vitals].sort((a, b) => new Date(a.recordedAt) - new Date(b.recordedAt));
  const latestVital = sortedVitals[sortedVitals.length - 1];
  const prevVital = sortedVitals.length > 1 ? sortedVitals[sortedVitals.length - 2] : null;
  const upcomingAppts = appointments.filter((a) => a.status === 'upcoming');
  const dueVaccines = vaccinations.filter((v) => v.status !== 'completed');

  const insights = {
    missedMeds: missedMeds.length,
    lowStock: lowStock.length,
    interactions: interactions.length,
    pendingDuties: pendingDuties.length,
  };

  // Optional live Gemini API if configured
  if (process.env.GEMINI_API_KEY) {
    const contextSummary = JSON.stringify({
      elder,
      medications: medications.map(({ name, dosage, schedule, status, stockCount, instructions }) => ({
        name, dosage, schedule, status, stockCount, instructions,
      })),
      interactions,
      pendingDuties: pendingDuties.map(({ title, assignedTo, backupCaregiver, deadline, handoverNote, status }) => ({
        title, assignedTo, backupCaregiver, deadline, handoverNote, status,
      })),
      latestVital,
      upcomingAppts,
      dueVaccines,
      dietExercise,
      documents: documents.map(({ title, category, notes }) => ({ title, category, notes })),
      contacts,
    });
    const llmReply = await tryGeminiAnswer(question, contextSummary);
    if (llmReply) {
      return res.json({
        reply: llmReply,
        disclaimer: 'Care Pilot AI provides care-coordination insights from your family logs and is not a substitute for professional medical advice.',
        insights,
      });
    }
  }

  const q = question.toLowerCase();
  const sections = [];

  // 1. Simple greeting / help
  if (/^(hi|hello|hey|namaste|good morning|good afternoon|good evening|hii+)\b[\s!?.]*$/i.test(q) || q.includes('what can you do') || q === 'help') {
    return res.json({
      reply: `Hello! I'm Care Pilot AI for ${elder.name}.\n\nYou can ask me specific questions like:\n• "What medications are pending or missed?"\n• "Check drug interactions or low stock"\n• "What is the latest BP and blood sugar?"\n• "When is the next doctor appointment?"\n• "Who has pending duties or handovers?"\n• "What are ${elder.name}'s allergies or insurance details?"\n• "How to handle choking / CPR / low sugar?"`,
      disclaimer: 'Care Pilot AI provides care-coordination insights from your family logs and is not a substitute for professional medical advice.',
      insights,
    });
  }

  // 2. First-Aid / Emergency Rescue Guides
  for (const [key, guideText] of Object.entries(FIRST_AID_QUICK)) {
    if (q.includes(key)) {
      sections.push(guideText);
    }
  }
  if (sections.length === 0 && (q.includes('first aid') || q.includes('rescue'))) {
    sections.push('Offline Rescue Guides available in Emergency & Rescue: CPR, Heart Attack, Stroke (F.A.S.T.), Choking, Severe Allergy, Low Blood Sugar, Seizure, Bleeding, and Burns. Ask me about any of these directly, or call 108/112 in an emergency.');
  }

  // 3. Specific medication lookup by name
  const mentionedMeds = medications.filter((m) => {
    const firstWord = (m.name || '').toLowerCase().split(/\s+/)[0];
    const ing = (m.activeIngredient || '').toLowerCase();
    return (firstWord.length >= 4 && q.includes(firstWord)) || (ing.length >= 4 && q.includes(ing));
  });
  if (mentionedMeds.length > 0) {
    mentionedMeds.forEach((m) => {
      const lowNote = Number(m.stockCount) <= Number(m.refillThreshold) ? ' (LOW STOCK — refill soon!)' : '';
      sections.push(
        `Medicine: ${m.name}\n• Dosage: ${m.dosage} | Schedule: ${m.schedule} (${m.timeSlot})\n• Status today: ${m.status.toUpperCase()} | Stock: ${m.stockCount} left${lowNote}\n• Instructions: ${m.instructions || 'Follow doctor advice'}`
      );
    });
  }

  // 4. General Medications / Interactions / Refills
  if (/\b(med|meds|medicine|medicines|medication|medications|pill|pills|dose|tablet|refill|stock|interaction|interactions|missed)\b/.test(q)) {
    const lines = [
      `Medications Today (${takenMeds.length}/${medications.length} taken, ${pendingMeds.length} pending, ${missedMeds.length} missed):`,
    ];
    if (missedMeds.length) {
      lines.push(`• Missed: ${missedMeds.map((m) => `${m.name} (${m.schedule})`).join(', ')} — confirm with ${elder.primaryDoctor?.name || 'the doctor'} before doubling doses.`);
    }
    if (pendingMeds.length) {
      lines.push(`• Pending: ${pendingMeds.map((m) => `${m.name} at ${m.schedule}`).join(', ')}.`);
    }
    if (interactions.length) {
      lines.push(`• Drug Interactions: ${interactions.map((i) => `${i.title} (${i.severity.toUpperCase()}) — ${i.detail}`).join(' ')}`);
    } else {
      lines.push('• Drug Interactions: None detected among active medications.');
    }
    if (lowStock.length) {
      lines.push(`• Refill Alerts: ${lowStock.map((m) => `${m.name} (${m.stockCount} left)`).join(', ')}.`);
    }
    sections.push(lines.join('\n'));
  }

  // 5. Patient Profile: Allergies, Blood Group, Conditions, Age, Address
  if (/\b(allerg|blood group|condition|disease|age|address|profile|about)\b/.test(q)) {
    sections.push(
      `Patient Profile — ${elder.name}:\n• Age: ${elder.age} | Blood Group: ${elder.bloodGroup}\n• Conditions: ${(elder.conditions || []).join(', ') || 'None'}\n• Allergies: ${(elder.allergies || []).join(', ') || 'None recorded'}\n• Home Address: ${elder.address || 'Not set'}`
    );
  }

  // 6. Vitals / BP / Sugar / Weight / Heart Rate / SpO2
  if (/\b(bp|blood pressure|sugar|glucose|diabetes|vital|vitals|weight|heart rate|pulse|spo2|oxygen|wearable)\b/.test(q)) {
    if (latestVital) {
      const bpStatus = latestVital.systolic >= 140 || latestVital.diastolic >= 90 ? 'elevated — monitor closely' : 'within target range';
      const sugarStatus = latestVital.bloodSugar >= 140 ? 'slightly elevated' : latestVital.bloodSugar < 70 ? 'LOW — treat hypoglycemia!' : 'normal target';
      const trend = prevVital
        ? `Previous (${prevVital.recordedAt}): BP ${prevVital.systolic}/${prevVital.diastolic}, Sugar ${prevVital.bloodSugar}.`
        : '';
      sections.push(
        `Latest Vitals (${latestVital.recordedAt}, ${latestVital.source}):\n• Blood Pressure: ${latestVital.systolic}/${latestVital.diastolic} mmHg (${bpStatus})\n• Blood Sugar: ${latestVital.bloodSugar} mg/dL (${sugarStatus})\n• Weight: ${latestVital.weight} kg | Heart Rate: ${latestVital.heartRate || 72} bpm | SpO2: ${latestVital.spo2 || 98}%\n${trend}`.trim()
      );
    } else {
      sections.push('No vitals logged yet. Open Vitals & Wearables to record a reading.');
    }
  }

  // 7. Appointments & Routines
  if (/\b(appointment|appointments|visit|visits|checkup|lab|routine|routines|schedule|tomorrow|next)\b/.test(q)) {
    if (upcomingAppts.length) {
      const list = upcomingAppts
        .map((a) => `• ${a.title} (${a.type}) — ${a.date} at ${a.time}, ${a.location} | Caregiver: ${a.assignedCaregiver}${a.notes ? ` (${a.notes})` : ''}`)
        .join('\n');
      sections.push(`Upcoming Appointments & Routines (${upcomingAppts.length}):\n${list}`);
    } else {
      sections.push('No upcoming appointments or routines scheduled.');
    }
  }

  // 8. Duties / Handovers / Caregivers / Escalations
  if (/\b(duty|duties|task|tasks|handover|caregiver|caregivers|shift|escalat|who|assign|family)\b/.test(q)) {
    if (pendingDuties.length) {
      const list = pendingDuties
        .map((d) => `• ${d.title} — ${d.assignedTo} (Backup: ${d.backupCaregiver}) by ${d.deadline} [${d.status}]${d.handoverNote ? `\n  Note: ${d.handoverNote}` : ''}`)
        .join('\n');
      sections.push(`Pending Family Duties (${pendingDuties.length}):\n${list}`);
    } else {
      sections.push('All family caregiver duties for today are completed!');
    }
  }

  // 9. Diet & Exercise
  if (/\b(diet|food|meal|meals|eat|breakfast|lunch|dinner|snack|exercise|walk|yoga|physio)\b/.test(q)) {
    const meals = dietExercise.filter((i) => i.kind === 'diet');
    const exercises = dietExercise.filter((i) => i.kind === 'exercise');
    sections.push(
      `Diet Plan (${meals.filter((m) => m.completed).length}/${meals.length} done):\n${meals.map((m) => `• ${m.time}: ${m.title} (${m.completed ? 'Done' : 'Pending'})`).join('\n')}\n\nExercise Plan (${exercises.filter((e) => e.completed).length}/${exercises.length} done):\n${exercises.map((e) => `• ${e.time}: ${e.title} — ${e.caloriesOrDuration} (${e.completed ? 'Done' : 'Pending'})`).join('\n')}`
    );
  }

  // 10. Vaccinations
  if (/\b(vaccin|booster|shot|flu|shingles)\b/.test(q)) {
    const list = vaccinations
      .map((v) => `• ${v.name} — ${v.status.toUpperCase()} (Next due: ${v.nextDueDate || 'N/A'})`)
      .join('\n');
    sections.push(`Vaccination Records:\n${list}`);
  }

  // 11. Emergency / Doctor / Hospital / Insurance / Contacts
  if (/\b(emergency|sos|ambulance|hospital|insurance|policy|tpa|doctor|contact|phone|call)\b/.test(q)) {
    const contactList = contacts.slice(0, 4).map((c) => `• ${c.name} (${c.relation}): ${c.phone}`).join('\n');
    sections.push(
      `Doctor & Insurance Details:\n• Primary Doctor: ${elder.primaryDoctor?.name} (${elder.primaryDoctor?.phone}) — ${elder.primaryDoctor?.hospital}\n• Insurance: ${elder.insurance?.provider} | Policy: ${elder.insurance?.policyNumber} | TPA: ${elder.insurance?.tpaHelpline}\n• Emergency Numbers: Ambulance 108 • National Emergency 112 • Helpline 102\n\nKey Contacts:\n${contactList}`
    );
  }

  // 12. Documents
  if (/\b(document|documents|report|reports|prescription|file|vault|pdf)\b/.test(q)) {
    const list = documents.map((d) => `• ${d.title} [${d.category}] — ${d.notes || d.originalName}`).join('\n');
    sections.push(`Stored Medical Documents (${documents.length}):\n${list || 'No documents uploaded yet.'}`);
  }

  // 13. Privacy / Access
  if (/\b(privacy|permission|access|consent|role|roles)\b/.test(q)) {
    const list = members
      .map((m) => `• ${m.name} (${m.role}) — Vitals: ${m.permissions?.viewVitals ? 'Yes' : 'No'}, Edit Meds: ${m.permissions?.editMedications ? 'Yes' : 'No'}, Docs: ${m.permissions?.viewDocuments ? 'Yes' : 'No'}`)
      .join('\n');
    sections.push(`Family Privacy & Access Matrix:\n${list}`);
  }

  // 14. Full Briefing / Fallback
  if (sections.length === 0) {
    sections.push(
      `Daily Care Summary for ${elder.name} (Age ${elder.age}):\n• Medications: ${takenMeds.length}/${medications.length} taken, ${missedMeds.length} missed, ${lowStock.length} low-stock refills, ${interactions.length} drug interaction alert(s).\n• Latest Vitals: ${latestVital ? `BP ${latestVital.systolic}/${latestVital.diastolic} mmHg, Sugar ${latestVital.bloodSugar} mg/dL, Weight ${latestVital.weight} kg` : 'No readings yet'}.\n• Caregiver Duties: ${pendingDuties.length} pending today.\n• Next Visit: ${upcomingAppts[0] ? `${upcomingAppts[0].title} (${upcomingAppts[0].date} at ${upcomingAppts[0].time})` : 'None scheduled'}.\n${dueVaccines.length ? `• Vaccine Due: ${dueVaccines.map((v) => v.name).join(', ')}.` : ''}\n\nTry asking specifically about a medicine (e.g., "Metformin"), BP/sugar, appointments, duties, diet, vaccines, insurance, or first aid (e.g., "CPR", "choking").`
    );
  }

  res.json({
    reply: sections.join('\n\n'),
    disclaimer: 'Care Pilot AI provides care-coordination insights from your family logs and is not a substitute for professional medical advice.',
    insights,
  });
});

module.exports = router;
