export function Logo({ size = 24, radius = 0.24 }: { size?: number; radius?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      style={{ display: 'block', flex: 'none' }}
    >
      <rect x="0" y="0" width="100" height="100" rx={radius * 100} fill="var(--logo-bg)" />
      <rect x="28" y="27" width="7" height="46" rx="3.5" fill="var(--logo-fg)" />
      <rect x="65" y="27" width="7" height="46" rx="3.5" fill="var(--logo-fg)" />
      <path d="M31 30 L69 70" stroke="var(--logo-accent)" strokeWidth="7" strokeLinecap="round" />
      <circle cx="77" cy="69" r="4" fill="var(--logo-fg)" />
    </svg>
  );
}
