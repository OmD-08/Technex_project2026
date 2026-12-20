import React, { useEffect, useState } from 'react';
import {
  ShieldAlert, PhoneCall, MapPin, Plus, Trash2, CheckCircle2,
  Building2, Ambulance, UserRound, ExternalLink
} from 'lucide-react';
import { apiRequest } from '../api/client';

export default function EmergencyTab({ onDataChanged, notify }) {
  const [data, setData] = useState({ contacts: [], alerts: [] });
  const [selectedFamilyId, setSelectedFamilyId] = useState('');
  const [sharingTarget, setSharingTarget] = useState(null);
  const [lastShare, setLastShare] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newContact, setNewContact] = useState({ name: '', relation: '', phone: '', priority: 'high' });

  async function load() {
    try {
      const res = await apiRequest('/api/emergency');
      setData(res);
      if (!selectedFamilyId && res.contacts?.length) {
        setSelectedFamilyId(res.contacts[0]._id);
      }
    } catch (err) {
      notify(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const primaryFamily =
    data.contacts.find((c) => c._id === selectedFamilyId) || data.contacts[0] || null;

  const activeAlerts = (data.alerts || []).filter((a) => a.status === 'active');

  async function shareLocationWith(targetType, targetLabel) {
    if (sharingTarget) return;
    setSharingTarget(targetType);

    let latitude = null;
    let longitude = null;
    let locationLabel = 'Registered Home Address (Dharampeth, Nagpur)';

    if (navigator.geolocation) {
      try {
        const pos = await new Promise((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 3500 })
        );
        latitude = pos.coords.latitude;
        longitude = pos.coords.longitude;
        locationLabel = 'Live GPS Location';
      } catch (_e) {
        // Fallback to registered home coordinates on backend
      }
    }

    try {
      const alert = await apiRequest('/api/emergency/sos', {
        method: 'POST',
        body: {
          message: `Live location shared with ${targetLabel}`,
          latitude,
          longitude,
          locationLabel,
        },
      });
      setLastShare({
        id: alert._id,
        targetLabel,
        locationLabel: alert.locationLabel || locationLabel,
        latitude: alert.latitude,
        longitude: alert.longitude,
        time: new Date().toLocaleTimeString(),
      });
      await load();
      if (onDataChanged) onDataChanged();
      notify(`Location shared with ${targetLabel}`);
    } catch (err) {
      notify(err.message);
    } finally {
      setSharingTarget(null);
    }
  }

  async function resolveAlert(id) {
    try {
      await apiRequest(`/api/emergency/sos/${id}/resolve`, { method: 'PATCH' });
      if (lastShare?.id === id) setLastShare(null);
      await load();
      if (onDataChanged) onDataChanged();
      notify('Emergency alert marked as resolved');
    } catch (err) {
      notify(err.message);
    }
  }

  async function addContact(e) {
    e.preventDefault();
    if (!newContact.name.trim() || !newContact.phone.trim()) return;
    try {
      await apiRequest('/api/emergency/contacts', { method: 'POST', body: newContact });
      setNewContact({ name: '', relation: '', phone: '', priority: 'high' });
      setShowAddForm(false);
      await load();
      notify('Emergency number saved');
    } catch (err) {
      notify(err.message);
    }
  }

  async function removeContact(id) {
    try {
      await apiRequest(`/api/emergency/contacts/${id}`, { method: 'DELETE' });
      await load();
      notify('Emergency number removed');
    } catch (err) {
      notify(err.message);
    }
  }

  return (
    <div className="sos-page">
      {/* 1. Professional Emergency Dispatch Header & Direct Calls */}
      <section className="card sos-card">
        <div className="card-header">
          <div>
            <div className="section-eyebrow" style={{ marginBottom: '0.2rem' }}>Emergency Response</div>
            <h2 className="card-title"><ShieldAlert size={20} color="var(--danger)" /> Emergency SOS & Direct Calls</h2>
            <p className="duties-sub">
              Reach emergency ambulance services or your designated family contact immediately.
            </p>
          </div>
          {activeAlerts.length > 0 && (
            <span className="badge badge-danger">{activeAlerts.length} Active Alert</span>
          )}
        </div>

        <div className="sos-call-grid">
          {/* Call Ambulance */}
          <div className="sos-action-tile sos-tile-ambulance">
            <div className="sos-tile-top">
              <div className="sos-tile-icon danger">
                <Ambulance size={22} />
              </div>
              <span className="badge badge-danger">24×7 Dispatch</span>
            </div>
            <div>
              <h3 className="sos-tile-title">Ambulance Service</h3>
              <p className="sos-tile-meta">Emergency Medical Ambulance • Dial <strong>108</strong></p>
            </div>
            <a href="tel:108" className="btn btn-danger" style={{ width: '100%' }}>
              <PhoneCall size={16} /> Call Ambulance (108)
            </a>
          </div>

          {/* Call One Family Member */}
          <div className="sos-action-tile">
            <div className="sos-tile-top">
              <div className="sos-tile-icon neutral">
                <UserRound size={22} />
              </div>
              {data.contacts.length > 1 && (
                <select
                  className="select sos-family-select"
                  aria-label="Select family member to call"
                  value={primaryFamily?._id || ''}
                  onChange={(e) => setSelectedFamilyId(e.target.value)}
                >
                  {data.contacts.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <h3 className="sos-tile-title">
                {primaryFamily ? primaryFamily.name : 'Family Emergency Contact'}
              </h3>
              <p className="sos-tile-meta">
                {primaryFamily
                  ? `${primaryFamily.relation || 'Family'} • ${primaryFamily.phone}`
                  : 'Add a family number below to enable one-tap calling.'}
              </p>
            </div>
            {primaryFamily ? (
              <a href={`tel:${primaryFamily.phone}`} className="btn btn-primary" style={{ width: '100%' }}>
                <PhoneCall size={16} /> Call {primaryFamily.name.split(' ')[0]}
              </a>
            ) : (
              <button type="button" className="btn btn-secondary" style={{ width: '100%' }} onClick={() => setShowAddForm(true)}>
                <Plus size={16} /> Add Family Number
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 2. Live Location Sharing (Ambulance, Hospital & Family Member) */}
      <section className="card sos-card">
        <div className="card-header">
          <div>
            <div className="section-eyebrow" style={{ marginBottom: '0.2rem' }}>GPS Coordinates</div>
            <h2 className="card-title"><MapPin size={20} /> Share Live Location</h2>
            <p className="duties-sub">
              Send your current GPS location and map pin directly to emergency responders or family.
            </p>
          </div>
        </div>

        <div className="sos-share-grid">
          <button
            type="button"
            className="sos-share-card"
            disabled={Boolean(sharingTarget)}
            onClick={() => shareLocationWith('ambulance', 'Ambulance Dispatch (108)')}
          >
            <Ambulance size={20} color="var(--danger)" />
            <strong>{sharingTarget === 'ambulance' ? 'Sharing location...' : 'Share with Ambulance'}</strong>
            <span>Send GPS pin to 108 emergency dispatch</span>
          </button>

          <button
            type="button"
            className="sos-share-card"
            disabled={Boolean(sharingTarget)}
            onClick={() => shareLocationWith('hospital', 'Primary Hospital Emergency Desk')}
          >
            <Building2 size={20} color="var(--info)" />
            <strong>{sharingTarget === 'hospital' ? 'Sharing location...' : 'Share with Hospital'}</strong>
            <span>Notify nearest hospital emergency desk</span>
          </button>

          <button
            type="button"
            className="sos-share-card"
            disabled={Boolean(sharingTarget)}
            onClick={() =>
              shareLocationWith(
                'family',
                primaryFamily ? `${primaryFamily.name} (${primaryFamily.phone})` : 'Family Member'
              )
            }
          >
            <UserRound size={20} color="var(--success)" />
            <strong>{sharingTarget === 'family' ? 'Sharing location...' : 'Share with Family Member'}</strong>
            <span>
              {primaryFamily ? `Send live pin to ${primaryFamily.name}` : 'Send live pin to family contact'}
            </span>
          </button>
        </div>

        {/* Active Location Share Confirmation */}
        {(lastShare || activeAlerts.length > 0) && (
          <div className="sos-active-list">
            {activeAlerts.slice(0, 3).map((a) => (
              <div key={a._id} className="sos-status-strip">
                <div>
                  <strong>{a.message}</strong>
                  <div className="sos-status-meta">
                    {a.locationLabel} ({a.latitude?.toFixed(4)}, {a.longitude?.toFixed(4)})
                    {a.latitude && a.longitude && (
                      <>
                        {' '}•{' '}
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${a.latitude}&mlon=${a.longitude}#map=16/${a.latitude}/${a.longitude}`}
                          target="_blank"
                          rel="noreferrer"
                          className="sos-map-link"
                        >
                          View Map Pin <ExternalLink size={12} />
                        </a>
                      </>
                    )}
                  </div>
                </div>
                <button type="button" className="btn btn-success btn-sm" onClick={() => resolveAlert(a._id)}>
                  <CheckCircle2 size={14} /> Mark Resolved
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Saved Emergency Numbers + Collapsible Add Number Option */}
      <section className="card sos-card">
        <div className="card-header">
          <div>
            <div className="section-eyebrow" style={{ marginBottom: '0.2rem' }}>Directory</div>
            <h2 className="card-title"><PhoneCall size={20} /> Emergency Numbers</h2>
            <p className="duties-sub">
              Manage trusted family, hospital, and doctor numbers for quick access.
            </p>
          </div>
          {!showAddForm && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowAddForm(true)}>
              <Plus size={15} /> Add Number
            </button>
          )}
        </div>

        {showAddForm && (
          <form onSubmit={addContact} className="med-change-form" style={{ marginBottom: '1rem' }}>
            <div className="med-change-form-head">
              <div>
                <strong>Add Emergency Number</strong>
                <span>Save a family member, hospital desk, or physician contact.</span>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowAddForm(false)}>
                Close
              </button>
            </div>

            <div className="med-change-grid-3">
              <div className="field">
                <label>Contact Name</label>
                <input
                  className="input"
                  placeholder="e.g. Family Member Name"
                  value={newContact.name}
                  onChange={(e) => setNewContact({ ...newContact, name: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label>Relation / Role</label>
                <input
                  className="input"
                  placeholder="e.g. Daughter / Hospital"
                  value={newContact.relation}
                  onChange={(e) => setNewContact({ ...newContact, relation: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Phone Number</label>
                <input
                  className="input"
                  placeholder="e.g. +91 98230 11223"
                  value={newContact.phone}
                  onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="row-actions" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowAddForm(false)}>
                Close
              </button>
              <button type="submit" className="btn btn-primary btn-sm">
                <Plus size={14} /> Save Number
              </button>
            </div>
          </form>
        )}

        <div className="sos-contacts-grid">
          {data.contacts.map((c) => (
            <div key={c._id} className="sos-contact-row">
              <div>
                <strong>{c.name}</strong>{' '}
                {c.relation && <span className="badge badge-neutral">{c.relation}</span>}
                <div className="sos-contact-phone">{c.phone}</div>
              </div>
              <div className="row-actions">
                <a href={`tel:${c.phone}`} className="btn btn-primary btn-sm">
                  <PhoneCall size={14} /> Call
                </a>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => removeContact(c._id)}
                  aria-label={`Remove ${c.name}`}
                  title="Remove number"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
