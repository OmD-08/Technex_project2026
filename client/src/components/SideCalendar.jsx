import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft, ChevronRight, Calendar as CalendarIcon, Plus,
  CheckCircle2, Clock, MapPin, User, ArrowRight
} from 'lucide-react';
import { apiRequest } from '../api/client';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function SideCalendar({ onNavigate, onDataChanged, notify }) {
  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => toDateKey(today), [today]);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [items, setItems] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    type: 'appointment',
    time: '10:30 AM',
    location: '',
  });

  async function loadAppointments() {
    try {
      const res = await apiRequest('/api/appointments');
      setItems(Array.isArray(res) ? res : []);
    } catch (_err) {
      // silent fallback
    }
  }

  useEffect(() => {
    loadAppointments();
  }, []);

  const eventsByDate = useMemo(() => {
    const map = {};
    for (const item of items) {
      const key = (item.date || todayKey).slice(0, 10);
      if (!map[key]) map[key] = [];
      map[key].push(item);
    }
    return map;
  }, [items, todayKey]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(viewYear, viewMonth, d);
      cells.push({ day: d, key: toDateKey(dt) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const selectedEvents = eventsByDate[selectedDate] || [];
  const upcomingVisits = useMemo(
    () =>
      items
        .filter((i) => i.status === 'upcoming')
        .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')))
        .slice(0, 3),
    [items]
  );

  function prevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function jumpToday() {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setSelectedDate(todayKey);
  }

  async function handleQuickAdd(e) {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      await apiRequest('/api/appointments', {
        method: 'POST',
        body: {
          title: form.title.trim(),
          type: form.type,
          date: selectedDate,
          time: form.time.trim() || '10:00 AM',
          location: form.location.trim() || 'Home / Clinic',
        },
      });
      setForm({ title: '', type: 'appointment', time: '10:30 AM', location: '' });
      setShowAdd(false);
      await loadAppointments();
      if (onDataChanged) onDataChanged();
      notify?.(`Scheduled on ${selectedDate}`);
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
      await loadAppointments();
      if (onDataChanged) onDataChanged();
      notify?.(`Marked "${item.title}" as ${nextStatus}`);
    } catch (err) {
      notify?.(err.message);
    }
  }

  return (
    <aside className="side-calendar-card" aria-label="Appointments Calendar">
      {/* Header */}
      <div className="cal-top-bar">
        <div className="cal-title-wrap">
          <div className="cal-icon-badge">
            <CalendarIcon size={17} />
          </div>
          <div>
            <div className="cal-eyebrow">Care Schedule</div>
            <h3 className="cal-month-title">{monthLabel}</h3>
          </div>
        </div>
        <div className="cal-nav-btns">
          <button type="button" className="cal-nav-btn" onClick={prevMonth} aria-label="Previous month">
            <ChevronLeft size={16} />
          </button>
          <button type="button" className="cal-today-btn" onClick={jumpToday}>
            Today
          </button>
          <button type="button" className="cal-nav-btn" onClick={nextMonth} aria-label="Next month">
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Weekday Labels */}
      <div className="cal-weekdays">
        {WEEKDAYS.map((w) => (
          <div key={w} className="cal-weekday">{w}</div>
        ))}
      </div>

      {/* Month Grid */}
      <div className="cal-days-grid">
        {calendarCells.map((cell, idx) => {
          if (!cell) return <div key={`empty-${idx}`} className="cal-day-empty" />;
          const dayEvents = eventsByDate[cell.key] || [];
          const hasAppt = dayEvents.some((e) => e.type === 'appointment');
          const hasRoutine = dayEvents.some((e) => e.type === 'routine');
          const isToday = cell.key === todayKey;
          const isSelected = cell.key === selectedDate;

          return (
            <button
              key={cell.key}
              type="button"
              className={`cal-day-btn ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''} ${dayEvents.length ? 'has-events' : ''}`}
              onClick={() => setSelectedDate(cell.key)}
            >
              <span>{cell.day}</span>
              {(hasAppt || hasRoutine) && (
                <span className="cal-dots">
                  {hasAppt && <span className="cal-dot appt" />}
                  {hasRoutine && <span className="cal-dot routine" />}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="cal-legend">
        <span><i className="cal-dot appt" /> Doctor / Lab</span>
        <span><i className="cal-dot routine" /> Routine</span>
      </div>

      {/* Selected Day Schedule */}
      <div className="cal-day-section">
        <div className="cal-day-section-head">
          <strong>
            {selectedDate === todayKey ? 'Today' : selectedDate} ({selectedEvents.length})
          </strong>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setShowAdd((v) => !v)}
          >
            <Plus size={14} /> {showAdd ? 'Close' : 'Add'}
          </button>
        </div>

        {showAdd && (
          <form className="cal-add-form" onSubmit={handleQuickAdd}>
            <input
              className="input"
              placeholder="Appointment or routine title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.45rem' }}>
              <select
                className="select"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                <option value="appointment">Appointment</option>
                <option value="routine">Routine</option>
              </select>
              <input
                className="input"
                placeholder="10:30 AM"
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
                required
              />
            </div>
            <input
              className="input"
              placeholder="Clinic / Home location"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
              {saving ? 'Saving...' : `Save for ${selectedDate}`}
            </button>
          </form>
        )}

        <div className="cal-events-list">
          {selectedEvents.length === 0 ? (
            <div className="cal-empty-note">No appointments or routines on this date.</div>
          ) : (
            selectedEvents.map((ev) => {
              const done = ev.status === 'completed';
              return (
                <div key={ev._id} className={`cal-event-item ${done ? 'done' : ''}`}>
                  <div className="cal-event-main">
                    <div className="cal-event-top">
                      <span className={`cal-type-pill ${ev.type}`}>{ev.type}</span>
                      <span className="cal-event-time"><Clock size={12} /> {ev.time}</span>
                    </div>
                    <strong className="cal-event-title">{ev.title}</strong>
                    <div className="cal-event-meta">
                      {ev.location && <span><MapPin size={12} /> {ev.location}</span>}
                      {ev.assignedCaregiver && <span><User size={12} /> {ev.assignedCaregiver}</span>}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`cal-check-btn ${done ? 'checked' : ''}`}
                    onClick={() => toggleStatus(ev)}
                    title={done ? 'Completed' : 'Mark completed'}
                    aria-label={done ? 'Mark upcoming' : 'Mark completed'}
                  >
                    <CheckCircle2 size={17} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Upcoming Visits Footer */}
      {upcomingVisits.length > 0 && (
        <div className="cal-upcoming-box">
          <div className="cal-upcoming-head">
            <span>Next Upcoming</span>
            <button type="button" className="cal-view-all" onClick={() => onNavigate?.('routines')}>
              Manage All <ArrowRight size={13} />
            </button>
          </div>
          {upcomingVisits.map((u) => (
            <button
              key={u._id}
              type="button"
              className="cal-upcoming-row"
              onClick={() => {
                if (u.date) {
                  setSelectedDate(u.date.slice(0, 10));
                  const parts = u.date.split('-').map(Number);
                  if (parts.length === 3) {
                    setViewYear(parts[0]);
                    setViewMonth(parts[1] - 1);
                  }
                }
              }}
            >
              <span className="cal-upcoming-date">{u.date}</span>
              <span className="cal-upcoming-title">{u.title}</span>
              <span className="cal-upcoming-time">{u.time}</span>
            </button>
          ))}
        </div>
      )}
    </aside>
  );
}
