import React, { useId } from "react";

interface GolosMarkProps {
  /** Rendered height/width in px (the mark is square). */
  size?: number | string;
  className?: string;
  /** Hide from assistive tech when the wordmark next to it already says "Голос". */
  decorative?: boolean;
}

/**
 * «Голос» brand mark: a five-bar voice waveform inside an open ring, with a
 * coral recording spark. Own artwork; the colours follow the theme tokens
 * defined in styles/theme.css.
 */
const GolosMark: React.FC<GolosMarkProps> = ({
  size = 32,
  className = "",
  decorative = true,
}) => {
  const uid = useId().replace(/[:]/g, "");
  const gid = `golos-bars-${uid}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : "Голос"}
      aria-hidden={decorative ? true : undefined}
    >
      <defs>
        <linearGradient id={gid} x1="32" y1="14" x2="32" y2="51" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--brand-mark-1, #0e9e8d)" />
          <stop offset="0.55" stopColor="var(--brand-mark-2, #4fd8c5)" />
          <stop offset="1" stopColor="var(--brand-mark-3, #12a99a)" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="26" stroke="var(--brand-ring, #0e7f74)" strokeOpacity="0.18" strokeWidth="1.3" />
      <path
        d="M 9.35 21.43 A 26 26 0 0 1 55.56 22.62"
        stroke="var(--brand-ring, #0e7f74)"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M 55.6 42.1 A 26 26 0 0 1 8.9 41.15"
        stroke="var(--brand-ring, #0e7f74)"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <rect x="13.5" y="26" width="5.2" height="12" rx="2.6" fill={`url(#${gid})`} />
      <rect x="21.6" y="21" width="5.2" height="22" rx="2.6" fill={`url(#${gid})`} />
      <rect x="29.4" y="15" width="5.2" height="34" rx="2.6" fill={`url(#${gid})`} />
      <rect x="37.2" y="21" width="5.2" height="22" rx="2.6" fill={`url(#${gid})`} />
      <rect x="45.3" y="26" width="5.2" height="12" rx="2.6" fill={`url(#${gid})`} />
      <circle cx="47.2" cy="11.8" r="3.4" fill="var(--brand-dot, #ff7a5c)" />
      <circle cx="46.2" cy="10.8" r="1.1" fill="#fff" fillOpacity="0.55" />
    </svg>
  );
};

export default GolosMark;
