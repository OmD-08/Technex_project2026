const express = require('express');
const { store } = require('../config/db');
const { detectInteractions } = require('./medications');

const router = express.Router();

const CRITICAL_SCENARIOS = [
  {
    id: 'heart-attack',
    pattern: /(heart\s*attack|hart\s*attack|cardiac|chest\s*pain|chest\s*tight|left\s*arm\s*pain|jaw\s*pain)/i,
    title: 'CRITICAL: Suspected Heart Attack / Chest Pain',
    steps: [
      'Call Ambulance 108 or 112 IMMEDIATELY and trigger the red SOS button to alert all family members.',
      'Do NOT let the elder walk, climb stairs, or drive. Help them sit half-upright with back supported and knees bent.',
      'Loosen tight clothing around the neck, chest, and waist. Keep the room calm and well-ventilated.',
      'If the elder is fully conscious, not allergic to aspirin, and doctor-approved, give 1 adult aspirin (300mg) to chew slowly (skip if they just took a full dose or doctor advised against it).',
      'Monitor breathing and pulse continuously. If they become unresponsive and stop breathing normally, lay them flat and start CPR immediately.',
    ],
  },
  {
    id: 'cpr-unresponsive',
    pattern: /(cpr|not\s*breathing|stopped\s*breathing|no\s*pulse|unresponsive|unconscious|faint|collapsed|passed\s*out)/i,
    title: 'CRITICAL: Unresponsive / Fainting / CPR Protocol',
    steps: [
      'Tap shoulders firmly and shout their name. Call 108 / 112 immediately on speakerphone and press SOS.',
      'Check breathing for 5–10 seconds (look for normal chest rise).',
      'IF NOT BREATHING NORMALLY: Lay flat on a firm floor, place heel of hand on center of chest, interlock other hand on top, and push hard & fast (5–6 cm deep, 100–120 compressions/min) without stopping until help arrives.',
      'IF BREATHING NORMALLY (fainted): Lay them flat, elevate legs ~12 inches to restore blood flow, loosen tight clothes, and do NOT give water or food until fully alert.',
    ],
  },
  {
    id: 'stroke',
    pattern: /(stroke|paralysis|face\s*droop|slurred\s*speech|arm\s*weak|one\s*side\s*weak|f\.?a\.?s\.?t)/i,
    title: 'CRITICAL: Suspected Stroke (Act F.A.S.T.)',
    steps: [
      'Check F.A.S.T.: Face drooping on one side? Arm drifting down? Speech slurred or confused? Time to call 108 IMMEDIATELY.',
      'Write down the EXACT time symptoms first appeared — emergency doctors need this window for clot-busting treatment.',
      'Do NOT give food, water, tea, or oral tablets (swallowing muscles may be impaired and cause choking).',
      'Lay them on their side with head slightly elevated if drowsy or vomiting. Keep insurance card & medication list ready.',
    ],
  },
  {
    id: 'choking',
    pattern: /(chok|stuck\s*in\s*throat|cant\s*swallow|airway\s*block)/i,
    title: 'URGENT: Choking Emergency',
    steps: [
      'If they can cough forcefully, encourage them to keep coughing—do not slap their back yet.',
      'If unable to speak, cough, or breathe: stand behind and lean them forward, deliver 5 firm back blows between the shoulder blades.',
      'If still blocked: wrap arms around waist, place a fist just above the navel, grasp with other hand, and perform 5 quick inward-and-upward abdominal thrusts (Heimlich).',
      'Alternate 5 back blows and 5 abdominal thrusts until the object clears. If unconscious, lower to floor, call 108, and begin CPR.',
    ],
  },
  {
    id: 'breathing',
    pattern: /(breathless|shortness\s*of\s*breath|cant\s*breathe|can't\s*breathe|breathing\s*problem|asthma|low\s*oxygen|spo2|suffocat)/i,
    title: 'CRITICAL: Breathing Difficulty / Low Oxygen',
    steps: [
      'Help the elder sit upright leaning slightly forward (resting forearms on knees/table opens airways).',
      'Check SpO2 with a pulse oximeter if available. If SpO2 is below 92% or lips look bluish, call 108 IMMEDIATELY.',
      'Loosen tight clothes, open windows for fresh air, and guide slow pursed-lip breathing (inhale 2s, exhale 4s).',
      'Assist with their prescribed rescue inhaler or nebulizer if one is part of their plan.',
    ],
  },
  {
    id: 'low-sugar',
    pattern: /(low\s*sugar|hypoglyc|sugar\s*drop|sugar\s*low|cold\s*sweat|shaky|trembl)/i,
    title: 'URGENT: Low Blood Sugar (Hypoglycemia < 70 mg/dL)',
    steps: [
      'Check blood sugar with a glucometer right away if available.',
      'If awake and able to swallow safely: give 15g fast-acting sugar immediately (3 glucose tablets, half glass fruit juice, or 1 tbsp honey/sugar dissolved in water).',
      'Wait 15 minutes and re-check sugar. If still below 70 mg/dL, repeat another 15g fast sugar.',
      'Once above 70 mg/dL, follow up with a light snack (toast/crackers). If unconscious or unable to swallow, do NOT give anything by mouth—call 108 immediately.',
    ],
  },
  {
    id: 'high-sugar',
    pattern: /(high\s*sugar|hyperglyc|sugar\s*high|sugar\s*(2[5-9]\d|[3-9]\d\d))/i,
    title: 'URGENT: High Blood Sugar (Hyperglycemia)',
    steps: [
      'Verify reading with a clean finger-prick test. Check if a scheduled diabetes dose (like Metformin) was missed.',
      'Encourage sipping plain water to prevent dehydration (do NOT give sugary drinks or juice).',
      'Call the primary doctor if blood sugar stays above 250–300 mg/dL, or call 108 IMMEDIATELY if accompanied by vomiting, fruity breath, rapid breathing, or confusion.',
    ],
  },
  {
    id: 'high-bp',
    pattern: /(high\s*bp|bp\s*high|bp\s*is\s*(1[6-9]\d|2\d\d)|hypertensive\s*crisis|blood\s*pressure\s*spike)/i,
    title: 'URGENT: High Blood Pressure Spike',
    steps: [
      'Have the elder sit quietly with back supported and feet flat for 5 minutes, then re-check BP.',
      'Check if their blood pressure medicine (e.g., Amlodipine) was missed today—never double-dose without doctor approval.',
      'Call 108 IMMEDIATELY if BP is ≥180/120 mmHg OR accompanied by chest pain, severe headache, vision changes, numbness, or shortness of breath.',
    ],
  },
  {
    id: 'fall-injury',
    pattern: /(fell|fall|slipped|fracture|broken\s*bone|head\s*injury|hit\s*head)/i,
    title: 'URGENT: Elder Fall / Suspected Injury',
    steps: [
      'Stay calm and do NOT rush to pull them up—moving too fast can worsen a hip or spinal fracture.',
      'Check for consciousness, bleeding, severe hip/leg pain, or head impact (especially critical if taking blood thinners like Ecosprin/Aspirin).',
      'If there is head injury, severe pain, inability to move a limb, or confusion: keep them still, cover with a light blanket, and call 108.',
      'If unhurt: help them roll onto their side, rise slowly onto hands and knees, and use a sturdy chair to stand up safely.',
    ],
  },
  {
    id: 'allergy',
    pattern: /(anaphylaxis|allergic\s*reaction|severe\s*allergy|throat\s*swell|lip\s*swell|hives)/i,
    title: 'CRITICAL: Severe Allergic Reaction (Anaphylaxis)',
    steps: [
      'Call 108 IMMEDIATELY and trigger SOS to alert the family.',
      'Stop exposure to the suspected medicine or food immediately.',
      'If an epinephrine auto-injector (EpiPen) is prescribed, administer it into the outer mid-thigh.',
      'Lay the elder flat with legs elevated (or sitting up if breathing is easier) and share their known allergies with paramedics.',
    ],
  },
  {
    id: 'seizure',
    pattern: /(seizure|fits|convulsion|shaking\s*uncontrol)/i,
    title: 'URGENT: Seizure First Aid',
    steps: [
      'Stay calm and time the seizure. Clear hard or sharp furniture away from the elder.',
      'Cushion their head with a folded towel or pillow and loosen tight neckwear.',
      'Do NOT restrain their body and NEVER put spoons, fingers, or water in their mouth.',
      'Once shaking stops, gently roll them onto their side (recovery position). Call 108 if it lasts >5 minutes, repeats, or causes injury.',
    ],
  },
  {
    id: 'bleeding',
    pattern: /(bleed|deep\s*cut|wound|blood\s*loss)/i,
    title: 'URGENT: Severe Bleeding Control',
    steps: [
      'Apply firm, continuous direct pressure on the wound with a clean cloth or sterile gauze for at least 10 minutes.',
      'If blood soaks through, place another pad directly on top—do NOT lift the first cloth.',
      'Elevate the injured limb above heart level if there is no suspected fracture.',
      'Call 108 immediately if bleeding does not slow, spurts, or if the elder is on blood thinners (Ecosprin) and feels dizzy.',
    ],
  },
  {
    id: 'burns',
    pattern: /(burn|scald|hot\s*water|hot\s*oil)/i,
    title: 'URGENT: Burns & Scalds First Aid',
    steps: [
      'Move away from heat and cool the burn under cool (not ice-cold) running tap water for 15–20 minutes.',
      'Gently remove rings, bangles, or tight clothes near the burn BEFORE swelling starts (never peel stuck fabric).',
      'NEVER apply toothpaste, butter, oil, turmeric, or ice.',
      'Cover loosely with a clean non-stick sterile dressing and call 108 for burns on face, hands, feet, or larger than a palm.',
    ],
  },
  {
    id: 'fever-vomit',
    pattern: /(fever|vomit|diarrhea|dehydrat|dizz|vertigo|nausea)/i,
    title: 'Symptom Care Guidance (Fever / Dizziness / Vomiting)',
    steps: [
      'Help the elder rest safely (seated or lying down) to prevent falls.',
      'Offer small, frequent sips of water or ORS (avoid sugary drinks if diabetic).',
      'Check temperature, BP, and blood sugar and log them in Vitals.',
      'Contact the primary doctor if fever >101°F, vomiting persists >6 hours, or there is confusion, chest pain, or inability to keep fluids down.',
    ],
  },
];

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
                  text: `You are Care Pilot AI, a clear, practical elder-care assistant. Answer the caregiver's exact question directly and concisely using the live family care data below. For critical emergencies, give numbered immediate first-aid steps first and remind to call 108/112.\n\nLIVE CARE DATA:\n${contextSummary}\n\nQUESTION: ${question}`,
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

  const f = { familyId: req.familyId };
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
    store.find('elderProfile', f),
    store.find('medications', f),
    store.find('duties', f),
    store.find('vitals', f),
    store.find('appointments', f),
    store.find('vaccinations', f),
    store.find('dietExercise', f),
    store.find('documents', f),
    store.find('emergencyContacts', f),
    store.find('members', f),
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
        disclaimer: 'Care Pilot AI provides care-coordination guidance and is not a substitute for emergency medical services (108/112).',
        insights,
      });
    }
  }

  const q = question.toLowerCase();

  // PRIORITY 1: Critical Medical Emergencies & Symptom Triage (answer IMMEDIATELY and clearly!)
  const matchedCritical = CRITICAL_SCENARIOS.filter((s) => s.pattern.test(q));
  if (matchedCritical.length > 0) {
    const blocks = matchedCritical.map((s) => {
      const numbered = s.steps.map((st, idx) => `${idx + 1}. ${st}`).join('\n');
      return `${s.title}\n${numbered}`;
    });
    blocks.push(
      `Quick Emergency Details for ${elder.name}:\n• Ambulance: 108 | National Emergency: 112 | Helpline: 102\n• Primary Doctor: ${elder.primaryDoctor?.name || 'Doctor'} (${elder.primaryDoctor?.phone || 'N/A'}) — ${elder.primaryDoctor?.hospital || ''}\n• Blood Group: ${elder.bloodGroup || 'N/A'} | Known Allergies: ${(elder.allergies || []).join(', ') || 'None'}\n• Insurance: ${elder.insurance?.provider || 'N/A'} (${elder.insurance?.policyNumber || ''})`
    );
    return res.json({
      reply: blocks.join('\n\n'),
      disclaimer: 'In any life-threatening emergency, call 108 or 112 immediately.',
      insights,
    });
  }

  // Generic critical / emergency situation question
  if (/\b(critical|first\s*aid|rescue|medical\s*emergency|life\s*threat)\b/i.test(q)) {
    return res.json({
      reply: `Critical Emergency Action Plan for ${elder.name}:\n1. Call Ambulance 108 or 112 immediately and press the red SOS Alert button to notify all family members with GPS location.\n2. Keep ${elder.name} calm and safe (do not give food/water if drowsy, choking, or suspected stroke).\n3. Open the Emergency & Rescue tab for step-by-step offline guides (CPR, Heart Attack, Stroke, Choking, Allergy, Low Sugar, Seizure, Bleeding, Burns).\n4. Share key details with paramedics: Blood Group ${elder.bloodGroup}, Allergies (${(elder.allergies || []).join(', ') || 'None'}), Conditions (${(elder.conditions || []).join(', ')}), Primary Doctor ${elder.primaryDoctor?.name} (${elder.primaryDoctor?.phone}).\n\nTell me the exact emergency (e.g., "heart attack", "stroke", "choking", "fall", "low sugar", "high BP") for immediate step-by-step instructions.`,
      disclaimer: 'In any life-threatening emergency, call 108 or 112 immediately.',
      insights,
    });
  }

  // PRIORITY 2: Simple greeting / help
  if (/^(hi|hello|hey|namaste|good morning|good afternoon|good evening|hii+)\b[\s!?.]*$/i.test(q) || q.includes('what can you do') || q === 'help') {
    return res.json({
      reply: `Hello! I'm Care Pilot AI for ${elder.name}.\n\nAsk me anything specific, such as:\n• Emergencies: "What to do if heart attack occurs?", "Choking", "Stroke", "Fall", "Low sugar", "High BP"\n• Medications: "Tell me about Metformin", "Check drug interactions", "Missed meds"\n• Health: "Latest BP & sugar", "Allergies & blood group", "Diet plan"\n• Coordination: "Pending handovers", "Next doctor appointment", "Insurance details"`,
      disclaimer: 'Care Pilot AI provides care-coordination insights from your family logs and is not a substitute for professional medical advice.',
      insights,
    });
  }

  const sections = [];

  // Specific medication lookup by name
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

  // General Medications / Interactions / Refills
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

  // Patient Profile: Allergies, Blood Group, Conditions, Age, Address
  if (/\b(allerg|blood group|condition|disease|age|address|profile|about)\b/.test(q)) {
    sections.push(
      `Patient Profile — ${elder.name}:\n• Age: ${elder.age} | Blood Group: ${elder.bloodGroup}\n• Conditions: ${(elder.conditions || []).join(', ') || 'None'}\n• Allergies: ${(elder.allergies || []).join(', ') || 'None recorded'}\n• Home Address: ${elder.address || 'Not set'}`
    );
  }

  // Vitals / BP / Sugar / Weight / Heart Rate / SpO2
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

  // Appointments & Routines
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

  // Duties / Handovers / Caregivers / Escalations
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

  // Diet & Exercise
  if (/\b(diet|food|meal|meals|eat|breakfast|lunch|dinner|snack|exercise|walk|yoga|physio)\b/.test(q)) {
    const meals = dietExercise.filter((i) => i.kind === 'diet');
    const exercises = dietExercise.filter((i) => i.kind === 'exercise');
    sections.push(
      `Diet Plan (${meals.filter((m) => m.completed).length}/${meals.length} done):\n${meals.map((m) => `• ${m.time}: ${m.title} (${m.completed ? 'Done' : 'Pending'})`).join('\n')}\n\nExercise Plan (${exercises.filter((e) => e.completed).length}/${exercises.length} done):\n${exercises.map((e) => `• ${e.time}: ${e.title} — ${e.caloriesOrDuration} (${e.completed ? 'Done' : 'Pending'})`).join('\n')}`
    );
  }

  // Vaccinations
  if (/\b(vaccin|booster|shot|flu|shingles)\b/.test(q)) {
    const list = vaccinations
      .map((v) => `• ${v.name} — ${v.status.toUpperCase()} (Next due: ${v.nextDueDate || 'N/A'})`)
      .join('\n');
    sections.push(`Vaccination Records:\n${list}`);
  }

  // Emergency Contacts / Doctor / Hospital / Insurance
  if (/\b(emergency|sos|ambulance|hospital|insurance|policy|tpa|doctor|contact|phone|call)\b/.test(q)) {
    const contactList = contacts.slice(0, 4).map((c) => `• ${c.name} (${c.relation}): ${c.phone}`).join('\n');
    sections.push(
      `Doctor & Insurance Details:\n• Primary Doctor: ${elder.primaryDoctor?.name} (${elder.primaryDoctor?.phone}) — ${elder.primaryDoctor?.hospital}\n• Insurance: ${elder.insurance?.provider} | Policy: ${elder.insurance?.policyNumber} | TPA: ${elder.insurance?.tpaHelpline}\n• Emergency Numbers: Ambulance 108 • National Emergency 112 • Helpline 102\n\nKey Contacts:\n${contactList}`
    );
  }

  // Documents
  if (/\b(document|documents|report|reports|prescription|file|vault|pdf)\b/.test(q)) {
    const list = documents.map((d) => `• ${d.title} [${d.category}] — ${d.notes || d.originalName}`).join('\n');
    sections.push(`Stored Medical Documents (${documents.length}):\n${list || 'No documents uploaded yet.'}`);
  }

  // Privacy / Access
  if (/\b(privacy|permission|access|consent|role|roles)\b/.test(q)) {
    const list = members
      .map((m) => `• ${m.name} (${m.role}) — Vitals: ${m.permissions?.viewVitals ? 'Yes' : 'No'}, Edit Meds: ${m.permissions?.editMedications ? 'Yes' : 'No'}, Docs: ${m.permissions?.viewDocuments ? 'Yes' : 'No'}`)
      .join('\n');
    sections.push(`Family Privacy & Access Matrix:\n${list}`);
  }

  // Explicit daily briefing request
  if (sections.length === 0 && /\b(briefing|summary|overview|today|status)\b/.test(q)) {
    sections.push(
      `Daily Care Summary for ${elder.name} (Age ${elder.age}):\n• Medications: ${takenMeds.length}/${medications.length} taken, ${missedMeds.length} missed, ${lowStock.length} low-stock refills, ${interactions.length} drug interaction alert(s).\n• Latest Vitals: ${latestVital ? `BP ${latestVital.systolic}/${latestVital.diastolic} mmHg, Sugar ${latestVital.bloodSugar} mg/dL, Weight ${latestVital.weight} kg` : 'No readings yet'}.\n• Caregiver Duties: ${pendingDuties.length} pending today.\n• Next Visit: ${upcomingAppts[0] ? `${upcomingAppts[0].title} (${upcomingAppts[0].date} at ${upcomingAppts[0].time})` : 'None scheduled'}.\n${dueVaccines.length ? `• Vaccine Due: ${dueVaccines.map((v) => v.name).join(', ')}.` : ''}`
    );
  }

  // Helpful fallback (never dumps daily routine unprompted!)
  if (sections.length === 0) {
    sections.push(
      `I want to give you an exact answer rather than a generic summary. Could you tell me which topic you're asking about?\n\n• Critical Emergencies: heart attack, stroke, choking, fall, breathing trouble, low/high sugar, high BP, seizure, bleeding, burns, fainting/CPR\n• Patient Care: medications (e.g., Metformin), drug interactions, BP/sugar vitals, appointments, caregiver duties, diet/exercise, vaccinations, insurance, or documents.`
    );
  }

  res.json({
    reply: sections.join('\n\n'),
    disclaimer: 'Care Pilot AI provides care-coordination insights from your family logs and is not a substitute for professional medical advice.',
    insights,
  });
});

module.exports = router;
