import React, { useEffect, useState } from 'react';
import { Pill, AlertTriangle, ShieldAlert, Plus, Volume2, RefreshCw, Trash2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import { speakText } from '../utils/speech';

export default function MedicationsTab({ lang, onDataChanged, notify }) {
  const [data, setData] = useState({ medications: [], refillAlerts: [], interactions: [] });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [form, setForm] = useState({
    name: '',
    dosage: '1 tablet',
    schedule: '08:00 AM',
    timeSlot: 'Morning',
    stockCount: 15,
    refillThreshold: 5,
    instructions: '',
  });

  async function load() {
    setLoading(true);
    try {
      const res = await apiRequest('/api/medications');
      setData(res);
    } catch (err) {
      notify(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function updateStatus(id, status) {
    try {
      await apiRequest(`/api/medications/${id}/status`, { method: 'PATCH', body: { status } });
      await load();
      onDataChanged();
      notify(`Medication marked as ${status}`);
    } catch (err) {
      notify(err.message);
    }
  }

  async function refillMed(id) {
    try {
      await apiRequest(`/api/medications/${id}/refill`, { method: 'PATCH', body: { units: 15 } });
      await load();
      onDataChanged();
      notify('Added +15 units to medication stock');
    } catch (err) {
      notify(err.message);
    }
  }

  async function addMedication(e) {
    e.preventDefault();
    try {
      await apiRequest('/api/medications', { method: 'POST', body: form });
      setForm({ name: '', dosage: '1 tablet', schedule: '08:00 AM', timeSlot: 'Morning', stockCount: 15, refillThreshold: 5, instructions: '' });
      await load();
      onDataChanged();
      notify('Medication added to schedule');
    } catch (err) {
      notify(err.message);
    }
  }

  async function removeMedication(id) {
    try {
      await apiRequest(`/api/medications/${id}`, { method: 'DELETE' });
      await load();
      onDataChanged();
      notify('Medication removed');
    } catch (err) {
      notify(err.message);
    }
  }

  const filtered = data.medications.filter((m) => (filter === 'all' ? true : m.status === filter));

  return (
    <>
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title"><Pill size={20} /> Medication Tracking, Refills & Safety</h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Track taken, pending, and missed doses with automated refill alerts, drug-interaction warnings, and voice reminders.
            </p>
          </div>
          <div className="row-actions">
            {['all', 'taken', 'pending', 'missed'].map((f) => (
              <button key={f} className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter(f)}>
                {f.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Drug Interaction Warnings */}
        {data.interactions.length > 0 && (
          <div className="item-list" style={{ marginBottom: '1rem' }}>
            {data.interactions.map((w, idx) => (
              <div key={idx} className={`alert-box ${w.severity === 'high' ? 'alert-danger' : 'alert-warning'}`}>
                <ShieldAlert size={20} style={{ flexShrink: 0 }} />
                <div>
                  <strong>Drug Interaction Warning ({w.severity.toUpperCase()}): {w.title}</strong>
                  <div>{w.detail}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Low Stock Refill Alerts */}
        {data.refillAlerts.length > 0 && (
          <div className="alert-box alert-warning" style={{ marginBottom: '1rem' }}>
            <AlertTriangle size={20} style={{ flexShrink: 0 }} />
            <div>
              <strong>Medicine Refill Alerts:</strong>{' '}
              {data.refillAlerts.map((r) => `${r.name} (${r.stockCount} left)`).join(' • ')}
            </div>
          </div>
        )}

        {loading ? (
          <p>Loading medications...</p>
        ) : (
          <div className="item-list">
            {filtered.map((med) => {
              const lowStock = Number(med.stockCount) <= Number(med.refillThreshold);
              return (
                <div key={med._id} className="list-row">
                  <div style={{ flex: 1, minWidth: '220px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <strong>{med.name}</strong>
                      <span className="badge badge-neutral">{med.dosage}</span>
                      <span className={`badge ${med.status === 'taken' ? 'badge-success' : med.status === 'missed' ? 'badge-danger' : 'badge-warning'}`}>
                        {med.status}
                      </span>
                      <span className={`badge ${lowStock ? 'badge-danger' : 'badge-info'}`}>
                        Stock: {med.stockCount} {lowStock ? '(Refill Soon)' : ''}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                      {med.timeSlot} • {med.schedule} • {med.instructions || 'Follow doctor advice'}
                    </div>
                  </div>
                  <div className="row-actions">
                    <button
                      className="btn btn-secondary btn-sm"
                      title="Voice Reminder"
                      onClick={() => {
                        speakText(`Medication reminder: Please take ${med.dosage} of ${med.name} at ${med.schedule}. ${med.instructions || ''}`, lang);
                        notify(`Speaking reminder for ${med.name}`);
                      }}
                    >
                      <Volume2 size={14} /> Voice
                    </button>
                    <button className={`btn btn-sm ${med.status === 'taken' ? 'btn-success' : 'btn-secondary'}`} onClick={() => updateStatus(med._id, 'taken')}>
                      Taken
                    </button>
                    <button className={`btn btn-sm ${med.status === 'pending' ? 'btn-warning' : 'btn-secondary'}`} onClick={() => updateStatus(med._id, 'pending')}>
                      Pending
                    </button>
                    <button className={`btn btn-sm ${med.status === 'missed' ? 'btn-danger' : 'btn-secondary'}`} onClick={() => updateStatus(med._id, 'missed')}>
                      Missed
                    </button>
                    <button className="btn btn-secondary btn-sm" onClick={() => refillMed(med._id)} title="Refill +15">
                      <RefreshCw size={14} /> +15
                    </button>
                    <button className="btn btn-secondary btn-sm" onClick={() => removeMedication(med._id)} aria-label="Delete medication">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Medication Form */}
      <div className="card">
        <h3 className="card-title" style={{ marginBottom: '1rem' }}><Plus size={18} /> Add New Medication</h3>
        <form onSubmit={addMedication} className="item-list">
          <div className="form-grid">
            <div className="field">
              <label>Medicine Name</label>
              <input className="input" placeholder="e.g. Vitamin D3 60K" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="field">
              <label>Dosage</label>
              <input className="input" value={form.dosage} onChange={(e) => setForm({ ...form, dosage: e.target.value })} required />
            </div>
            <div className="field">
              <label>Schedule</label>
              <input className="input" placeholder="e.g. 09:00 AM After Meal" value={form.schedule} onChange={(e) => setForm({ ...form, schedule: e.target.value })} required />
            </div>
            <div className="field">
              <label>Time Slot</label>
              <select className="select" value={form.timeSlot} onChange={(e) => setForm({ ...form, timeSlot: e.target.value })}>
                <option>Morning</option>
                <option>Afternoon</option>
                <option>Evening</option>
                <option>Night</option>
              </select>
            </div>
            <div className="field">
              <label>Current Stock</label>
              <input className="input" type="number" min="0" value={form.stockCount} onChange={(e) => setForm({ ...form, stockCount: e.target.value })} />
            </div>
            <div className="field">
              <label>Refill Alert Threshold</label>
              <input className="input" type="number" min="1" value={form.refillThreshold} onChange={(e) => setForm({ ...form, refillThreshold: e.target.value })} />
            </div>
          </div>
          <div className="field">
            <label>Special Instructions</label>
            <input className="input" placeholder="e.g. Take with warm water after lunch" value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} />
          </div>
          <div>
            <button className="btn btn-primary" type="submit"><Plus size={16} /> Add Medication</button>
          </div>
        </form>
      </div>
    </>
  );
}
