import React, { useEffect, useMemo, useState } from 'react';
import {
  Users, CheckCircle2, BellRing, Plus, Trash2, MessageSquare,
  Clock, ClipboardList, UserCheck, AlertTriangle
} from 'lucide-react';
import { apiRequest } from '../api/client';

export default function DutiesTab({ members, onDataChanged, notify }) {
  const [data, setData] = useState({ duties: [], accountability: [] });
  const [loading, setLoading] = useState(true);
  const [noteDrafts, setNoteDrafts] = useState({});
  const [statusFilter, setStatusFilter] = useState('all');
  const [caregiverFilter, setCaregiverFilter] = useState('all');
  const [showAddForm, setShowAddForm] = useState(false);

  const [form, setForm] = useState({
    title: '',
    category: 'Daily Care',
    assignedTo: members[0]?.name || 'Caregiver',
    backupCaregiver: members[1]?.name || 'Family Member',
    deadline: '04:00 PM',
    priority: 'medium',
    handoverNote: '',
    escalationMinutes: 30,
  });

  async function load() {
    setLoading(true);
    try {
      const res = await apiRequest('/api/duties');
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

  async function toggleComplete(id) {
    try {
      await apiRequest(`/api/duties/${id}/complete`, { method: 'PATCH', body: {} });
      await load();
      onDataChanged();
      notify('Duty status updated');
    } catch (err) {
      notify(err.message);
    }
  }

  async function handleNoResponseEscalation(id) {
    try {
      const updated = await apiRequest(`/api/duties/${id}/escalate`, { method: 'PATCH', body: {} });
      await load();
      onDataChanged();
      notify(`Escalation Alert sent! Reassigned to ${updated.assignedTo}`);
    } catch (err) {
      notify(err.message);
    }
  }

  async function saveHandoverNote(id) {
    try {
      await apiRequest(`/api/duties/${id}/handover`, {
        method: 'PATCH',
        body: { handoverNote: noteDrafts[id] || '' },
      });
      setNoteDrafts((prev) => ({ ...prev, [id]: undefined }));
      await load();
      onDataChanged();
      notify('Handover note saved');
    } catch (err) {
      notify(err.message);
    }
  }

  async function addDuty(e) {
    e.preventDefault();
    try {
      await apiRequest('/api/duties', { method: 'POST', body: form });
      setForm({ ...form, title: '', handoverNote: '' });
      setShowAddForm(false);
      await load();
      onDataChanged();
      notify('New family duty assigned');
    } catch (err) {
      notify(err.message);
    }
  }

  async function deleteDuty(id) {
    try {
      await apiRequest(`/api/duties/${id}`, { method: 'DELETE' });
      await load();
      onDataChanged();
      notify('Duty deleted');
    } catch (err) {
      notify(err.message);
    }
  }

  const totalDuties = data.duties.length;
  const completedDuties = data.duties.filter((d) => d.status === 'completed').length;
  const pendingDuties = data.duties.filter((d) => d.status !== 'completed').length;
  const escalatedDuties = data.duties.filter((d) => d.status === 'escalated').length;

  const filteredDuties = useMemo(() => {
    return data.duties.filter((d) => {
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'pending'
          ? d.status !== 'completed'
          : d.status === statusFilter);
      const matchesCaregiver =
        caregiverFilter === 'all' || d.assignedTo === caregiverFilter;
      return matchesStatus && matchesCaregiver;
    });
  }, [data.duties, statusFilter, caregiverFilter]);

  return (
    <div className="duties-page">
      {/* SECTION 1: Caregiver Accountability & Family Roles */}
      <section className="card duties-section-card">
        <div className="card-header">
          <div>
            <div className="section-eyebrow" style={{ marginBottom: '0.2rem' }}>Family Care Circle</div>
            <h2 className="card-title"><Users size={20} /> Caregiver Accountability & Family Roles</h2>
            <p className="duties-sub">
              Click any family member to filter their assigned duties below.
            </p>
          </div>
          <div className="duties-summary-pills">
            <span className="badge badge-success">{completedDuties} Done</span>
            <span className="badge badge-warning">{pendingDuties} Pending</span>
            {escalatedDuties > 0 && <span className="badge badge-danger">{escalatedDuties} Escalated</span>}
          </div>
        </div>

        <div className="caregiver-grid">
          {data.accountability.map((c) => {
            const isSelected = caregiverFilter === c.name;
            const rate = Math.min(100, Math.max(0, Number(c.completionRate) || 0));
            return (
              <button
                type="button"
                key={c.memberId}
                className={`caregiver-card ${isSelected ? 'is-selected' : ''}`}
                onClick={() => setCaregiverFilter(isSelected ? 'all' : c.name)}
              >
                <div className="caregiver-card-top">
                  <div className="caregiver-identity">
                    <span className="caregiver-avatar" aria-hidden="true">
                      {(c.name || 'C').slice(0, 1).toUpperCase()}
                    </span>
                    <div>
                      <strong className="caregiver-name">{c.name}</strong>
                      <div className="caregiver-role">{c.role} • {c.relation}</div>
                    </div>
                  </div>
                  <span className={`badge ${rate >= 70 ? 'badge-success' : rate >= 40 ? 'badge-info' : 'badge-warning'}`}>
                    {rate}%
                  </span>
                </div>

                <div className="caregiver-progress-track" aria-hidden="true">
                  <div className="caregiver-progress-fill" style={{ width: `${Math.max(6, rate)}%` }} />
                </div>

                <div className="caregiver-stats-row">
                  <div className="caregiver-stat">
                    <small>Completed</small>
                    <strong>{c.completedCount}</strong>
                  </div>
                  <div className="caregiver-stat">
                    <small>Assigned</small>
                    <strong>{c.assignedCount}</strong>
                  </div>
                  <div className="caregiver-stat">
                    <small>Pending</small>
                    <strong>{c.pendingCount}</strong>
                  </div>
                </div>

                <div className="caregiver-shift-foot">
                  <Clock size={12} /> Shift: <strong>{c.shiftPreference || 'Flexible'}</strong>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION 2: Duties, Handovers & Escalation Alerts */}
      <section className="card duties-section-card">
        <div className="card-header">
          <div>
            <div className="section-eyebrow" style={{ marginBottom: '0.2rem' }}>Daily Responsibilities</div>
            <h2 className="card-title"><ClipboardList size={20} /> Duties, Handovers & Escalation Alerts</h2>
            <p className="duties-sub">
              Mark duties done, add shift handover notes, or trigger an escalation alert if a deadline is missed.
            </p>
          </div>
          {!showAddForm && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setShowAddForm(true)}
            >
              <Plus size={15} /> Assign New Duty
            </button>
          )}
        </div>

        {/* Collapsible Assign Duty Form at Top */}
        {showAddForm && (
          <form onSubmit={addDuty} className="med-change-form" style={{ marginBottom: '1rem' }}>
            <div className="med-change-form-head">
              <div>
                <strong>Assign New Family Duty</strong>
                <span>Create a clear responsibility with a deadline and optional handover note.</span>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowAddForm(false)}
              >
                Close
              </button>
            </div>

            <div className="med-change-grid-3">
              <div className="field">
                <label>Task / Duty Title</label>
                <input
                  className="input"
                  placeholder="e.g. Evening Tea & BP Check"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label>Assigned Caregiver</label>
                {members.length > 0 ? (
                  <select
                    className="select"
                    value={form.assignedTo}
                    onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                  >
                    {members.map((m) => <option key={m._id} value={m.name}>{m.name}</option>)}
                  </select>
                ) : (
                  <input
                    className="input"
                    placeholder="Enter caregiver name"
                    value={form.assignedTo}
                    onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                    required
                  />
                )}
              </div>
              <div className="field">
                <label>Deadline</label>
                <input
                  className="input"
                  placeholder="e.g. 05:00 PM"
                  value={form.deadline}
                  onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label>Initial Handover Note</label>
              <input
                className="input"
                placeholder="Helpful context for the caregiver..."
                value={form.handoverNote}
                onChange={(e) => setForm({ ...form, handoverNote: e.target.value })}
              />
            </div>

            <div className="row-actions" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowAddForm(false)}>
                Close
              </button>
              <button className="btn btn-primary btn-sm" type="submit">
                <Plus size={14} /> Save Duty
              </button>
            </div>
          </form>
        )}

        {/* Filter Bar */}
        <div className="duties-filter-bar">
          <div className="row-actions">
            {[
              { id: 'all', label: `All (${totalDuties})` },
              { id: 'pending', label: `Pending (${pendingDuties})` },
              { id: 'completed', label: `Completed (${completedDuties})` },
              { id: 'escalated', label: `Escalated (${escalatedDuties})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`btn btn-sm ${statusFilter === tab.id ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setStatusFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          {caregiverFilter !== 'all' && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setCaregiverFilter('all')}
            >
              Showing: {caregiverFilter} ✕
            </button>
          )}
        </div>

        {loading ? (
          <p style={{ padding: '1rem 0', color: 'var(--text-muted)' }}>Loading duties...</p>
        ) : filteredDuties.length === 0 ? (
          <div className="duties-empty">
            No duties match this filter.
          </div>
        ) : (
          <div className="duties-list">
            {filteredDuties.map((duty) => {
              const isDone = duty.status === 'completed';
              const isEscalated = duty.status === 'escalated';
              return (
                <div
                  key={duty._id}
                  className={`duty-item-card ${isDone ? 'is-done' : isEscalated ? 'is-escalated' : 'is-pending'}`}
                >
                  <div className="duty-item-main">
                    <div className="duty-item-info">
                      <div className="duty-item-title-row">
                        <strong className="duty-item-title">{duty.title}</strong>
                        <span className={`badge ${isDone ? 'badge-success' : isEscalated ? 'badge-danger' : duty.status === 'reassigned' ? 'badge-info' : 'badge-warning'}`}>
                          {duty.status}
                        </span>
                      </div>

                      <div className="duty-item-meta">
                        <span className="duty-meta-chip">
                          <UserCheck size={13} /> {duty.assignedTo}
                        </span>
                        <span className="duty-meta-chip">
                          <Clock size={13} /> Due {duty.deadline}
                        </span>
                      </div>

                      {duty.handoverNote && (
                        <div className="duty-handover-box">
                          <MessageSquare size={14} />
                          <span><strong>Handover:</strong> {duty.handoverNote}</span>
                        </div>
                      )}

                      {duty.escalationReason && (
                        <div className="duty-escalation-box">
                          <AlertTriangle size={14} />
                          <span>{duty.escalationReason}</span>
                        </div>
                      )}
                    </div>

                    <div className="duty-item-actions">
                      <button
                        type="button"
                        className={`btn btn-sm ${isDone ? 'btn-success' : 'btn-primary'}`}
                        onClick={() => toggleComplete(duty._id)}
                      >
                        <CheckCircle2 size={14} /> {isDone ? 'Completed' : 'Mark Done'}
                      </button>
                      {!isDone && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleNoResponseEscalation(duty._id)}
                        >
                          <BellRing size={14} /> Escalate
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          setNoteDrafts((p) => ({
                            ...p,
                            [duty._id]: p[duty._id] !== undefined ? undefined : (duty.handoverNote || ''),
                          }))
                        }
                      >
                        <MessageSquare size={14} /> Note
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => deleteDuty(duty._id)}
                        aria-label="Delete duty"
                        title="Delete duty"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {noteDrafts[duty._id] !== undefined && (
                    <div className="duty-note-editor">
                      <input
                        className="input"
                        placeholder="Write shift handover note for the next caregiver..."
                        value={noteDrafts[duty._id]}
                        onChange={(e) => setNoteDrafts((p) => ({ ...p, [duty._id]: e.target.value }))}
                      />
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => saveHandoverNote(duty._id)}>
                        Save
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setNoteDrafts((p) => ({ ...p, [duty._id]: undefined }))}
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
