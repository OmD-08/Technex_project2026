import React, { useEffect, useState } from 'react';
import {
  Pill, ClipboardCheck, CalendarClock, AlertTriangle,
  PhoneCall, Activity, ShieldAlert, FolderLock,
  FileBarChart2, Lock, Volume2, Square
} from 'lucide-react';
import { speakText, stopSpeaking } from '../utils/speech';
import { RevealText, OdometerNumber, FitButton } from './MotionEffects';

export default function DashboardTab({ dashboard, t, lang, onNavigate, onOpenSOS, notify }) {
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  if (!dashboard) return <div className="card">Loading Care Pilot dashboard...</div>;
  const { elder, counters, latestVital, recentActivity } = dashboard;

  function toggleBriefing() {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      notify('Stopped daily care briefing.');
      return;
    }
    const summary = `Care Pilot daily briefing for ${elder?.name || 'your elder'}. ${counters.takenMeds} of ${counters.totalMeds} medications taken, ${counters.missedMeds} missed, and ${counters.lowStockMeds} low stock alerts. ${counters.completedDuties} of ${counters.totalDuties} family duties are completed. Latest blood pressure is ${latestVital?.systolic || 128} over ${latestVital?.diastolic || 80}, and blood sugar is ${latestVital?.bloodSugar || 118}.`;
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

  return (
    <>
      {/* SECTION 1: Clean, Calm Hero */}
      <section
        className="fit-hero theme-dark"
        style={{
          minHeight: '56vh',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '4rem 2.5rem',
          borderRadius: '14px',
        }}
      >
        <div
          className="fit-hero-inner"
          style={{ gap: '1.35rem' }}
        >
          <span className="badge" style={{ background: 'rgba(255,255,255,0.1)', color: '#ececec', padding: '0.38rem 0.95rem' }}>
            Home-Based Elder Care Coordination
          </span>

          <h1 className="fit-hero-title">
            <RevealText text="Simple, Calm Elder Care" />
          </h1>

          <p className="fit-hero-sub" style={{ maxWidth: '50ch', opacity: 0.88 }}>
            Organize daily routines, medications, appointments, and family handovers in one quiet, shared space.
          </p>

          <div className="row-actions" style={{ marginTop: '0.5rem', justifyContent: 'center' }}>
            <button
              type="button"
              className={`btn ${isSpeaking ? 'btn-warning' : 'btn-secondary'}`}
              onClick={toggleBriefing}
              style={!isSpeaking ? { background: '#faf6ee', color: '#0e0e0f', borderColor: 'transparent' } : undefined}
            >
              {isSpeaking ? <Square size={15} fill="currentColor" /> : <Volume2 size={16} />}
              {isSpeaking ? 'Stop Daily Briefing' : t.quickVoice}
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 2: Today's Live Counters */}
      <section className="scroll-section">
        <div className="section-heading-row">
          <div>
            <div className="section-eyebrow">01 • Daily Status</div>
            <h2 className="section-title">Today's Care Overview</h2>
            <p className="section-desc">
              See today's care progress at a glance — select any card below to view or update details.
            </p>
          </div>
        </div>

        <div className="kpi-grid" style={{ gap: '1rem' }}>
          <div className="kpi-card" onClick={() => onNavigate('medications')} style={{ cursor: 'pointer', padding: '1.85rem' }}>
            <div className="kpi-label"><Pill size={15} style={{ verticalAlign: '-2px' }} /> {t.counters.medsTaken}</div>
            <div className="kpi-value" style={{ margin: '0.35rem 0' }}>
              <OdometerNumber value={counters.takenMeds} /> / {counters.totalMeds}
            </div>
            <div className="kpi-sub">
              {counters.pendingMeds} pending • <strong style={{ color: counters.missedMeds ? 'var(--danger)' : 'inherit' }}>{counters.missedMeds} missed</strong>
            </div>
          </div>

          <div className="kpi-card" onClick={() => onNavigate('duties')} style={{ cursor: 'pointer', padding: '1.85rem' }}>
            <div className="kpi-label"><ClipboardCheck size={15} style={{ verticalAlign: '-2px' }} /> {t.counters.dutiesDone}</div>
            <div className="kpi-value" style={{ margin: '0.35rem 0' }}>
              <OdometerNumber value={counters.completedDuties} /> / {counters.totalDuties}
            </div>
            <div className="kpi-sub">{counters.pendingDuties} pending duties</div>
          </div>

          <div className="kpi-card" onClick={() => onNavigate('routines')} style={{ cursor: 'pointer', padding: '1.85rem' }}>
            <div className="kpi-label"><CalendarClock size={15} style={{ verticalAlign: '-2px' }} /> {t.counters.upcomingVisits}</div>
            <div className="kpi-value" style={{ margin: '0.35rem 0' }}>
              <OdometerNumber value={counters.upcomingAppointments} />
            </div>
            <div className="kpi-sub">Appointments & daily routines</div>
          </div>

          <div className="kpi-card" onClick={() => onNavigate('medications')} style={{ cursor: 'pointer', padding: '1.85rem' }}>
            <div className="kpi-label"><AlertTriangle size={15} style={{ verticalAlign: '-2px' }} /> Active Alerts</div>
            <div className="kpi-value" style={{ margin: '0.35rem 0', color: (counters.lowStockMeds + counters.escalatedDuties + counters.activeSOS) > 0 ? '#b84e31' : 'var(--success)' }}>
              <OdometerNumber value={counters.lowStockMeds + counters.escalatedDuties + counters.activeSOS} />
            </div>
            <div className="kpi-sub">{counters.lowStockMeds} low refills • {counters.escalatedDuties} escalations</div>
          </div>
        </div>
      </section>

      {/* SECTION 3: Medications & Family Coordination (Pill + Sharp Editorial Pair) */}
      <section className="scroll-section">
        <div className="section-heading-row">
          <div>
            <div className="section-eyebrow">02 • Daily Coordination</div>
            <h2 className="section-title">Medications, Duties & Routines</h2>
            <p className="section-desc">
              Keep doses safe with refill and drug-interaction checks, and coordinate shift handovers across the family.
            </p>
          </div>
        </div>

        <div className="fit-bento-pair" style={{ gap: '1rem' }}>
          <div className="fit-sharp-card" style={{ minHeight: 300, padding: '2.25rem', gap: '1.5rem' }}>
            <div>
              <span className="kpi-label">Medication Safety</span>
              <h3 style={{ fontSize: '1.75rem', margin: '0.5rem 0 0.75rem' }}>Medications & Refills</h3>
              <p style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>
                Track taken, pending, and missed doses with low-stock alerts, drug-interaction warnings, and voice reminders.
              </p>
            </div>
            <div className="row-actions">
              <FitButton label="Open Medications" onClick={() => onNavigate('medications')} />
            </div>
          </div>

          <div className="fit-sharp-card" style={{ minHeight: 300, padding: '2.25rem', gap: '1.5rem' }}>
            <div>
              <span className="kpi-label">Family Handovers & Schedule</span>
              <h3 style={{ fontSize: '1.85rem', margin: '0.5rem 0 0.75rem' }}>Duties & Daily Routines</h3>
              <p style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>
                Assign clear caregiver shifts, hand over notes, reassign instantly with "Can't do it", trigger escalation alerts, and track doctor visits.
              </p>
            </div>
            <div className="row-actions" style={{ gap: '1.5rem' }}>
              <FitButton label="Family Duties" onClick={() => onNavigate('duties')} />
              <FitButton label="Routines & Visits" onClick={() => onNavigate('routines')} />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: Health Vitals, Wearables & Wellness (Dark Alternating Band) */}
      <section className="dark-band theme-dark">
        <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
          <div className="section-heading-row">
            <div>
              <div className="section-eyebrow" style={{ color: '#b89431' }}>03 • Health Monitoring</div>
              <h2 className="section-title" style={{ color: '#ffffff' }}>Vitals, Wearables & Wellness Plan</h2>
              <p style={{ color: '#d4d4d4', maxWidth: '58ch', marginTop: '0.4rem' }}>
                Monitor blood pressure, blood sugar, weight trends, smartwatch readings, diet & exercise plans, vaccinations, and insurance details.
              </p>
            </div>
            <a href={`tel:${elder?.primaryDoctor?.phone}`} className="fit-pill">
              <PhoneCall size={15} /> Call {elder?.primaryDoctor?.name}
            </a>
          </div>

          {latestVital && (
            <div className="grid-3" style={{ gap: '1rem' }}>
              <div style={{ background: 'rgba(255,255,255,0.08)', padding: '1.5rem', borderRadius: '8px' }}>
                <div style={{ fontSize: '0.82rem', textTransform: 'uppercase', color: '#cccccc', fontWeight: 700 }}>Blood Pressure</div>
                <div className="display-font" style={{ fontSize: '2.2rem', color: '#ffffff', marginTop: '0.35rem' }}>
                  {latestVital.systolic}/{latestVital.diastolic} <span style={{ fontSize: '1rem', fontWeight: 500 }}>mmHg</span>
                </div>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.08)', padding: '1.5rem', borderRadius: '8px' }}>
                <div style={{ fontSize: '0.82rem', textTransform: 'uppercase', color: '#cccccc', fontWeight: 700 }}>Blood Sugar</div>
                <div className="display-font" style={{ fontSize: '2.2rem', color: '#ffffff', marginTop: '0.35rem' }}>
                  {latestVital.bloodSugar} <span style={{ fontSize: '1rem', fontWeight: 500 }}>mg/dL</span>
                </div>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.08)', padding: '1.5rem', borderRadius: '8px' }}>
                <div style={{ fontSize: '0.82rem', textTransform: 'uppercase', color: '#cccccc', fontWeight: 700 }}>Weight & SpO2</div>
                <div className="display-font" style={{ fontSize: '2.2rem', color: '#ffffff', marginTop: '0.35rem' }}>
                  {latestVital.weight} kg <span style={{ fontSize: '1rem', fontWeight: 500 }}>• {latestVital.spo2 || 98}%</span>
                </div>
              </div>
            </div>
          )}

          <div className="row-actions" style={{ gap: '1.75rem' }}>
            <FitButton label="Open Vitals & Wearables" onClick={() => onNavigate('vitals')} />
            <FitButton label="Diet, Vaccines & Insurance" variant="brand" onClick={() => onNavigate('health')} />
          </div>
        </div>
      </section>

      {/* SECTION 5: Emergency SOS & Document Vault (Terracotta Brand Band) */}
      <section className="fit-brand-band" style={{ padding: '3.25rem 2.75rem', borderRadius: '8px' }}>
        <div style={{ maxWidth: 620 }}>
          <div style={{ fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.14em', opacity: 0.9, fontWeight: 700 }}>
            04 • Safety & Medical Records
          </div>
          <h2 className="section-title" style={{ color: '#ffffff', margin: '0.45rem 0 0.75rem' }}>
            Emergency SOS, Rescue Guides & Document Vault
          </h2>
          <p style={{ fontSize: '1.02rem', opacity: 0.94, lineHeight: 1.55 }}>
            One-tap SOS broadcast with live GPS location, direct 108/112/102 call buttons, 9 offline first-aid rescue guides, and secure storage for prescriptions and reports.
          </p>
        </div>
        <div className="fit-teal-block" style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap', padding: '1.5rem' }}>
          <button className="fit-pill" onClick={() => onNavigate('emergency')}>
            <ShieldAlert size={16} /> Emergency & Rescue
          </button>
          <button className="fit-pill active" onClick={() => onNavigate('documents')}>
            <FolderLock size={16} /> Documents Vault
          </button>
        </div>
      </section>

      {/* SECTION 6: Reports, Activity & Privacy */}
      <section className="scroll-section">
        <div className="section-heading-row">
          <div>
            <div className="section-eyebrow">05 • Records & Control</div>
            <h2 className="section-title">Reports, Activity & Privacy</h2>
            <p className="section-desc">
              Review care history, export monthly summaries, and control per-person privacy permissions.
            </p>
          </div>
        </div>

        <div className="grid-3" style={{ gap: '1.25rem' }}>
          <div className="feature-tile">
            <div>
              <h3 className="card-title"><FileBarChart2 size={20} /> Monthly Care Reports</h3>
              <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                View medication adherence, caregiver accountability charts, and download CSV or print PDF summaries.
              </p>
            </div>
            <FitButton label="Open Monthly Reports" onClick={() => onNavigate('reports')} />
          </div>

          <div className="feature-tile">
            <div>
              <h3 className="card-title"><Lock size={20} /> Privacy & Consent Controls</h3>
              <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                Control exactly which family members or doctors can view vitals, edit medications, or access documents.
              </p>
            </div>
            <FitButton label="Manage Privacy" onClick={() => onNavigate('privacy')} />
          </div>

          <div className="feature-tile">
            <div>
              <h3 className="card-title"><Activity size={20} /> Recent Family Activity</h3>
              <div className="item-list" style={{ marginTop: '0.75rem', gap: '0.5rem' }}>
                {(recentActivity || []).slice(0, 2).map((log) => (
                  <div key={log._id} className="list-row" style={{ padding: '0.65rem 0.85rem' }}>
                    <div>
                      <strong>{log.action}</strong>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>By {log.actor}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <FitButton label="View Full Activity Log" onClick={() => onNavigate('activity')} />
          </div>
        </div>
      </section>
    </>
  );
}
