import React, { useEffect, useState } from 'react';
import {
  Sunrise, CheckCircle2, Plus, Trash2, Volume2,
  MapPin, UserCheck, Clock, AlarmClock
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { speakText } from '../utils/speech';

function parseTimeTo24h(timeStr) {
  const m = String(timeStr || '').match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!m) return { h: 8, min: 0 };
  let h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  const mer = (m[3] || '').toUpperCase();
  if (mer === 'PM' && h < 12) h += 12;
  if (mer === 'AM' && h === 12) h = 0;
  return { h, min };
}

function downloadRoutineAlarmIcs(item) {
  const { h, min } = parseTimeTo24h(item.time);
  const start = new Date();
  start.setHours(h, min, 0, 0);
  if (start.getTime() < Date.now()) start.setDate(start.getDate() + 1);
  const end = new Date(start.getTime() + 20 * 60 * 1000);

  const fmt = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Care Pilot//Daily Routine//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:carepilot-routine-${Date.now()}@carepilot.app`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    'RRULE:FREQ=DAILY',
    `SUMMARY:Daily Routine — ${item.title}`,
    `LOCATION:${item.location || 'Home'}`,
    `DESCRIPTION:${item.notes || 'Daily elder care routine'} (Caregiver: ${item.assignedCaregiver || 'Family'})`,
    'BEGIN:VALARM',
    'TRIGGER:PT0M',
    'ACTION:AUDIO',
    `DESCRIPTION:Routine reminder: ${item.title}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = (item.title || 'Daily_Routine').replace(/[^a-z0-9]+/gi, '_').slice(0, 40);
  a.href = url;
  a.download = `CarePilot_Routine_${safeName}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export default function DailyRoutineTab({ members, lang = 'en', onDataChanged, notify }) {
  const [items, setItems] = useState([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    time: '07:30 AM',
    location: 'Living Room / Home',
    assignedCaregiver: members[0]?.name || 'Caregiver',
    notes: '',
  });

  async function load() {
    try {
      const res = await apiRequest('/api/appointments');
      setItems(Array.isArray(res) ? res : []);
    } catch (err) {
      notify?.(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const routines = items.filter((i) => i.type === 'routine');
  const completedCount = routines.filter((r) => r.status === 'completed').length;
  const pct = routines.length ? Math.round((completedCount / routines.length) * 100) : 0;

  async function addRoutine(e) {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      await apiRequest('/api/appointments', {
        method: 'POST',
        body: {
          ...form,
          type: 'routine',
          date: new Date().toISOString().split('T')[0],
        },
      });
      setForm({ ...form, title: '', notes: '' });
      await load();
      if (onDataChanged) onDataChanged();
      notify?.('Daily routine added');
    } catch (err) {
      notify?.(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(item) {
    const nextStatus = item.status === 'completed' ? 'upcoming' : 'completed';
    try {
      await apiRequest(`/api/appointments/${item._id}/status`, {
        method: 'PATCH',
        body: { status: nextStatus },
      });
      await load();
      if (onDataChanged) onDataChanged();
      notify?.(`Marked "${item.title}" as ${nextStatus === 'completed' ? 'done' : 'pending'}`);
    } catch (err) {
      notify?.(err.message);
    }
  }

  async function removeRoutine(id) {
    try {
      await apiRequest(`/api/appointments/${id}`, { method: 'DELETE' });
      await load();
      if (onDataChanged) onDataChanged();
      notify?.('Routine removed');
    } catch (err) {
      notify?.(err.message);
    }
  }

  return (
    <div className="duties-page">
      {/* 1. Today's Daily Routine List */}
      <section className="card duties-section-card">
        <div className="card-header">
          <div>
            <div className="section-eyebrow" style={{ marginBottom: '0.2rem' }}>Everyday Rhythm</div>
            <h2 className="card-title"><Sunrise size={20} /> Daily Routine</h2>
            <p className="duties-sub">
              Meals, hydration, gentle walks, stretching, and rest times — kept calm and predictable every day.
            </p>
          </div>
          <span className="badge badge-success">{completedCount}/{routines.length} Done</span>
        </div>

        {routines.length > 0 && (
          <div className="med-progress-wrap" style={{ marginBottom: '1rem' }}>
            <div className="med-progress-bar">
              <div className="med-progress-fill" style={{ width: `${pct}%` }} />
            </div>
            <span className="med-progress-pct">{pct}% completed today</span>
          </div>
        )}

        {routines.length === 0 ? (
          <div className="duties-empty">No daily routines added yet. Add morning walks, meals, or rest below.</div>
        ) : (
          <div className="duties-list">
            {routines.map((item) => {
              const isDone = item.status === 'completed';
              return (
                <div key={item._id} className={`duty-item-card ${isDone ? 'is-done' : 'is-pending'}`}>
                  <div className="duty-item-main">
                    <div className="duty-item-info">
                      <div className="duty-item-title-row">
                        <strong className="duty-item-title">{item.title}</strong>
                        <span className={`badge ${isDone ? 'badge-success' : 'badge-warning'}`}>
                          {isDone ? 'Done' : 'Pending'}
                        </span>
                      </div>

                      <div className="duty-item-meta">
                        <span className="duty-meta-chip">
                          <Clock size={13} /> {item.time}
                        </span>
                        <span className="duty-meta-chip">
                          <MapPin size={13} /> {item.location || 'Home'}
                        </span>
                        {item.assignedCaregiver && (
                          <span className="duty-meta-chip">
                            <UserCheck size={13} /> {item.assignedCaregiver}
                          </span>
                        )}
                      </div>

                      {item.notes && (
                        <div className="duty-handover-box">
                          <span><strong>Notes:</strong> {item.notes}</span>
                        </div>
                      )}
                    </div>

                    <div className="duty-item-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          speakText(`Daily routine reminder: ${item.title} at ${item.time}. ${item.notes || ''}`, lang);
                          notify?.(`Speaking reminder for ${item.title}`);
                        }}
                        title="Speak routine reminder"
                      >
                        <Volume2 size={14} /> Voice
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          downloadRoutineAlarmIcs(item);
                          notify?.('Daily routine alarm file ready for your device!');
                        }}
                        title="Set daily recurring alarm on device"
                      >
                        <AlarmClock size={14} /> Alarm
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${isDone ? 'btn-success' : 'btn-primary'}`}
                        onClick={() => toggleStatus(item)}
                      >
                        <CheckCircle2 size={14} /> {isDone ? 'Done' : 'Mark Done'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => removeRoutine(item._id)}
                        aria-label="Delete routine"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Add New Daily Routine Form */}
      <section className="card duties-section-card">
        <div className="card-header" style={{ marginBottom: '1rem' }}>
          <div>
            <div className="section-eyebrow" style={{ marginBottom: '0.2rem' }}>New Activity</div>
            <h3 className="card-title"><Plus size={18} /> Add Daily Routine</h3>
            <p className="duties-sub">
              Add meals, walks, physiotherapy, hydration, or bedtime habits to the daily checklist.
            </p>
          </div>
        </div>

        <form onSubmit={addRoutine} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="med-change-grid-2">
            <div className="field">
              <label>Routine Title</label>
              <input
                className="input"
                placeholder="e.g. Evening 15-min Garden Walk / Warm Water & Stretching"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Time</label>
              <input
                className="input"
                placeholder="e.g. 07:30 AM"
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="med-change-grid-2">
            <div className="field">
              <label>Location</label>
              <input
                className="input"
                placeholder="e.g. Living Room / Garden"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Assigned Caregiver</label>
              {members.length > 0 ? (
                <select
                  className="select"
                  value={form.assignedCaregiver}
                  onChange={(e) => setForm({ ...form, assignedCaregiver: e.target.value })}
                >
                  {members.map((m) => <option key={m._id} value={m.name}>{m.name}</option>)}
                </select>
              ) : (
                <input
                  className="input"
                  placeholder="Enter caregiver name"
                  value={form.assignedCaregiver}
                  onChange={(e) => setForm({ ...form, assignedCaregiver: e.target.value })}
                />
              )}
            </div>
          </div>

          <div className="field">
            <label>Notes / Instructions</label>
            <input
              className="input"
              placeholder="e.g. Wear walking shoes, drink 2 glasses of water"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button className="btn btn-primary btn-sm" type="submit" disabled={saving}>
              <Plus size={15} /> {saving ? 'Adding...' : 'Add Routine'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
