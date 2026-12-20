import React, { useEffect, useState } from 'react';
import {
  CalendarClock, CheckCircle2, Plus, Trash2, CalendarPlus,
  MapPin, UserCheck, Stethoscope, Clock
} from 'lucide-react';
import { apiRequest } from '../api/client';

function parseTimeTo24h(timeStr) {
  const m = String(timeStr || '').match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!m) return { h: 10, min: 0 };
  let h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  const mer = (m[3] || '').toUpperCase();
  if (mer === 'PM' && h < 12) h += 12;
  if (mer === 'AM' && h === 12) h = 0;
  return { h, min };
}

function downloadAppointmentIcs(appt) {
  const { h, min } = parseTimeTo24h(appt.time);
  const baseDate = appt.date ? new Date(`${appt.date}T00:00:00`) : new Date();
  if (Number.isNaN(baseDate.getTime())) {
    baseDate.setTime(Date.now());
  }
  baseDate.setHours(h, min, 0, 0);
  const endDate = new Date(baseDate.getTime() + 45 * 60 * 1000);

  const fmt = (d) =>
    `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}00`;

  const descriptionParts = [
    appt.doctorOrPerson ? `Doctor / Lab: ${appt.doctorOrPerson}` : null,
    appt.assignedCaregiver ? `Accompanying Caregiver: ${appt.assignedCaregiver}` : null,
    appt.notes ? `Notes: ${appt.notes}` : null,
  ].filter(Boolean);

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Care Pilot//Doctor Appointments//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:carepilot-appt-${Date.now()}@carepilot.app`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(baseDate)}`,
    `DTEND:${fmt(endDate)}`,
    `SUMMARY:${appt.title || 'Doctor Appointment'}`,
    `LOCATION:${appt.location || 'Clinic / Hospital'}`,
    `DESCRIPTION:${descriptionParts.join(' | ') || 'Scheduled via Care Pilot'}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    `DESCRIPTION:Upcoming appointment: ${appt.title || 'Doctor Visit'}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = (appt.title || 'Doctor_Appointment').replace(/[^a-z0-9]+/gi, '_').slice(0, 40);
  a.href = url;
  a.download = `CarePilot_${safeName}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export default function RoutinesTab({ members, onDataChanged, notify }) {
  const [items, setItems] = useState([]);
  const [saving, setSaving] = useState(false);
  const [addToDeviceCal, setAddToDeviceCal] = useState(true);
  const [form, setForm] = useState({
    title: '',
    type: 'appointment',
    date: new Date().toISOString().split('T')[0],
    time: '11:00 AM',
    location: '',
    doctorOrPerson: '',
    assignedCaregiver: members[0]?.name || 'Caregiver',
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
    if (!form.title.trim()) return;
    setSaving(true);
    const payload = { ...form, type: 'appointment' };
    try {
      await apiRequest('/api/appointments', { method: 'POST', body: payload });
      if (addToDeviceCal) {
        downloadAppointmentIcs(payload);
      }
      setForm({
        ...form,
        title: '',
        location: '',
        doctorOrPerson: '',
        notes: '',
      });
      await load();
      onDataChanged();
      notify(
        addToDeviceCal
          ? 'Appointment scheduled & calendar file ready for your device!'
          : 'Appointment scheduled successfully'
      );
    } catch (err) {
      notify(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function setStatus(id, status) {
    try {
      await apiRequest(`/api/appointments/${id}/status`, { method: 'PATCH', body: { status } });
      await load();
      onDataChanged();
      notify(`Appointment marked as ${status}`);
    } catch (err) {
      notify(err.message);
    }
  }

  async function removeItem(id) {
    try {
      await apiRequest(`/api/appointments/${id}`, { method: 'DELETE' });
      await load();
      onDataChanged();
      notify('Appointment removed');
    } catch (err) {
      notify(err.message);
    }
  }

  const appointments = items.filter((i) => i.type === 'appointment');

  return (
    <div className="duties-page">
      {/* 1. Doctor & Lab Appointments List */}
      <section className="card duties-section-card">
        <div className="card-header">
          <div>
            <div className="section-eyebrow" style={{ marginBottom: '0.2rem' }}>Medical Visits</div>
            <h2 className="card-title"><CalendarClock size={20} /> Doctor & Lab Appointments</h2>
            <p className="duties-sub">
              Upcoming doctor consultations, lab tests, and accompanying family caregivers.
            </p>
          </div>
          <span className="badge badge-info">{appointments.length} Scheduled</span>
        </div>

        {appointments.length === 0 ? (
          <div className="duties-empty">No doctor or lab appointments scheduled yet.</div>
        ) : (
          <div className="duties-list">
            {appointments.map((item) => {
              const isDone = item.status === 'completed';
              return (
                <div
                  key={item._id}
                  className={`duty-item-card ${isDone ? 'is-done' : item.status === 'missed' ? 'is-escalated' : 'is-pending'}`}
                >
                  <div className="duty-item-main">
                    <div className="duty-item-info">
                      <div className="duty-item-title-row">
                        <strong className="duty-item-title">{item.title}</strong>
                        <span className={`badge ${isDone ? 'badge-success' : item.status === 'missed' ? 'badge-danger' : 'badge-info'}`}>
                          {item.status}
                        </span>
                      </div>

                      <div className="duty-item-meta">
                        <span className="duty-meta-chip">
                          <Clock size={13} /> {item.date} at {item.time}
                        </span>
                        {item.doctorOrPerson && (
                          <span className="duty-meta-chip">
                            <Stethoscope size={13} /> {item.doctorOrPerson}
                          </span>
                        )}
                        <span className="duty-meta-chip">
                          <MapPin size={13} /> {item.location || 'Clinic / Hospital'}
                        </span>
                        <span className="duty-meta-chip">
                          <UserCheck size={13} /> {item.assignedCaregiver}
                        </span>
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
                          downloadAppointmentIcs(item);
                          notify('Calendar invite downloaded — open to save on your device.');
                        }}
                        title="Add to device calendar"
                      >
                        <CalendarPlus size={14} /> Calendar
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${isDone ? 'btn-success' : 'btn-primary'}`}
                        onClick={() => setStatus(item._id, isDone ? 'upcoming' : 'completed')}
                      >
                        <CheckCircle2 size={14} /> {isDone ? 'Done' : 'Complete'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => removeItem(item._id)}
                        aria-label="Delete appointment"
                        title="Delete appointment"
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

      {/* 2. Clean Schedule Doctor Appointment Form */}
      <section className="card duties-section-card">
        <div className="card-header" style={{ marginBottom: '1rem' }}>
          <div>
            <div className="section-eyebrow" style={{ marginBottom: '0.2rem' }}>New Visit</div>
            <h3 className="card-title"><Plus size={18} /> Schedule Doctor Appointment</h3>
            <p className="duties-sub">
              Add doctor or lab details — automatically saves the date to your device calendar.
            </p>
          </div>
        </div>

        <form onSubmit={addItem} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="med-change-grid-2">
            <div className="field">
              <label>Appointment Title</label>
              <input
                className="input"
                placeholder="e.g. Cardiology Follow-up / Blood Sugar Lab Test"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Doctor / Lab Name</label>
              <input
                className="input"
                placeholder="e.g. Dr. Sharma"
                value={form.doctorOrPerson}
                onChange={(e) => setForm({ ...form, doctorOrPerson: e.target.value })}
              />
            </div>
          </div>

          <div className="med-change-grid-3">
            <div className="field">
              <label>Appointment Date</label>
              <input
                className="input"
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Time</label>
              <input
                className="input"
                placeholder="e.g. 10:30 AM"
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Accompanying Caregiver</label>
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

          <div className="med-change-grid-2">
            <div className="field">
              <label>Hospital / Clinic Location</label>
              <input
                className="input"
                placeholder="e.g. Orange City Hospital, Nagpur"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Notes</label>
              <input
                className="input"
                placeholder="Fasting instructions, reports to carry, etc."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              flexWrap: 'wrap',
              paddingTop: '0.75rem',
              marginTop: '0.25rem',
              borderTop: '1px solid var(--border)',
            }}
          >
            <label className="auth-check-row" style={{ alignItems: 'center' }}>
              <input
                type="checkbox"
                checked={addToDeviceCal}
                onChange={(e) => setAddToDeviceCal(e.target.checked)}
                style={{ marginTop: 0 }}
              />
              <span>Add appointment date to my device calendar (.ics)</span>
            </label>

            <button className="btn btn-primary btn-sm" type="submit" disabled={saving}>
              <CalendarPlus size={15} /> {saving ? 'Scheduling...' : 'Add Appointment'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
