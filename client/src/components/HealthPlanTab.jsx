import React, { useEffect, useState } from 'react';
import { Utensils, Dumbbell, Syringe, Building2, CheckCircle2, Plus, Trash2, Phone } from 'lucide-react';
import { apiRequest } from '../api/client';

export default function HealthPlanTab({ onDataChanged, notify }) {
  const [plan, setPlan] = useState([]);
  const [vaccines, setVaccines] = useState([]);
  const [insuranceData, setInsuranceData] = useState({ insurance: {}, primaryDoctor: {}, bloodGroup: '', allergies: [] });

  const [newPlan, setNewPlan] = useState({ kind: 'diet', title: '', time: '11:00 AM', details: '', caloriesOrDuration: '' });
  const [newVac, setNewVac] = useState({ name: '', dateGiven: '', nextDueDate: '', provider: '', status: 'completed', notes: '' });

  async function load() {
    try {
      const [p, v, ins] = await Promise.all([
        apiRequest('/api/health/diet-exercise'),
        apiRequest('/api/health/vaccinations'),
        apiRequest('/api/health/insurance'),
      ]);
      setPlan(p);
      setVaccines(v);
      setInsuranceData(ins);
    } catch (err) {
      notify(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function togglePlan(id) {
    try {
      await apiRequest(`/api/health/diet-exercise/${id}/toggle`, { method: 'PATCH' });
      await load();
      onDataChanged();
    } catch (err) {
      notify(err.message);
    }
  }

  async function addPlanItem(e) {
    e.preventDefault();
    try {
      await apiRequest('/api/health/diet-exercise', { method: 'POST', body: newPlan });
      setNewPlan({ kind: 'diet', title: '', time: '11:00 AM', details: '', caloriesOrDuration: '' });
      await load();
      notify('Added to diet & exercise plan');
    } catch (err) {
      notify(err.message);
    }
  }

  async function addVaccine(e) {
    e.preventDefault();
    try {
      await apiRequest('/api/health/vaccinations', { method: 'POST', body: newVac });
      setNewVac({ name: '', dateGiven: '', nextDueDate: '', provider: '', status: 'completed', notes: '' });
      await load();
      notify('Vaccination record added');
    } catch (err) {
      notify(err.message);
    }
  }

  const meals = plan.filter((i) => i.kind === 'diet');
  const exercises = plan.filter((i) => i.kind === 'exercise');

  return (
    <>
      {/* Diet & Exercise Plan */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title"><Utensils size={20} /> Daily Diet Plan</h2>
            <span className="badge badge-info">Diabetic & Low-Sodium</span>
          </div>
          <div className="item-list">
            {meals.map((m) => (
              <div key={m._id} className="list-row">
                <div>
                  <strong style={{ textDecoration: m.completed ? 'line-through' : 'none' }}>{m.title}</strong>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    {m.time} • {m.caloriesOrDuration} • {m.details}
                  </div>
                </div>
                <button className={`btn btn-sm ${m.completed ? 'btn-success' : 'btn-secondary'}`} onClick={() => togglePlan(m._id)}>
                  <CheckCircle2 size={14} /> {m.completed ? 'Done' : 'Mark'}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title"><Dumbbell size={20} /> Gentle Exercise Plan</h2>
            <span className="badge badge-success">Mobility & Balance</span>
          </div>
          <div className="item-list">
            {exercises.map((ex) => (
              <div key={ex._id} className="list-row">
                <div>
                  <strong style={{ textDecoration: ex.completed ? 'line-through' : 'none' }}>{ex.title}</strong>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    {ex.time} • {ex.caloriesOrDuration} • {ex.details}
                  </div>
                </div>
                <button className={`btn btn-sm ${ex.completed ? 'btn-success' : 'btn-secondary'}`} onClick={() => togglePlan(ex._id)}>
                  <CheckCircle2 size={14} /> {ex.completed ? 'Done' : 'Mark'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Add Diet / Exercise Item */}
      <div className="card">
        <h3 className="card-title" style={{ marginBottom: '0.9rem' }}><Plus size={18} /> Add Meal or Exercise</h3>
        <form onSubmit={addPlanItem} className="form-grid">
          <select className="select" value={newPlan.kind} onChange={(e) => setNewPlan({ ...newPlan, kind: e.target.value })}>
            <option value="diet">Diet / Meal</option>
            <option value="exercise">Exercise / Physio</option>
          </select>
          <input className="input" placeholder="Title" value={newPlan.title} onChange={(e) => setNewPlan({ ...newPlan, title: e.target.value })} required />
          <input className="input" placeholder="Time (e.g. 04:00 PM)" value={newPlan.time} onChange={(e) => setNewPlan({ ...newPlan, time: e.target.value })} />
          <input className="input" placeholder="kcal or mins" value={newPlan.caloriesOrDuration} onChange={(e) => setNewPlan({ ...newPlan, caloriesOrDuration: e.target.value })} />
          <input className="input" placeholder="Notes / details" value={newPlan.details} onChange={(e) => setNewPlan({ ...newPlan, details: e.target.value })} />
          <button className="btn btn-primary" type="submit"><Plus size={15} /> Add</button>
        </form>
      </div>

      {/* Vaccination Records */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title"><Syringe size={20} /> Vaccination Records</h2>
        </div>
        <div className="item-list" style={{ marginBottom: '1rem' }}>
          {vaccines.map((v) => (
            <div key={v._id} className="list-row">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <strong>{v.name}</strong>
                  <span className={`badge ${v.status === 'completed' ? 'badge-success' : 'badge-warning'}`}>{v.status}</span>
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Given: {v.dateGiven || '—'} • Next Due: <strong>{v.nextDueDate || '—'}</strong> • {v.provider}
                </div>
                {v.notes && <div style={{ fontSize: '0.8rem' }}>{v.notes}</div>}
              </div>
              <button
                className="btn btn-secondary btn-sm"
                onClick={async () => {
                  await apiRequest(`/api/health/vaccinations/${v._id}`, { method: 'DELETE' });
                  load();
                  notify('Vaccination record removed');
                }}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
        <form onSubmit={addVaccine} className="form-grid">
          <input className="input" placeholder="Vaccine name" value={newVac.name} onChange={(e) => setNewVac({ ...newVac, name: e.target.value })} required />
          <input className="input" type="date" value={newVac.dateGiven} onChange={(e) => setNewVac({ ...newVac, dateGiven: e.target.value })} />
          <input className="input" type="date" value={newVac.nextDueDate} onChange={(e) => setNewVac({ ...newVac, nextDueDate: e.target.value })} />
          <input className="input" placeholder="Hospital / Clinic" value={newVac.provider} onChange={(e) => setNewVac({ ...newVac, provider: e.target.value })} />
          <select className="select" value={newVac.status} onChange={(e) => setNewVac({ ...newVac, status: e.target.value })}>
            <option value="completed">Completed</option>
            <option value="due-soon">Due Soon</option>
            <option value="scheduled">Scheduled</option>
          </select>
          <button className="btn btn-primary" type="submit"><Plus size={15} /> Add Vaccine</button>
        </form>
      </div>

      {/* Insurance & Hospital Details */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title"><Building2 size={20} /> Insurance & Cashless Hospital Details</h2>
          <span className="badge badge-info">Blood Group: {insuranceData.bloodGroup || 'B+'}</span>
        </div>
        <div className="grid-2">
          <div className="list-row" style={{ flexDirection: 'column', gap: '0.45rem' }}>
            <span className="kpi-label">Health Insurance Policy</span>
            <strong>{insuranceData.insurance?.provider}</strong>
            <div>Policy No: <code>{insuranceData.insurance?.policyNumber}</code></div>
            <div>Coverage: <strong>{insuranceData.insurance?.coverageAmount}</strong> • Valid until: {insuranceData.insurance?.validUntil}</div>
            <div>
              TPA Helpline:{' '}
              <a href={`tel:${insuranceData.insurance?.tpaHelpline}`} className="btn btn-secondary btn-sm" style={{ marginLeft: '0.3rem' }}>
                <Phone size={13} /> {insuranceData.insurance?.tpaHelpline}
              </a>
            </div>
          </div>

          <div className="list-row" style={{ flexDirection: 'column', gap: '0.45rem' }}>
            <span className="kpi-label">Preferred Cashless Hospitals & Primary Doctor</span>
            <strong>{insuranceData.primaryDoctor?.name} ({insuranceData.primaryDoctor?.specialty})</strong>
            <div>{insuranceData.primaryDoctor?.hospital} — <a href={`tel:${insuranceData.primaryDoctor?.phone}`}>{insuranceData.primaryDoctor?.phone}</a></div>
            <ul style={{ paddingLeft: '1.15rem', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              {(insuranceData.insurance?.cashlessHospitals || []).map((h) => <li key={h}>{h}</li>)}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
