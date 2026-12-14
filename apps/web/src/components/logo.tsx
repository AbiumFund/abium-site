/** Логотип Abium: буква «A», собранная из трёх узлов сети. */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="abium-g" x1="4" y1="2" x2="28" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8FB0FF" />
          <stop offset="1" stopColor="#5B8CFF" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="9" fill="#131F36" stroke="rgba(255,255,255,.12)" />
      <path d="M16 7.5 8.5 24M16 7.5 23.5 24M11.2 18h9.6" stroke="url(#abium-g)" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="16" cy="7.5" r="2.6" fill="#E8ECF4" />
      <circle cx="8.5" cy="24" r="2.6" fill="#5B8CFF" />
      <circle cx="23.5" cy="24" r="2.6" fill="#5B8CFF" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="font-display text-xl font-bold tracking-tight text-fg">abium</span>
    </span>
  );
}
