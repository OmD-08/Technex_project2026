import React, { useMemo, useState } from 'react';
import {
  Building2, Users, Pill, ClipboardList, ShieldAlert, Search,
  Check, HeartPulse, Droplets, Activity, Clock, AlertTriangle,
  Plus, ArrowRightLeft, Stethoscope, BedDouble, CheckCircle2
} from 'lucide-react';

const INITIAL_PATIENTS = [
  {
    id: 'p-101',
    bed: 'G-101',
    ward: 'Geriatric Wing A',
    name: 'Mrs. Savita Deshmukh',
    age: 72,
    diagnosis: 'Hypertension & Type 2 Diabetes',
    doctor: 'Dr. Arvind Kulkarni',
    nurse: 'Nurse Anjali M.',
    status: 'stable',
    fallRisk: 'Low',
    bp: '128/80',
    sugar: 118,
    spo2: 98,
    hr: 72,
    allergies: 'Penicillin',
    dischargeReady: true,
    lastChecked: '10 mins ago',
  },
  {
    id: 'p-102',
    bed: 'G-102',
    ward: 'Geriatric Wing A',
    name: 'Mr. Prabhakar Joshi',
    age: 79,
    diagnosis: 'Post-Hip Replacement & Atrial Fibrillation',
    doctor: 'Dr. Meera Nair',
    nurse: 'Nurse Rohit S.',
    status: 'critical',
    fallRisk: 'High',
    bp: '154/94',
    sugar: 162,
    spo2: 94,
    hr: 96,
    allergies: 'Sulfa drugs',
    dischargeReady: false,
    lastChecked: '4 mins ago',
  },
  {
    id: 'p-103',
    bed: 'G-103',
    ward: 'Geriatric Wing A',
    name: 'Mrs. Kamalabai Patil',
    age: 76,
    diagnosis: 'COPD & Osteoarthritis',
    doctor: 'Dr. Arvind Kulkarni',
    nurse: 'Nurse Anjali M.',
    status: 'watch',
    fallRisk: 'Medium',
    bp: '136/86',
    sugar: 132,
    spo2: 93,
    hr: 84,
    allergies: 'None known',
    dischargeReady: false,
    lastChecked: '18 mins ago',
  },
  {
    id: 'p-104',
    bed: 'G-104',
    ward: 'Geriatric Wing B',
    name: 'Mr. Vasant Rao',
    age: 81,
    diagnosis: 'Mild Cognitive Impairment & CKD Stage 2',
    doctor: 'Dr. Sneha Gokhale',
    nurse: 'Nurse Kavita D.',
    status: 'stable',
    fallRisk: 'High',
    bp: '124/78',
    sugar: 109,
    spo2: 97,
    hr: 70,
    allergies: 'NSAIDs / Ibuprofen',
    dischargeReady: false,
    lastChecked: '22 mins ago',
  },
  {
    id: 'p-105',
    bed: 'G-105',
    ward: 'Geriatric Wing B',
    name: 'Mrs. Sunanda Kulkarni',
    age: 69,
    diagnosis: 'Post-Cataract Recovery & Hypothyroidism',
    doctor: 'Dr. Meera Nair',
    nurse: 'Nurse Kavita D.',
    status: 'stable',
    fallRisk: 'Low',
    bp: '120/76',
    sugar: 104,
    spo2: 99,
    hr: 68,
    allergies: 'None known',
    dischargeReady: true,
    lastChecked: '15 mins ago',
  },
  {
    id: 'p-106',
    bed: 'G-106',
    ward: 'Geriatric Wing B',
    name: 'Mr. Harishchandra Kale',
    age: 84,
    diagnosis: 'Congestive Heart Failure (Monitoring)',
    doctor: 'Dr. Sneha Gokhale',
    nurse: 'Nurse Rohit S.',
    status: 'watch',
    fallRisk: 'High',
    bp: '144/88',
    sugar: 148,
    spo2: 95,
    hr: 88,
    allergies: 'Aspirin',
    dischargeReady: false,
    lastChecked: '7 mins ago',
  },
];

