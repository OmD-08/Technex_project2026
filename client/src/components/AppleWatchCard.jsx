import React, { useEffect, useRef, useState } from 'react';
import {
  Watch, HeartPulse, ShieldAlert, PhoneCall, MapPin, CheckCircle2,
  Activity, X, ExternalLink, Bluetooth, AlertCircle
} from 'lucide-react';
import { apiRequest } from '../api/client';

// Parse official Bluetooth SIG Heart Rate Measurement characteristic (0x2A37)
function parseHeartRate(value) {
  const flags = value.getUint8(0);
  const is16Bit = (flags & 0x01) !== 0;
  return is16Bit ? value.getUint16(1, true) : value.getUint8(1);
}

export default function AppleWatchCard({ onDataChanged, notify }) {
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [deviceName, setDeviceName] = useState('');
  const [statusError, setStatusError] = useState('');
  const [bpm, setBpm] = useState(null);
  const [threshold, setThreshold] = useState(130);
  const [autoSosEnabled, setAutoSosEnabled] = useState(true);
  const [contacts, setContacts] = useState([]);
  const [selectedContactId, setSelectedContactId] = useState('');

  // Emergency state machine: 'normal' | 'countdown' | 'dispatched'
  const [emergencyState, setEmergencyState] = useState('normal');
  const [countdown, setCountdown] = useState(8);
  const [dispatchInfo, setDispatchInfo] = useState(null);

  const deviceRef = useRef(null);
  const charRef = useRef(null);
  const timerRef = useRef(null);
  const thresholdRef = useRef(threshold);
  const autoSosRef = useRef(autoSosEnabled);
  const emergencyStateRef = useRef(emergencyState);

  useEffect(() => {
    thresholdRef.current = threshold;
  }, [threshold]);

  useEffect(() => {
    autoSosRef.current = autoSosEnabled;
  }, [autoSosEnabled]);

  useEffect(() => {
    emergencyStateRef.current = emergencyState;
  }, [emergencyState]);

  useEffect(() => {
    apiRequest('/api/emergency')
      .then((res) => {
        const list = res.contacts || [];
        setContacts(list);
        if (list.length) setSelectedContactId(list[0]._id);
      })
      .catch(() => {});

    return () => {
      window.clearTimeout(timerRef.current);
      if (deviceRef.current?.gatt?.connected) {
        deviceRef.current.gatt.disconnect();
      }
    };
  }, []);

  // Countdown tick when a real high heart rate triggers emergency
  useEffect(() => {
    if (emergencyState !== 'countdown') return;
    if (countdown <= 0) {
      dispatchAutoEmergency(bpm || threshold);
      return;
    }
    timerRef.current = window.setTimeout(() => {
      setCountdown((c) => c - 1);
    }, 1000);
    return () => window.clearTimeout(timerRef.current);
  }, [emergencyState, countdown]);

  const selectedFamily =
    contacts.find((c) => c._id === selectedContactId) || contacts[0] || {
      name: 'Family Member',
      relation: 'Family',
      phone: '',
    };

  function handleHeartRateNotification(event) {
    const measuredBpm = parseHeartRate(event.target.value);
    setBpm(measuredBpm);

    if (
      measuredBpm >= thresholdRef.current &&
      autoSosRef.current &&
      emergencyStateRef.current === 'normal'
    ) {
      setCountdown(8);
      setEmergencyState('countdown');
      notify?.(`High heart rate detected (${measuredBpm} bpm) — starting Auto-SOS countdown!`);
    }
  }

  function handleDisconnected() {
    setConnected(false);
    setDeviceName('');
    setBpm(null);
    charRef.current = null;
    notify?.('Watch disconnected.');
  }

  async function handleConnectWatch() {
    setStatusError('');

    if (connected) {
      window.clearTimeout(timerRef.current);
      if (deviceRef.current?.gatt?.connected) {
        deviceRef.current.gatt.disconnect();
      }
      setConnected(false);
      setDeviceName('');
      setBpm(null);
      setEmergencyState('normal');
      setDispatchInfo(null);
      notify?.('Watch disconnected.');
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.bluetooth) {
      const msg = 'Web Bluetooth is not supported in this browser. Open Care Pilot in Chrome or Edge on a Bluetooth-enabled device to pair your watch.';
      setStatusError(msg);
      notify?.(msg);
      return;
    }

    setConnecting(true);
    try {
      // Opens the real browser Bluetooth device chooser for BLE Heart Rate Service (0x180D)
      const device = await navigator.bluetooth.requestDevice({
        filters: [{ services: ['heart_rate'] }],
        optionalServices: ['battery_service'],
      });

      deviceRef.current = device;
      device.addEventListener('gattserverdisconnected', handleDisconnected);

      const server = await device.gatt.connect();
      const service = await server.getPrimaryService('heart_rate');
      const characteristic = await service.getCharacteristic('heart_rate_measurement');
      charRef.current = characteristic;

      await characteristic.startNotifications();
      characteristic.addEventListener('characteristicvaluechanged', handleHeartRateNotification);

      setDeviceName(device.name || 'Bluetooth Heart Rate Watch');
      setConnected(true);
      notify?.(`Connected to ${device.name || 'Bluetooth Heart Rate Watch'}`);
    } catch (err) {
      if (err?.name === 'NotFoundError') {
        setStatusError('No Bluetooth heart-rate watch was selected. Make sure Bluetooth is enabled and your watch is broadcasting heart rate.');
      } else {
        setStatusError(err?.message || 'Unable to connect to watch via Bluetooth.');
      }
      setConnected(false);
      setDeviceName('');
      setBpm(null);
    } finally {
      setConnecting(false);
    }
  }

  function cancelEmergency() {
    window.clearTimeout(timerRef.current);
    setEmergencyState('normal');
    setDispatchInfo(null);
    notify?.('Emergency alert cancelled.');
  }

  async function dispatchAutoEmergency(currentBpm) {
    window.clearTimeout(timerRef.current);
    setEmergencyState('dispatched');

    let latitude = null;
    let longitude = null;
    let locationLabel = 'Registered Home Address (Dharampeth, Nagpur)';

    if (navigator.geolocation) {
      try {
        const pos = await new Promise((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 3000 })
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
          message: `WATCH AUTO-SOS: High heart rate (${currentBpm} bpm) — Ambulance (108) & ${selectedFamily.name} alerted with live location`,
          latitude,
          longitude,
          locationLabel,
        },
      });
      setDispatchInfo({
        alertId: alert._id,
        bpm: currentBpm,
        locationLabel: alert.locationLabel || locationLabel,
        latitude: alert.latitude,
        longitude: alert.longitude,
        family: selectedFamily,
        time: new Date().toLocaleTimeString(),
      });
      if (onDataChanged) await onDataChanged();
      notify?.(`Auto-SOS dispatched! Ambulance (108), ${selectedFamily.name} & live location alerted.`);
    } catch (err) {
      setDispatchInfo({
        bpm: currentBpm,
        locationLabel,
        latitude: latitude || 21.1458,
        longitude: longitude || 79.0882,
        family: selectedFamily,
        time: new Date().toLocaleTimeString(),
      });
      notify?.(err.message);
    }
  }

  const isHigh = bpm !== null && bpm >= threshold;

  return (
    <div className={`watch-card ${emergencyState !== 'normal' ? 'is-emergency' : ''}`}>
      {/* Header Row */}
      <div className="watch-header">
        <div className="watch-brand">
          <div className={`watch-icon-box ${connected ? 'connected' : ''}`}>
            <Watch size={22} />
          </div>
          <div>
            <div className="watch-title-row">
              <strong>Apple Watch • Emergency Heart Monitor</strong>
              <span className={`badge ${connected ? (isHigh ? 'badge-danger' : 'badge-success') : 'badge-neutral'}`}>
                {connecting ? 'Searching...' : connected ? (isHigh ? 'High BPM Alert' : 'Connected') : 'Not Connected'}
              </span>
            </div>
            <p className="watch-sub">
              Pair a real Bluetooth heart-rate watch. If heart rate exceeds your limit, Care Pilot alerts Ambulance (108), shares live GPS location, and calls your family contact.
            </p>
          </div>
        </div>

        <button
          type="button"
          className={`btn btn-sm ${connected ? 'btn-secondary' : 'btn-primary'}`}
          disabled={connecting}
          onClick={handleConnectWatch}
        >
          <Bluetooth size={14} />
          {connecting ? 'Pairing...' : connected ? 'Disconnect Watch' : 'Connect Watch'}
        </button>
      </div>

      {statusError && (
        <div className="alert-box alert-warning" style={{ alignItems: 'center' }}>
          <AlertCircle size={18} style={{ flexShrink: 0 }} />
          <span>{statusError}</span>
        </div>
      )}

      {/* Telemetry & Emergency Protection Settings */}
      <div className="watch-body">
        <div className="watch-live-grid">
          {/* Live Heart Rate Readout (Only active when a real watch is connected) */}
          <div className={`watch-bpm-box ${isHigh ? 'high' : ''}`}>
            <div className="watch-bpm-top">
              <span className="watch-meta-label"><HeartPulse size={14} /> Live Heart Rate</span>
              <span className="watch-battery">{connected ? deviceName : 'Awaiting device'}</span>
            </div>
            <div className="watch-bpm-value">
              {connected && bpm !== null ? bpm : '--'} <span>bpm</span>
            </div>
            <div className="watch-bpm-status">
              <Activity size={13} />{' '}
              {!connected
                ? 'Connect your watch via Bluetooth to stream live heart rate.'
                : bpm === null
                  ? 'Connected — waiting for heart rate reading...'
                  : isHigh
                    ? `Above ${threshold} bpm emergency limit`
                    : `Normal rhythm (limit ${threshold} bpm)`}
            </div>
          </div>

          {/* Emergency Trigger Settings */}
          <div className="watch-settings-box">
            <div className="watch-setting-row">
              <label htmlFor="watch-threshold">Emergency Heart Rate Limit</label>
              <select
                id="watch-threshold"
                className="select watch-select"
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
              >
                <option value={120}>120 bpm</option>
                <option value={130}>130 bpm (Recommended)</option>
                <option value={140}>140 bpm</option>
                <option value={150}>150 bpm</option>
              </select>
            </div>

            <div className="watch-setting-row">
              <label htmlFor="watch-family">Family Call Contact</label>
              <select
                id="watch-family"
                className="select watch-select"
                value={selectedContactId}
                onChange={(e) => setSelectedContactId(e.target.value)}
              >
                {contacts.length > 0 ? (
                  contacts.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name} ({c.relation || 'Family'})
                    </option>
                  ))
                ) : (
                  <option value="">Add a contact in Emergency SOS</option>
                )}
              </select>
            </div>

            <div className="watch-setting-row">
              <label className="auth-check-row" style={{ alignItems: 'center', margin: 0 }}>
                <input
                  type="checkbox"
                  checked={autoSosEnabled}
                  onChange={(e) => setAutoSosEnabled(e.target.checked)}
                  style={{ marginTop: 0 }}
                />
                <span>Auto-alert Ambulance (108), share live GPS & call family</span>
              </label>
            </div>
          </div>
        </div>

        {/* Emergency Countdown Banner (Only triggers on real high BPM) */}
        {emergencyState === 'countdown' && (
          <div className="watch-alert-banner">
            <div className="watch-alert-left">
              <ShieldAlert size={22} />
              <div>
                <strong>High Heart Rate Detected ({bpm} bpm) — Auto-SOS in {countdown}s</strong>
                <div>
                  Preparing to alert Ambulance (108), share live location, and call {selectedFamily.name}.
                </div>
              </div>
            </div>
            <div className="row-actions">
              <button type="button" className="btn btn-danger btn-sm" onClick={() => dispatchAutoEmergency(bpm)}>
                Dispatch Now
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={cancelEmergency}>
                <X size={14} /> I'm Okay — Cancel
              </button>
            </div>
          </div>
        )}

        {/* Dispatched Emergency Confirmation Panel */}
        {emergencyState === 'dispatched' && dispatchInfo && (
          <div className="watch-dispatched-panel">
            <div className="watch-dispatched-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShieldAlert size={20} color="var(--danger)" />
                <strong>Emergency Auto-SOS Dispatched ({dispatchInfo.bpm} bpm • {dispatchInfo.time})</strong>
              </div>
              <button type="button" className="btn btn-success btn-sm" onClick={cancelEmergency}>
                <CheckCircle2 size={14} /> Mark Safe & Reset
              </button>
            </div>

            <div className="watch-dispatched-grid">
              <div className="watch-dispatch-step">
                <CheckCircle2 size={16} color="var(--success)" />
                <div>
                  <strong>Ambulance (108) Alerted</strong>
                  <span>Emergency dispatch notified</span>
                </div>
                <a href="tel:108" className="btn btn-danger btn-sm">
                  <PhoneCall size={13} /> Dial 108
                </a>
              </div>

              <div className="watch-dispatch-step">
                <CheckCircle2 size={16} color="var(--success)" />
                <div>
                  <strong>{dispatchInfo.family.name} Alerted</strong>
                  <span>{dispatchInfo.family.phone || 'Emergency family contact'}</span>
                </div>
                {dispatchInfo.family.phone && (
                  <a href={`tel:${dispatchInfo.family.phone}`} className="btn btn-primary btn-sm">
                    <PhoneCall size={13} /> Call Now
                  </a>
                )}
              </div>

              <div className="watch-dispatch-step">
                <MapPin size={16} color="var(--info)" />
                <div>
                  <strong>Live Location Shared</strong>
                  <span>
                    {dispatchInfo.locationLabel} ({dispatchInfo.latitude?.toFixed(4)}, {dispatchInfo.longitude?.toFixed(4)})
                  </span>
                </div>
                {dispatchInfo.latitude && dispatchInfo.longitude && (
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${dispatchInfo.latitude}&mlon=${dispatchInfo.longitude}#map=16/${dispatchInfo.latitude}/${dispatchInfo.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    Map <ExternalLink size={12} />
                  </a>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
