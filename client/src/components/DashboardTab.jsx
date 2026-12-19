import React, { useEffect, useState } from 'react';
import {
  Pill, CalendarClock, PhoneCall, Activity, ShieldAlert, FolderLock,
  FileBarChart2, Lock, Volume2, Square, Check, HeartPulse, Droplets,
  UserCheck, Clock, RefreshCw, Plus, Pencil, Info, ChevronDown, ChevronUp,
  CalendarPlus, AlarmClock
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { speakText, stopSpeaking } from '../utils/speech';

function getDaysRemaining(med) {
  const stock = Math.max(0, Number(med.stockCount) || 0);
  const sched = `${med.schedule || ''} ${med.timeSlot || ''}`.toLowerCase();
  const dosesPerDay = sched.includes('twice') || sched.includes('2x') || sched.includes('morning & night') || sched.includes('morning & evening') ? 2 : 1;
  return Math.floor(stock / dosesPerDay);
}

export default function DashboardTab({ dashboard, t, lang, onNavigate, onOpenSOS, onDataChanged, notify }) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [busyMedId, setBusyMedId] = useState(null);
  const [expandedMedId, setExpandedMedId] = useState(null);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [showDoctorEdit, setShowDoctorEdit] = useState(false);
  const [savingDoctor, setSavingDoctor] = useState(false);
  const [doctorForm, setDoctorForm] = useState({ name: '', phone: '', hospital: '' });
  const [showQuickVital, setShowQuickVital] = useState(false);
  const [savingVital, setSavingVital] = useState(false);
  const [quickVital, setQuickVital] = useState({ systolic: '', diastolic: '', bloodSugar: '', weight: '', heartRate: '', spo2: '' });
  const [newMed, setNewMed] = useState({
    name: '',
    dosage: '',
    schedule: '08:00 AM',
    timeSlot: 'Morning',
    stockCount: 15,
    activeIngredient: '',
    instructions: '',
  });

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  if (!dashboard) {
    return (
      <div className="card" style={{ padding: '2.5rem', textAlign: 'center', fontSize: '1.1rem' }}>
        Loading your daily care dashboard...
      </div>
    );
  }

  const { elder, counters, latestVital, medications = [], duties = [], recentActivity = [] } = dashboard;

  // Pick the primary active/pending duty to highlight who is on duty right now
  const activeDuties = duties.filter((d) => d.status !== 'completed');
  const primaryDuty = activeDuties[0] || duties[0] || null;

  const bpHigh = latestVital && (latestVital.systolic >= 140 || latestVital.diastolic >= 90);
  const sugarHigh = latestVital && latestVital.bloodSugar >= 140;

  function toggleBriefing() {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      notify('Stopped daily care briefing.');
      return;
    }
    const onDutyText = primaryDuty
      ? `${primaryDuty.assignedTo} is on duty for ${primaryDuty.title}.`
      : 'All family duties are up to date.';
    const summary = `Hello ${elder?.name || ''}. ${onDutyText} ${counters.takenMeds} of ${counters.totalMeds} medicines are taken today. Latest blood pressure is ${latestVital?.systolic || 128} over ${latestVital?.diastolic || 80}, and blood sugar is ${latestVital?.bloodSugar || 118}.`;
    const ok = speakText(summary, lang, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
    if (ok) {
      setIsSpeaking(true);
      notify('Reading daily care briefing aloud...');
    } else {
      notify('Voice synthesis is not supported in this browser.');
    }
  }

  async function toggleMedicineTaken(med) {
    if (busyMedId) return;
    const nextStatus = med.status === 'taken' ? 'pending' : 'taken';
    setBusyMedId(med._id);
    try {
      await apiRequest(`/api/medications/${med._id}/status`, {
        method: 'PATCH',
        body: { status: nextStatus },
      });
      notify(nextStatus === 'taken' ? `Marked ${med.name} as taken` : `Marked ${med.name} as pending`);
      if (onDataChanged) await onDataChanged();
    } catch (err) {
      notify(err.message);
    } finally {
      setBusyMedId(null);
    }
  }

  async function quickRestock(med) {
    if (busyMedId) return;
    setBusyMedId(med._id);
    try {
      await apiRequest(`/api/medications/${med._id}/refill`, {
        method: 'PATCH',
        body: { units: 15 },
      });
      notify(`Restocked ${med.name} (+15 tablets)`);
      if (onDataChanged) await onDataChanged();
    } catch (err) {
      notify(err.message);
    } finally {
      setBusyMedId(null);
    }
  }

  async function handleQuickAddMed(e) {
    e.preventDefault();
    if (!newMed.name.trim() || !newMed.dosage.trim()) return;
    setBusyMedId('new');
    try {
      await apiRequest('/api/medications', {
        method: 'POST',
        body: {
          ...newMed,
          stockCount: Number(newMed.stockCount) || 15,
        },
      });
      notify(`Added ${newMed.name} to timetable`);
      setNewMed({
        name: '',
        dosage: '',
        schedule: '08:00 AM',
        timeSlot: 'Morning',
        stockCount: 15,
        activeIngredient: '',
        instructions: '',
      });
      setShowQuickAdd(false);
      if (onDataChanged) await onDataChanged();
    } catch (err) {
      notify(err.message);
    } finally {
      setBusyMedId(null);
    }
  }

  async function handleSaveDoctor(e) {
    e.preventDefault();
    if (!doctorForm.name.trim() || !doctorForm.phone.trim()) return;
    setSavingDoctor(true);
    try {
      await apiRequest('/api/dashboard/elder', {
        method: 'PUT',
        body: {
          primaryDoctor: {
            ...(elder?.primaryDoctor || {}),
            name: doctorForm.name.trim(),
            phone: doctorForm.phone.trim(),
            hospital: doctorForm.hospital.trim() || elder?.primaryDoctor?.hospital || '',
          },
        },
      });
      setShowDoctorEdit(false);
      if (onDataChanged) await onDataChanged();
      notify?.(`Saved family doctor: ${doctorForm.name.trim()}`);
    } catch (err) {
      notify?.(err.message);
    } finally {
      setSavingDoctor(false);
    }
  }

  function openDoctorEditor() {
    setDoctorForm({
      name: elder?.primaryDoctor?.name || '',
      phone: elder?.primaryDoctor?.phone || '',
      hospital: elder?.primaryDoctor?.hospital || '',
    });
    setShowDoctorEdit((v) => !v);
  }

  async function handleQuickVitalSave(e) {
    e.preventDefault();
    if (!quickVital.systolic && !quickVital.bloodSugar && !quickVital.weight) return;
    setSavingVital(true);
    try {
      await apiRequest('/api/vitals', {
        method: 'POST',
        body: {
          recordedAt: new Date().toISOString().split('T')[0],
          systolic: quickVital.systolic || latestVital?.systolic,
          diastolic: quickVital.diastolic || latestVital?.diastolic,
          bloodSugar: quickVital.bloodSugar || latestVital?.bloodSugar,
          weight: quickVital.weight || latestVital?.weight,
          heartRate: quickVital.heartRate || latestVital?.heartRate || 72,
          spo2: quickVital.spo2 || latestVital?.spo2 || 98,
        },
      });
      setQuickVital({ systolic: '', diastolic: '', bloodSugar: '', weight: '', heartRate: '', spo2: '' });
      setShowQuickVital(false);
      if (onDataChanged) await onDataChanged();
      notify?.('Saved new BP & glucose reading');
    } catch (err) {
      notify?.(err.message);
    } finally {
      setSavingVital(false);
    }
  }

  function openDeviceCalendar() {
    const doctorName = elder?.primaryDoctor?.name || 'Primary Doctor';
    const hospital = elder?.primaryDoctor?.hospital || 'Clinic / Hospital';
    const doctorPhone = elder?.primaryDoctor?.phone || '';
    const start = new Date(Date.now() + 24 * 60 * 60 * 1000);
    start.setHours(10, 30, 0, 0);
    const end = new Date(start.getTime() + 60 * 60 * 1000);

    const fmt = (d) =>
      d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Care Pilot//Doctor Appointment//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:carepilot-appt-${Date.now()}@carepilot.app`,
      `DTSTAMP:${fmt(new Date())}`,
      `DTSTART:${fmt(start)}`,
      `DTEND:${fmt(end)}`,
      `SUMMARY:Doctor Appointment — ${doctorName}`,
      `LOCATION:${hospital}`,
      `DESCRIPTION:Elder Care Checkup for ${elder?.name || 'Patient'}. Doctor: ${doctorName} ${doctorPhone}. Carry latest vitals & medication list.`,
      'BEGIN:VALARM',
      'TRIGGER:-PT30M',
      'ACTION:DISPLAY',
      'DESCRIPTION:Doctor appointment reminder (30 mins)',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'CarePilot_Doctor_Appointment.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    notify?.('Opened calendar event — open it to mark the doctor appointment in your device Calendar app.');
  }

  function parseScheduleHourMin(scheduleStr = '08:00 AM', slot = 'Morning') {
    const match = String(scheduleStr).match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
    if (match) {
      let h = Number(match[1]);
      const m = Number(match[2]);
      const mer = (match[3] || '').toUpperCase();
      if (mer === 'PM' && h < 12) h += 12;
      if (mer === 'AM' && h === 12) h = 0;
      return { h, m };
    }
    const defaults = { Morning: { h: 8, m: 0 }, Afternoon: { h: 14, m: 0 }, Evening: { h: 18, m: 0 }, Night: { h: 21, m: 30 } };
    return defaults[slot] || { h: 9, m: 0 };
  }

  function openMedicineAlarms() {
    const list = medications.length
      ? medications
      : [{ _id: 'default', name: 'Daily Medicine', dosage: '1 dose', schedule: '08:00 AM', timeSlot: 'Morning', instructions: 'Take as prescribed.' }];

    const fmt = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const nowStamp = fmt(new Date());

    const events = list.map((med, idx) => {
      const { h, m } = parseScheduleHourMin(med.schedule, med.timeSlot);
      const start = new Date();
      start.setHours(h, m, 0, 0);
      if (start.getTime() < Date.now()) {
        start.setDate(start.getDate() + 1);
      }
      const end = new Date(start.getTime() + 15 * 60 * 1000);
      return [
        'BEGIN:VEVENT',
        `UID:carepilot-med-${med._id || idx}-${Date.now()}@carepilot.app`,
        `DTSTAMP:${nowStamp}`,
        `DTSTART:${fmt(start)}`,
        `DTEND:${fmt(end)}`,
        'RRULE:FREQ=DAILY',
        `SUMMARY:Medicine Alarm — ${med.name} (${med.dosage})`,
        `DESCRIPTION:${med.instructions || 'Take scheduled medicine with water.'} (${med.timeSlot || 'Daily'} — ${med.schedule})`,
        'BEGIN:VALARM',
        'TRIGGER:PT0M',
        'ACTION:AUDIO',
        `DESCRIPTION:Time to take ${med.name} (${med.dosage})`,
        'END:VALARM',
        'END:VEVENT',
      ].join('\r\n');
    });

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Care Pilot//Medicine Alarms//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      ...events,
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'CarePilot_Medicine_Alarms.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    notify?.(`Medicine alarms ready (${list.length} daily reminders) — open to set on your device!`);
  }

  return (
    <div className="elder-dashboard">
      {/* 1. Simple, Calm Welcome Hero */}
      <section className="fit-hero theme-dark elder-hero">
        <div className="hero-corner-icons">
          <button
            type="button"
            className="hero-calendar-icon-btn"
            onClick={openMedicineAlarms}
            title="Set daily medicine alarms on your device"
            aria-label="Set daily medicine alarms on your device"
          >
            <AlarmClock size={20} />
          </button>
          <button
            type="button"
            className="hero-calendar-icon-btn"
            onClick={openDeviceCalendar}
            title="Open device calendar to mark doctor's appointment"
            aria-label="Open device calendar to mark doctor's appointment"
          >
            <CalendarPlus size={20} />
          </button>
        </div>

        <div className="fit-hero-inner" style={{ gap: '1.2rem' }}>
          <img src="/care-pilot-logo-light.png" alt="Care Pilot" className="hero-logo-img" />

          <p className="fit-hero-sub" style={{ maxWidth: '50ch', opacity: 0.9 }}>
            Organize daily routines, medications, appointments, and family handovers in one quiet, shared space.
          </p>

          <div className="row-actions" style={{ marginTop: '0.35rem', justifyContent: 'center', gap: '0.65rem' }}>
            <button
              type="button"
              className={`btn elder-btn ${isSpeaking ? 'btn-warning' : 'btn-secondary'}`}
              onClick={toggleBriefing}
              style={!isSpeaking ? { background: '#faf6ee', color: '#0e0e0f', borderColor: 'transparent' } : undefined}
            >
              {isSpeaking ? <Square size={17} fill="currentColor" /> : <Volume2 size={18} />}
              {isSpeaking ? 'Stop Daily Briefing' : t.quickVoice}
            </button>

            {elder?.primaryDoctor?.phone && (
              <a
                href={`tel:${elder.primaryDoctor.phone}`}
                className="btn elder-btn"
                style={{ background: '#b84e31', color: '#ffffff', borderColor: 'transparent' }}
              >
                <PhoneCall size={17} /> Call {elder.primaryDoctor.name || 'Family Doctor'}
              </a>
            )}

            <button
              type="button"
              className="btn elder-btn"
              onClick={openDoctorEditor}
              style={{ background: 'rgba(250, 246, 238, 0.14)', color: '#faf6ee', border: '1px solid rgba(250, 246, 238, 0.28)' }}
              title="Set or change your family doctor name and number"
            >
              <Pencil size={15} /> {elder?.primaryDoctor?.phone ? 'Edit Doctor' : 'Add Family Doctor'}
            </button>
          </div>

          {showDoctorEdit && (
            <form
              onSubmit={handleSaveDoctor}
              style={{
                marginTop: '0.75rem',
                width: '100%',
                maxWidth: '640px',
                background: 'rgba(250, 246, 238, 0.1)',
                border: '1px solid rgba(250, 246, 238, 0.26)',
                borderRadius: '14px',
                padding: '1rem 1.15rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
                textAlign: 'left',
              }}
            >
              <strong style={{ color: '#faf6ee', fontSize: '0.96rem' }}>Set Your Family Doctor</strong>
              <div className="form-grid">
                <input
                  className="input"
                  style={{ background: '#faf6ee', color: '#0e0e0f' }}
                  placeholder="Doctor Name (e.g. Dr. Sharma)"
                  value={doctorForm.name}
                  onChange={(e) => setDoctorForm({ ...doctorForm, name: e.target.value })}
                  required
                />
                <input
                  className="input"
                  style={{ background: '#faf6ee', color: '#0e0e0f' }}
                  placeholder="Phone Number (e.g. +91 98220 12345)"
                  value={doctorForm.phone}
                  onChange={(e) => setDoctorForm({ ...doctorForm, phone: e.target.value })}
                  required
                />
                <input
                  className="input"
                  style={{ background: '#faf6ee', color: '#0e0e0f' }}
                  placeholder="Clinic / Hospital (optional)"
                  value={doctorForm.hospital}
                  onChange={(e) => setDoctorForm({ ...doctorForm, hospital: e.target.value })}
                />
              </div>
              <div className="row-actions">
                <button
                  type="submit"
                  className="btn btn-sm"
                  disabled={savingDoctor}
                  style={{ background: '#faf6ee', color: '#0e0e0f' }}
                >
                  {savingDoctor ? 'Saving...' : 'Save Family Doctor'}
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setShowDoctorEdit(false)}
                  style={{ background: 'transparent', color: '#faf6ee', border: '1px solid rgba(250,246,238,0.3)' }}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* 2. BLOCK 1: Person Allotted for Duty Today */}
      <section className="elder-block">
        <div className="elder-block-header">
          <div>
            <div className="section-eyebrow">Who Is Helping Today</div>
            <h2 className="elder-block-title">
              <UserCheck size={24} /> Person Allotted for Duty
            </h2>
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => onNavigate('duties')}>
            View All Duties
          </button>
        </div>

        {primaryDuty ? (
          <div className="duty-spotlight">
            <div className="duty-spotlight-main">
              <div className="duty-avatar-circle" aria-hidden="true">
                {(primaryDuty.assignedTo || 'C').slice(0, 1).toUpperCase()}
              </div>
              <div>
                <div className="duty-spotlight-label">Currently Allotted Caregiver</div>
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
              <div className="duty-meta-pill">
                <Clock size={16} />
                <span><strong>Time:</strong> {primaryDuty.deadline || 'Today'}</span>
              </div>
              <div className="duty-meta-pill">
                <UserCheck size={16} />
                <span><strong>Backup Person:</strong> {primaryDuty.backupCaregiver || 'Family'}</span>
              </div>
              <span className={`badge ${primaryDuty.status === 'completed' ? 'badge-success' : 'badge-warning'}`}>
                {primaryDuty.status === 'completed' ? 'Completed' : 'On Duty Now'}
              </span>
            </div>
          </div>
        ) : (
          <div className="card" style={{ fontSize: '1.05rem' }}>No caregiver duties assigned for today yet.</div>
        )}

        {duties.length > 1 && (
          <div className="duty-list-grid">
            {duties.slice(0, 4).map((d) => (
              <div key={d._id} className="duty-mini-card" onClick={() => onNavigate('duties')}>
                <div className="duty-mini-top">
                  <strong className="duty-mini-person">{d.assignedTo}</strong>
                  <span className={`badge ${d.status === 'completed' ? 'badge-success' : d.status === 'escalated' ? 'badge-danger' : 'badge-info'}`}>
                    {d.status === 'completed' ? 'Done' : d.status}
                  </span>
                </div>
                <div className="duty-mini-title">{d.title}</div>
                <div className="duty-mini-sub">By {d.deadline || 'Today'} • Backup: {d.backupCaregiver || 'Family'}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. BLOCK 2: Big Glucose Meter & Blood Pressure Block */}
      <section className="elder-block">
        <div className="elder-block-header">
          <div>
            <div className="section-eyebrow">Daily Health Check</div>
            <h2 className="elder-block-title">
              <HeartPulse size={24} /> Blood Pressure & Glucose Meter
            </h2>
          </div>
          <div className="row-actions">
            <button type="button" className="btn btn-primary" onClick={() => setShowQuickVital((v) => !v)}>
              <Plus size={16} /> {showQuickVital ? 'Close Form' : 'Log New Reading'}
            </button>
          </div>
        </div>

        {showQuickVital && (
          <form className="card" onSubmit={handleQuickVitalSave} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <strong style={{ fontSize: '1.05rem' }}>Log New BP & Glucose Reading</strong>
            <div className="form-grid">
              <div className="field"><label>Systolic BP</label><input className="input" type="number" placeholder="128" value={quickVital.systolic} onChange={(e) => setQuickVital({ ...quickVital, systolic: e.target.value })} /></div>
              <div className="field"><label>Diastolic BP</label><input className="input" type="number" placeholder="80" value={quickVital.diastolic} onChange={(e) => setQuickVital({ ...quickVital, diastolic: e.target.value })} /></div>
              <div className="field"><label>Blood Sugar (mg/dL)</label><input className="input" type="number" placeholder="118" value={quickVital.bloodSugar} onChange={(e) => setQuickVital({ ...quickVital, bloodSugar: e.target.value })} /></div>
              <div className="field"><label>Weight (kg)</label><input className="input" type="number" step="0.1" placeholder="62.5" value={quickVital.weight} onChange={(e) => setQuickVital({ ...quickVital, weight: e.target.value })} /></div>
            </div>
            <div className="row-actions">
              <button type="submit" className="btn btn-primary" disabled={savingVital}>{savingVital ? 'Saving...' : 'Save Reading'}</button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowQuickVital(false)}>Cancel</button>
            </div>
          </form>
        )}

        <div className="meter-grid">
          {/* Blood Pressure Big Card */}
          <div className="meter-card meter-bp" onClick={() => setShowQuickVital(true)}>
            <div className="meter-card-top">
              <div className="meter-icon bp-icon">
                <HeartPulse size={26} />
              </div>
              <span className={`badge ${bpHigh ? 'badge-danger' : 'badge-success'}`}>
                {bpHigh ? 'Elevated — Check Doctor' : 'Normal Range'}
              </span>
            </div>

            <div className="meter-label">Blood Pressure (BP)</div>
            <div className="meter-reading">
              {latestVital ? `${latestVital.systolic} / ${latestVital.diastolic}` : '-- / --'}
              <span className="meter-unit">mmHg</span>
            </div>

            <div className="meter-footer">
              <span>Heart Rate: <strong>{latestVital?.heartRate || 72} bpm</strong></span>
              <span>Updated: {latestVital?.recordedAt || 'Today'}</span>
            </div>
          </div>

          {/* Glucose Meter Big Card */}
          <div className="meter-card meter-glucose" onClick={() => setShowQuickVital(true)}>
            <div className="meter-card-top">
              <div className="meter-icon glucose-icon">
                <Droplets size={26} />
              </div>
              <span className={`badge ${sugarHigh ? 'badge-warning' : 'badge-success'}`}>
                {sugarHigh ? 'Slightly High' : 'Within Target'}
              </span>
            </div>

            <div className="meter-label">Glucose Meter (Blood Sugar)</div>
            <div className="meter-reading">
              {latestVital ? latestVital.bloodSugar : '--'}
              <span className="meter-unit">mg/dL</span>
            </div>

            <div className="meter-footer">
              <span>SpO2: <strong>{latestVital?.spo2 || 98}%</strong> • Weight: <strong>{latestVital?.weight || 64} kg</strong></span>
              <span>Updated: {latestVital?.recordedAt || 'Today'}</span>
            </div>
          </div>
        </div>
      </section>

      {/* 4. BLOCK 3: Medicine Timetable with Tick, Restock Days & Contents */}
      <section className="elder-block">
        <div className="elder-block-header">
          <div>
            <div className="section-eyebrow">Today's Medicine Schedule</div>
            <h2 className="elder-block-title">
              <Pill size={24} /> Medicine Timetable & Stock
            </h2>
            <p className="elder-block-sub">
              Tap the tick box when a medicine is taken. ({counters.takenMeds} of {counters.totalMeds} taken today)
            </p>
          </div>
          <div className="row-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowQuickAdd((v) => !v)}
            >
              <Pencil size={15} /> {showQuickAdd ? 'Close Change Form' : 'Change Timetable'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => onNavigate('medications')}>
              Manage All
            </button>
          </div>
        </div>

        {showQuickAdd && (
          <form className="card" onSubmit={handleQuickAddMed} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <strong style={{ fontSize: '1.08rem' }}>Add / Update Medicine in Timetable</strong>
              <span style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>Or click "Manage All" to remove existing medicines</span>
            </div>
            <div className="form-grid">
              <div className="field">
                <label>Medicine Name</label>
                <input
                  className="input"
                  placeholder="e.g. Telma 40"
                  value={newMed.name}
                  onChange={(e) => setNewMed({ ...newMed, name: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label>Dosage</label>
                <input
                  className="input"
                  placeholder="e.g. 40mg (1 tablet)"
                  value={newMed.dosage}
                  onChange={(e) => setNewMed({ ...newMed, dosage: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label>Time / Schedule</label>
                <input
                  className="input"
                  placeholder="e.g. 08:00 AM"
                  value={newMed.schedule}
                  onChange={(e) => setNewMed({ ...newMed, schedule: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label>Slot</label>
                <select
                  className="select"
                  value={newMed.timeSlot}
                  onChange={(e) => setNewMed({ ...newMed, timeSlot: e.target.value })}
                >
                  <option value="Morning">Morning</option>
                  <option value="Afternoon">Afternoon</option>
                  <option value="Evening">Evening</option>
                  <option value="Night">Night</option>
                </select>
              </div>
              <div className="field">
                <label>Stock (Tablets)</label>
                <input
                  className="input"
                  type="number"
                  min="0"
                  value={newMed.stockCount}
                  onChange={(e) => setNewMed({ ...newMed, stockCount: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Contents / Composition</label>
                <input
                  className="input"
                  placeholder="e.g. Telmisartan 40mg"
                  value={newMed.activeIngredient}
                  onChange={(e) => setNewMed({ ...newMed, activeIngredient: e.target.value })}
                />
              </div>
            </div>
            <div className="field">
              <label>Instructions</label>
              <input
                className="input"
                placeholder="e.g. Take after breakfast with water"
                value={newMed.instructions}
                onChange={(e) => setNewMed({ ...newMed, instructions: e.target.value })}
              />
            </div>
            <div className="row-actions">
              <button type="submit" className="btn btn-primary" disabled={busyMedId === 'new'}>
                <Plus size={15} /> {busyMedId === 'new' ? 'Saving...' : 'Save to Timetable'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowQuickAdd(false)}>
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="med-timetable">
          {medications.length === 0 ? (
            <div className="card" style={{ fontSize: '1.05rem' }}>No medicines scheduled yet.</div>
          ) : (
            medications.map((med) => {
              const isTaken = med.status === 'taken';
              const isMissed = med.status === 'missed';
              const daysLeft = getDaysRemaining(med);
              const isLow = Number(med.stockCount) <= Number(med.refillThreshold || 5) || daysLeft <= 5;
              const isBusy = busyMedId === med._id;
              const isExpanded = expandedMedId === med._id;

              return (
                <div key={med._id} className={`med-row-wrap ${isTaken ? 'is-taken' : ''} ${isLow ? 'is-low' : ''}`}>
                  <div className="med-row-main">
                    {/* Big 1-Tap Tick Button */}
                    <button
                      type="button"
                      className={`med-tick-btn ${isTaken ? 'checked' : ''}`}
                      onClick={() => toggleMedicineTaken(med)}
                      disabled={isBusy}
                      aria-label={isTaken ? `Unmark ${med.name} as taken` : `Mark ${med.name} as taken`}
                      title={isTaken ? 'Taken — tap to undo' : 'Tap to mark as taken'}
                    >
                      {isTaken && <Check size={24} strokeWidth={3} />}
                    </button>

                    {/* Time & Medicine Name */}
                    <div className="med-info">
                      <div className="med-time-tag">
                        <Clock size={14} /> {med.timeSlot || 'Daily'} • {med.schedule}
                      </div>
                      <div className="med-name-line">
                        <strong className="med-name">{med.name}</strong>
                        <span className="med-dosage">{med.dosage}</span>
                        <span className={`badge ${isTaken ? 'badge-success' : isMissed ? 'badge-danger' : 'badge-warning'}`}>
                          {isTaken ? 'Taken' : isMissed ? 'Missed' : 'Pending'}
                        </span>
                      </div>
                      {med.instructions && (
                        <div className="med-instructions">{med.instructions}</div>
                      )}
                    </div>

                    {/* Right Side: Content Block + Restock Block side by side */}
                    <div className="med-right-blocks">
                      <button
                        type="button"
                        className={`med-content-btn ${isExpanded ? 'active' : ''}`}
                        onClick={() => setExpandedMedId(isExpanded ? null : med._id)}
                        aria-expanded={isExpanded}
                      >
                        <Info size={16} />
                        <span>Content</span>
                        {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                      </button>

                      <div className="med-stock-box">
                        <div className={`stock-days-badge ${isLow ? 'low' : 'ok'}`}>
                          <strong>{daysLeft} {daysLeft === 1 ? 'day' : 'days'} left to restock</strong>
                          <span>Stock: {med.stockCount} tablets remaining</span>
                        </div>
                        {isLow && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={isBusy}
                            onClick={() => quickRestock(med)}
                          >
                            <RefreshCw size={14} /> +15 Restock
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Expandable Medicine Content Panel */}
                  {isExpanded && (
                    <div className="med-content-drawer">
                      <div className="med-content-item">
                        <small>Active Content / Composition</small>
                        <strong>{med.activeIngredient || med.name}</strong>
                      </div>
                      <div className="med-content-item">
                        <small>Dosage & Schedule</small>
                        <strong>{med.dosage} • {med.timeSlot} ({med.schedule})</strong>
                      </div>
                      <div className="med-content-item">
                        <small>Usage Instructions</small>
                        <strong>{med.instructions || 'Take as prescribed by your doctor.'}</strong>
                      </div>
                      <div className="med-content-item">
                        <small>Prescribed By</small>
                        <strong>{med.prescribedBy || elder?.primaryDoctor?.name || 'Primary Physician'}</strong>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* 5. Quick & Clear Extra Care Shortcuts */}
      <section className="elder-block">
        <div className="elder-block-header">
          <div>
            <div className="section-eyebrow">More Care Tools</div>
            <h2 className="elder-block-title">Appointments, Safety & Records</h2>
          </div>
        </div>

        <div className="elder-shortcuts-grid">
          <button type="button" className="elder-shortcut-card" onClick={() => onNavigate('routines')}>
            <CalendarClock size={24} />
            <strong>Routines & Visits</strong>
            <span>{counters.upcomingAppointments} upcoming visits</span>
          </button>

          <button type="button" className="elder-shortcut-card danger-card" onClick={onOpenSOS}>
            <ShieldAlert size={24} />
            <strong>Emergency SOS & Guides</strong>
            <span>108 / 112 & 9 first-aid guides</span>
          </button>

          <button type="button" className="elder-shortcut-card" onClick={() => onNavigate('documents')}>
            <FolderLock size={24} />
            <strong>Medical Documents</strong>
            <span>Prescriptions & reports</span>
          </button>

          <button type="button" className="elder-shortcut-card" onClick={() => onNavigate('reports')}>
            <FileBarChart2 size={24} />
            <strong>Monthly Reports</strong>
            <span>Download or print summary</span>
          </button>

          <button type="button" className="elder-shortcut-card" onClick={() => onNavigate('privacy')}>
            <Lock size={24} />
            <strong>Privacy & Access</strong>
            <span>Control who sees what</span>
          </button>

          <button type="button" className="elder-shortcut-card" onClick={() => onNavigate('activity')}>
            <Activity size={24} />
            <strong>Recent Activity</strong>
            <span>{recentActivity[0]?.action || 'View family activity log'}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
