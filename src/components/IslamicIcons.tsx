interface IconProps {
  className?: string;
}

/** Minimalist open Mushaf resting on a wooden X-shaped Rehal */
export function RehalQuranIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Open Quran pages */}
      <path d="M4 9.5C6.8 8.2 9.8 8.8 12 10.6C14.2 8.8 17.2 8.2 20 9.5" />
      <path d="M4 9.5L6.5 14.5C8.5 13.7 10.5 14 12 15.2C13.5 14 15.5 13.7 17.5 14.5L20 9.5" />
      <path d="M12 10.6V15.2" />
      {/* Rehal X-stand */}
      <path d="M7.5 14.6L16.5 20.5" />
      <path d="M16.5 14.6L7.5 20.5" />
      {/* Subtle bookmark ribbon tip */}
      <path d="M12 4.2V6.8" />
      <circle cx="12" cy="3.6" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Classic 8-pointed Islamic Rub el Hizb geometric star (Juzuk emblem) */
export function RubElHizbIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.55}
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="6" y="6" width="12" height="12" rx="1" />
      <rect
        x="6"
        y="6"
        width="12"
        height="12"
        rx="1"
        transform="rotate(45 12 12)"
      />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Minimalist Mosque dome & crescent emblem for Collective Circle header */
export function MosqueDomeIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Crescent finial */}
      <path d="M12 3.2V5.5" />
      <path d="M12.9 2.4a1.3 1.3 0 1 1-1.8 0" />
      {/* Main dome */}
      <path d="M5.5 14C5.5 9.6 8.5 6.8 12 5.5C15.5 6.8 18.5 9.6 18.5 14" />
      {/* Base arch & sanctuary */}
      <path d="M3.5 14H20.5" />
      <path d="M4.5 14V20H19.5V14" />
      <path d="M10 20V17.4C10 16.2 10.9 15.5 12 15.1C13.1 15.5 14 16.2 14 17.4V20" />
    </svg>
  );
}

/** Subtle pointed Mihrab arch filigree watermark overlay inside Hero Cards */
export function MihrabArchPattern({ className = '' }: IconProps) {
  return (
    <svg
      viewBox="0 0 280 220"
      fill="none"
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      <path
        d="M140 10C188 38 228 84 228 148V220H52V148C52 84 92 38 140 10Z"
        stroke="currentColor"
        strokeWidth="1"
      />
      <path
        d="M140 28C178 52 210 92 210 148V220H70V148C70 92 102 52 140 28Z"
        stroke="currentColor"
        strokeWidth="0.75"
        strokeDasharray="3 4"
      />
      <g transform="translate(140 62)">
        <rect x="-10" y="-10" width="20" height="20" stroke="currentColor" strokeWidth="0.9" />
        <rect
          x="-10"
          y="-10"
          width="20"
          height="20"
          transform="rotate(45)"
          stroke="currentColor"
          strokeWidth="0.9"
        />
      </g>
    </svg>
  );
}
