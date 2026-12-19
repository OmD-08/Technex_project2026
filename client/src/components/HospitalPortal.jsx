import React, { useEffect, useMemo, useState } from 'react';
import {
  Pill, PhoneCall, ShieldAlert, Volume2, Square, Check, HeartPulse, Droplets,
  UserCheck, Clock, RefreshCw, Plus, Pencil, Info, ChevronDown, ChevronUp,
  Search, Stethoscope, BedDouble, CheckCircle2, ClipboardList, AlertTriangle
} from 'lucide-react';
import { speakText, stopSpeaking } from '../utils/speech';

const INITIAL_PATIENTS = [
  {
    id: 'p-101',
    bed: 'G-101',
    ward: 'Geriatric Wing A',
    name: 'Mrs. Savita Deshmukh',
    age: 72,
    bloodGroup: 'B+',
    diagnosis: 'Hypertension & Type 2 Diabetes',
    doctor: 'Dr. Arvind Kulkarni',
    doctorPhone: '+91 98220 44112',
    nurse: 'Nurse Anjali M.',
    backupNurse: 'Nurse Kavita D.',
    status: 'stable',
    fallRisk: 'Low',
    systolic: 128,
    diastolic: 80,
    sugar: 118,
    spo2: 98,
    hr: 72,
    weight: 62.5,
    allergies: 'Penicillin, Sulfa drugs',
    dischargeReady: true,
    lastChecked: '10 mins ago',
    duties: [
      { id: 'd-101-1', assignedTo: 'Nurse Anjali M.', backupCaregiver: 'Nurse Kavita D.', title: 'Morning Vitals & Fasting Glucose Check', deadline: '08:30 AM', status: 'completed', handoverNote: 'BP 128/80 and sugar 118 mg/dL. Cleared for discharge summary.' },
      { id: 'd-101-2', assignedTo: 'Nurse Anjali M.', backupCaregiver: 'Nurse Rohit S.', title: 'Sync Discharge Medicine Timetable to Family App', deadline: '04:00 PM', status: 'pending', handoverNote: 'Review Metformin & Amlodipine doses with son Om before discharge.' },
    ],
    medications: [
      { id: 'm-101-1', name: 'Metformin 500mg', dosage: '1 tablet', schedule: '08:00 AM', timeSlot: 'Morning', stockCount: 18, refillThreshold: 5, status: 'taken', activeIngredient: 'Metformin Hydrochloride 500mg', instructions: 'Take after breakfast with water.', prescribedBy: 'Dr. Arvind Kulkarni' },
      { id: 'm-101-2', name: 'Amlodipine 5mg', dosage: '1 tablet', schedule: '08:30 AM', timeSlot: 'Morning', stockCount: 4, refillThreshold: 5, status: 'taken', activeIngredient: 'Amlodipine Besylate 5mg', instructions: 'Blood pressure control; monitor if dizzy.', prescribedBy: 'Dr. Arvind Kulkarni' },
      { id: 'm-101-3', name: 'Ecosprin 75mg', dosage: '1 tablet', schedule: '02:00 PM', timeSlot: 'Afternoon', stockCount: 12, refillThreshold: 5, status: 'pending', activeIngredient: 'Aspirin 75mg (Antiplatelet)', instructions: 'Take after lunch; never on empty stomach.', prescribedBy: 'Dr. Arvind Kulkarni' },
    ],
    notes: [
      { id: 'n-101-1', author: 'Dr. Arvind Kulkarni', time: 'Today, 01:15 PM', text: 'Vitals stable across 48h. Cleared for home discharge today at 4:00 PM.' },
    ],
  },
  {
    id: 'p-102',
    bed: 'G-102',
    ward: 'Geriatric Wing A',
    name: 'Mr. Prabhakar Joshi',
    age: 79,
    bloodGroup: 'O+',
    diagnosis: 'Post-Hip Replacement & Atrial Fibrillation',
    doctor: 'Dr. Meera Nair',
    doctorPhone: '+91 98220 55221',
    nurse: 'Nurse Rohit S.',
    backupNurse: 'Nurse Anjali M.',
    status: 'critical',
    fallRisk: 'High',
    systolic: 154,
    diastolic: 94,
    sugar: 162,
    spo2: 94,
    hr: 96,
    weight: 71.0,
    allergies: 'Sulfa drugs',
    dischargeReady: false,
    lastChecked: '4 mins ago',
    duties: [
      { id: 'd-102-1', assignedTo: 'Nurse Rohit S.', backupCaregiver: 'Nurse Anjali M.', title: 'Recheck BP 30 mins after Amlodipine', deadline: '02:30 PM', status: 'pending', handoverNote: 'BP spiked to 154/94 post-physio. Notify Dr. Meera Nair if systolic > 150.' },
      { id: 'd-102-2', assignedTo: 'Nurse Anjali M.', backupCaregiver: 'Nurse Kavita D.', title: 'Bed-Side Fall Prevention & Assisted Turn', deadline: '04:00 PM', status: 'pending', handoverNote: 'High fall risk post-hip surgery; keep bed rails locked.' },
    ],
    medications: [
      { id: 'm-102-1', name: 'Amlodipine 5mg', dosage: '1 tablet', schedule: '08:30 AM', timeSlot: 'Morning', stockCount: 4, refillThreshold: 5, status: 'pending', activeIngredient: 'Amlodipine Besylate 5mg', instructions: 'Administer immediately and recheck BP in 30 mins.', prescribedBy: 'Dr. Meera Nair' },
      { id: 'm-102-2', name: 'Apixaban 2.5mg', dosage: '1 tablet', schedule: '09:00 AM', timeSlot: 'Morning', stockCount: 9, refillThreshold: 5, status: 'taken', activeIngredient: 'Apixaban 2.5mg (Anticoagulant)', instructions: 'Watch for bruising or bleeding.', prescribedBy: 'Dr. Meera Nair' },
      { id: 'm-102-3', name: 'Metoprolol 25mg', dosage: '1 tablet', schedule: '08:00 PM', timeSlot: 'Night', stockCount: 14, refillThreshold: 5, status: 'pending', activeIngredient: 'Metoprolol Succinate 25mg', instructions: 'Check heart rate before administering (hold if HR < 55).', prescribedBy: 'Dr. Meera Nair' },
    ],
    notes: [
      { id: 'n-102-1', author: 'Nurse Rohit S.', time: 'Today, 01:45 PM', text: 'BP rose to 154/94 after physiotherapy. Patient alert, no chest pain.' },
    ],
  },
  {
    id: 'p-103',
    bed: 'G-103',
    ward: 'Geriatric Wing A',
    name: 'Mrs. Kamalabai Patil',
    age: 76,
    bloodGroup: 'A+',
    diagnosis: 'COPD & Osteoarthritis',
    doctor: 'Dr. Arvind Kulkarni',
    doctorPhone: '+91 98220 44112',
    nurse: 'Nurse Anjali M.',
    backupNurse: 'Nurse Rohit S.',
    status: 'watch',
    fallRisk: 'Medium',
    systolic: 136,
    diastolic: 86,
    sugar: 132,
    spo2: 93,
    hr: 84,
    weight: 58.2,
    allergies: 'None known',
    dischargeReady: false,
    lastChecked: '18 mins ago',
    duties: [
      { id: 'd-103-1', assignedTo: 'Nurse Anjali M.', backupCaregiver: 'Nurse Rohit S.', title: 'Budecort Nebulization & SpO2 Monitoring', deadline: '03:00 PM', status: 'pending', handoverNote: 'Keep SpO2 above 92%. Elevate head of bed by 30 degrees.' },
    ],
    medications: [
      { id: 'm-103-1', name: 'Budecort Nebulizer', dosage: '0.5mg Respule', schedule: '10:00 AM', timeSlot: 'Morning', stockCount: 3, refillThreshold: 5, status: 'pending', activeIngredient: 'Budesonide 0.5mg Inhalation', instructions: 'Rinse mouth with water after nebulization.', prescribedBy: 'Dr. Arvind Kulkarni' },
      { id: 'm-103-2', name: 'Montelukast 10mg', dosage: '1 tablet', schedule: '09:00 PM', timeSlot: 'Night', stockCount: 16, refillThreshold: 5, status: 'pending', activeIngredient: 'Montelukast Sodium 10mg', instructions: 'Take at bedtime for airway control.', prescribedBy: 'Dr. Arvind Kulkarni' },
    ],
    notes: [
      { id: 'n-103-1', author: 'Dr. Arvind Kulkarni', time: 'Today, 11:30 AM', text: 'Mild wheezing on auscultation. Continue nebulization q8h and monitor SpO2.' },
    ],
  },
  {
    id: 'p-104',
    bed: 'G-104',
    ward: 'Geriatric Wing B',
    name: 'Mr. Vasant Rao',
    age: 81,
    bloodGroup: 'AB+',
    diagnosis: 'Mild Cognitive Impairment & CKD Stage 2',
    doctor: 'Dr. Sneha Gokhale',
    doctorPhone: '+91 98220 66334',
    nurse: 'Nurse Kavita D.',
    backupNurse: 'Nurse Anjali M.',
    status: 'stable',
    fallRisk: 'High',
    systolic: 124,
    diastolic: 78,
    sugar: 109,
    spo2: 97,
    hr: 70,
    weight: 66.4,
    allergies: 'NSAIDs / Ibuprofen',
    dischargeReady: false,
    lastChecked: '22 mins ago',
    duties: [
      { id: 'd-104-1', assignedTo: 'Nurse Kavita D.', backupCaregiver: 'Nurse Anjali M.', title: 'Renal Fluid Intake Chart & Orientation Check', deadline: '03:30 PM', status: 'pending', handoverNote: 'Avoid all NSAIDs (CKD + allergy). Ensure gentle hydration.' },
    ],
    medications: [
      { id: 'm-104-1', name: 'Donepezil 5mg', dosage: '1 tablet', schedule: '01:00 PM', timeSlot: 'Afternoon', stockCount: 14, refillThreshold: 5, status: 'pending', activeIngredient: 'Donepezil Hydrochloride 5mg', instructions: 'Take with food to avoid nausea.', prescribedBy: 'Dr. Sneha Gokhale' },
      { id: 'm-104-2', name: 'Telmisartan 40mg', dosage: '1 tablet', schedule: '08:00 AM', timeSlot: 'Morning', stockCount: 20, refillThreshold: 5, status: 'taken', activeIngredient: 'Telmisartan 40mg (ARB)', instructions: 'Renal-protective BP control.', prescribedBy: 'Dr. Sneha Gokhale' },
    ],
    notes: [
      { id: 'n-104-1', author: 'Dr. Sneha Gokhale', time: 'Today, 10:15 AM', text: 'Creatinine stable at 1.3 mg/dL. Strict NSAID avoidance in chart.' },
    ],
  },
  {
    id: 'p-105',
    bed: 'G-105',
    ward: 'Geriatric Wing B',
    name: 'Mrs. Sunanda Kulkarni',
    age: 69,
    bloodGroup: 'B+',
    diagnosis: 'Post-Cataract Recovery & Hypothyroidism',
    doctor: 'Dr. Meera Nair',
    doctorPhone: '+91 98220 55221',
    nurse: 'Nurse Kavita D.',
    backupNurse: 'Nurse Rohit S.',
    status: 'stable',
    fallRisk: 'Low',
    systolic: 120,
    diastolic: 76,
    sugar: 104,
    spo2: 99,
    hr: 68,
    weight: 60.0,
    allergies: 'None known',
    dischargeReady: true,
    lastChecked: '15 mins ago',
    duties: [
      { id: 'd-105-1', assignedTo: 'Nurse Kavita D.', backupCaregiver: 'Nurse Rohit S.', title: 'Post-Op Eye Drops & Protective Shield Check', deadline: '02:00 PM', status: 'completed', handoverNote: 'Right eye clear, no redness. Ready for evening discharge.' },
    ],
    medications: [
      { id: 'm-105-1', name: 'Thyronorm 50mcg', dosage: '1 tablet', schedule: '06:30 AM', timeSlot: 'Morning', stockCount: 25, refillThreshold: 5, status: 'taken', activeIngredient: 'Levothyroxine Sodium 50mcg', instructions: 'Take on empty stomach 45 mins before breakfast.', prescribedBy: 'Dr. Meera Nair' },
      { id: 'm-105-2', name: 'Moxifloxacin Eye Drops', dosage: '1 drop (Right Eye)', schedule: '02:00 PM', timeSlot: 'Afternoon', stockCount: 10, refillThreshold: 3, status: 'pending', activeIngredient: 'Moxifloxacin 0.5% Ophthalmic', instructions: 'Wash hands before instilling; do not rub eye.', prescribedBy: 'Dr. Meera Nair' },
    ],
    notes: [
      { id: 'n-105-1', author: 'Dr. Meera Nair', time: 'Today, 12:00 PM', text: 'Ophthalmology review clear. Follow-up in 7 days.' },
    ],
  },
  {
    id: 'p-106',
    bed: 'G-106',
    ward: 'Geriatric Wing B',
    name: 'Mr. Harishchandra Kale',
    age: 84,
    bloodGroup: 'O-',
    diagnosis: 'Congestive Heart Failure (Monitoring)',
    doctor: 'Dr. Sneha Gokhale',
    doctorPhone: '+91 98220 66334',
    nurse: 'Nurse Rohit S.',
    backupNurse: 'Nurse Kavita D.',
    status: 'watch',
    fallRisk: 'High',
    systolic: 144,
    diastolic: 88,
    sugar: 148,
    spo2: 95,
    hr: 88,
    weight: 74.2,
    allergies: 'Aspirin',
    dischargeReady: false,
    lastChecked: '7 mins ago',
    duties: [
      { id: 'd-106-1', assignedTo: 'Nurse Rohit S.', backupCaregiver: 'Nurse Kavita D.', title: 'Daily Weight & Ankle Edema Assessment', deadline: '03:00 PM', status: 'pending', handoverNote: 'Report weight gain > 1 kg in 24h to Dr. Sneha Gokhale.' },
    ],
    medications: [
      { id: 'm-106-1', name: 'Furosemide 40mg', dosage: '1 tablet', schedule: '01:30 PM', timeSlot: 'Afternoon', stockCount: 6, refillThreshold: 5, status: 'taken', activeIngredient: 'Furosemide 40mg (Loop Diuretic)', instructions: 'Monitor urine output and potassium levels.', prescribedBy: 'Dr. Sneha Gokhale' },
      { id: 'm-106-2', name: 'Ramipril 2.5mg', dosage: '1 tablet', schedule: '08:00 PM', timeSlot: 'Night', stockCount: 4, refillThreshold: 5, status: 'pending', activeIngredient: 'Ramipril 2.5mg (ACE Inhibitor)', instructions: 'Check BP before evening dose.', prescribedBy: 'Dr. Sneha Gokhale' },
    ],
    notes: [
      { id: 'n-106-1', author: 'Dr. Sneha Gokhale', time: 'Today, 01:00 PM', text: 'Responding well to diuretic therapy; keep low-sodium diet and fluid restriction.' },
    ],
  },
];

