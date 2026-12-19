import React, { useEffect, useState } from 'react';
import { HeartPulse, Watch, Plus, Trash2 } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { apiRequest } from '../api/client';

export default function VitalsTab({ onDataChanged, notify }) {
  const [vitals, setVitals] = useState([]);
  const [wearable, setWearable] = useState({ provider: 'Google Fit', steps: 2450, sleepHours: 7.2, fallDetected: false, battery: '86%' });
  const [syncing, setSyncing] = useState(false);
  const [form, setForm] = useState({
    recordedAt: new Date().toISOString().split('T')[0],
    systolic: '',
    diastolic: '',
    bloodSugar: '',
    weight: '',
    heartRate: '',
    spo2: '',
    notes: '',
  });

  async function load() {
    try {
      const res = await apiRequest('/api/vitals');
      setVitals(res);
    } catch (err) {
      notify(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function addVital(e) {
    e.preventDefault();
    try {
      await apiRequest('/api/vitals', { method: 'POST', body: form });
      setForm({ ...form, systolic: '', diastolic: '', bloodSugar: '', weight: '', heartRate: '', spo2: '', notes: '' });
      await load();
      onDataChanged();
      notify('Vitals reading logged');
    } catch (err) {
      notify(err.message);
    }
  }

  async function syncWearable(provider) {
    setSyncing(true);
    try {
      const res = await apiRequest('/api/vitals/sync-wearable', { method: 'POST', body: { provider } });
      if (res.wearableSummary) setWearable(res.wearableSummary);
      await load();
      onDataChanged();
      notify(`Synced live health readings from ${provider}`);
    } catch (err) {
      notify(err.message);
    } finally {
      setSyncing(false);
    }
  }

  async function deleteVital(id) {
    try {
      await apiRequest(`/api/vitals/${id}`, { method: 'DELETE' });
      await load();
      onDataChanged();
      notify('Reading deleted');
    } catch (err) {
      notify(err.message);
    }
  }

  const latest = vitals[vitals.length - 1];

  return (
    <>
      {/* Wearables Health Monitoring Banner */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title"><Watch size={20} /> Health Monitoring (Wearables Sync)</h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Connect Google Fit or Apple Health smartwatch readings for heart rate, SpO2, steps, sleep, and fall-detection status.
            </p>
          </div>
          <div className="row-actions">
            <button className="btn btn-primary btn-sm" disabled={syncing} onClick={() => syncWearable('Google Fit')}>
              <Watch size={14} /> {syncing ? 'Syncing...' : 'Sync Google Fit'}
            </button>
            <button className="btn btn-secondary btn-sm" disabled={syncing} onClick={() => syncWearable('Apple Health')}>
              <Watch size={14} /> Sync Apple Health
            </button>
          </div>
        </div>
        <div className="kpi-grid">
          <div className="list-row" style={{ flexDirection: 'column', gap: '0.2rem' }}>
            <span className="kpi-label">Heart Rate</span>
            <strong style={{ fontSize: '1.4rem' }}>{latest?.heartRate || 72} bpm</strong>
            <span className="badge badge-success">Normal Sinus</span>
          </div>
          <div className="list-row" style={{ flexDirection: 'column', gap: '0.2rem' }}>
            <span className="kpi-label">SpO2 Oxygen</span>
            <strong style={{ fontSize: '1.4rem' }}>{latest?.spo2 || 98}%</strong>
            <span className="badge badge-success">Healthy</span>
          </div>
          <div className="list-row" style={{ flexDirection: 'column', gap: '0.2rem' }}>
            <span className="kpi-label">Steps / Sleep</span>
            <strong style={{ fontSize: '1.4rem' }}>{wearable.steps} / {wearable.sleepHours}h</strong>
            <span className="badge badge-info">{wearable.provider}</span>
          </div>
          <div className="list-row" style={{ flexDirection: 'column', gap: '0.2rem' }}>
            <span className="kpi-label">Fall Detection</span>
            <strong style={{ fontSize: '1.4rem' }}>{wearable.fallDetected ? 'Alert!' : 'Clear'}</strong>
            <span className="badge badge-neutral">Watch Battery {wearable.battery}</span>
          </div>
        </div>
      </div>

      {/* Charts: BP, Sugar, Weight */}
      <div className="grid-2">
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '1rem' }}><HeartPulse size={18} /> Blood Pressure & Sugar Trends</h3>
          <div style={{ width: '100%', height: 270 }}>
            <ResponsiveContainer>
              <LineChart data={vitals}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.2)" />
                <XAxis dataKey="recordedAt" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="systolic" name="Systolic BP" stroke="#183330" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="diastolic" name="Diastolic BP" stroke="#8ec3b0" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="bloodSugar" name="Blood Sugar" stroke="#c62828" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '1rem' }}>Weight Trend (kg)</h3>
          <div style={{ width: '100%', height: 270 }}>
            <ResponsiveContainer>
              <LineChart data={vitals}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.2)" />
                <XAxis dataKey="recordedAt" fontSize={12} />
                <YAxis domain={['dataMin - 2', 'dataMax + 2']} fontSize={12} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="weight" name="Weight (kg)" stroke="#1f7a5a" strokeWidth={2.8} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Log New Reading */}
      <div className="card">
        <h3 className="card-title" style={{ marginBottom: '1rem' }}><Plus size={18} /> Log Manual Vitals Reading</h3>
        <form onSubmit={addVital} className="item-list">
          <div className="form-grid">
            <div className="field">
              <label>Date</label>
              <input className="input" type="date" value={form.recordedAt} onChange={(e) => setForm({ ...form, recordedAt: e.target.value })} />
            </div>
            <div className="field">
              <label>Systolic BP (mmHg)</label>
              <input className="input" type="number" placeholder="128" value={form.systolic} onChange={(e) => setForm({ ...form, systolic: e.target.value })} />
            </div>
            <div className="field">
              <label>Diastolic BP (mmHg)</label>
              <input className="input" type="number" placeholder="80" value={form.diastolic} onChange={(e) => setForm({ ...form, diastolic: e.target.value })} />
            </div>
            <div className="field">
              <label>Blood Sugar (mg/dL)</label>
              <input className="input" type="number" placeholder="118" value={form.bloodSugar} onChange={(e) => setForm({ ...form, bloodSugar: e.target.value })} />
            </div>
            <div className="field">
              <label>Weight (kg)</label>
              <input className="input" type="number" step="0.1" placeholder="62.5" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} />
            </div>
            <div className="field">
              <label>Heart Rate / SpO2</label>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <input className="input" type="number" placeholder="HR" value={form.heartRate} onChange={(e) => setForm({ ...form, heartRate: e.target.value })} />
                <input className="input" type="number" placeholder="SpO2" value={form.spo2} onChange={(e) => setForm({ ...form, spo2: e.target.value })} />
              </div>
            </div>
          </div>
          <div className="field">
            <label>Notes</label>
            <input className="input" placeholder="Fasting / post-meal / feeling notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div>
            <button className="btn btn-primary" type="submit"><Plus size={16} /> Save Reading</button>
          </div>
        </form>
      </div>

      {/* History Table */}
      <div className="card">
        <h3 className="card-title" style={{ marginBottom: '0.85rem' }}>Vitals History</h3>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>BP</th>
                <th>Sugar</th>
                <th>Weight</th>
                <th>HR / SpO2</th>
                <th>Source</th>
                <th>Notes</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {[...vitals].reverse().map((v) => (
                <tr key={v._id}>
                  <td>{v.recordedAt}</td>
                  <td><strong>{v.systolic || '-'}/{v.diastolic || '-'}</strong></td>
                  <td>{v.bloodSugar || '-'} mg/dL</td>
                  <td>{v.weight || '-'} kg</td>
                  <td>{v.heartRate || '-'} / {v.spo2 || '-'}%</td>
                  <td><span className="badge badge-neutral">{v.source}</span></td>
                  <td>{v.notes}</td>
                  <td>
                    <button className="btn btn-secondary btn-sm" onClick={() => deleteVital(v._id)} aria-label="Delete vital">
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
