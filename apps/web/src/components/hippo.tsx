'use client';

import { useEffect, useRef, useState } from 'react';

const PHRASES = [
  'Привет! Я охраняю блоки.',
  'Testnet — моя любимая лужа.',
  'Ed25519 и BLAKE3 — мои друзья.',
  'Noise шифрует, я — улыбаюсь.',
  'Ещё один блок — и обед!',
];

type Mood = 'happy' | 'lost';

/** Тотем Abium — бегемотик. Следит глазами за курсором, моргает, радуется клику. */
export function Hippo({ mood = 'happy', className = '' }: { mood?: Mood; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const [eye, setEye] = useState({ x: 0, y: 0 });
  const [jump, setJump] = useState(false);
  const [phrase, setPhrase] = useState<string | null>(null);

  useEffect(() => {
    if (mood === 'lost') return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const onMove = (e: PointerEvent) => {
      const box = ref.current?.getBoundingClientRect();
      if (!box) return;
      const dx = e.clientX - (box.left + box.width / 2);
      const dy = e.clientY - (box.top + box.height * 0.4);
      const len = Math.hypot(dx, dy) || 1;
      setEye({ x: (dx / len) * 3, y: (dy / len) * 2.5 });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [mood]);

  const pet = () => {
    setJump(true);
    setPhrase(PHRASES[Math.floor(Math.random() * PHRASES.length)] ?? PHRASES[0]!);
    window.setTimeout(() => setJump(false), 650);
    window.setTimeout(() => setPhrase(null), 2600);
  };

  const lookX = mood === 'lost' ? -3 : eye.x;
  const lookY = mood === 'lost' ? -2 : eye.y;

  return (
    <div className={`relative ${className}`}>
      {phrase && (
        <p
          role="status"
          className="absolute -top-2 left-1/2 z-10 -translate-x-1/2 rounded-2xl border border-line bg-card px-4 py-2 text-sm whitespace-nowrap text-fg shadow-lg"
        >
          {phrase}
        </p>
      )}
      <button
        type="button"
        onClick={pet}
        aria-label="Погладить бегемотика — тотем Abium"
        className="block w-full cursor-pointer rounded-3xl"
      >
        <svg ref={ref} viewBox="0 0 240 250" className={`hippo w-full ${jump ? 'hippo-jump' : ''}`} aria-hidden="true">
          <ellipse className="hippo-ripple" cx="120" cy="232" rx="90" ry="12" fill="none" stroke="#5B8CFF" strokeOpacity=".5" />
          <ellipse className="hippo-ripple hippo-ripple-2" cx="120" cy="232" rx="90" ry="12" fill="none" stroke="#5B8CFF" strokeOpacity=".4" />
          <g className="hippo-float">
            <g className="hippo-body">
              <ellipse cx="120" cy="182" rx="74" ry="48" fill="var(--hippo)" />
              <ellipse cx="120" cy="192" rx="44" ry="30" fill="var(--hippo-light)" opacity=".55" />
              <ellipse cx="84" cy="226" rx="18" ry="9" fill="#7489bd" />
              <ellipse cx="156" cy="226" rx="18" ry="9" fill="#7489bd" />
              {/* Кулон-узел */}
              <path d="M100 152 Q120 166 140 152" stroke="#2a3b60" strokeWidth="2" fill="none" />
              <circle className="hippo-pendant" cx="120" cy="166" r="7" fill="#5B8CFF" />
              <circle cx="120" cy="166" r="12" fill="#5B8CFF" opacity=".18" />
            </g>
            <g className="hippo-ear-l">
              <ellipse cx="78" cy="52" rx="13" ry="15" fill="var(--hippo)" />
              <ellipse cx="78" cy="54" rx="6" ry="8" fill="#e9a6bd" opacity=".8" />
            </g>
            <g className="hippo-ear-r">
              <ellipse cx="162" cy="52" rx="13" ry="15" fill="var(--hippo)" />
              <ellipse cx="162" cy="54" rx="6" ry="8" fill="#e9a6bd" opacity=".8" />
            </g>
            <ellipse cx="120" cy="96" rx="60" ry="50" fill="var(--hippo)" />
            <ellipse cx="120" cy="132" rx="72" ry="40" fill="var(--hippo-light)" />
            <ellipse cx="66" cy="122" rx="11" ry="7" fill="#f2a5b8" opacity=".45" />
            <ellipse cx="174" cy="122" rx="11" ry="7" fill="#f2a5b8" opacity=".45" />
            <g className="hippo-eyes">
              <circle cx="96" cy="86" r="10" fill="#0B1220" />
              <circle cx="144" cy="86" r="10" fill="#0B1220" />
              <g transform={`translate(${lookX} ${lookY})`}>
                <circle cx="99" cy="83" r="3.6" fill="#fff" />
                <circle cx="147" cy="83" r="3.6" fill="#fff" />
              </g>
            </g>
            <ellipse cx="102" cy="122" rx="5" ry="7" fill="#6a7fb4" />
            <ellipse cx="138" cy="122" rx="5" ry="7" fill="#6a7fb4" />
            {mood === 'lost' ? (
              <path d="M106 150 Q120 142 134 150" stroke="#2a3b60" strokeWidth="3" fill="none" strokeLinecap="round" />
            ) : (
              <>
                <path d="M100 146 Q120 160 140 146" stroke="#2a3b60" strokeWidth="3" fill="none" strokeLinecap="round" />
                <rect x="111" y="151" width="7" height="7" rx="1.5" fill="#fff" />
                <rect x="122" y="151" width="7" height="7" rx="1.5" fill="#fff" />
              </>
            )}
            {mood === 'lost' && (
              <text x="186" y="44" fill="#8FB0FF" fontSize="34" fontWeight="700" fontFamily="sans-serif">?</text>
            )}
          </g>
        </svg>
      </button>
    </div>
  );
}
