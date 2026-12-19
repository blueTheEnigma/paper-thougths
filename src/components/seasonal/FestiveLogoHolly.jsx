"use client";

/**
 * Handcrafted minimalist holly sprig (two sage leaves + three wine-berry dots)
 * tailored to Paper Thoughts' burgundy, sage, and warm-gold palette.
 */
export default function FestiveLogoHolly({ className = '' }) {
  return (
    <svg
      viewBox="0 0 36 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Left sage holly leaf */}
      <path
        d="M17 15C13 10 7 9 3 12C5 15 5 18 4 20C8 21 13 20 17 17Z"
        fill="#4F7F5A"
        stroke="#2E5236"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path d="M16 15.5C12 14.8 8.5 14.5 5.5 15.5" stroke="#8FBC98" strokeWidth="0.9" strokeLinecap="round" />

      {/* Right sage holly leaf */}
      <path
        d="M19 15C22 9 27 7 33 9C31 12.5 31 15.5 32 18C28 19.5 23 19 19 17Z"
        fill="#62946D"
        stroke="#2E5236"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path d="M20 15.5C24 14 27.5 13 30.5 13.5" stroke="#A3CCA9" strokeWidth="0.9" strokeLinecap="round" />

      {/* Three glossy wine-red holly berries */}
      <circle cx="15.5" cy="18.2" r="3.2" fill="#9E1F3B" stroke="#5C1A2E" strokeWidth="0.8" />
      <circle cx="20.6" cy="18.2" r="3.2" fill="#B52745" stroke="#5C1A2E" strokeWidth="0.8" />
      <circle cx="18.1" cy="14.6" r="3.4" fill="#C42B4B" stroke="#5C1A2E" strokeWidth="0.8" />

      {/* Tiny warm-ivory shine dots on berries */}
      <circle cx="14.6" cy="17.2" r="0.85" fill="#FFF5EC" fillOpacity="0.85" />
      <circle cx="19.7" cy="17.2" r="0.85" fill="#FFF5EC" fillOpacity="0.85" />
      <circle cx="17.2" cy="13.5" r="0.95" fill="#FFF5EC" fillOpacity="0.9" />
    </svg>
  );
}
