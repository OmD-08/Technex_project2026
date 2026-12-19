import React, { useEffect, useState } from 'react';
import {
  Pill, ClipboardCheck, CalendarClock, AlertTriangle,
  PhoneCall, Activity
} from 'lucide-react';
import { speakText } from '../utils/speech';
import { SunburstBg, RevealText, OdometerNumber, FitButton } from './MotionEffects';

export default function DashboardTab({ dashboard, t, lang, onNavigate, onOpenSOS, notify }) {
  const [parallaxY, setParallaxY] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      setParallaxY(Math.min(40, window.scrollY * 0.14));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!dashboard) return <div className="card">Loading Care Pilot dashboard...</div>;
  const { elder, counters, latestVital, recentActivity } = dashboard;

  function speakBriefing() {
    const summary = `Care Pilot daily briefing for ${elder?.name || 'your elder'}. ${counters.takenMeds} of ${counters.totalMeds} medications taken, ${counters.missedMeds} missed, and ${counters.lowStockMeds} low stock alerts. ${counters.completedDuties} of ${counters.totalDuties} family duties are completed. Latest blood pressure is ${latestVital?.systolic || 128} over ${latestVital?.diastolic || 80}, and blood sugar is ${latestVital?.bloodSugar || 118}.`;
    const ok = speakText(summary, lang);
    notify(ok ? 'Reading daily care briefing aloud...' : 'Voice synthesis is not supported in this browser.');
  }

  return (
    <>
      {/* 1. Clean Dark Hero with Rotating Sunburst, Masked Text Reveal & Parallax */}
      <section className="fit-hero theme-dark" style={{ padding: '2.75rem 2rem' }}>
        <SunburstBg color="#ececec" rayCount={52} />
        <div
          className="fit-hero-inner"
          style={{ transform: `translate3d(0, ${parallaxY}px, 0)`, transition: 'transform 0.08s linear' }}
        >
          <h1 className="fit-hero-title">
            <RevealText text="Simple, Calm Elder Care" />
          </h1>

          <p className="fit-hero-sub">
            Daily care overview for <strong>{elder?.name}</strong> (Age {elder?.age}, Blood {elder?.bloodGroup}).
          </p>

          <div className="row-actions" style={{ marginTop: '0.5rem', gap: '1.5rem' }}>
            <FitButton label={t.quickVoice} onClick={speakBriefing} />
            <FitButton label="Emergency SOS" variant="brand" onClick={onOpenSOS} />
          </div>
        </div>
      </section>

      {/* 2. Four Clean Odometer KPI Counters */}
      <section className="kpi-grid">
        <div className="kpi-card" onClick={() => onNavigate('medications')} style={{ cursor: 'pointer' }}>
          <div className="kpi-label"><Pill size={14} style={{ verticalAlign: '-2px' }} /> {t.counters.medsTaken}</div>
          <div className="kpi-value">
            <OdometerNumber value={counters.takenMeds} /> / {counters.totalMeds}
          </div>
          <div className="kpi-sub">
            {counters.pendingMeds} pending • <strong style={{ color: counters.missedMeds ? 'var(--danger)' : 'inherit' }}>{counters.missedMeds} missed</strong>
          </div>
        </div>

        <div className="kpi-card" onClick={() => onNavigate('duties')} style={{ cursor: 'pointer' }}>
          <div className="kpi-label"><ClipboardCheck size={14} style={{ verticalAlign: '-2px' }} /> {t.counters.dutiesDone}</div>
          <div className="kpi-value">
            <OdometerNumber value={counters.completedDuties} /> / {counters.totalDuties}
          </div>
          <div className="kpi-sub">{counters.pendingDuties} pending duties</div>
        </div>

        <div className="kpi-card" onClick={() => onNavigate('routines')} style={{ cursor: 'pointer' }}>
          <div className="kpi-label"><CalendarClock size={14} style={{ verticalAlign: '-2px' }} /> {t.counters.upcomingVisits}</div>
          <div className="kpi-value">
            <OdometerNumber value={counters.upcomingAppointments} />
          </div>
          <div className="kpi-sub">Visits & routines</div>
        </div>

        <div className="kpi-card" onClick={() => onNavigate('medications')} style={{ cursor: 'pointer' }}>
          <div className="kpi-label"><AlertTriangle size={14} style={{ verticalAlign: '-2px' }} /> Active Alerts</div>
          <div className="kpi-value" style={{ color: (counters.lowStockMeds + counters.escalatedDuties + counters.activeSOS) > 0 ? '#b84e31' : 'var(--success)' }}>
            <OdometerNumber value={counters.lowStockMeds + counters.escalatedDuties + counters.activeSOS} />
          </div>
          <div className="kpi-sub">{counters.lowStockMeds} refills • {counters.escalatedDuties} escalations</div>
        </div>
      </section>

      {/* 3. Single Clean 2-Column Summary: Health Snapshot + Recent Activity */}
      <section className="fit-bento-pair">
        <div className="fit-pill-card" style={{ minHeight: 270, padding: '2.2rem 2.6rem' }}>
          <SunburstBg color="#000000" rayCount={32} />
          <div style={{ position: 'relative', zIndex: 2 }}>
            <span className="kpi-label">Latest Health Snapshot</span>
            {latestVital && (
              <div style={{ display: 'flex', gap: '1.5rem', justifyContent: 'center', flexWrap: 'wrap', marginTop: '1rem' }}>
                <div>
                  <div className="kpi-label">BP</div>
                  <strong className="display-font" style={{ fontSize: '1.75rem' }}>{latestVital.systolic}/{latestVital.diastolic}</strong>
                </div>
                <div>
                  <div className="kpi-label">Sugar</div>
                  <strong className="display-font" style={{ fontSize: '1.75rem' }}>{latestVital.bloodSugar}</strong>
                </div>
                <div>
                  <div className="kpi-label">Weight</div>
                  <strong className="display-font" style={{ fontSize: '1.75rem' }}>{latestVital.weight}kg</strong>
                </div>
              </div>
            )}
          </div>

          <div style={{ position: 'relative', zIndex: 2, display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center', marginTop: '1rem' }}>
            <a href={`tel:${elder?.primaryDoctor?.phone}`} className="btn btn-secondary btn-sm">
              <PhoneCall size={14} /> {elder?.primaryDoctor?.name}
            </a>
            <FitButton label="View Vitals" onClick={() => onNavigate('vitals')} />
          </div>
        </div>

        <div className="fit-sharp-card" style={{ minHeight: 270 }}>
          <div>
            <div className="card-header" style={{ marginBottom: '0.85rem' }}>
              <h2 className="card-title"><Activity size={19} /> Recent Activity</h2>
              <FitButton label="Full Log" onClick={() => onNavigate('activity')} />
            </div>
            <div className="item-list">
              {(recentActivity || []).slice(0, 3).map((log) => (
                <div key={log._id} className="list-row" style={{ padding: '0.75rem 0.95rem' }}>
                  <div>
                    <strong>{log.action}</strong>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                      {log.actor} • {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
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
      </section>
    </>
  );
}
