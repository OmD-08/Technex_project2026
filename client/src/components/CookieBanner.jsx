import React from 'react';
import { Cookie, X } from 'lucide-react';

export default function CookieBanner({ visible, onAccept, onEssentialOnly, onDismiss }) {
  if (!visible) return null;

  return (
    <div className="cookie-banner no-print" role="dialog" aria-label="Cookie preferences">
      <div className="cookie-banner-top">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Cookie size={18} color="var(--swatch-brand)" />
          <strong>Your Privacy & Cookies</strong>
        </div>
        <button
          type="button"
          className="cookie-close"
          onClick={onDismiss}
          aria-label="Dismiss cookie notice"
        >
          <X size={15} />
        </button>
      </div>
      <p className="cookie-banner-text">
        Care Pilot uses essential cookies to keep your family care session secure and remember your theme and accessibility settings. We never sell data or run advertising trackers.
      </p>
      <div className="cookie-banner-actions">
        <button type="button" className="btn btn-primary btn-sm" onClick={onAccept}>
          Accept All Cookies
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onEssentialOnly}>
          Essential Only
        </button>
      </div>
    </div>
  );
}
