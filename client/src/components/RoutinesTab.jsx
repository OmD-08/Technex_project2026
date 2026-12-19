import React, { useEffect, useState } from 'react';
import { CalendarClock, CheckCircle2, Plus, Volume2, Trash2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import { speakText } from '../utils/speech';

export default function RoutinesTab({ members, lang, onDataChanged, notify }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({
    title: '',
    type: 'appointment',
    date: new Date().toISOString().split('T')[0],
    time: '11:00 AM',
    location: '',
    doctorOrPerson: '',
    assignedCaregiver: members[0]?.name || 'Om Deshmukh',
    notes: '',
  });

  async function load() {
    try {
      const res = await apiRequest('/api/appointments');
      setItems(res);
    } catch (err) {
      notify(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function addItem(e) {
    e.preventDefault();
    try {
      await apiRequest('/api/appointments', { method: 'POST', body: form });
      setForm({ ...form, title: '', location: '', doctorOrPerson: '', notes: '' });
      await load();
      onDataChanged();
      notify('Scheduled successfully');
    } catch (err) {
      notify(err.message);
    }
  }

  async function setStatus(id, status) {
    try {
      await apiRequest(`/api/appointments/${id}/status`, { method: 'PATCH', body: { status } });
      await load();
      onDataChanged();
      notify(`Updated status to ${status}`);
    } catch (err) {
      notify(err.message);
    }
  }

  async function removeItem(id) {
    try {
      await apiRequest(`/api/appointments/${id}`, { method: 'DELETE' });
      await load();
      onDataChanged();
      notify('Item removed');
    } catch (err) {
      notify(err.message);
    }
  }

  const appointments = items.filter((i) => i.type === 'appointment');
  const routines = items.filter((i) => i.type === 'routine');

  function renderList(list, emptyText) {
    if (!list.length) return <p style={{ color: 'var(--text-muted)' }}>{emptyText}</p>;
    return (
      <div className="item-list">
        {list.map((item) => (
          <div key={item._id} className="list-row">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <strong>{item.title}</strong>
                <span className={`badge ${item.status === 'completed' ? 'badge-success' : item.status === 'missed' ? 'badge-danger' : 'badge-info'}`}>
                  {item.status}
                </span>
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                {item.date} at {item.time} • {item.location || 'Home'} • Caregiver: <strong>{item.assignedCaregiver}</strong>
              </div>
              {item.notes && <div style={{ fontSize: '0.82rem', marginTop: '0.2rem' }}>{item.notes}</div>}
            </div>
            <div className="row-actions">
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => speakText(`Reminder: ${item.title} at ${item.time} at ${item.location || 'home'}. ${item.notes || ''}`, lang)}
              >
                <Volume2 size={14} /> Voice
              </button>
              <button
                className={`btn btn-sm ${item.status === 'completed' ? 'btn-success' : 'btn-primary'}`}
                onClick={() => setStatus(item._id, item.status === 'completed' ? 'upcoming' : 'completed')}
              >
                <CheckCircle2 size={14} /> {item.status === 'completed' ? 'Done' : 'Complete'}
              </button>
              <button className="btn btn-secondary btn-sm" onClick={() => removeItem(item._id)} aria-label="Delete">
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title"><CalendarClock size={20} /> Doctor & Lab Appointments</h2>
          </div>
          {renderList(appointments, 'No appointments scheduled.')}
        </div>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title"><CalendarClock size={20} /> Daily Home Routines</h2>
          </div>
          {renderList(routines, 'No daily routines added.')}
        </div>
      </div>

      <div className="card">
        <h3 className="card-title" style={{ marginBottom: '1rem' }}><Plus size={18} /> Schedule Appointment or Daily Routine</h3>
        <form onSubmit={addItem} className="item-list">
          <div className="form-grid">
            <div className="field">
              <label>Type</label>
              <select className="select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="appointment">Doctor / Lab Appointment</option>
                <option value="routine">Daily Routine</option>
              </select>
            </div>
            <div className="field">
              <label>Title</label>
              <input className="input" placeholder="e.g. Eye Checkup / Evening Prayer" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div className="field">
              <label>Date</label>
              <input className="input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div className="field">
              <label>Time</label>
              <input className="input" placeholder="e.g. 10:30 AM" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} required />
            </div>
            <div className="field">
              <label>Location</label>
              <input className="input" placeholder="Hospital or Room" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </div>
            <div className="field">
              <label>Accompanying Caregiver</label>
              <select className="select" value={form.assignedCaregiver} onChange={(e) => setForm({ ...form, assignedCaregiver: e.target.value })}>
                {members.map((m) => <option key={m._id} value={m.name}>{m.name}</option>)}
              </select>
            </div>
          </div>
          <div className="field">
            <label>Notes</label>
            <input className="input" placeholder="Fasting instructions, reports to carry, etc." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div>
            <button className="btn btn-primary" type="submit"><Plus size={16} /> Add to Schedule</button>
          </div>
        </form>
      </div>
    </>
  );
}
