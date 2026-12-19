import React, { useEffect, useState } from 'react';
import { Users, CheckCircle2, RefreshCcw, BellRing, Plus, Trash2, MessageSquare } from 'lucide-react';
import { apiRequest } from '../api/client';

export default function DutiesTab({ members, onDataChanged, notify }) {
  const [data, setData] = useState({ duties: [], accountability: [] });
  const [loading, setLoading] = useState(true);
  const [noteDrafts, setNoteDrafts] = useState({});
  const [form, setForm] = useState({
    title: '',
    category: 'Daily Care',
    assignedTo: members[0]?.name || 'Om Deshmukh',
    backupCaregiver: members[1]?.name || 'Priya Deshmukh',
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

  async function handleCantDoIt(id) {
    try {
      const updated = await apiRequest(`/api/duties/${id}/reassign`, {
        method: 'PATCH',
        body: { reason: "Caregiver clicked 'Can't do it' — handed over to backup caregiver" },
      });
      await load();
      onDataChanged();
      notify(`Reassigned duty to ${updated.assignedTo}`);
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

  return (
    <>
      {/* Caregiver Accountability System */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title"><Users size={20} /> Caregiver Accountability & Family Roles</h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Clear ownership of responsibilities, shift preferences, and completion scores across the family.
            </p>
          </div>
        </div>
        <div className="grid-3">
          {data.accountability.map((c) => (
            <div key={c.memberId} className="list-row" style={{ flexDirection: 'column', gap: '0.45rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                <strong>{c.name}</strong>
                <span className="badge badge-info">{c.completionRate}%</span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {c.role} • {c.relation}
              </div>
              <div style={{ fontSize: '0.8rem' }}>
                Completed: <strong>{c.completedCount}</strong> / Assigned: <strong>{c.assignedCount}</strong> • Pending: <strong>{c.pendingCount}</strong>
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Shift: {c.shiftPreference}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Duties & Handovers List */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Duties, Handovers & Escalation Alerts</h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Use "Can't do it" for instant backup handover, or trigger a No-Response Escalation Alert when a deadline is missed.
            </p>
          </div>
        </div>

        {loading ? (
          <p>Loading duties...</p>
        ) : (
          <div className="item-list">
            {data.duties.map((duty) => (
              <div key={duty._id} className="list-row" style={{ flexDirection: 'column', gap: '0.7rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: '1rem', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <strong>{duty.title}</strong>
                      <span className={`badge ${duty.status === 'completed' ? 'badge-success' : duty.status === 'escalated' ? 'badge-danger' : duty.status === 'reassigned' ? 'badge-info' : 'badge-warning'}`}>
                        {duty.status}
                      </span>
                      <span className="badge badge-neutral">{duty.priority} priority</span>
                      <span className="badge badge-neutral">Due {duty.deadline}</span>
                    </div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                      Assigned to: <strong>{duty.assignedTo}</strong> • Backup: {duty.backupCaregiver} • Auto-escalate after {duty.escalationMinutes || 30}m
                    </div>
                    {duty.handoverNote && (
                      <div style={{ fontSize: '0.84rem', marginTop: '0.35rem' }}>
                        <strong>Handover Note:</strong> {duty.handoverNote}
                      </div>
                    )}
                    {duty.escalationReason && (
                      <div className="alert-box alert-warning" style={{ marginTop: '0.45rem', padding: '0.5rem 0.75rem' }}>
                        {duty.escalationReason}
                      </div>
                    )}
                  </div>

                  <div className="row-actions">
                    <button className={`btn btn-sm ${duty.status === 'completed' ? 'btn-success' : 'btn-primary'}`} onClick={() => toggleComplete(duty._id)}>
                      <CheckCircle2 size={14} /> {duty.status === 'completed' ? 'Completed' : 'Mark Done'}
                    </button>
                    {duty.status !== 'completed' && (
                      <>
                        <button className="btn btn-warning btn-sm" onClick={() => handleCantDoIt(duty._id)}>
                          <RefreshCcw size={14} /> Can't do it
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleNoResponseEscalation(duty._id)}>
                          <BellRing size={14} /> Escalate
                        </button>
                      </>
                    )}
                    <button className="btn btn-secondary btn-sm" onClick={() => setNoteDrafts((p) => ({ ...p, [duty._id]: duty.handoverNote || '' }))}>
                      <MessageSquare size={14} /> Note
                    </button>
                    <button className="btn btn-secondary btn-sm" onClick={() => deleteDuty(duty._id)} aria-label="Delete duty">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {noteDrafts[duty._id] !== undefined && (
                  <div style={{ display: 'flex', gap: '0.5rem', width: '100%' }}>
                    <input
                      className="input"
                      placeholder="Write shift handover note for next caregiver..."
                      value={noteDrafts[duty._id]}
                      onChange={(e) => setNoteDrafts((p) => ({ ...p, [duty._id]: e.target.value }))}
                    />
                    <button className="btn btn-primary btn-sm" onClick={() => saveHandoverNote(duty._id)}>Save</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Duty Form */}
      <div className="card">
        <h3 className="card-title" style={{ marginBottom: '1rem' }}><Plus size={18} /> Assign New Family Duty</h3>
        <form onSubmit={addDuty} className="item-list">
          <div className="form-grid">
            <div className="field">
              <label>Task / Duty Title</label>
              <input className="input" placeholder="e.g. Prepare Evening Herbal Tea & Check BP" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div className="field">
              <label>Assigned Caregiver</label>
              <select className="select" value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}>
                {members.map((m) => <option key={m._id} value={m.name}>{m.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Backup Caregiver</label>
              <select className="select" value={form.backupCaregiver} onChange={(e) => setForm({ ...form, backupCaregiver: e.target.value })}>
                {members.map((m) => <option key={m._id} value={m.name}>{m.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Deadline</label>
              <input className="input" placeholder="e.g. 05:00 PM" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} required />
            </div>
            <div className="field">
              <label>Priority</label>
              <select className="select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div className="field">
              <label>No-Response Escalation (mins)</label>
              <input className="input" type="number" min="5" value={form.escalationMinutes} onChange={(e) => setForm({ ...form, escalationMinutes: e.target.value })} />
            </div>
          </div>
          <div className="field">
            <label>Initial Handover Note</label>
            <input className="input" placeholder="Helpful context for the caregiver..." value={form.handoverNote} onChange={(e) => setForm({ ...form, handoverNote: e.target.value })} />
          </div>
          <div>
            <button className="btn btn-primary" type="submit"><Plus size={16} /> Assign Duty</button>
          </div>
        </form>
      </div>
    </>
  );
}
