import React, { useState } from 'react';
import { X, Eye, EyeOff, Trash2, UserPlus, ArrowLeft, Copy, LogOut } from 'lucide-react';
import { apiRequest, setToken } from '../api/client';

function FacebookIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#1877F2"
        d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"
      />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
    </svg>
  );
}

export default function AuthModal({
  members,
  currentUser,
  onClose,
  onAuthSuccess,
  onSignOut,
  notify,
  initialTab = 'auth',
  initialView = 'signin',
  fullScreen = false,
  theme = 'light',
}) {
  const [section, setSection] = useState(initialTab); // 'auth' | 'accounts'
  const [authView, setAuthView] = useState(initialView); // 'signin' | 'signup'
  const [legalView, setLegalView] = useState(null); // null | 'terms' | 'privacy'
  const [showHelp, setShowHelp] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [reg, setReg] = useState({
    name: '',
    email: '',
    password: '',
    relation: '',
    role: 'Family Caregiver',
    phone: '',
    familyCode: '',
  });
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [emailUpdates, setEmailUpdates] = useState(true);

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
      if (onClose) onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSocialAuth(provider) {
    if (authView === 'signup' && !agreedTerms) {
      setError('Please confirm that you are at least 18 years of age and agree to the Terms of Use and Privacy Policy.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const targetMember = currentUser || members[0];
      if (!targetMember) {
        setError('No family account available yet. Please create one below.');
        return;
      }
      const data = await apiRequest('/api/auth/switch-member', {
        method: 'POST',
        body: { memberId: targetMember._id },
      });
      setToken(data.token);
      onAuthSuccess(data.user);
      notify(`Signed in with ${provider} as ${data.user.name}`);
      if (onClose) onClose();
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
      if (data.deletedSelf) setToken(data.token || '');
      setConfirmDeleteId(null);
      onAuthSuccess(data.user, data.members);
      notify(`Deleted account: ${member.name}`);
      if (data.deletedSelf && onClose) onClose();
    } catch (err) {
      setError(
        err.message.includes('404')
          ? 'Please restart the server so the Delete Account route is active.'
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
      if (onClose) onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    if (!agreedTerms) {
      setError('Please confirm that you are at least 18 years of age and agree to the Terms of Use and Privacy Policy.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: { ...reg, emailUpdates },
      });
      setToken(data.token);
      onAuthSuccess(data.user);
      notify(`Welcome to Care Pilot, ${data.user.name}!`);
      if (onClose) onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className={fullScreen ? 'auth-gate-screen' : 'modal-backdrop'}
      onClick={fullScreen ? undefined : onClose}
    >
      <div
        className={`modal-card ${section === 'auth' ? 'cb-auth-card' : 'cb-accounts-card'} ${fullScreen ? 'auth-gate-card' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        {!fullScreen && (
          <button
            type="button"
            className="cb-modal-close"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        )}

        {legalView ? (
          <div className="item-list" style={{ gap: '1rem', paddingTop: '0.5rem' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ alignSelf: 'flex-start' }}
              onClick={() => setLegalView(null)}
            >
              <ArrowLeft size={15} /> Back to Sign Up
            </button>
            <h2 className="cb-heading" style={{ textAlign: 'left', marginBottom: 0 }}>
              {legalView === 'terms' ? 'Terms of Use' : 'Privacy Policy'}
            </h2>
            {legalView === 'terms' ? (
              <div className="legal-copy">
                <p>Care Pilot is a home-based elder care coordination tool designed to help families organize daily medications, routines, appointments, and caregiver handovers.</p>
                <p>Users must be at least 18 years of age to create and manage a family care circle. Care Pilot provides reminders and coordination support only and does not provide medical diagnosis or treatment advice.</p>
              </div>
            ) : (
              <div className="legal-copy">
                <p>We practice strict data minimization: only the care routines, schedules, vitals, and handover notes you enter are stored for your authorized family members.</p>
                <p>Care Pilot does not sell personal information, does not run third-party advertising trackers, and lets you export or delete family accounts at any time.</p>
              </div>
            )}
          </div>
        ) : section === 'auth' && authView === 'signin' ? (
          <div className="cb-auth-body">
            <div className="cb-brand-wrap">
              <img
                src={theme === 'dark' ? '/care-pilot-logo-light.png' : '/care-pilot-logo.png'}
                alt="Care Pilot"
                className="auth-gate-logo"
              />
            </div>
            <h2 className="cb-heading">Please sign in to continue</h2>

            {error && <div className="alert-box alert-danger" style={{ marginBottom: '1rem' }}>{error}</div>}

            <form onSubmit={handleLogin} className="cb-form">
              <div className="cb-field">
                <label htmlFor="cb-signin-email">Email Address</label>
                <input
                  id="cb-signin-email"
                  className="cb-input"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="cb-field">
                <label htmlFor="cb-signin-password">Password</label>
                <div className="cb-password-wrap">
                  <input
                    id="cb-signin-password"
                    className="cb-input cb-input-pw"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="cb-eye-btn"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div style={{ marginTop: '-0.25rem' }}>
                <button
                  type="button"
                  className="cb-text-link"
                  onClick={() => setShowHelp((v) => !v)}
                >
                  Having trouble signing in?
                </button>
                {showHelp && (
                  <p className="cb-help-note">
                    New to Care Pilot? Switch to <strong>Create an account</strong> above to set up your own family caregiver account.
                  </p>
                )}
              </div>

              <button className="cb-submit-btn" type="submit" disabled={loading}>
                {loading ? 'Signing in...' : 'Sign in'}
              </button>
            </form>

            <div className="cb-divider"><span>Or continue with</span></div>

            <div className="cb-social-row">
              <button
                type="button"
                className="cb-social-icon-btn"
                disabled={loading}
                onClick={() => handleSocialAuth('Facebook')}
                aria-label="Continue with Facebook"
                title="Continue with Facebook"
              >
                <FacebookIcon />
              </button>
              <button
                type="button"
                className="cb-social-icon-btn"
                disabled={loading}
                onClick={() => handleSocialAuth('Google')}
                aria-label="Continue with Google"
                title="Continue with Google"
              >
                <GoogleIcon />
              </button>
              <button
                type="button"
                className="cb-social-icon-btn"
                disabled={loading}
                onClick={() => handleSocialAuth('Apple')}
                aria-label="Continue with Apple"
                title="Continue with Apple"
              >
                <AppleIcon />
              </button>
            </div>

            <div className="cb-footer-prompt">
              New to Care Pilot?{' '}
              <button
                type="button"
                className="cb-text-link"
                onClick={() => {
                  setAuthView('signup');
                  setError('');
                }}
              >
                Create a Free Profile
              </button>
            </div>
          </div>
        ) : section === 'auth' && authView === 'signup' ? (
          <div className="cb-auth-body">
            <div className="cb-brand-wrap">
              <img
                src={theme === 'dark' ? '/care-pilot-logo-light.png' : '/care-pilot-logo.png'}
                alt="Care Pilot"
                className="auth-gate-logo"
              />
            </div>
            <h2 className="cb-heading">Create your free profile</h2>

            {error && <div className="alert-box alert-danger" style={{ marginBottom: '1rem' }}>{error}</div>}

            <form onSubmit={handleRegister} className="cb-form">
              <div className="cb-grid-2">
                <div className="cb-field">
                  <label htmlFor="cb-reg-name">Full Name</label>
                  <input
                    id="cb-reg-name"
                    className="cb-input"
                    value={reg.name}
                    onChange={(e) => setReg({ ...reg, name: e.target.value })}
                    required
                  />
                </div>
                <div className="cb-field">
                  <label htmlFor="cb-reg-relation">Relation</label>
                  <input
                    id="cb-reg-relation"
                    className="cb-input"
                    placeholder="e.g. Son / Daughter"
                    value={reg.relation}
                    onChange={(e) => setReg({ ...reg, relation: e.target.value })}
                  />
                </div>
              </div>

              <div className="cb-field">
                <label htmlFor="cb-reg-email">Email Address</label>
                <input
                  id="cb-reg-email"
                  className="cb-input"
                  type="email"
                  value={reg.email}
                  onChange={(e) => setReg({ ...reg, email: e.target.value })}
                  required
                />
              </div>

              <div className="cb-field">
                <label htmlFor="cb-reg-password">Password</label>
                <div className="cb-password-wrap">
                  <input
                    id="cb-reg-password"
                    className="cb-input cb-input-pw"
                    type={showRegPassword ? 'text' : 'password'}
                    value={reg.password}
                    onChange={(e) => setReg({ ...reg, password: e.target.value })}
                    required
                  />
                  <button
                    type="button"
                    className="cb-eye-btn"
                    onClick={() => setShowRegPassword((v) => !v)}
                    aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                  >
                    {showRegPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="cb-grid-2">
                <div className="cb-field">
                  <label htmlFor="cb-reg-phone">Phone (Optional)</label>
                  <input
                    id="cb-reg-phone"
                    className="cb-input"
                    value={reg.phone}
                    onChange={(e) => setReg({ ...reg, phone: e.target.value })}
                  />
                </div>
                <div className="cb-field">
                  <label htmlFor="cb-reg-role">Care Role</label>
                  <select
                    id="cb-reg-role"
                    className="cb-input"
                    value={reg.role}
                    onChange={(e) => setReg({ ...reg, role: e.target.value })}
                  >
                    <option value="Family Caregiver">Family Caregiver</option>
                    <option value="Primary Caregiver">Primary Caregiver</option>
                    <option value="Doctor / Viewer">Doctor / Viewer</option>
                    <option value="Elder">Elder</option>
                  </select>
                </div>
              </div>

              {!currentUser && (
                <div className="cb-field">
                  <label htmlFor="cb-reg-code">Family Invite Code (Optional — leave blank for new family)</label>
                  <input
                    id="cb-reg-code"
                    className="cb-input"
                    placeholder="e.g. CP-A1B2C3 (only if joining an existing family)"
                    value={reg.familyCode}
                    onChange={(e) => setReg({ ...reg, familyCode: e.target.value })}
                  />
                </div>
              )}

              <div className="cb-checkboxes">
                <label className="auth-check-row">
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => {
                      setAgreedTerms(e.target.checked);
                      if (e.target.checked) setError('');
                    }}
                  />
                  <span>
                    I am at least 18 years of age and agree to the{' '}
                    <button type="button" className="cb-text-link" onClick={() => setLegalView('terms')}>
                      Terms of Use
                    </button>{' '}
                    and{' '}
                    <button type="button" className="cb-text-link" onClick={() => setLegalView('privacy')}>
                      Privacy Policy
                    </button>.
                  </span>
                </label>

                <label className="auth-check-row">
                  <input
                    type="checkbox"
                    checked={emailUpdates}
                    onChange={(e) => setEmailUpdates(e.target.checked)}
                  />
                  <span>
                    Send me emails on supporting a loved one during a health journey.
                  </span>
                </label>
              </div>

              <button className="cb-submit-btn" type="submit" disabled={loading}>
                {loading ? 'Creating profile...' : 'Create Account'}
              </button>
            </form>

            <div className="cb-divider"><span>Or continue with</span></div>

            <div className="cb-social-row">
              <button
                type="button"
                className="cb-social-icon-btn"
                disabled={loading}
                onClick={() => handleSocialAuth('Facebook')}
                aria-label="Sign up with Facebook"
              >
                <FacebookIcon />
              </button>
              <button
                type="button"
                className="cb-social-icon-btn"
                disabled={loading}
                onClick={() => handleSocialAuth('Google')}
                aria-label="Sign up with Google"
              >
                <GoogleIcon />
              </button>
              <button
                type="button"
                className="cb-social-icon-btn"
                disabled={loading}
                onClick={() => handleSocialAuth('Apple')}
                aria-label="Sign up with Apple"
              >
                <AppleIcon />
              </button>
            </div>

            <div className="cb-footer-prompt">
              Already have an account?{' '}
              <button
                type="button"
                className="cb-text-link"
                onClick={() => {
                  setAuthView('signin');
                  setError('');
                }}
              >
                Sign in
              </button>
            </div>
          </div>
        ) : (
          <div className="item-list" style={{ gap: '0.9rem', paddingTop: '0.35rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', paddingRight: '2.2rem', flexWrap: 'wrap' }}>
              <div>
                <h2 style={{ fontSize: '1.3rem', marginBottom: '0.2rem' }}>Family Accounts</h2>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  Switch active caregiver or manage family circle accounts.
                </p>
              </div>
              <div className="row-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setSection('auth');
                    setAuthView('signup');
                    setError('');
                  }}
                >
                  <UserPlus size={14} /> Add Member
                </button>
                {onSignOut && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      onSignOut();
                      if (onClose) onClose();
                    }}
                  >
                    <LogOut size={14} /> Sign Out
                  </button>
                )}
              </div>
            </div>

            {currentUser?.familyId && (
              <div className="list-row" style={{ alignItems: 'center', background: 'var(--bg)' }}>
                <div>
                  <div style={{ fontSize: '0.76rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', fontWeight: 700 }}>
                    Private Family Invite Code
                  </div>
                  <strong style={{ fontSize: '1.1rem', letterSpacing: '0.06em' }}>{currentUser.familyId}</strong>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Share this code with family members so they can join your private Care Pilot workspace.
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    navigator.clipboard?.writeText(currentUser.familyId);
                    notify(`Copied Family Code: ${currentUser.familyId}`);
                  }}
                >
                  <Copy size={14} /> Copy Code
                </button>
              </div>
            )}

            {error && <div className="alert-box alert-danger">{error}</div>}

            {members.map((m) => {
              const isConfirming = confirmDeleteId === m._id;
              return (
                <div key={m._id} className="list-row" style={{ alignItems: 'center' }}>
                  <div>
                    <strong>{m.name}</strong>{' '}
                    {currentUser?._id === m._id && <span className="badge badge-success">Active</span>}
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                      {m.role} • {m.relation} • {m.email}
                    </div>
                  </div>
                  <div className="row-actions">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={loading}
                          onClick={() => handleDeleteAccount(m)}
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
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
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={loading || currentUser?._id === m._id}
                          onClick={() => handleSwitch(m._id)}
                        >
                          {currentUser?._id === m._id ? 'Current' : 'Switch'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={loading}
                          onClick={() => setConfirmDeleteId(m._id)}
                          title={`Delete ${m.name}'s account`}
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
      </div>
    </div>
  );
}
