import React from 'react';
import { Language } from '../i18n/translations';

interface FlagIconProps {
  lang: Language;
  className?: string;
}

/**
 * Crisp circular SVG country flags that render identically on Windows, Android, iOS, and macOS
 * (avoiding Windows' text-only emoji flag fallback).
 */
const FlagIcon: React.FC<FlagIconProps> = ({ lang, className = 'w-7 h-7' }) => {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 shadow-inner ring-1 ring-black/10 ${className}`}
      aria-hidden="true"
    >
      {lang === 'en' && (
        // United States (US)
        <svg viewBox="0 0 36 36" className="w-full h-full">
          <rect width="36" height="36" fill="#ffffff" />
          <rect y="0" width="36" height="3" fill="#b91c1c" />
          <rect y="6" width="36" height="3" fill="#b91c1c" />
          <rect y="12" width="36" height="3" fill="#b91c1c" />
          <rect y="18" width="36" height="3" fill="#b91c1c" />
          <rect y="24" width="36" height="3" fill="#b91c1c" />
          <rect y="30" width="36" height="3" fill="#b91c1c" />
          <rect width="18" height="19" fill="#1e3a8a" />
          <g fill="#ffffff">
            <circle cx="4.5" cy="4.5" r="1.2" />
            <circle cx="9" cy="4.5" r="1.2" />
            <circle cx="13.5" cy="4.5" r="1.2" />
            <circle cx="6.75" cy="8.5" r="1.2" />
            <circle cx="11.25" cy="8.5" r="1.2" />
            <circle cx="4.5" cy="12.5" r="1.2" />
            <circle cx="9" cy="12.5" r="1.2" />
            <circle cx="13.5" cy="12.5" r="1.2" />
            <circle cx="6.75" cy="16" r="1.2" />
            <circle cx="11.25" cy="16" r="1.2" />
          </g>
        </svg>
      )}

      {lang === 'tr' && (
        // Turkey (TR)
        <svg viewBox="0 0 36 36" className="w-full h-full">
          <rect width="36" height="36" fill="#e30a17" />
          <circle cx="15" cy="18" r="7.5" fill="#ffffff" />
          <circle cx="17" cy="18" r="6" fill="#e30a17" />
          <polygon
            fill="#ffffff"
            points="23.5,14.2 24.4,16.9 27.2,16.9 24.9,18.5 25.8,21.2 23.5,19.5 21.2,21.2 22.1,18.5 19.8,16.9 22.6,16.9"
          />
        </svg>
      )}

      {lang === 'de' && (
        // Germany (DE)
        <svg viewBox="0 0 36 36" className="w-full h-full">
          <rect y="0" width="36" height="12" fill="#111827" />
          <rect y="12" width="36" height="12" fill="#dc2626" />
          <rect y="24" width="36" height="12" fill="#facc15" />
        </svg>
      )}

      {lang === 'fr' && (
        // France (FR)
        <svg viewBox="0 0 36 36" className="w-full h-full">
          <rect x="0" width="12" height="36" fill="#1d4ed8" />
          <rect x="12" width="12" height="36" fill="#ffffff" />
          <rect x="24" width="12" height="36" fill="#dc2626" />
        </svg>
      )}

      {lang === 'es' && (
        // Spain (ES)
        <svg viewBox="0 0 36 36" className="w-full h-full">
          <rect y="0" width="36" height="9" fill="#c60b1e" />
          <rect y="9" width="36" height="18" fill="#ffc400" />
          <rect y="27" width="36" height="9" fill="#c60b1e" />
          <rect x="10.5" y="13.5" width="5" height="9" rx="1.2" fill="#c60b1e" />
          <rect x="11.5" y="14.8" width="3" height="3.2" fill="#ffc400" />
          <rect x="11" y="12" width="4" height="1.5" rx="0.5" fill="#d97706" />
        </svg>
      )}
    </span>
  );
};

export default FlagIcon;
