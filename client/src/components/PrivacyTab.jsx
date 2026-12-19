import React, { useEffect, useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../api/client';

const PERM_LABELS = [
  ['viewVitals', 'View Vitals'],
  ['editMedications', 'Edit Meds'],
  ['manageDuties', 'Manage Duties'],
  ['viewDocuments', 'View Docs'],
  ['receiveSOS', 'Receive SOS'],
  ['managePrivacy', 'Admin Privacy'],
];

export default function PrivacyTab({ currentUser, onMembersUpdated, notify }) {
  const [data, setData] = useState({ encryption: {}, members: [], consentLogs: [] });

  async function load() {
    try {
      const res = await apiRequest('/api/privacy');
      setData(res);
    } catch (err) {
      notify(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function togglePermission(member, permKey) {
    try {
      const nextVal = !member.permissions?.[permKey];
      await apiRequest(`/api/privacy/${member._id}`, {
        method: 'PATCH',
        body: { permissions: { [permKey]: nextVal } },
      });
      await load();
      onMembersUpdated();
      notify(`Updated ${permKey} for ${member.name}`);
    } catch (err) {
      notify(err.message);
    }
  }

  return (
    <>
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title"><Lock size={20} /> Privacy & Consent Controls</h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Granular per-person access controls enforced at the API layer. Only the Primary Caregiver can modify permissions.
            </p>
          </div>
          <span className="badge badge-success"><ShieldCheck size={14} /> Privacy-First Architecture</span>
        </div>

        <div className="grid-3" style={{ marginBottom: '1.25rem' }}>
          <div className="list-row" style={{ flexDirection: 'column', gap: '0.2rem' }}>
            <span className="kpi-label">Transport Security</span>
            <strong>{data.encryption.inTransit || 'TLS 1.3 Ready'}</strong>
          </div>
          <div className="list-row" style={{ flexDirection: 'column', gap: '0.2rem' }}>
            <span className="kpi-label">Credential & Data Protection</span>
            <strong>{data.encryption.atRest || 'Salted bcrypt + JWT'}</strong>
          </div>
          <div className="list-row" style={{ flexDirection: 'column', gap: '0.2rem' }}>
            <span className="kpi-label">Active Access Policy</span>
            <strong>{data.encryption.dataMinimization || 'Role-Scoped RBAC'}</strong>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Role</th>
                {PERM_LABELS.map(([, label]) => <th key={label}>{label}</th>)}
              </tr>
            </thead>
            <tbody>
              {data.members.map((m) => (
                <tr key={m._id}>
                  <td>
                    <strong>{m.name}</strong>
                    {currentUser?._id === m._id && <span className="badge badge-success" style={{ marginLeft: '0.4rem' }}>You</span>}
                  </td>
                  <td>{m.role}</td>
                  {PERM_LABELS.map(([key]) => (
                    <td key={key}>
                      <label className="switch">
                        <input
                          type="checkbox"
                          checked={Boolean(m.permissions?.[key])}
                          onChange={() => togglePermission(m, key)}
                        />
                        <span className="slider" />
                      </label>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h3 className="card-title" style={{ marginBottom: '0.9rem' }}>Consent & Permission Audit Trail</h3>
        <div className="item-list">
          {data.consentLogs.map((c) => (
            <div key={c._id} className="list-row">
              <div>
                <strong>{c.subject}</strong>: {c.change}
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Updated by {c.updatedBy} • {new Date(c.timestamp).toLocaleString()}
                </div>
              </div>
              <span className="badge badge-info">Consent Logged</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