const INITIAL_MAR = [
  { id: 'mar-1', bed: 'G-101', patient: 'Mrs. Savita Deshmukh', medicine: 'Metformin 500mg', content: 'Metformin Hydrochloride 500mg', time: '08:00 AM', route: 'Oral', stockDays: 18, administered: true, by: 'Nurse Anjali M.' },
  { id: 'mar-2', bed: 'G-102', patient: 'Mr. Prabhakar Joshi', medicine: 'Amlodipine 5mg', content: 'Amlodipine Besylate 5mg', time: '08:30 AM', route: 'Oral', stockDays: 4, administered: false, by: null },
  { id: 'mar-3', bed: 'G-102', patient: 'Mr. Prabhakar Joshi', medicine: 'Apixaban 2.5mg', content: 'Apixaban (Anticoagulant) 2.5mg', time: '09:00 AM', route: 'Oral', stockDays: 9, administered: true, by: 'Nurse Rohit S.' },
  { id: 'mar-4', bed: 'G-103', patient: 'Mrs. Kamalabai Patil', medicine: 'Budecort Nebulizer', content: 'Budesonide 0.5mg Inhalation', time: '10:00 AM', route: 'Inhaled', stockDays: 3, administered: false, by: null },
  { id: 'mar-5', bed: 'G-104', patient: 'Mr. Vasant Rao', medicine: 'Donepezil 5mg', content: 'Donepezil Hydrochloride 5mg', time: '01:00 PM', route: 'Oral', stockDays: 14, administered: false, by: null },
  { id: 'mar-6', bed: 'G-106', patient: 'Mr. Harishchandra Kale', medicine: 'Furosemide 40mg', content: 'Furosemide (Loop Diuretic) 40mg', time: '01:30 PM', route: 'Oral', stockDays: 6, administered: true, by: 'Nurse Rohit S.' },
];

const INITIAL_HANDOVERS = [
  {
    id: 'h-1',
    shift: 'Morning → Afternoon',
    from: 'Nurse Anjali M.',
    to: 'Nurse Rohit S.',
    bed: 'G-102',
    priority: 'High',
    situation: 'Mr. Prabhakar Joshi (G-102) BP rose to 154/94 mmHg after physiotherapy.',
    assessment: 'Patient alert, no chest pain. Pending 08:30 AM Amlodipine 5mg dose.',
    recommendation: 'Administer scheduled Amlodipine, recheck BP in 30 mins, notify Dr. Meera Nair if >150 systolic.',
    time: 'Today, 01:45 PM',
  },
  {
    id: 'h-2',
    shift: 'Morning → Afternoon',
    from: 'Nurse Kavita D.',
    to: 'Nurse Anjali M.',
    bed: 'G-101',
    priority: 'Normal',
    situation: 'Mrs. Savita Deshmukh (G-101) vitals stable (BP 128/80, Sugar 118).',
    assessment: 'Cleared for home discharge by Dr. Arvind Kulkarni.',
    recommendation: 'Sync medication timetable to Family Household Edition before 4:00 PM discharge.',
    time: 'Today, 01:15 PM',
  },
];

