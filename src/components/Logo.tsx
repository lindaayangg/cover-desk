// Two shifts and a dashed gap waiting for cover; the same mark as the favicon.
export function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <rect width="64" height="64" rx="14" fill="var(--primary)" />
      <rect x="13" y="14" width="38" height="10" rx="3.5" fill="#fff" />
      <rect x="13" y="27" width="25" height="10" rx="3.5" fill="#fff" />
      <rect
        x="14.25"
        y="41.25"
        width="35.5"
        height="8.5"
        rx="3"
        fill="none"
        stroke="#fff"
        strokeWidth="2.5"
        strokeDasharray="5 3.5"
      />
    </svg>
  );
}
