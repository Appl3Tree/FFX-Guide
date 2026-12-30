import { useId } from 'react';

export interface PyreflySphereCrestProps {
  className?: string;
}

/**
 * Bespoke Spira Water/Memory Sphere Crest with dual Sphere Grid orbital rings
 * and rising Pyrefly Gold motes (sanitized useId() defs, strict CSP-clean).
 */
export function PyreflySphereCrest({
  className = 'h-9 w-9',
}: PyreflySphereCrestProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const sphereGradId = `ff10-sphere-core-${uid}`;
  const bezelGradId = `ff10-bezel-bg-${uid}`;
  const pyreflyGradId = `ff10-pyrefly-gold-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={bezelGradId} cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#0e3454" />
          <stop offset="65%" stopColor="#061829" />
          <stop offset="100%" stopColor="#04101d" />
        </radialGradient>
        <radialGradient id={sphereGradId} cx="36%" cy="32%" r="64%">
          <stop offset="0%" stopColor="#f0f9ff" />
          <stop offset="28%" stopColor="#67e8f9" />
          <stop offset="64%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#082f49" />
        </radialGradient>
        <radialGradient id={pyreflyGradId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="55%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#d97706" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Outer Abyssal Indigo-Teal Medallion & Besaid Aqua Bezel */}
      <circle
        cx="32"
        cy="32"
        r="30"
        fill={`url(#${bezelGradId})`}
        stroke="#38bdf8"
        strokeWidth="2.2"
      />
      <circle
        cx="32"
        cy="32"
        r="26.5"
        fill="none"
        stroke="#bae6fd"
        strokeOpacity="0.45"
        strokeWidth="1"
      />

      {/* Dual Sphere Grid Orbital Rings */}
      <g transform="rotate(-28 32 32)">
        <ellipse
          cx="32"
          cy="32"
          rx="23.5"
          ry="10"
          fill="none"
          stroke="#22d3ee"
          strokeOpacity="0.82"
          strokeWidth="1.5"
        />
        <circle cx="9.2" cy="30.5" r="2.2" fill="#67e8f9" stroke="#f0f9ff" strokeWidth="0.7" />
        <circle cx="54.8" cy="33.5" r="2.2" fill="#fbbf24" stroke="#fef9c3" strokeWidth="0.7" />
      </g>

      <g transform="rotate(34 32 32)">
        <ellipse
          cx="32"
          cy="32"
          rx="23"
          ry="9.5"
          fill="none"
          stroke="#7dd3fc"
          strokeOpacity="0.68"
          strokeWidth="1.3"
          strokeDasharray="4 2.5"
        />
        <circle cx="32" cy="22.5" r="1.9" fill="#38bdf8" stroke="#f0f9ff" strokeWidth="0.7" />
        <circle cx="32" cy="41.5" r="1.9" fill="#22d3ee" stroke="#f0f9ff" strokeWidth="0.7" />
      </g>

      {/* Luminous Water / Memory Sphere Core */}
      <circle
        cx="32"
        cy="32"
        r="13.2"
        fill={`url(#${sphereGradId})`}
        stroke="#bae6fd"
        strokeWidth="1.4"
      />
      {/* Inner Water Current Swirl */}
      <path
        d="M23.5 34.5 C27 29.5, 34 37, 40.5 30.5"
        fill="none"
        stroke="#ecfeff"
        strokeOpacity="0.78"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <ellipse
        cx="27.5"
        cy="26.5"
        rx="3.8"
        ry="2.2"
        transform="rotate(-24 27.5 26.5)"
        fill="#ffffff"
        fillOpacity="0.65"
      />

      {/* Rising Pyrefly Gold Motes */}
      <circle cx="46" cy="16" r="4.2" fill={`url(#${pyreflyGradId})`} />
      <circle cx="46" cy="16" r="1.7" fill="#fef08a" />

      <circle cx="20" cy="15" r="3.4" fill={`url(#${pyreflyGradId})`} />
      <circle cx="20" cy="15" r="1.3" fill="#fde047" />

      <circle cx="49" cy="45" r="3.1" fill={`url(#${pyreflyGradId})`} />
      <circle cx="49" cy="45" r="1.2" fill="#fbbf24" />

      <circle cx="15" cy="43" r="2.8" fill={`url(#${pyreflyGradId})`} />
      <circle cx="15" cy="43" r="1.1" fill="#fde68a" />

      <circle cx="34" cy="11" r="2.4" fill={`url(#${pyreflyGradId})`} />
      <circle cx="34" cy="11" r="1" fill="#fef9c3" />
    </svg>
  );
}