function getDaysRemaining(med) {
  const stock = Math.max(0, Number(med.stockCount) || 0);
  const sched = `${med.schedule || ''} ${med.timeSlot || ''}`.toLowerCase();
  const dosesPerDay = sched.includes('twice') || sched.includes('2x') ? 2 : 1;
  return Math.floor(stock / dosesPerDay);
}

export default function HospitalPortal({ notify }) {
  const [patients, setPatients] = useState(INITIAL_PATIENTS);
  const [selectedId, setSelectedId] = useState(INITIAL_PATIENTS[0].id);
  const [search, setSearch] = useState('');
  const [wardFilter, setWardFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('all');

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [expandedMedId, setExpandedMedId] = useState(null);
  const [showAddPatient, setShowAddPatient] = useState(false);
  const [showLogVital, setShowLogVital] = useState(false);
  const [showQuickAddMed, setShowQuickAddMed] = useState(false);
  const [showAddDuty, setShowAddDuty] = useState(false);
  const [newNoteText, setNewNoteText] = useState('');

  const [newPatient, setNewPatient] = useState({
    bed: 'G-107', ward: 'Geriatric Wing A', name: '', age: 74, bloodGroup: 'O+',
    diagnosis: '', doctor: 'Dr. Arvind Kulkarni', nurse: 'Nurse Anjali M.', status: 'stable',
    systolic: 126, diastolic: 80, sugar: 115, spo2: 98, hr: 74, weight: 64, allergies: 'None known',
  });
  const [vitalForm, setVitalForm] = useState({ systolic: '', diastolic: '', sugar: '', hr: '', spo2: '', weight: '' });
  const [newMed, setNewMed] = useState({ name: '', dosage: '1 tablet', schedule: '08:00 AM', timeSlot: 'Morning', stockCount: 15, activeIngredient: '', instructions: '' });
  const [newDuty, setNewDuty] = useState({ assignedTo: 'Nurse Anjali M.', backupCaregiver: 'Nurse Rohit S.', title: '', deadline: '05:00 PM', handoverNote: '' });

  useEffect(() => () => stopSpeaking(), []);

  const filteredPatients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients.filter((p) => {
      if (wardFilter !== 'All' && p.ward !== wardFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return `${p.name} ${p.bed} ${p.diagnosis} ${p.doctor} ${p.nurse}`.toLowerCase().includes(q);
    });
  }, [patients, search, wardFilter, statusFilter]);

  const patient = patients.find((p) => p.id === selectedId) || patients[0];
  const activeDuties = (patient.duties || []).filter((d) => d.status !== 'completed');
  const primaryDuty = activeDuties[0] || patient.duties?.[0] || null;
  const takenMedsCount = (patient.medications || []).filter((m) => m.status === 'taken').length;
  const bpHigh = patient.systolic >= 140 || patient.diastolic >= 90;
  const sugarHigh = patient.sugar >= 140;

  function updatePatient(id, updater) {
    setPatients((prev) => prev.map((p) => (p.id === id ? updater(p) : p)));
  }

  function toggleBriefing() {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      notify?.('Stopped patient briefing.');
      return;
    }
    const summary = `Patient briefing for ${patient.name}, Bed ${patient.bed}, ${patient.ward}. Diagnosis: ${patient.diagnosis}. Attending doctor: ${patient.doctor}. Assigned nurse: ${patient.nurse}. Blood pressure is ${patient.systolic} over ${patient.diastolic}, blood sugar is ${patient.sugar}, oxygen is ${patient.spo2} percent. ${takenMedsCount} of ${patient.medications.length} medicines administered today.`;
    const ok = speakText(summary, 'en', {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
    if (ok) {
      setIsSpeaking(true);
      notify?.(`Reading clinical briefing for ${patient.name}...`);
    }
  }

  function handleAdmitPatient(e) {
    e.preventDefault();
    if (!newPatient.name.trim()) return;
    const created = {
      id: `p-${Date.now()}`,
      ...newPatient,
      age: Number(newPatient.age) || 70,
      systolic: Number(newPatient.systolic) || 126,
      diastolic: Number(newPatient.diastolic) || 80,
      sugar: Number(newPatient.sugar) || 115,
      spo2: Number(newPatient.spo2) || 98,
      hr: Number(newPatient.hr) || 74,
      weight: Number(newPatient.weight) || 64,
      doctorPhone: '+91 98220 44112',
      backupNurse: 'Nurse Kavita D.',
      fallRisk: 'Medium',
      dischargeReady: false,
      lastChecked: 'Just now',
      duties: [
        { id: `d-${Date.now()}`, assignedTo: newPatient.nurse, backupCaregiver: 'Nurse Kavita D.', title: 'Initial Admission Vitals & Chart Review', deadline: 'Now', status: 'pending', handoverNote: `Admitted under ${newPatient.doctor}.` },
      ],
      medications: [],
      notes: [
        { id: `n-${Date.now()}`, author: newPatient.doctor, time: 'Just now', text: `Admitted to ${newPatient.bed} (${newPatient.ward}) — ${newPatient.diagnosis || 'General Geriatric Care'}.` },
      ],
    };
    setPatients((prev) => [created, ...prev]);
    setSelectedId(created.id);
    setShowAddPatient(false);
    setNewPatient({ ...newPatient, name: '', diagnosis: '', bed: `G-${107 + patients.length}` });
    notify?.(`Admitted ${created.name} to ${created.bed}`);
  }

  function handleLogVitals(e) {
    e.preventDefault();
    updatePatient(patient.id, (p) => {
      const nextSys = vitalForm.systolic ? Number(vitalForm.systolic) : p.systolic;
      const nextDia = vitalForm.diastolic ? Number(vitalForm.diastolic) : p.diastolic;
      const nextSugar = vitalForm.sugar ? Number(vitalForm.sugar) : p.sugar;
      const nextSpo2 = vitalForm.spo2 ? Number(vitalForm.spo2) : p.spo2;
      const nextStatus = nextSys >= 150 || nextSpo2 < 92 ? 'critical' : nextSys >= 138 || nextSugar >= 145 ? 'watch' : 'stable';
      return {
        ...p,
        systolic: nextSys,
        diastolic: nextDia,
        sugar: nextSugar,
        hr: vitalForm.hr ? Number(vitalForm.hr) : p.hr,
        spo2: nextSpo2,
        weight: vitalForm.weight ? Number(vitalForm.weight) : p.weight,
        status: nextStatus,
        lastChecked: 'Just now',
      };
    });
    setVitalForm({ systolic: '', diastolic: '', sugar: '', hr: '', spo2: '', weight: '' });
    setShowLogVital(false);
    notify?.(`Updated vitals for ${patient.name}`);
  }

  function toggleMedTaken(medId) {
    updatePatient(patient.id, (p) => ({
      ...p,
      medications: p.medications.map((m) => {
        if (m.id !== medId) return m;
        const nextStatus = m.status === 'taken' ? 'pending' : 'taken';
        const nextStock = nextStatus === 'taken' && m.stockCount > 0 ? m.stockCount - 1 : m.stockCount;
        return { ...m, status: nextStatus, stockCount: nextStock };
      }),
    }));
  }

  function restockMed(medId) {
    updatePatient(patient.id, (p) => ({
      ...p,
      medications: p.medications.map((m) => (m.id === medId ? { ...m, stockCount: Number(m.stockCount) + 15 } : m)),
    }));
    notify?.('Restocked +15 units');
  }

  function handleAddMed(e) {
    e.preventDefault();
    if (!newMed.name.trim()) return;
    updatePatient(patient.id, (p) => ({
      ...p,
      medications: [
        ...p.medications,
        {
          id: `m-${Date.now()}`,
          ...newMed,
          stockCount: Number(newMed.stockCount) || 15,
          refillThreshold: 5,
          status: 'pending',
          prescribedBy: p.doctor,
        },
      ],
    }));
    setNewMed({ name: '', dosage: '1 tablet', schedule: '08:00 AM', timeSlot: 'Morning', stockCount: 15, activeIngredient: '', instructions: '' });
    setShowQuickAddMed(false);
    notify?.(`Prescribed ${newMed.name} for ${patient.name}`);
  }

  function toggleDutyDone(dutyId) {
    updatePatient(patient.id, (p) => ({
      ...p,
      duties: p.duties.map((d) => (d.id === dutyId ? { ...d, status: d.status === 'completed' ? 'pending' : 'completed' } : d)),
    }));
  }

  function handleAddDuty(e) {
    e.preventDefault();
    if (!newDuty.title.trim()) return;
    updatePatient(patient.id, (p) => ({
      ...p,
      duties: [{ id: `d-${Date.now()}`, ...newDuty, status: 'pending' }, ...p.duties],
    }));
    setNewDuty({ ...newDuty, title: '', handoverNote: '' });
    setShowAddDuty(false);
    notify?.(`Assigned duty for ${patient.name}`);
  }

  function handleAddClinicalNote(e) {
    e.preventDefault();
    if (!newNoteText.trim()) return;
    updatePatient(patient.id, (p) => ({
      ...p,
      notes: [{ id: `n-${Date.now()}`, author: p.doctor, time: 'Just now', text: newNoteText.trim() }, ...p.notes],
    }));
    setNewNoteText('');
    notify?.(`Added clinical note to ${patient.name}'s chart`);
  }

  return (
    <div className="elder-dashboard">
      {/* 1. Same Clean Dark Hero as Household — Doctor Multi-Patient Edition */}
      <section className="fit-hero theme-dark elder-hero">
        <div className="fit-hero-inner" style={{ gap: '1.1rem' }}>
          <img src="/care-pilot-logo-light.png" alt="Care Pilot" className="hero-logo-img" />
          <p className="fit-hero-sub" style={{ maxWidth: '56ch', opacity: 0.92 }}>
            Hospital Doctor Portal — Select any admitted patient below to inspect and manage their duties, vitals, medicine timetable, and clinical notes.
          </p>
          <div className="row-actions" style={{ marginTop: '0.25rem', justifyContent: 'center' }}>
            <button
              type="button"
              className={`btn elder-btn ${isSpeaking ? 'btn-warning' : 'btn-secondary'}`}
              onClick={toggleBriefing}
              style={!isSpeaking ? { background: '#faf6ee', color: '#0e0e0f', borderColor: 'transparent' } : undefined}
            >
              {isSpeaking ? <Square size={17} fill="currentColor" /> : <Volume2 size={18} />}
              {isSpeaking ? 'Stop Patient Briefing' : `Speak Briefing (${patient.bed})`}
            </button>
            <button
              type="button"
              className="btn btn-danger elder-btn"
              onClick={() => notify?.(`Ward Code Alert sent for ${patient.name} (${patient.bed}, ${patient.ward})!`)}
            >
              <ShieldAlert size={18} /> Alert Ward Team ({patient.bed})
            </button>
          </div>
        </div>
      </section>

      {/* 2. DOCTOR'S ALL-PATIENT ACCESS BAR (Switch between each and every patient) */}
      <section className="elder-block">
        <div className="elder-block-header">
          <div>
            <div className="section-eyebrow">Doctor Patient Access • {patients.length} Admitted Patients</div>
            <h2 className="elder-block-title">
              <Stethoscope size={24} /> Select Any Patient
            </h2>
          </div>
          <div className="row-actions">
            <button type="button" className="btn btn-primary" onClick={() => setShowAddPatient((v) => !v)}>
              <Plus size={16} /> {showAddPatient ? 'Close Admission Form' : 'Admit New Patient'}
            </button>
          </div>
        </div>

        {/* Search & Filter Row */}
        <div className="card" style={{ padding: '1rem 1.2rem' }}>
          <div className="form-grid" style={{ alignItems: 'center' }}>
            <div style={{ position: 'relative' }}>
              <Search size={16} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', opacity: 0.6 }} />
              <input
                className="input"
                style={{ paddingLeft: '2.4rem' }}
                placeholder="Search by patient name, bed, diagnosis, doctor..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select className="select" value={wardFilter} onChange={(e) => setWardFilter(e.target.value)}>
              <option value="All">All Wards</option>
              <option value="Geriatric Wing A">Geriatric Wing A</option>
              <option value="Geriatric Wing B">Geriatric Wing B</option>
            </select>
            <div className="row-actions">
              {['all', 'critical', 'watch', 'stable'].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`btn btn-sm ${statusFilter === st ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setStatusFilter(st)}
                >
                  {st.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Admit New Patient Inline Form */}
        {showAddPatient && (
          <form className="card" onSubmit={handleAdmitPatient} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <strong style={{ fontSize: '1.08rem' }}>Admit New Patient to Ward</strong>
            <div className="form-grid">
              <div className="field"><label>Patient Name</label><input className="input" placeholder="e.g. Mr. Ramesh Deshpande" value={newPatient.name} onChange={(e) => setNewPatient({ ...newPatient, name: e.target.value })} required /></div>
              <div className="field"><label>Bed No.</label><input className="input" value={newPatient.bed} onChange={(e) => setNewPatient({ ...newPatient, bed: e.target.value })} required /></div>
              <div className="field"><label>Ward</label><select className="select" value={newPatient.ward} onChange={(e) => setNewPatient({ ...newPatient, ward: e.target.value })}><option>Geriatric Wing A</option><option>Geriatric Wing B</option></select></div>
              <div className="field"><label>Age</label><input className="input" type="number" value={newPatient.age} onChange={(e) => setNewPatient({ ...newPatient, age: e.target.value })} /></div>
              <div className="field"><label>Diagnosis</label><input className="input" placeholder="Primary condition" value={newPatient.diagnosis} onChange={(e) => setNewPatient({ ...newPatient, diagnosis: e.target.value })} required /></div>
              <div className="field"><label>Attending Doctor</label><input className="input" value={newPatient.doctor} onChange={(e) => setNewPatient({ ...newPatient, doctor: e.target.value })} /></div>
              <div className="field"><label>Assigned Nurse</label><input className="input" value={newPatient.nurse} onChange={(e) => setNewPatient({ ...newPatient, nurse: e.target.value })} /></div>
              <div className="field"><label>Allergies</label><input className="input" value={newPatient.allergies} onChange={(e) => setNewPatient({ ...newPatient, allergies: e.target.value })} /></div>
            </div>
            <div className="row-actions">
              <button type="submit" className="btn btn-primary"><Plus size={15} /> Admit Patient</button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowAddPatient(false)}>Cancel</button>
            </div>
          </form>
        )}

        {/* Clickable Grid of ALL Patients */}
        <div className="patient-selector-grid">
          {filteredPatients.map((p) => {
            const isSelected = p.id === patient.id;
            return (
              <button
                key={p.id}
                type="button"
                className={`patient-chip-card ${isSelected ? 'selected' : ''}`}
                onClick={() => {
                  setSelectedId(p.id);
                  setExpandedMedId(null);
                  setShowLogVital(false);
                  setShowQuickAddMed(false);
                  notify?.(`Opened chart for ${p.name} (${p.bed})`);
                }}
              >
                <div className="patient-chip-top">
                  <span className="badge badge-neutral"><BedDouble size={13} /> {p.bed}</span>
                  <span className={`badge ${p.status === 'critical' ? 'badge-danger' : p.status === 'watch' ? 'badge-warning' : 'badge-success'}`}>
                    {p.status}
                  </span>
                </div>
                <strong className="patient-chip-name">{p.name}</strong>
                <div className="patient-chip-sub">Age {p.age} • {p.diagnosis}</div>
                <div className="patient-chip-vitals">
                  <span>BP <strong>{p.systolic}/{p.diastolic}</strong></span>
                  <span>Sugar <strong>{p.sugar}</strong></span>
                  <span>SpO2 <strong>{p.spo2}%</strong></span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Patient Summary Strip */}
        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', borderLeft: '4px solid var(--swatch-brand)' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '1.25rem' }}>{patient.name}</strong>
              <span className="badge badge-info">{patient.bed} • {patient.ward}</span>
              <span className="badge badge-neutral">Age {patient.age} • Blood {patient.bloodGroup}</span>
              <span className={`badge ${patient.fallRisk === 'High' ? 'badge-danger' : 'badge-warning'}`}>Fall Risk: {patient.fallRisk}</span>
            </div>
            <div style={{ fontSize: '0.92rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>
              <strong>Diagnosis:</strong> {patient.diagnosis} • <strong>Allergies:</strong> {patient.allergies} • <strong>Doctor:</strong> {patient.doctor}
            </div>
          </div>
          <button
            type="button"
            className={`btn btn-sm ${patient.dischargeReady ? 'btn-success' : 'btn-secondary'}`}
            onClick={() => {
              updatePatient(patient.id, (p) => ({ ...p, dischargeReady: !p.dischargeReady }));
              notify?.(patient.dischargeReady ? `Marked ${patient.name} as Inpatient` : `Cleared ${patient.name} for Discharge`);
            }}
          >
            <CheckCircle2 size={15} /> {patient.dischargeReady ? 'Discharge Ready' : 'Mark Discharge Ready'}
          </button>
        </div>
      </section>

      {/* 3. BLOCK 1 (Same as Household): Nurse / Staff Allotted for Duty */}
      <section className="elder-block">
        <div className="elder-block-header">
          <div>
            <div className="section-eyebrow">Ward Staff Assignment for {patient.bed}</div>
            <h2 className="elder-block-title">
              <UserCheck size={24} /> Staff Allotted for Duty
            </h2>
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => setShowAddDuty((v) => !v)}>
            <Plus size={15} /> {showAddDuty ? 'Close Form' : 'Assign Ward Duty'}
          </button>
        </div>

        {showAddDuty && (
          <form className="card" onSubmit={handleAddDuty} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div className="form-grid">
              <div className="field"><label>Duty Title</label><input className="input" placeholder="e.g. Recheck BP & SpO2" value={newDuty.title} onChange={(e) => setNewDuty({ ...newDuty, title: e.target.value })} required /></div>
              <div className="field"><label>Assigned Nurse</label><input className="input" value={newDuty.assignedTo} onChange={(e) => setNewDuty({ ...newDuty, assignedTo: e.target.value })} required /></div>
              <div className="field"><label>Backup Staff</label><input className="input" value={newDuty.backupCaregiver} onChange={(e) => setNewDuty({ ...newDuty, backupCaregiver: e.target.value })} /></div>
              <div className="field"><label>Time / Deadline</label><input className="input" value={newDuty.deadline} onChange={(e) => setNewDuty({ ...newDuty, deadline: e.target.value })} /></div>
            </div>
            <div className="field"><label>Clinical Handover Note</label><input className="input" placeholder="Instructions for nursing staff..." value={newDuty.handoverNote} onChange={(e) => setNewDuty({ ...newDuty, handoverNote: e.target.value })} /></div>
            <div className="row-actions">
              <button type="submit" className="btn btn-primary"><Plus size={15} /> Save Duty</button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowAddDuty(false)}>Cancel</button>
            </div>
          </form>
        )}

        {primaryDuty ? (
          <div className="duty-spotlight">
            <div className="duty-spotlight-main">
              <div className="duty-avatar-circle" aria-hidden="true">
                {(primaryDuty.assignedTo || 'N').replace(/^Nurse\s+/i, '').slice(0, 1).toUpperCase()}
              </div>
              <div>
                <div className="duty-spotlight-label">Currently Allotted Nurse for {patient.name}</div>
                <div className="duty-spotlight-name">{primaryDuty.assignedTo}</div>
                <div className="duty-spotlight-task">
                  <strong>Duty:</strong> {primaryDuty.title}
                </div>
                {primaryDuty.handoverNote && (
                  <div className="duty-spotlight-note">Note: {primaryDuty.handoverNote}</div>
                )}
              </div>
            </div>

            <div className="duty-spotlight-meta">
              <div className="duty-meta-pill"><Clock size={16} /><span><strong>Time:</strong> {primaryDuty.deadline}</span></div>
              <div className="duty-meta-pill"><UserCheck size={16} /><span><strong>Backup:</strong> {primaryDuty.backupCaregiver}</span></div>
              <button
                type="button"
                className={`btn btn-sm ${primaryDuty.status === 'completed' ? 'btn-success' : 'btn-primary'}`}
                onClick={() => toggleDutyDone(primaryDuty.id)}
              >
                <Check size={15} /> {primaryDuty.status === 'completed' ? 'Completed' : 'Mark Done'}
              </button>
            </div>
          </div>
        ) : (
          <div className="card">No nursing duties assigned for {patient.name} yet.</div>
        )}

        {patient.duties.length > 1 && (
          <div className="duty-list-grid">
            {patient.duties.map((d) => (
              <div key={d.id} className="duty-mini-card" onClick={() => toggleDutyDone(d.id)} title="Click to toggle completion">
                <div className="duty-mini-top">
                  <strong className="duty-mini-person">{d.assignedTo}</strong>
                  <span className={`badge ${d.status === 'completed' ? 'badge-success' : 'badge-info'}`}>
                    {d.status === 'completed' ? 'Done' : d.status}
                  </span>
                </div>
                <div className="duty-mini-title">{d.title}</div>
                <div className="duty-mini-sub">By {d.deadline} • Backup: {d.backupCaregiver}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4. BLOCK 2 (Same as Household): Big Blood Pressure & Glucose Meter */}
      <section className="elder-block">
        <div className="elder-block-header">
          <div>
            <div className="section-eyebrow">Live Ward Vitals for {patient.name}</div>
            <h2 className="elder-block-title">
              <HeartPulse size={24} /> Blood Pressure & Glucose Meter
            </h2>
          </div>
          <div className="row-actions">
            <a href={`tel:${patient.doctorPhone}`} className="btn btn-secondary">
              <PhoneCall size={16} /> Call {patient.doctor}
            </a>
            <button type="button" className="btn btn-primary" onClick={() => setShowLogVital((v) => !v)}>
              <Plus size={16} /> {showLogVital ? 'Close Form' : 'Log New Reading'}
            </button>
          </div>
        </div>

        {showLogVital && (
          <form className="card" onSubmit={handleLogVitals} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <strong style={{ fontSize: '1.05rem' }}>Record New Vitals for {patient.name} ({patient.bed})</strong>
            <div className="form-grid">
              <div className="field"><label>Systolic BP</label><input className="input" type="number" placeholder={String(patient.systolic)} value={vitalForm.systolic} onChange={(e) => setVitalForm({ ...vitalForm, systolic: e.target.value })} /></div>
              <div className="field"><label>Diastolic BP</label><input className="input" type="number" placeholder={String(patient.diastolic)} value={vitalForm.diastolic} onChange={(e) => setVitalForm({ ...vitalForm, diastolic: e.target.value })} /></div>
              <div className="field"><label>Blood Sugar (mg/dL)</label><input className="input" type="number" placeholder={String(patient.sugar)} value={vitalForm.sugar} onChange={(e) => setVitalForm({ ...vitalForm, sugar: e.target.value })} /></div>
              <div className="field"><label>Heart Rate (bpm)</label><input className="input" type="number" placeholder={String(patient.hr)} value={vitalForm.hr} onChange={(e) => setVitalForm({ ...vitalForm, hr: e.target.value })} /></div>
              <div className="field"><label>SpO2 (%)</label><input className="input" type="number" placeholder={String(patient.spo2)} value={vitalForm.spo2} onChange={(e) => setVitalForm({ ...vitalForm, spo2: e.target.value })} /></div>
              <div className="field"><label>Weight (kg)</label><input className="input" type="number" step="0.1" placeholder={String(patient.weight)} value={vitalForm.weight} onChange={(e) => setVitalForm({ ...vitalForm, weight: e.target.value })} /></div>
            </div>
            <div className="row-actions">
              <button type="submit" className="btn btn-primary">Update Patient Vitals</button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowLogVital(false)}>Cancel</button>
            </div>
          </form>
        )}

        <div className="meter-grid">
          <div className="meter-card meter-bp" onClick={() => setShowLogVital(true)}>
            <div className="meter-card-top">
              <div className="meter-icon bp-icon"><HeartPulse size={26} /></div>
              <span className={`badge ${bpHigh ? 'badge-danger' : 'badge-success'}`}>
                {bpHigh ? 'Elevated — Review' : 'Normal Range'}
              </span>
            </div>
            <div className="meter-label">Blood Pressure (BP)</div>
            <div className="meter-reading">
              {patient.systolic} / {patient.diastolic}
              <span className="meter-unit">mmHg</span>
            </div>
            <div className="meter-footer">
              <span>Heart Rate: <strong>{patient.hr} bpm</strong></span>
              <span>Checked: {patient.lastChecked}</span>
            </div>
          </div>

          <div className="meter-card meter-glucose" onClick={() => setShowLogVital(true)}>
            <div className="meter-card-top">
              <div className="meter-icon glucose-icon"><Droplets size={26} /></div>
              <span className={`badge ${sugarHigh ? 'badge-warning' : 'badge-success'}`}>
                {sugarHigh ? 'Slightly High' : 'Within Target'}
              </span>
            </div>
            <div className="meter-label">Glucose Meter (Blood Sugar)</div>
            <div className="meter-reading">
              {patient.sugar}
              <span className="meter-unit">mg/dL</span>
            </div>
            <div className="meter-footer">
              <span>SpO2: <strong>{patient.spo2}%</strong> • Weight: <strong>{patient.weight} kg</strong></span>
              <span>Checked: {patient.lastChecked}</span>
            </div>
          </div>
        </div>
      </section>

      {/* 5. BLOCK 3 (Same as Household): Medicine Timetable with Tick, Content & Restock */}
      <section className="elder-block">
        <div className="elder-block-header">
          <div>
            <div className="section-eyebrow">Ward MAR Schedule for {patient.name}</div>
            <h2 className="elder-block-title">
              <Pill size={24} /> Medicine Timetable & Stock
            </h2>
            <p className="elder-block-sub">
              Tap the tick box when administered. ({takenMedsCount} of {patient.medications.length} administered today)
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => setShowQuickAddMed((v) => !v)}>
            <Pencil size={15} /> {showQuickAddMed ? 'Close Prescription Form' : 'Prescribe / Change Timetable'}
          </button>
        </div>

        {showQuickAddMed && (
          <form className="card" onSubmit={handleAddMed} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <strong style={{ fontSize: '1.08rem' }}>Prescribe Medicine for {patient.name} ({patient.bed})</strong>
            <div className="form-grid">
              <div className="field"><label>Medicine Name</label><input className="input" placeholder="e.g. Telma 40" value={newMed.name} onChange={(e) => setNewMed({ ...newMed, name: e.target.value })} required /></div>
              <div className="field"><label>Dosage</label><input className="input" value={newMed.dosage} onChange={(e) => setNewMed({ ...newMed, dosage: e.target.value })} required /></div>
              <div className="field"><label>Time / Schedule</label><input className="input" value={newMed.schedule} onChange={(e) => setNewMed({ ...newMed, schedule: e.target.value })} required /></div>
              <div className="field"><label>Slot</label><select className="select" value={newMed.timeSlot} onChange={(e) => setNewMed({ ...newMed, timeSlot: e.target.value })}><option>Morning</option><option>Afternoon</option><option>Evening</option><option>Night</option></select></div>
              <div className="field"><label>Ward Stock</label><input className="input" type="number" min="0" value={newMed.stockCount} onChange={(e) => setNewMed({ ...newMed, stockCount: e.target.value })} /></div>
              <div className="field"><label>Active Content</label><input className="input" placeholder="Composition" value={newMed.activeIngredient} onChange={(e) => setNewMed({ ...newMed, activeIngredient: e.target.value })} /></div>
            </div>
            <div className="field"><label>Doctor Instructions</label><input className="input" placeholder="Administration notes..." value={newMed.instructions} onChange={(e) => setNewMed({ ...newMed, instructions: e.target.value })} /></div>
            <div className="row-actions">
              <button type="submit" className="btn btn-primary"><Plus size={15} /> Add to Patient MAR</button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowQuickAddMed(false)}>Cancel</button>
            </div>
          </form>
        )}

        <div className="med-timetable">
          {patient.medications.length === 0 ? (
            <div className="card">No medicines prescribed for {patient.name} yet.</div>
          ) : (
            patient.medications.map((med) => {
              const isTaken = med.status === 'taken';
              const daysLeft = getDaysRemaining(med);
              const isLow = Number(med.stockCount) <= Number(med.refillThreshold || 5) || daysLeft <= 5;
              const isExpanded = expandedMedId === med.id;

              return (
                <div key={med.id} className={`med-row-wrap ${isTaken ? 'is-taken' : ''} ${isLow ? 'is-low' : ''}`}>
                  <div className="med-row-main">
                    <button
                      type="button"
                      className={`med-tick-btn ${isTaken ? 'checked' : ''}`}
                      onClick={() => toggleMedTaken(med.id)}
                      aria-label={isTaken ? `Unmark ${med.name}` : `Mark ${med.name} administered`}
                    >
                      {isTaken && <Check size={24} strokeWidth={3} />}
                    </button>

                    <div className="med-info">
                      <div className="med-time-tag">
                        <Clock size={14} /> {med.timeSlot} • {med.schedule}
                      </div>
                      <div className="med-name-line">
                        <strong className="med-name">{med.name}</strong>
                        <span className="med-dosage">{med.dosage}</span>
                        <span className={`badge ${isTaken ? 'badge-success' : 'badge-warning'}`}>
                          {isTaken ? 'Administered' : 'Due'}
                        </span>
                      </div>
                      {med.instructions && <div className="med-instructions">{med.instructions}</div>}
                    </div>

                    <div className="med-right-blocks">
                      <button
                        type="button"
                        className={`med-content-btn ${isExpanded ? 'active' : ''}`}
                        onClick={() => setExpandedMedId(isExpanded ? null : med.id)}
                      >
                        <Info size={16} />
                        <span>Content</span>
                        {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                      </button>

                      <div className="med-stock-box">
                        <div className={`stock-days-badge ${isLow ? 'low' : 'ok'}`}>
                          <strong>{daysLeft} {daysLeft === 1 ? 'day' : 'days'} left to restock</strong>
                          <span>Stock: {med.stockCount} units remaining</span>
                        </div>
                        {isLow && (
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => restockMed(med.id)}>
                            <RefreshCw size={14} /> +15 Restock
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="med-content-drawer">
                      <div className="med-content-item"><small>Active Content / Composition</small><strong>{med.activeIngredient || med.name}</strong></div>
                      <div className="med-content-item"><small>Dosage & Schedule</small><strong>{med.dosage} • {med.timeSlot} ({med.schedule})</strong></div>
                      <div className="med-content-item"><small>Clinical Instructions</small><strong>{med.instructions || 'Administer as ordered.'}</strong></div>
                      <div className="med-content-item"><small>Prescribed By</small><strong>{med.prescribedBy || patient.doctor}</strong></div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* 6. BLOCK 4: Doctor Clinical Notes & SBAR Handover */}
      <section className="elder-block">
        <div className="elder-block-header">
          <div>
            <div className="section-eyebrow">Clinical Chart • {patient.bed}</div>
            <h2 className="elder-block-title">
              <ClipboardList size={24} /> Doctor Notes & SBAR Handover
            </h2>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <form onSubmit={handleAddClinicalNote} style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <input
              className="input"
              style={{ flex: 1, minWidth: '240px' }}
              placeholder={`Add doctor round note or SBAR handover for ${patient.name}...`}
              value={newNoteText}
              onChange={(e) => setNewNoteText(e.target.value)}
            />
            <button type="submit" className="btn btn-primary"><Plus size={15} /> Add Note</button>
          </form>

          <div className="item-list">
            {(patient.notes || []).map((n) => (
              <div key={n.id} className="list-row">
                <div>
                  <strong>{n.author}</strong> <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>• {n.time}</span>
                  <div style={{ marginTop: '0.25rem' }}>{n.text}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
