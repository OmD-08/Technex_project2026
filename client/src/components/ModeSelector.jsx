import React from 'react';
import { Home, Building2, ArrowRight, ShieldCheck, CheckCircle2 } from 'lucide-react';

export default function ModeSelector({ theme, onSelect }) {
  return (
    <div className="mode-gate">
      <div className="mode-gate-inner">
        <img
          src={theme === 'dark' ? '/care-pilot-logo-light.png' : '/care-pilot-logo.png'}
          alt="Care Pilot"
          className="mode-gate-logo"
        />

        <div className="mode-gate-header">
          <span className="badge badge-info" style={{ marginBottom: '0.65rem' }}>
            <ShieldCheck size={14} /> Privacy-First Elder Care Platform
          </span>
          <h1 className="mode-gate-title">Choose Your Care Environment</h1>
          <p className="mode-gate-sub">
            Select whether you are coordinating daily care for a loved one at home or managing senior patients across a hospital ward or care facility.
          </p>
        </div>

        <div className="mode-cards-grid">
          {/* Household Card */}
          <button
            type="button"
            className="mode-choice-card"
            onClick={() => onSelect('household')}
          >
            <div className="mode-choice-top">
              <div className="mode-choice-icon household">
                <Home size={28} />
              </div>
              <span className="badge badge-success">For Families</span>
            </div>

            <div>
              <h2 className="mode-choice-title">Household Edition</h2>
              <p className="mode-choice-desc">
                Simple, calm daily care for older adults living at home — shared effortlessly across family members.
              </p>
            </div>

            <ul className="mode-feature-list">
              <li><CheckCircle2 size={16} /> Large, readable BP & Glucose Meter dashboard</li>
              <li><CheckCircle2 size={16} /> Medicine timetable with 1-tap tick, contents & restock days</li>
              <li><CheckCircle2 size={16} /> Family duty roster, shift handover & emergency SOS</li>
            </ul>

            <div className="mode-choice-cta">
              <span>Enter Household Care</span>
              <ArrowRight size={18} />
            </div>
          </button>

          {/* Hospital Card */}
          <button
            type="button"
            className="mode-choice-card hospital-card"
            onClick={() => onSelect('hospital')}
          >
            <div className="mode-choice-top">
              <div className="mode-choice-icon hospital">
                <Building2 size={28} />
              </div>
              <span className="badge badge-info">Industry / Clinical</span>
            </div>

            <div>
              <h2 className="mode-choice-title">Hospital & Care Facility</h2>
              <p className="mode-choice-desc">
                Multi-patient clinical coordination for geriatric wards, nursing homes, and assisted-living centers.
              </p>
            </div>

            <ul className="mode-feature-list">
              <li><CheckCircle2 size={16} /> Multi-bed Ward Board with live BP, Sugar, SpO2 & fall-risk alerts</li>
              <li><CheckCircle2 size={16} /> Digital MAR (Medication Administration Record) & ward stock</li>
              <li><CheckCircle2 size={16} /> SBAR nurse shift handovers, Code Blue & Hospital-to-Home transfer</li>
            </ul>

            <div className="mode-choice-cta">
              <span>Enter Hospital Portal</span>
              <ArrowRight size={18} />
            </div>
          </button>
        </div>

        <div className="mode-gate-footer">
          You can switch between Household and Hospital modes anytime from the top bar.
        </div>
      </div>
    </div>
  );
}
