import React from 'react';

interface LogoProps {
  compact?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ compact = false }) => {
  return (
    <div className="logo-wrap">
      <div className="logo-mark">
        <svg viewBox="0 0 36 36" width="28" height="28" fill="none" aria-hidden="true">
          <rect
            x="4"
            y="4"
            width="11"
            height="11"
            rx="3"
            fill="rgba(34,211,238,0.22)"
            stroke="#67e8f9"
            strokeWidth="1.75"
          />
          <rect
            x="21"
            y="21"
            width="11"
            height="11"
            rx="3"
            fill="rgba(45,212,191,0.22)"
            stroke="#5eead4"
            strokeWidth="1.75"
          />
          <rect
            x="21"
            y="4"
            width="11"
            height="11"
            rx="3"
            fill="rgba(30,41,59,0.75)"
            stroke="rgba(148,163,184,0.6)"
            strokeWidth="1.5"
            strokeDasharray="2.5 2"
          />
          <rect
            x="4"
            y="21"
            width="11"
            height="11"
            rx="3"
            fill="rgba(30,41,59,0.75)"
            stroke="rgba(148,163,184,0.6)"
            strokeWidth="1.5"
            strokeDasharray="2.5 2"
          />
          <path
            d="M15 15L21 21"
            stroke="#fb7185"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <circle
            cx="18"
            cy="18"
            r="2.3"
            fill="#070d18"
            stroke="#fb7185"
            strokeWidth="1.5"
          />
        </svg>
      </div>
      <div>
        <h1 className={`logo-title ${compact ? 'logo-title--compact' : ''}`}>
          No<span className="logo-accent">Next</span>
        </h1>
        {!compact && (
          <p className="logo-tagline">Think. Place. Avoid the Next.</p>
        )}
      </div>
    </div>
  );
};
