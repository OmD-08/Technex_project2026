import React, { useState } from 'react';
import { X, ShieldCheck, UserPlus, LogIn, Users, Trash2 } from 'lucide-react';
import { apiRequest, setToken } from '../api/client';

export default function AuthModal({ members, currentUser, onClose, onAuthSuccess, notify }) {
  const [mode, setMode] = useState('switch');
  const [email, setEmail] = useState('om@carepilot.in');
  const [password, setPassword] = useState('care123');
  const [reg, setReg] = useState({ name: '', email: '', password: '', relation: '', role: 'Family Caregiver', phone: '' });
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSwitch(memberId) {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/auth/switch-member', { method: 'POST', body: { memberId } });
      setToken(data.token);
      onAuthSuccess(data.user);
      notify(`Switched to ${data.user.name} (${data.user.role})`);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteAccount(member) {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/api/auth/members/${encodeURIComponent(member._id)}`, { method: 'DELETE' });
      if (data.token) setToken(data.token);
      setConfirmDeleteId(null);
      onAuthSuccess(data.user, data.members);
      notify(`Deleted account: ${member.name}`);
      if (data.deletedSelf) onClose();
    } catch (err) {
      setError(
        err.message.includes('404')
          ? 'Please restart the server (Ctrl+C then npm start) so the new Delete Account route is active.'
          : err.message
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/auth/login', { method: 'POST', body: { email, password } });
      setToken(data.token);
      onAuthSuccess(data.user);
      notify(`Signed in as ${data.user.name}`);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/auth/register', { method: 'POST', body: reg });
      setToken(data.token);
      onAuthSuccess(data.user);
      notify(`Added family member ${data.user.name}`);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <h3 className="card-title"><ShieldCheck size={20} /> Account & Caregiver Access</h3>
          <button className="btn btn-secondary btn-sm" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <div className="row-actions" style={{ marginBottom: '1rem' }}>
          <button className={`btn btn-sm ${mode === 'switch' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setMode('switch')}>
            <Users size={15} /> Accounts
          </button>
          <button className={`btn btn-sm ${mode === 'login' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setMode('login')}>
            <LogIn size={15} /> Sign In
          </button>
          <button className={`btn btn-sm ${mode === 'register' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setMode('register')}>
            <UserPlus size={15} /> Add Account
          </button>
        </div>

        {error && <div className="alert-box alert-danger" style={{ marginBottom: '1rem' }}>{error}</div>}

        {mode === 'switch' && (
          <div className="item-list">
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              Switch active family account or permanently delete an account below (demo password: <code>care123</code>).
            </p>
            {members.map((m) => {
              const isConfirming = confirmDeleteId === m._id;
              return (
                <div key={m._id} className="list-row" style={{ alignItems: 'center' }}>
                  <div>
                    <strong>{m.name}</strong> {currentUser?._id === m._id && <span className="badge badge-success">Active</span>}
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                      {m.role} • {m.relation} • {m.email}
                    </div>
                  </div>
                  <div className="row-actions">
                    {isConfirming ? (
                      <>
                        <button
                          className="btn btn-danger btn-sm"
                          disabled={loading}
                          onClick={() => handleDeleteAccount(m)}
                        >
                          Confirm Delete
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          disabled={loading}
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          className="btn btn-primary btn-sm"
                          disabled={loading || currentUser?._id === m._id}
                          onClick={() => handleSwitch(m._id)}
                        >
                          {currentUser?._id === m._id ? 'Current' : 'Switch'}
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          disabled={loading || members.length <= 1}
                          onClick={() => setConfirmDeleteId(m._id)}
                          title={members.length <= 1 ? 'At least one account must remain' : `Delete ${m.name}'s account`}
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="item-list">
            <div className="field">
              <label>Email</label>
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="field">
              <label>Password</label>
              <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={handleRegister} className="item-list">
            <div className="form-grid">
              <div className="field">
                <label>Full Name</label>
                <input className="input" value={reg.name} onChange={(e) => setReg({ ...reg, name: e.target.value })} required />
              </div>
              <div className="field">
                <label>Relation</label>
                <input className="input" placeholder="e.g. Daughter-in-law" value={reg.relation} onChange={(e) => setReg({ ...reg, relation: e.target.value })} />
              </div>
              <div className="field">
                <label>Email</label>
                <input className="input" type="email" value={reg.email} onChange={(e) => setReg({ ...reg, email: e.target.value })} required />
              </div>
              <div className="field">
                <label>Password</label>
                <input className="input" type="password" value={reg.password} onChange={(e) => setReg({ ...reg, password: e.target.value })} required />
              </div>
              <div className="field">
                <label>Phone</label>
                <input className="input" value={reg.phone} onChange={(e) => setReg({ ...reg, phone: e.target.value })} />
              </div>
              <div className="field">
                <label>Access Role</label>
                <select className="select" value={reg.role} onChange={(e) => setReg({ ...reg, role: e.target.value })}>
                  <option value="Family Caregiver">Family Caregiver</option>
                  <option value="Primary Caregiver">Primary Caregiver</option>
                  <option value="Doctor / Viewer">Doctor / Viewer</option>
                  <option value="Elder">Elder</option>
                </select>
              </div>
            </div>
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? 'Creating...' : 'Create & Switch to Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
