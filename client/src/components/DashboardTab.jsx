import React from 'react';
import {
  Pill, ClipboardCheck, CalendarClock, AlertTriangle,
  Volume2, ShieldAlert, HeartPulse, ArrowRight, Activity
} from 'lucide-react';
import { speakText } from '../utils/speech';

export default function DashboardTab({ dashboard, t, lang, onNavigate, onOpenSOS, notify }) {
  if (!dashboard) return <div className="card">Loading care dashboard...</div>;
  const { elder, counters, latestVital, recentActivity, dbMode } = dashboard;

  function speakBriefing() {
    const summary = `CareSync daily briefing for ${elder?.name || 'your elder'}. ${counters.takenMeds} of ${counters.totalMeds} medications taken, ${counters.missedMeds} missed, and ${counters.lowStockMeds} low stock alerts. ${counters.completedDuties} of ${counters.totalDuties} family duties are completed. Latest blood pressure is ${latestVital?.systolic || 128} over ${latestVital?.diastolic || 80}, and blood sugar is ${latestVital?.bloodSugar || 118}.`;
    const ok = speakText(summary, lang);
    notify(ok ? 'Reading daily care briefing aloud...' : 'Voice synthesis is not supported in this browser.');
  }

  return (
    <>
      <section className="hero-banner">
        <div>
          <div className="hero-eyebrow">{t.heroEyebrow}</div>
          <h1 className="hero-title">
            {t.heroWelcome} {elder?.name || 'Mrs. Savita Deshmukh'}
          </h1>
          <p className="hero-desc">{t.heroSub}</p>
          <div className="hero-meta-pills">
            <span className="hero-chip">Age {elder?.age} • Blood {elder?.bloodGroup}</span>
            {(elder?.conditions || []).map((c) => (
              <span key={c} className="hero-chip">{c}</span>
            ))}
            <span className="hero-chip">DB: {dbMode === 'mongodb' ? 'MongoDB Live' : 'MERN Local Persistence'}</span>
          </div>
        </div>
        <div className="row-actions">
          <button className="pill-btn" onClick={speakBriefing}>
            <Volume2 size={16} /> {t.quickVoice}
          </button>
          <button className="pill-btn sos-btn" onClick={onOpenSOS}>
            <ShieldAlert size={16} /> {t.triggerSosNow}
          </button>
        </div>
      </section>

      {/* Home Dashboard Counters */}
      <section className="kpi-grid">
        <div className="kpi-card" onClick={() => onNavigate('medications')} style={{ cursor: 'pointer' }}>
          <div className="kpi-label"><Pill size={14} style={{ verticalAlign: '-2px' }} /> {t.counters.medsTaken}</div>
          <div className="kpi-value">{counters.takenMeds} / {counters.totalMeds}</div>
          <div className="kpi-sub">
            {counters.pendingMeds} pending • <strong style={{ color: counters.missedMeds ? 'var(--danger)' : 'inherit' }}>{counters.missedMeds} missed</strong>
          </div>
        </div>

        <div className="kpi-card" onClick={() => onNavigate('duties')} style={{ cursor: 'pointer' }}>
          <div className="kpi-label"><ClipboardCheck size={14} style={{ verticalAlign: '-2px' }} /> {t.counters.dutiesDone}</div>
          <div className="kpi-value">{counters.completedDuties} / {counters.totalDuties}</div>
          <div className="kpi-sub">{counters.pendingDuties} active handovers • {counters.familyCount} family members</div>
        </div>

        <div className="kpi-card" onClick={() => onNavigate('routines')} style={{ cursor: 'pointer' }}>
          <div className="kpi-label"><CalendarClock size={14} style={{ verticalAlign: '-2px' }} /> {t.counters.upcomingVisits}</div>
          <div className="kpi-value">{counters.upcomingAppointments}</div>
          <div className="kpi-sub">Doctor visits & daily routines</div>
        </div>

        <div className="kpi-card" onClick={() => onNavigate('medications')} style={{ cursor: 'pointer' }}>
          <div className="kpi-label"><AlertTriangle size={14} style={{ verticalAlign: '-2px' }} /> {t.counters.alerts}</div>
          <div className="kpi-value" style={{ color: (counters.lowStockMeds + counters.escalatedDuties + counters.activeSOS) > 0 ? 'var(--warning)' : 'var(--success)' }}>
            {counters.lowStockMeds + counters.escalatedDuties + counters.activeSOS}
          </div>
          <div className="kpi-sub">{counters.lowStockMeds} refills • {counters.escalatedDuties} escalations • {counters.activeSOS} SOS</div>
        </div>
      </section>

      <div className="grid-2">
        {/* Latest Vitals + Elder Info */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title"><HeartPulse size={20} /> Latest Health Snapshot</h2>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('vitals')}>
              Open Vitals <ArrowRight size={14} />
            </button>
          </div>
          {latestVital ? (
            <div className="grid-3" style={{ marginBottom: '1rem' }}>
              <div className="list-row" style={{ flexDirection: 'column', gap: '0.2rem' }}>
                <span className="kpi-label">Blood Pressure</span>
                <strong style={{ fontSize: '1.35rem' }}>{latestVital.systolic}/{latestVital.diastolic}</strong>
                <span className="badge badge-success">mmHg</span>
              </div>
              <div className="list-row" style={{ flexDirection: 'column', gap: '0.2rem' }}>
                <span className="kpi-label">Blood Sugar</span>
                <strong style={{ fontSize: '1.35rem' }}>{latestVital.bloodSugar}</strong>
                <span className="badge badge-info">mg/dL</span>
              </div>
              <div className="list-row" style={{ flexDirection: 'column', gap: '0.2rem' }}>
                <span className="kpi-label">Weight / SpO2</span>
                <strong style={{ fontSize: '1.35rem' }}>{latestVital.weight} kg</strong>
                <span className="badge badge-neutral">SpO2 {latestVital.spo2 || 98}%</span>
              </div>
            </div>
          ) : (
            <p>No vitals logged yet.</p>
          )}
          <div className="alert-box alert-info">
            <div>
              <strong>Primary Doctor:</strong> {elder?.primaryDoctor?.name} ({elder?.primaryDoctor?.hospital}) —{' '}
              <a href={`tel:${elder?.primaryDoctor?.phone}`} style={{ color: 'inherit', fontWeight: 700 }}>
                {elder?.primaryDoctor?.phone}
              </a>
              <div style={{ marginTop: '0.25rem' }}>
                <strong>Allergies:</strong> {(elder?.allergies || []).join(', ') || 'None recorded'}
              </div>
            </div>
          </div>
        </div>

        {/* Recent Family Activity */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title"><Activity size={20} /> Recent Family Activity</h2>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('activity')}>
              Full Log <ArrowRight size={14} />
            </button>
          </div>
          <div className="item-list">
            {(recentActivity || []).slice(0, 5).map((log) => (
              <div key={log._id} className="list-row" style={{ padding: '0.75rem 0.95rem' }}>
                <div>
                  <strong style={{ fontSize: '0.9rem' }}>{log.action}</strong>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    By {log.actor} • {new Date(log.timestamp).toLocaleString()}
                  </div>
                </div>
                <span className={`badge ${log.category === 'sos' || log.category === 'escalation' ? 'badge-danger' : 'badge-neutral'}`}>
                  {log.category}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
