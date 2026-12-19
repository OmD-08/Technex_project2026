import React, { useEffect, useRef, useState } from 'react';

// FitLab-inspired Dot-Matrix Arrow SVG
export function DotArrowIcon({ size = 18 }) {
  return (
    <svg className="fit-btn-arrow" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="12" r="1.7" />
      <circle cx="9.5" cy="12" r="1.7" />
      <circle cx="14" cy="12" r="1.7" />
      <circle cx="18.5" cy="12" r="1.7" />
      <circle cx="14.5" cy="7.5" r="1.7" />
      <circle cx="14.5" cy="16.5" r="1.7" />
      <circle cx="11" cy="5" r="1.4" />
      <circle cx="11" cy="19" r="1.4" />
    </svg>
  );
}

// FitLab 2x5 Dot-Matrix Menu Icon
export function DotMenuIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 14" fill="currentColor" aria-hidden="true">
      {[3, 7.5, 12, 16.5, 21].map((cx) => (
        <React.Fragment key={cx}>
          <circle cx={cx} cy="4" r="1.5" />
          <circle cx={cx} cy="10" r="1.5" />
        </React.Fragment>
      ))}
    </svg>
  );
}

// FitLab Signature CTA Button with Circle + Ring Snap + Dot-Arrow Swap
export function FitButton({ label, onClick, variant = '', type = 'button' }) {
  return (
    <button type={type} className={`fit-btn ${variant}`} onClick={onClick}>
      <span>{label}</span>
      <span className="fit-btn-circle">
        <DotArrowIcon size={16} />
      </span>
    </button>
  );
}

// FitLab Rotating Radial Sunburst SVG with Scroll-Velocity Acceleration & Friction
export function SunburstBg({ color = 'currentColor', rayCount = 48 }) {
  const svgRef = useRef(null);

  useEffect(() => {
    let angle = 0;
    let boost = 0;
    let lastY = window.scrollY;
    let rafId = 0;

    const onScroll = () => {
      const y = window.scrollY;
      const delta = Math.abs(y - lastY);
      lastY = y;
      boost = Math.min(40, boost + delta * 0.08);
    };

    const tick = () => {
      angle = (angle + 0.08 + boost * 0.06) % 360;
      boost *= 0.92;
      if (svgRef.current) {
        svgRef.current.style.transform = `rotate(${angle.toFixed(2)}deg)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    rafId = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(rafId);
    };
  }, []);

  const rays = Array.from({ length: rayCount }, (_, i) => (i * 360) / rayCount);

  return (
    <div className="sunburst-wrap" aria-hidden="true">
      <svg ref={svgRef} className="sunburst-svg" viewBox="-500 -500 1000 1000">
        {rays.map((deg) => (
          <line
            key={deg}
            x1="0"
            y1="-60"
            x2="0"
            y2="-490"
            stroke={color}
            strokeWidth="1"
            transform={`rotate(${deg})`}
          />
        ))}
      </svg>
    </div>
  );
}

// FitLab Preloader Curtain
export function Preloader() {
  const [done, setDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDone(true), 1500);
    return () => clearTimeout(timer);
  }, []);

  if (done) return null;
  return (
    <div className="fit-preloader" aria-hidden="true">
      <div className="fit-preloader-logo preloader-logo-card">
        <img src="/care-pilot-logo.jpg" alt="Care Pilot" className="preloader-logo-img" />
      </div>
    </div>
  );
}

// FitLab Masked Staggered Word Reveal
export function RevealText({ text, delayBase = 0 }) {
  const words = String(text || '').split(' ');
  return (
    <>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="reveal-mask" style={{ marginRight: '0.26em' }}>
          <span className="reveal-inner" style={{ animationDelay: `${delayBase + idx * 38}ms` }}>
            {word}
          </span>
        </span>
      ))}
    </>
  );
}

// FitLab Odometer Number Roll-up
export function OdometerNumber({ value, suffix = '' }) {
  const target = Number(value) || 0;
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let start = null;
    const duration = 650;
    let raf = 0;
    const step = (ts) => {
      if (!start) start = ts;
      const p = Math.min(1, (ts - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  return (
    <span style={{ fontVariantNumeric: 'tabular-nums' }}>
      {display}
      {suffix}
    </span>
  );
}
