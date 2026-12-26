interface AirPulseLogoProps {
  size?: number;
}

export function AirPulseLogo({ size = 34 }: AirPulseLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="apLogoGrad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#20D6A1" />
          <stop offset="100%" stopColor="#42B8FF" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="17" stroke="url(#apLogoGrad)" strokeWidth="2.2" strokeOpacity="0.9" />
      <path
        d="M9 21C12 16 15 16 17.5 21C20 26 23 26 26 19.5C27.5 16.5 29.5 15 32 15.5"
        stroke="#20D6A1"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M11 25.5L15 25.5L17.2 21L19.8 28L22.5 17.5L24.8 23.5L29 23.5"
        stroke="#42B8FF"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M27.5 11.5C29.5 9.5 32.5 9.5 33.5 11.5C32 13.5 29.5 14 27.5 11.5Z"
        fill="#20D6A1"
      />
    </svg>
  );
}
