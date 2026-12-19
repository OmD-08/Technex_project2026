import React, { useEffect, useState } from 'react';
import {
  Pill, ClipboardCheck, CalendarClock, AlertTriangle,
  Star, PhoneCall, Sparkles, Activity
} from 'lucide-react';
import { speakText } from '../utils/speech';
import { SunburstBg, RevealText, OdometerNumber, FitButton } from './MotionEffects';

export default function DashboardTab({ dashboard, t, lang, onNavigate, onOpenSOS, notify }) {
  const [parallaxY, setParallaxY] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      setParallaxY(Math.min(48, window.scrollY * 0.14));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!dashboard) return <div className="card">Loading Care Pilot R3 dashboard...</div>;
  const { elder, counters, latestVital, recentActivity } = dashboard;

  function speakBriefing() {
    const summary = `Care Pilot daily briefing for ${elder?.name || 'your elder'}. ${counters.takenMeds} of ${counters.totalMeds} medications taken, ${counters.missedMeds} missed, and ${counters.lowStockMeds} low stock alerts. ${counters.completedDuties} of ${counters.totalDuties} family duties are completed. Latest blood pressure is ${latestVital?.systolic || 128} over ${latestVital?.diastolic || 80}, and blood sugar is ${latestVital?.bloodSugar || 118}.`;
    const ok = speakText(summary, lang);
    notify(ok ? 'Reading daily care briefing aloud...' : 'Voice synthesis is not supported in this browser.');
  }

  const adherenceScore = counters.totalMeds
    ? Math.min(10, Number((8.4 + (counters.takenMeds / counters.totalMeds) * 1.6).toFixed(1)))
    : 9.8;

  const tickerItems = [
    `PS ID: R3 • HOME-BASED ELDER CARE`,
    `PATIENT: ${elder?.name || 'MRS. SAVITA DESHMUKH'} (AGE ${elder?.age || 72})`,
    `BLOOD GROUP: ${elder?.bloodGroup || 'B+'}`,
    `ALLERGIES: ${(elder?.allergies || []).join(', ') || 'NONE'}`,
    `DOCTOR: ${elder?.primaryDoctor?.name || 'DR. ARVIND KULKARNI'}`,
    `AMBULANCE: 108 • EMERGENCY: 112 • HELPLINE: 102`,
  ];

  return (
    <>
      {/* 1. FitLab Signature Dark Hero (#000000) with Rotating Sunburst, Star Rating & Parallax */}
      <section className="fit-hero theme-dark">
        <SunburstBg color="#ececec" rayCount={56} />
        <div
          className="fit-hero-inner"
          style={{ transform: `translate3d(0, ${parallaxY}px, 0)`, transition: 'transform 0.08s linear' }}
        >
          <div className="fit-rating-pill">
            <Star size={16} fill="#b89431" color="#b89431" />
            <span className="fit-rating-score">{adherenceScore}</span>
            <span style={{ opacity: 0.7 }}>/10 Care Score • PS ID: R3</span>
          </div>

          <h1 className="fit-hero-title">
            <RevealText text="WHERE ELDER CARE FEELS PERSONAL" />
          </h1>

          <p className="fit-hero-sub">
            Coordinated daily assistance for <strong>{elder?.name}</strong> — uniting medications, family duties,
            handovers, live vitals, and instant SOS response in one privacy-first platform.
          </p>

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            {(elder?.conditions || []).map((c) => (
              <span key={c} className="fit-tag">
                <span className="fit-tag-dot" />
                <span className="fit-tag-label">{c}</span>
              </span>
            ))}
          </div>

          <div className="row-actions" style={{ marginTop: '0.5rem', gap: '1.5rem' }}>
            <FitButton label={t.quickVoice} onClick={speakBriefing} />
            <FitButton label={t.triggerSosNow} variant="brand" onClick={onOpenSOS} />
          </div>
        </div>
      </section>

      {/* 2. Continuous Moving Ticker Strip */}
      <div className="fit-ticker" aria-label="Care highlights ticker">
        <div className="fit-ticker-track">
          {[...tickerItems, ...tickerItems].map((item, idx) => (
            <span key={idx}>
              <span style={{ color: '#b84e31', marginRight: '0.6rem' }}>●</span>
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* 3. FitLab Odometer KPI Grid (4px architectural gap) */}
      <section className="kpi-grid">
        <div className="kpi-card" onClick={() => onNavigate('medications')} style={{ cursor: 'pointer' }}>
          <div className="kpi-label"><Pill size={13} style={{ verticalAlign: '-2px' }} /> {t.counters.medsTaken}</div>
          <div className="kpi-value">
            <OdometerNumber value={counters.takenMeds} /> / {counters.totalMeds}
          </div>
          <div className="kpi-sub">
            {counters.pendingMeds} pending • <strong style={{ color: counters.missedMeds ? 'var(--danger)' : 'inherit' }}>{counters.missedMeds} missed</strong>
          </div>
        </div>

        <div className="kpi-card" onClick={() => onNavigate('duties')} style={{ cursor: 'pointer' }}>
          <div className="kpi-label"><ClipboardCheck size={13} style={{ verticalAlign: '-2px' }} /> {t.counters.dutiesDone}</div>
          <div className="kpi-value">
            <OdometerNumber value={counters.completedDuties} /> / {counters.totalDuties}
          </div>
          <div className="kpi-sub">{counters.pendingDuties} active handovers • {counters.familyCount} members</div>
        </div>

        <div className="kpi-card" onClick={() => onNavigate('routines')} style={{ cursor: 'pointer' }}>
          <div className="kpi-label"><CalendarClock size={13} style={{ verticalAlign: '-2px' }} /> {t.counters.upcomingVisits}</div>
          <div className="kpi-value">
            <OdometerNumber value={counters.upcomingAppointments} />
          </div>
          <div className="kpi-sub">Doctor visits & daily home routines</div>
        </div>

        <div className="kpi-card" onClick={() => onNavigate('medications')} style={{ cursor: 'pointer' }}>
          <div className="kpi-label"><AlertTriangle size={13} style={{ verticalAlign: '-2px' }} /> {t.counters.alerts}</div>
          <div className="kpi-value" style={{ color: (counters.lowStockMeds + counters.escalatedDuties + counters.activeSOS) > 0 ? '#b84e31' : 'var(--success)' }}>
            <OdometerNumber value={counters.lowStockMeds + counters.escalatedDuties + counters.activeSOS} />
          </div>
          <div className="kpi-sub">{counters.lowStockMeds} refills • {counters.escalatedDuties} escalations • {counters.activeSOS} SOS</div>
        </div>
      </section>

      {/* 4. FitLab 1fr 1fr Signature Pill Card + Sharp Card Pair */}
      <section className="fit-bento-pair">
        <div className="fit-pill-card">
          <SunburstBg color="#000000" rayCount={36} />
          <div style={{ position: 'relative', zIndex: 2 }}>
            <span className="kpi-label">Family Coordination Circle</span>
            <h2 style={{ fontSize: 'clamp(1.6rem, 2.8vw, 2.3rem)', marginTop: '0.45rem' }}>
              3-SHIFT CARE HANDOVER
            </h2>
          </div>

          <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexWrap: 'wrap', gap: '0.6rem', justifyContent: 'center', margin: '1rem 0' }}>
            <span className="fit-tag"><span className="fit-tag-dot" /><span className="fit-tag-label">Morning • Om</span></span>
            <span className="fit-tag"><span className="fit-tag-dot" /><span className="fit-tag-label">Afternoon • Priya</span></span>
            <span className="fit-tag"><span className="fit-tag-dot" /><span className="fit-tag-label">Evening • Kartik</span></span>
          </div>

          <div style={{ position: 'relative', zIndex: 2 }}>
            <FitButton label="Manage Family Duties" onClick={() => onNavigate('duties')} />
          </div>
        </div>

        <div className="fit-sharp-card">
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
              <span className="kpi-label">Live Health Snapshot</span>
              <span className="badge badge-info">Wearable Synced</span>
            </div>
            <h2 style={{ fontSize: 'clamp(1.5rem, 2.5vw, 2.1rem)', marginBottom: '1rem' }}>
              VITALS & PHYSICIAN
            </h2>

            {latestVital && (
              <div className="grid-3" style={{ marginBottom: '1rem' }}>
                <div className="list-row" style={{ flexDirection: 'column', gap: '0.15rem' }}>
                  <span className="kpi-label">Blood Pressure</span>
                  <strong className="display-font" style={{ fontSize: '1.45rem' }}>{latestVital.systolic}/{latestVital.diastolic}</strong>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>mmHg</span>
                </div>
                <div className="list-row" style={{ flexDirection: 'column', gap: '0.15rem' }}>
                  <span className="kpi-label">Blood Sugar</span>
                  <strong className="display-font" style={{ fontSize: '1.45rem' }}>{latestVital.bloodSugar}</strong>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>mg/dL</span>
                </div>
                <div className="list-row" style={{ flexDirection: 'column', gap: '0.15rem' }}>
                  <span className="kpi-label">Weight / SpO2</span>
                  <strong className="display-font" style={{ fontSize: '1.45rem' }}>{latestVital.weight}kg</strong>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>SpO2 {latestVital.spo2 || 98}%</span>
                </div>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <a href={`tel:${elder?.primaryDoctor?.phone}`} className="btn btn-secondary btn-sm">
              <PhoneCall size={14} /> {elder?.primaryDoctor?.name}
            </a>
            <FitButton label="Open Vitals & Charts" onClick={() => onNavigate('vitals')} />
          </div>
        </div>
      </section>

      {/* 5. FitLab Terracotta Brand Band (#B84E31) + Slate-Teal Block (#6C98A3) */}
      <section className="fit-brand-band">
        <div style={{ maxWidth: 560 }}>
          <div style={{ fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.14em', opacity: 0.85, fontWeight: 600 }}>
            AI Care Intelligence & Monthly Insights
          </div>
          <h2 style={{ fontSize: 'clamp(1.7rem, 3vw, 2.5rem)', margin: '0.35rem 0 0.55rem', color: '#ffffff' }}>
            ASK CARE PILOT AI OR EXPORT REPORTS
          </h2>
          <p style={{ fontSize: '0.92rem', opacity: 0.92 }}>
            Instant drug-interaction checks, missed-dose guidance, caregiver accountability charts, and one-click CSV/PDF monthly care reports.
          </p>
        </div>
        <div className="fit-teal-block" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button className="fit-pill" onClick={() => onNavigate('assistant')}>
            <Sparkles size={15} /> Open AI Assistant
          </button>
          <button className="fit-pill active" onClick={() => onNavigate('reports')}>
            Monthly Reports
          </button>
        </div>
      </section>

      {/* 6. Recent Family Activity Feed */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title"><Activity size={20} /> Recent Family Activity</h2>
          <FitButton label="View Full Audit Log" onClick={() => onNavigate('activity')} />
        </div>
        <div className="item-list">
          {(recentActivity || []).slice(0, 5).map((log) => (
            <div key={log._id} className="list-row">
              <div>
                <strong>{log.action}</strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  By {log.actor} • {new Date(log.timestamp).toLocaleString()}
                </div>
              </div>
              <span className={`badge ${log.category === 'sos' || log.category === 'escalation' ? 'badge-danger' : 'badge-neutral'}`}>
                {log.category}
              </span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
