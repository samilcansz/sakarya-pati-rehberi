import type { SVGProps } from "react";

/** Pati izi ikonu (dolgu rengi currentColor). */
export function PawIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false" {...props}>
      <ellipse cx="5.2" cy="10.6" rx="2.1" ry="2.7" transform="rotate(-22 5.2 10.6)" />
      <ellipse cx="9.4" cy="6.2" rx="2.2" ry="2.9" transform="rotate(-8 9.4 6.2)" />
      <ellipse cx="14.6" cy="6.2" rx="2.2" ry="2.9" transform="rotate(8 14.6 6.2)" />
      <ellipse cx="18.8" cy="10.6" rx="2.1" ry="2.7" transform="rotate(22 18.8 10.6)" />
      <path d="M12 11.4c-2.4 0-4.9 2.6-5.9 4.9-.9 2.1.3 4.2 2.4 4.2 1.3 0 2.2-.6 3.5-.6s2.2.6 3.5.6c2.1 0 3.3-2.1 2.4-4.2-1-2.3-3.5-4.9-5.9-4.9Z" />
    </svg>
  );
}

/** Pati izi, çizgi sürümü (logo): dolgusuz, kenar rengi currentColor. */
export function PawOutlineIcon({ strokeWidth = 1.75, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <ellipse cx="5.2" cy="10.6" rx="2.1" ry="2.7" transform="rotate(-22 5.2 10.6)" />
      <ellipse cx="9.4" cy="6.2" rx="2.2" ry="2.9" transform="rotate(-8 9.4 6.2)" />
      <ellipse cx="14.6" cy="6.2" rx="2.2" ry="2.9" transform="rotate(8 14.6 6.2)" />
      <ellipse cx="18.8" cy="10.6" rx="2.1" ry="2.7" transform="rotate(22 18.8 10.6)" />
      <path d="M12 11.4c-2.4 0-4.9 2.6-5.9 4.9-.9 2.1.3 4.2 2.4 4.2 1.3 0 2.2-.6 3.5-.6s2.2.6 3.5.6c2.1 0 3.3-2.1 2.4-4.2-1-2.3-3.5-4.9-5.9-4.9Z" />
    </svg>
  );
}
