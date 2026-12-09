import type { SVGProps } from "react";

/** Boş durum illüstrasyonu: minderinde kıvrılıp uyuyan kedi. */
export function SleepingCat(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 170 112" aria-hidden="true" focusable="false" {...props}>
      {/* minder */}
      <ellipse cx="88" cy="98" rx="70" ry="10" fill="#DCFCE7" />
      {/* kuyruk */}
      <path
        d="M128 86c14 2 18-12 8-18"
        fill="none" stroke="#14532D" strokeWidth="3" strokeLinecap="round"
      />
      {/* gövde */}
      <path
        d="M44 92c-4-22 14-42 46-42 26 0 44 14 44 32 0 6-3 10-9 10H52c-4 0-7-0-8 0Z"
        fill="#FFEDD5" stroke="#14532D" strokeWidth="3" strokeLinejoin="round"
      />
      {/* gövde çizgileri */}
      <path d="M92 58c4 4 5 9 4 14M106 60c3 4 4 8 3 12" fill="none" stroke="#F97316" strokeWidth="2.5" strokeLinecap="round" />
      {/* ön pati */}
      <path d="M58 92c0-6 6-8 12-6 4 1 6 4 6 6" fill="#FFFFFF" stroke="#14532D" strokeWidth="3" strokeLinecap="round" />
      {/* kulaklar */}
      <path d="M30 66l2-17 12 9" fill="#FFEDD5" stroke="#14532D" strokeWidth="3" strokeLinejoin="round" />
      <path d="M52 57l12-8 1 16" fill="#FFEDD5" stroke="#14532D" strokeWidth="3" strokeLinejoin="round" />
      <path d="M34 56l1-3 4 3M56 55l4-3v4" fill="#F7C6C7" />
      {/* kafa */}
      <ellipse cx="47" cy="75" rx="21" ry="18" fill="#FFEDD5" stroke="#14532D" strokeWidth="3" />
      {/* kapalı gözler */}
      <path d="M36 74q4 3.5 8 0M50 74q4 3.5 8 0" fill="none" stroke="#14532D" strokeWidth="2.5" strokeLinecap="round" />
      {/* yanaklar */}
      <circle cx="35" cy="81" r="3" fill="#F7C6C7" />
      <circle cx="59" cy="81" r="3" fill="#F7C6C7" />
      {/* burun + ağız */}
      <path d="M45 79h4l-2 2.2Z" fill="#14532D" />
      <path d="M47 81.5v1.5q-2 2-4 0M47 83q2 2 4 0" fill="none" stroke="#14532D" strokeWidth="1.8" strokeLinecap="round" />
      {/* z z z */}
      <g fill="#14532D" fontFamily="var(--font-outfit), sans-serif" fontWeight="700">
        <text x="74" y="40" fontSize="16" opacity="0.55">z</text>
        <text x="86" y="27" fontSize="20" opacity="0.7">z</text>
        <text x="101" y="14" fontSize="24" opacity="0.85">z</text>
      </g>
    </svg>
  );
}
