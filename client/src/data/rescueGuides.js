export const RESCUE_GUIDES = [
  {
    id: 'cpr',
    title: 'CPR (Cardiopulmonary Resuscitation)',
    urgency: 'Critical — Call 108 / 112 Immediately',
    summary: 'For unresponsive person who is not breathing normally.',
    steps: [
      'Check responsiveness: tap shoulders firmly and shout. Call 108 or 112 immediately and put phone on speaker.',
      'Lay the person flat on their back on a firm surface.',
      'Place the heel of one hand on the center of the chest (lower half of breastbone), place your other hand on top, and interlock fingers.',
      'Push hard and fast: 5–6 cm deep at 100–120 compressions per minute (allow full chest recoil).',
      'Continue uninterrupted chest compressions until emergency responders arrive or the person shows clear signs of breathing.',
    ],
  },
  {
    id: 'heart-attack',
    title: 'Heart Attack',
    urgency: 'Critical — Call 108 Immediately',
    summary: 'Chest pressure/pain, radiating arm/jaw pain, sweating, shortness of breath.',
    steps: [
      'Call Ambulance 108 immediately. Do NOT let the person walk or drive themselves.',
      'Help the person sit down calmly in a half-sitting position with knees bent and back supported.',
      'Loosen any tight clothing around the neck, chest, and waist.',
      'If the person is conscious, not allergic to aspirin, and doctor-approved, give 1 adult aspirin (300mg) to chew slowly.',
      'Monitor breathing continuously. If they become unresponsive and stop breathing, begin CPR.',
    ],
  },
  {
    id: 'stroke',
    title: 'Stroke (Remember F.A.S.T.)',
    urgency: 'Critical — Every Minute Counts',
    summary: 'Face drooping, Arm weakness, Speech slurring — Time to call 108.',
    steps: [
      'Check F.A.S.T.: Face drooping on one side? Arm drifting downward? Speech slurred or confused?',
      'Note the exact time symptoms started — doctors need this for clot-busting treatment.',
      'Call 108 immediately and request transfer to a stroke-ready hospital.',
      'Do NOT give food, water, or oral medications (risk of choking due to impaired swallowing).',
      'Lay the person on their side with head slightly elevated if drowsy or vomiting.',
    ],
  },
  {
    id: 'choking',
    title: 'Choking',
    urgency: 'Urgent — Act Immediately',
    summary: 'Unable to speak, cough forcefully, or breathe; clutching throat.',
    steps: [
      'Ask "Are you choking?" If they can cough forcefully, encourage them to keep coughing.',
      'If unable to breathe or cough: stand behind and slightly to the side, lean them forward, and give 5 firm back blows between the shoulder blades.',
      'If still blocked: wrap arms around their waist, make a fist just above the navel, grasp with other hand, and give 5 quick inward-and-upward abdominal thrusts (Heimlich maneuver).',
      'Alternate 5 back blows and 5 abdominal thrusts until the object clears.',
      'If the person becomes unconscious, lower them safely to the floor, call 108, and begin CPR.',
    ],
  },
  {
    id: 'allergy',
    title: 'Severe Allergic Reaction (Anaphylaxis)',
    urgency: 'Critical — Call 108',
    summary: 'Swelling of lips/throat, hives, wheezing, dizziness after medicine or food.',
    steps: [
      'Call 108 immediately and alert family members via SOS.',
      'Check if an epinephrine auto-injector (EpiPen) is prescribed; inject into outer mid-thigh if available.',
      'Help the person lie flat with legs elevated (unless breathing is easier sitting up).',
      'Remove the trigger if possible (stop medication/food exposure) and loosen tight clothing.',
      'Keep the list of known allergies (Penicillin, Sulfa drugs) ready for paramedics.',
    ],
  },
  {
    id: 'low-sugar',
    title: 'Low Blood Sugar (Hypoglycemia)',
    urgency: 'Urgent — Common in Diabetic Elders',
    summary: 'Shakiness, cold sweat, confusion, irritability, blood sugar < 70 mg/dL.',
    steps: [
      'Check blood sugar with glucometer if available (below 70 mg/dL confirms hypoglycemia).',
      'If the elder is awake and able to swallow safely, give 15g fast-acting sugar: 3 glucose tablets, half glass fruit juice, or 1 tablespoon honey/sugar in water.',
      'Wait 15 minutes and re-check blood sugar. Repeat 15g sugar if still below 70 mg/dL.',
      'Once stable, follow up with a light snack (crackers or toast) to prevent another drop.',
      'If unconscious or unable to swallow: do NOT give anything by mouth — place in recovery position and call 108 immediately.',
    ],
  },
  {
    id: 'seizure',
    title: 'Seizure',
    urgency: 'Stay Calm — Protect From Injury',
    summary: 'Uncontrolled shaking, staring spell, sudden collapse.',
    steps: [
      'Stay calm and time the seizure. Clear hard or sharp objects away from the person.',
      'Gently cushion their head with a folded towel or pillow and loosen tight neckwear.',
      'Do NOT restrain movements and NEVER put anything (spoons, fingers, water) into their mouth.',
      'Once shaking stops, gently roll them onto their side (recovery position) to keep airway clear.',
      'Call 108 if the seizure lasts more than 5 minutes, repeats, or if this is their first-ever seizure.',
    ],
  },
  {
    id: 'bleeding',
    title: 'Severe Bleeding',
    urgency: 'Urgent — Stop Blood Loss',
    summary: 'Deep cut, fall injury, or persistent bleeding (especially on blood thinners like Aspirin).',
    steps: [
      'Apply firm, continuous direct pressure on the wound using a clean cloth or sterile gauze.',
      'Keep pressing for at least 10 minutes without lifting the cloth to check.',
      'If blood soaks through, place another pad directly on top — do NOT remove the first layer.',
      'Elevate the injured limb above heart level if there is no suspected fracture.',
      'Call 108 if bleeding does not slow, spurts, or if the elder takes blood thinners (Ecosprin) and feels faint.',
    ],
  },
  {
    id: 'burns',
    title: 'Burns & Scalds',
    urgency: 'Immediate First Aid',
    summary: 'Hot water/oil kitchen burns, steam, or hot surface contact.',
    steps: [
      'Move away from the heat source and immediately cool the burn under cool (not ice-cold) running tap water for 15–20 minutes.',
      'Gently remove rings, watches, or tight clothing near the burn BEFORE swelling starts (do not peel stuck fabric).',
      'NEVER apply toothpaste, butter, oil, ice, or turmeric to a burn.',
      'Cover loosely with a clean non-stick sterile dressing or clean plastic wrap.',
      'Seek emergency medical care (108) for burns on the face, hands, feet, joints, or larger than the person’s palm.',
    ],
  },
];

const CACHE_KEY = 'caresync_r3_offline_rescue_guides';

export function getOfflineRescueGuides() {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (!cached) {
      localStorage.setItem(CACHE_KEY, JSON.stringify(RESCUE_GUIDES));
      return RESCUE_GUIDES;
    }
    return JSON.parse(cached);
  } catch (_e) {
    return RESCUE_GUIDES;
  }
}
