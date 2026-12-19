import React, { useEffect, useState } from 'react';
import { ShieldAlert, PhoneCall, MapPin, Volume2, Plus, Trash2, CheckCircle2, WifiOff } from 'lucide-react';
import { apiRequest } from '../api/client';
import { getOfflineRescueGuides } from '../data/rescueGuides';
import { speakText } from '../utils/speech';

export default function EmergencyTab({ lang, onDataChanged, notify }) {
  const [data, setData] = useState({ contacts: [], alerts: [] });
  const [guides] = useState(() => getOfflineRescueGuides());
  const [sosMsg, setSosMsg] = useState('Need immediate assistance at home — please respond!');
  const [sendingSos, setSendingSos] = useState(false);
  const [newContact, setNewContact] = useState({ name: '', relation: '', phone: '', priority: 'high' });

  async function load() {
    try {
      const res = await apiRequest('/api/emergency');
      setData(res);
    } catch (err) {
      notify(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function triggerSOS() {
    setSendingSos(true);
    let latitude = null;
    let longitude = null;
    let locationLabel = 'Home (Dharampeth, Nagpur)';

    if (navigator.geolocation) {
      try {
        const pos = await new Promise((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 3500 })
        );
        latitude = pos.coords.latitude;
        longitude = pos.coords.longitude;
        locationLabel = 'Live Browser GPS';
      } catch (_e) {
        // Fallback to registered home coordinates on backend
      }
    }

    try {
      const alert = await apiRequest('/api/emergency/sos', {
        method: 'POST',
        body: { message: sosMsg, latitude, longitude, locationLabel },
      });
      await load();
      onDataChanged();
      speakText('Emergency SOS alert sent to all family members with location.', lang);
      notify(`SOS sent to ${alert.notifiedMembers.length} family members!`);
    } catch (err) {
      notify(err.message);
    } finally {
      setSendingSos(false);
    }
  }

  async function resolveAlert(id) {
    try {
      await apiRequest(`/api/emergency/sos/${id}/resolve`, { method: 'PATCH' });
      await load();
      onDataChanged();
      notify('SOS alert marked as resolved');
    } catch (err) {
      notify(err.message);
    }
  }

  async function addContact(e) {
    e.preventDefault();
    try {
      await apiRequest('/api/emergency/contacts', { method: 'POST', body: newContact });
      setNewContact({ name: '', relation: '', phone: '', priority: 'high' });
      await load();
      notify('Emergency contact added');
    } catch (err) {
      notify(err.message);
    }
  }

  return (
    <>
      {/* One-Tap Ambulance & SOS Broadcast */}
      <div className="card" style={{ borderColor: 'rgba(198, 40, 40, 0.35)' }}>
        <div className="card-header">
          <div>
            <h2 className="card-title" style={{ color: 'var(--danger)' }}>
              <ShieldAlert size={22} /> Emergency SOS & Ambulance Dialer
            </h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              One-tap emergency call buttons (108, 112, 102) and instant family SOS alert with GPS location sharing.
            </p>
          </div>
        </div>

        {/* Ambulance tel: links */}
        <div className="grid-3" style={{ marginBottom: '1.25rem' }}>
          <a href="tel:108" className="btn btn-danger" style={{ padding: '1rem', fontSize: '1.05rem' }}>
            <PhoneCall size={20} /> Call Ambulance — 108
          </a>
          <a href="tel:112" className="btn btn-danger" style={{ padding: '1rem', fontSize: '1.05rem', background: '#9a1b1b' }}>
            <PhoneCall size={20} /> National Emergency — 112
          </a>
          <a href="tel:102" className="btn btn-warning" style={{ padding: '1rem', fontSize: '1.05rem' }}>
            <PhoneCall size={20} /> Medical Helpline — 102
          </a>
        </div>

        {/* Broadcast SOS with Location Sharing */}
        <div className="list-row" style={{ flexDirection: 'column', gap: '0.75rem', background: 'var(--danger-bg)' }}>
          <div style={{ width: '100%', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <input
              className="input"
              style={{ flex: 1, minWidth: '240px', background: 'var(--surface)' }}
              value={sosMsg}
              onChange={(e) => setSosMsg(e.target.value)}
              placeholder="Emergency message to all family members..."
            />
            <button className="btn btn-danger" disabled={sendingSos} onClick={triggerSOS}>
              <MapPin size={16} /> {sendingSos ? 'Sending SOS & GPS...' : 'Alert All Family + Share Location'}
            </button>
          </div>
        </div>

        {/* Active & Past SOS Alerts */}
        {data.alerts.length > 0 && (
          <div className="item-list" style={{ marginTop: '1rem' }}>
            {data.alerts.map((a) => (
              <div key={a._id} className={`alert-box ${a.status === 'active' ? 'alert-danger' : 'alert-success'}`} style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <div>
                  <strong>{a.status === 'active' ? 'ACTIVE SOS ALERT' : 'Resolved SOS'} — {a.message}</strong>
                  <div style={{ fontSize: '0.82rem', marginTop: '0.2rem' }}>
                    Notified: {(a.notifiedMembers || []).join(', ')}
                  </div>
                  <div style={{ fontSize: '0.82rem', marginTop: '0.2rem' }}>
                    Location: {a.locationLabel} ({a.latitude?.toFixed(4)}, {a.longitude?.toFixed(4)}) —{' '}
                    <a
                      href={`https://www.openstreetmap.org/?mlat=${a.latitude}&mlon=${a.longitude}#map=16/${a.latitude}/${a.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: 'inherit', fontWeight: 700 }}
                    >
                      Open Live Map Pin ↗
                    </a>
                  </div>
                </div>
                {a.status === 'active' && (
                  <button className="btn btn-success btn-sm" onClick={() => resolveAlert(a._id)}>
                    <CheckCircle2 size={14} /> Mark Safe / Resolved
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Emergency Contacts */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title"><PhoneCall size={20} /> Family & Medical Emergency Contacts</h2>
        </div>
        <div className="grid-2" style={{ marginBottom: '1rem' }}>
          {data.contacts.map((c) => (
            <div key={c._id} className="list-row">
              <div>
                <strong>{c.name}</strong> <span className="badge badge-neutral">{c.relation}</span>
                <div style={{ fontSize: '0.88rem', marginTop: '0.2rem' }}>{c.phone}</div>
              </div>
              <div className="row-actions">
                <a href={`tel:${c.phone}`} className="btn btn-primary btn-sm"><PhoneCall size={14} /> Call</a>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={async () => {
                    await apiRequest(`/api/emergency/contacts/${c._id}`, { method: 'DELETE' });
                    load();
                    notify('Contact removed');
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
        <form onSubmit={addContact} className="form-grid">
          <input className="input" placeholder="Name" value={newContact.name} onChange={(e) => setNewContact({ ...newContact, name: e.target.value })} required />
          <input className="input" placeholder="Relation / Role" value={newContact.relation} onChange={(e) => setNewContact({ ...newContact, relation: e.target.value })} />
          <input className="input" placeholder="Phone number" value={newContact.phone} onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })} required />
          <button className="btn btn-primary" type="submit"><Plus size={15} /> Add Contact</button>
        </form>
      </div>

      {/* 9 Offline-Ready Rescue Guides using native HTML <details> */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">First-Aid & Rescue Guides (All 9 Emergencies)</h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Built with native expandable HTML &lt;details&gt; elements and cached locally for instant offline access.
            </p>
          </div>
          <span className="badge badge-success"><WifiOff size={13} /> Offline Ready</span>
        </div>

        <div className="item-list">
          {guides.map((g) => (
            <details key={g.id} className="rescue-guide">
              <summary>
                <span>{g.title}</span>
                <span className="badge badge-danger">{g.urgency}</span>
              </summary>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>{g.summary}</p>
              <ol className="rescue-steps">
                {g.steps.map((s, idx) => <li key={idx}>{s}</li>)}
              </ol>
              <div style={{ marginTop: '0.75rem' }}>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => speakText(`${g.title}. ${g.steps.join(' ')}`, lang)}
                >
                  <Volume2 size={14} /> Read Steps Aloud
                </button>
              </div>
            </details>
          ))}
        </div>
      </div>
    </>
  );
}
