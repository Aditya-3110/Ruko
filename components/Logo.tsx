export function Logo({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="16" fill="#0F5C5A" />
      <g fill="#FFF7E8">
        <rect x="18" y="19" width="6" height="23" rx="3" />
        <rect x="26" y="12" width="6" height="30" rx="3" />
        <rect x="34" y="14" width="6" height="28" rx="3" />
        <rect x="42" y="20" width="6" height="22" rx="3" />
        <rect x="18" y="32" width="30" height="21" rx="10" />
        <rect
          x="9"
          y="33"
          width="15"
          height="7"
          rx="3.5"
          transform="rotate(35 16 36)"
        />
      </g>
    </svg>
  );
}
