import React, { useEffect, useState } from 'react';
import { Activity, Users } from 'lucide-react';
import { apiRequest } from '../api/client';

export default function ActivityTab({ notify }) {
  const [data, setData] = useState({ logs: [], caregiverStats: [] });
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    apiRequest('/api/dashboard/activity')
      .then(setData)
      .catch((err) => notify(err.message));
  }, []);

  const categories = ['all', 'medication', 'duty', 'escalation', 'vitals', 'sos', 'document', 'privacy'];
  const filtered = filter === 'all' ? data.logs : data.logs.filter((l) => l.category === filter);

  return (
    <>
      {/* Family Activity Dashboard */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title"><Users size={20} /> Family Activity Dashboard</h2>
        </div>
        <div className="kpi-grid">
          {data.caregiverStats.map((s) => (
            <div key={s.id} className="kpi-card">
              <div className="kpi-label">{s.role}</div>
              <strong style={{ fontSize: '1.1rem' }}>{s.name}</strong>
              <div className="kpi-sub">
                Duties Completed: <strong>{s.completedDuties}/{s.assignedDuties}</strong>
              </div>
              <div className="kpi-sub">Logged Care Actions: <strong>{s.actionsCount}</strong></div>
            </div>
          ))}
        </div>
      </div>

      {/* Full Activity Log */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title"><Activity size={20} /> Full Care Coordination Audit Log</h2>
          <div className="row-actions">
            {categories.map((c) => (
              <button key={c} className={`btn btn-sm ${filter === c ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter(c)}>
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="item-list">
          {filtered.map((log) => (
            <div key={log._id} className="list-row">
              <div>
                <strong>{log.action}</strong>
                {log.details && <div style={{ fontSize: '0.84rem', marginTop: '0.15rem' }}>{log.details}</div>}
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                  Actor: <strong>{log.actor}</strong> • {new Date(log.timestamp).toLocaleString()}
                </div>
              </div>
              <span className={`badge ${log.category === 'sos' || log.category === 'escalation' ? 'badge-danger' : 'badge-info'}`}>
                {log.category}
              </span>
            </div>
          ))}
          {!filtered.length && <p style={{ color: 'var(--text-muted)' }}>No activity logs in this category.</p>}
        </div>
      </div>
    </>
  );
}