export default function HospitalPortal({ notify, onSwitchToHousehold }) {
  const [section, setSection] = useState('ward'); // 'ward' | 'mar' | 'handover' | 'emergency'
  const [patients, setPatients] = useState(INITIAL_PATIENTS);
  const [marList, setMarList] = useState(INITIAL_MAR);
  const [handovers, setHandovers] = useState(INITIAL_HANDOVERS);

  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [expandedMarId, setExpandedMarId] = useState(null);
  const [activeCode, setActiveCode] = useState(null);

  const [newHandover, setNewHandover] = useState({
    bed: 'G-102',
    from: 'Nurse Rohit S.',
    to: 'Nurse Kavita D.',
    priority: 'Normal',
    situation: '',
    recommendation: '',
  });

  const filteredPatients = useMemo(() => {
    return patients.filter((p) => {
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'discharge' ? p.dischargeReady : p.status === statusFilter);
      const q = search.trim().toLowerCase();
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.bed.toLowerCase().includes(q) ||
        p.diagnosis.toLowerCase().includes(q) ||
        p.nurse.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [patients, statusFilter, search]);

  const criticalCount = patients.filter((p) => p.status === 'critical' || p.status === 'watch').length;
  const administeredCount = marList.filter((m) => m.administered).length;
  const marCompliance = marList.length ? Math.round((administeredCount / marList.length) * 100) : 100;
  const dischargeCount = patients.filter((p) => p.dischargeReady).length;

  function toggleMarAdministered(id) {
    setMarList((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const next = !item.administered;
        notify(
          next
            ? `Administered ${item.medicine} to ${item.patient} (${item.bed})`
            : `Marked ${item.medicine} as pending for ${item.bed}`
        );
        return { ...item, administered: next, by: next ? 'On-Duty Nurse' : null };
      })
    );
  }

  function restockWardMed(id) {
    setMarList((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        notify(`Pharmacy restock requested for ${item.medicine} (+15 days supply)`);
        return { ...item, stockDays: item.stockDays + 15 };
      })
    );
  }

  function handleAddHandover(e) {
    e.preventDefault();
    if (!newHandover.situation.trim()) return;
    const entry = {
      id: `h-${Date.now()}`,
      shift: 'Afternoon → Night',
      from: newHandover.from,
      to: newHandover.to,
      bed: newHandover.bed,
      priority: newHandover.priority,
      situation: newHandover.situation.trim(),
      assessment: 'Logged via Care Pilot Clinical Handover',
      recommendation: newHandover.recommendation.trim() || 'Continue scheduled ward monitoring.',
      time: 'Just now',
    };
    setHandovers((prev) => [entry, ...prev]);
    setNewHandover({ ...newHandover, situation: '', recommendation: '' });
    notify(`SBAR handover logged for Bed ${entry.bed}`);
  }

  function triggerCodeBlue(patient) {
    setActiveCode({
      bed: patient.bed,
      patient: patient.name,
      ward: patient.ward,
      time: new Date().toLocaleTimeString(),
    });
    notify(`CODE BLUE broadcast for ${patient.bed} — ${patient.name}`);
  }

  function transferToHousehold(patient) {
    notify(`Synced ${patient.name}'s discharge plan to Family Household Mode!`);
    setPatients((prev) =>
      prev.map((p) => (p.id === patient.id ? { ...p, dischargeReady: false, status: 'stable' } : p))
    );
    if (onSwitchToHousehold) onSwitchToHousehold();
  }

  return (
    <div className="hospital-portal">
      {/* Hospital Header Banner */}
      <section className="hospital-banner">
        <div>
          <div className="hospital-eyebrow">
            <Building2 size={15} /> Care Pilot Clinical • Geriatric Ward Command Center
          </div>
          <h1 className="hospital-title">Hospital & Elder-Care Facility Portal</h1>
          <p className="hospital-sub">
            Multi-patient ward monitoring, digital Medication Administration Records (MAR), SBAR nurse shift handovers, and seamless Hospital-to-Home family discharge.
          </p>
        </div>
        <div className="hospital-banner-actions">
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => setSection('emergency')}
          >
            <ShieldAlert size={16} /> Code Blue / Rapid Response
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onSwitchToHousehold}
          >
            <ArrowRightLeft size={16} /> Switch to Household
          </button>
        </div>
      </section>

      {/* Active Code Blue Alert Strip */}
      {activeCode && (
        <div className="alert-box alert-danger" style={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <ShieldAlert size={22} />
            <div>
              <strong>ACTIVE CODE BLUE — Bed {activeCode.bed} ({activeCode.patient})</strong>
              <div style={{ fontSize: '0.88rem' }}>{activeCode.ward} • Alerted Rapid Response Team at {activeCode.time}</div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setActiveCode(null);
              notify('Code Blue cleared and logged.');
            }}
          >
            Resolve Alert
          </button>
        </div>
      )}

      {/* Clinical KPI Strip */}
      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label"><BedDouble size={15} /> Admitted Seniors</div>
          <div className="kpi-value">{patients.length} / 8</div>
          <div className="kpi-sub">Geriatric Wing A & B • 75% occupancy</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label"><AlertTriangle size={15} /> Critical / Watch</div>
          <div className="kpi-value" style={{ color: criticalCount ? 'var(--danger)' : 'var(--success)' }}>
            {criticalCount}
          </div>
          <div className="kpi-sub">Requires priority vitals check</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label"><Pill size={15} /> MAR Compliance</div>
          <div className="kpi-value" style={{ color: 'var(--success)' }}>{marCompliance}%</div>
          <div className="kpi-sub">{administeredCount} of {marList.length} shift doses given</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label"><CheckCircle2 size={15} /> Discharge Ready</div>
          <div className="kpi-value">{dischargeCount}</div>
          <div className="kpi-sub">Ready for Hospital-to-Home handoff</div>
        </div>
      </section>

      {/* Clinical Module Tabs */}
      <div className="hospital-tabs" role="tablist">
        <button
          type="button"
          className={`hospital-tab ${section === 'ward' ? 'active' : ''}`}
          onClick={() => setSection('ward')}
        >
          <Users size={16} /> Ward Bed Board ({patients.length})
        </button>
        <button
          type="button"
          className={`hospital-tab ${section === 'mar' ? 'active' : ''}`}
          onClick={() => setSection('mar')}
        >
          <Pill size={16} /> Digital MAR ({administeredCount}/{marList.length})
        </button>
        <button
          type="button"
          className={`hospital-tab ${section === 'handover' ? 'active' : ''}`}
          onClick={() => setSection('handover')}
        >
          <ClipboardList size={16} /> SBAR Shift Handover ({handovers.length})
        </button>
        <button
          type="button"
          className={`hospital-tab ${section === 'emergency' ? 'active' : ''}`}
          onClick={() => setSection('emergency')}
        >
          <ShieldAlert size={16} /> Code Blue & Discharge
        </button>
      </div>

      {/* VIEW 1: WARD BED BOARD */}
      {section === 'ward' && (
        <section className="elder-block">
          <div className="hospital-filter-bar">
            <div className="hospital-search-wrap">
              <Search size={16} />
              <input
                className="input"
                style={{ paddingLeft: '2.35rem' }}
                placeholder="Search by bed, patient, diagnosis, or assigned nurse..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="row-actions">
              {[
                { id: 'all', label: 'All Beds' },
                { id: 'critical', label: 'Critical' },
                { id: 'watch', label: 'Watch' },
                { id: 'stable', label: 'Stable' },
                { id: 'discharge', label: 'Discharge Ready' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`btn btn-sm ${statusFilter === f.id ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setStatusFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="ward-grid">
            {filteredPatients.map((p) => (
              <div key={p.id} className={`ward-card status-${p.status}`}>
                <div className="ward-card-top">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <span className="bed-tag">{p.bed}</span>
                    <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)', fontWeight: 600 }}>{p.ward}</span>
                  </div>
                  <span
                    className={`badge ${
                      p.status === 'critical'
                        ? 'badge-danger'
                        : p.status === 'watch'
                          ? 'badge-warning'
                          : 'badge-success'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>

                <div>
                  <h3 style={{ fontSize: '1.22rem', marginBottom: '0.2rem' }}>
                    {p.name} <span style={{ fontWeight: 500, color: 'var(--text-muted)', fontSize: '0.96rem' }}>({p.age} yrs)</span>
                  </h3>
                  <div style={{ fontSize: '0.92rem', color: 'var(--text-muted)' }}>{p.diagnosis}</div>
                </div>

                <div className="ward-vitals-strip">
                  <div className="ward-vital-cell">
                    <small><HeartPulse size={12} /> BP</small>
                    <strong>{p.bp}</strong>
                  </div>
                  <div className="ward-vital-cell">
                    <small><Droplets size={12} /> Sugar</small>
                    <strong>{p.sugar}</strong>
                  </div>
                  <div className="ward-vital-cell">
                    <small><Activity size={12} /> SpO2</small>
                    <strong>{p.spo2}%</strong>
                  </div>
                  <div className="ward-vital-cell">
                    <small>Fall Risk</small>
                    <strong style={{ color: p.fallRisk === 'High' ? 'var(--danger)' : 'inherit' }}>{p.fallRisk}</strong>
                  </div>
                </div>

                <div className="ward-meta-lines">
                  <span><Stethoscope size={13} /> {p.doctor}</span>
                  <span><strong>Nurse:</strong> {p.nurse}</span>
                  <span><strong>Allergy:</strong> {p.allergies}</span>
                </div>

                <div className="ward-card-actions">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSection('mar')}>
                    Open MAR
                  </button>
                  {p.dischargeReady ? (
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => transferToHousehold(p)}>
                      <ArrowRightLeft size={14} /> Transfer to Home Care
                    </button>
                  ) : (
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => triggerCodeBlue(p)}>
                      Code Blue
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* VIEW 2: DIGITAL MAR (MEDICATION ADMINISTRATION RECORD) */}
      {section === 'mar' && (
        <section className="elder-block">
          <div className="elder-block-header">
            <div>
              <h2 className="elder-block-title"><Pill size={22} /> Ward Medication Administration Record (MAR)</h2>
              <p className="elder-block-sub">
                Tap the tick box to record nurse dose administration in real time and monitor ward pharmacy stock.
              </p>
            </div>
          </div>

          <div className="med-timetable">
            {marList.map((item) => {
              const isLow = item.stockDays <= 5;
              const isExpanded = expandedMarId === item.id;
              return (
                <div key={item.id} className={`med-row-wrap ${item.administered ? 'is-taken' : ''} ${isLow ? 'is-low' : ''}`}>
                  <div className="med-row-main">
                    <button
                      type="button"
                      className={`med-tick-btn ${item.administered ? 'checked' : ''}`}
                      onClick={() => toggleMarAdministered(item.id)}
                      aria-label={`Toggle ${item.medicine} for ${item.patient}`}
                    >
                      {item.administered && <Check size={24} strokeWidth={3} />}
                    </button>

                    <div className="med-info">
                      <div className="med-time-tag">
                        <span className="bed-tag" style={{ fontSize: '0.76rem', padding: '0.12rem 0.5rem' }}>{item.bed}</span>
                        <Clock size={14} /> {item.time} • {item.route}
                      </div>
                      <div className="med-name-line">
                        <strong className="med-name">{item.medicine}</strong>
                        <span className="med-dosage">— {item.patient}</span>
                        <span className={`badge ${item.administered ? 'badge-success' : 'badge-warning'}`}>
                          {item.administered ? `Given (${item.by})` : 'Due Now'}
                        </span>
                      </div>
                    </div>

                    <div className="med-right-blocks">
                      <button
                        type="button"
                        className={`med-content-btn ${isExpanded ? 'active' : ''}`}
                        onClick={() => setExpandedMarId(isExpanded ? null : item.id)}
                      >
                        Composition
                      </button>
                      <div className="med-stock-box">
                        <div className={`stock-days-badge ${isLow ? 'low' : 'ok'}`}>
                          <strong>{item.stockDays} days pharmacy stock</strong>
                          <span>{isLow ? 'Reorder recommended' : 'Stock healthy'}</span>
                        </div>
                        {isLow && (
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => restockWardMed(item.id)}>
                            +15d Pharmacy Refill
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="med-content-drawer">
                      <div className="med-content-item">
                        <small>Active Composition</small>
                        <strong>{item.content}</strong>
                      </div>
                      <div className="med-content-item">
                        <small>Route & Scheduled Time</small>
                        <strong>{item.route} • {item.time}</strong>
                      </div>
                      <div className="med-content-item">
                        <small>Verification Status</small>
                        <strong>{item.administered ? `Verified by ${item.by}` : 'Awaiting nurse sign-off'}</strong>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* VIEW 3: SBAR NURSE SHIFT HANDOVER */}
      {section === 'handover' && (
        <section className="elder-block">
          <div className="grid-2" style={{ gap: '1.25rem' }}>
            <form className="card" onSubmit={handleAddHandover} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <h3 className="card-title"><Plus size={18} /> Log SBAR Shift Handover</h3>
              <div className="form-grid">
                <div className="field">
                  <label>Patient Bed</label>
                  <select
                    className="select"
                    value={newHandover.bed}
                    onChange={(e) => setNewHandover({ ...newHandover, bed: e.target.value })}
                  >
                    {patients.map((p) => (
                      <option key={p.id} value={p.bed}>{p.bed} — {p.name}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Priority</label>
                  <select
                    className="select"
                    value={newHandover.priority}
                    onChange={(e) => setNewHandover({ ...newHandover, priority: e.target.value })}
                  >
                    <option value="Normal">Normal</option>
                    <option value="High">High Priority</option>
                  </select>
                </div>
                <div className="field">
                  <label>Outgoing Nurse</label>
                  <input
                    className="input"
                    value={newHandover.from}
                    onChange={(e) => setNewHandover({ ...newHandover, from: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Incoming Nurse</label>
                  <input
                    className="input"
                    value={newHandover.to}
                    onChange={(e) => setNewHandover({ ...newHandover, to: e.target.value })}
                  />
                </div>
              </div>
              <div className="field">
                <label>Situation & Clinical Note</label>
                <textarea
                  className="textarea"
                  rows={2}
                  placeholder="e.g. Patient BP elevated after evening walk, mild dizziness reported..."
                  value={newHandover.situation}
                  onChange={(e) => setNewHandover({ ...newHandover, situation: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label>Recommendation for Next Shift</label>
                <input
                  className="input"
                  placeholder="e.g. Recheck vitals at 8:00 PM and verify night insulin dose."
                  value={newHandover.recommendation}
                  onChange={(e) => setNewHandover({ ...newHandover, recommendation: e.target.value })}
                />
              </div>
              <button type="submit" className="btn btn-primary">Record Shift Handover</button>
            </form>

            <div className="item-list" style={{ gap: '0.85rem' }}>
              {handovers.map((h) => (
                <div key={h.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span className="bed-tag">{h.bed}</span>
                      <strong>{h.shift}</strong>
                    </div>
                    <span className={`badge ${h.priority === 'High' ? 'badge-danger' : 'badge-info'}`}>
                      {h.priority}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                    {h.from} → {h.to} • {h.time}
                  </div>
                  <div style={{ fontSize: '0.94rem' }}><strong>S:</strong> {h.situation}</div>
                  <div style={{ fontSize: '0.94rem' }}><strong>R:</strong> {h.recommendation}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* VIEW 4: CODE BLUE & HOSPITAL-TO-HOME DISCHARGE */}
      {section === 'emergency' && (
        <section className="elder-block">
          <div className="grid-2" style={{ gap: '1.25rem' }}>
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <h3 className="card-title"><ShieldAlert size={20} color="var(--danger)" /> Rapid Response / Code Blue</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                Trigger an immediate ward-wide alert to the on-call physician, ICU crash cart team, and floor nursing supervisor.
              </p>
              <div className="item-list">
                {patients.slice(0, 4).map((p) => (
                  <div key={p.id} className="list-row" style={{ alignItems: 'center' }}>
                    <div>
                      <strong>{p.bed} — {p.name}</strong>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                        BP {p.bp} • SpO2 {p.spo2}% • {p.nurse}
                      </div>
                    </div>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => triggerCodeBlue(p)}>
                      Trigger Code Blue
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <h3 className="card-title"><ArrowRightLeft size={20} /> Hospital-to-Home Discharge Sync</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                Continuity of care: export a discharged senior's medication timetable, vitals baseline, and doctor contacts directly into the family's <strong>Care Pilot Household Edition</strong>.
              </p>
              <div className="item-list">
                {patients.filter((p) => p.dischargeReady).map((p) => (
                  <div key={p.id} className="list-row" style={{ alignItems: 'center' }}>
                    <div>
                      <strong>{p.bed} — {p.name}</strong>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                        Cleared by {p.doctor} • Ready for family care
                      </div>
                    </div>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => transferToHousehold(p)}>
                      Sync to Household
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
