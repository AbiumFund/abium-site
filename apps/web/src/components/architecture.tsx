/** Схема архитектуры Abium (SVG). */
export function Architecture() {
  const box = 'fill-[#131F36] stroke-white/15';
  return (
    <figure className="card overflow-x-auto p-4 md:p-8">
      <svg viewBox="0 0 880 380" className="min-w-[640px]" role="img" aria-labelledby="arch-title arch-desc">
        <title id="arch-title">Архитектура Abium</title>
        <desc id="arch-desc">Клиенты обращаются к API-шлюзу, шлюз — к ноде на Go. Нода вызывает консенсус на C++ и криптографию на Rust через FFI и связана с другими узлами P2P-сетью с шифрованием Noise.</desc>
        <defs>
          <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 10 5 0 10z" fill="#5B8CFF" />
          </marker>
        </defs>
        <g fontFamily="var(--font-inter)" fill="#E8ECF4">
          <rect x="20" y="40" width="170" height="70" rx="14" className={box} />
          <text x="105" y="70" textAnchor="middle" fontWeight="600">Кошелёк, сайт</text>
          <text x="105" y="92" textAnchor="middle" fontSize="13" fill="#A8B3C7">партнёрские системы</text>

          <rect x="20" y="250" width="170" height="70" rx="14" className={box} />
          <text x="105" y="280" textAnchor="middle" fontWeight="600">API-шлюз</text>
          <text x="105" y="302" textAnchor="middle" fontSize="13" fill="#A8B3C7">REST /api/v1</text>

          <rect x="300" y="130" width="230" height="120" rx="18" fill="#16264A" stroke="#5B8CFF" strokeOpacity=".7" />
          <text x="415" y="178" textAnchor="middle" fontWeight="700" fontSize="18">Нода Abium</text>
          <text x="415" y="202" textAnchor="middle" fontSize="13" fill="#A8B3C7">Go · состояние, мемпул, RPC</text>

          <rect x="640" y="30" width="220" height="80" rx="14" className={box} />
          <text x="750" y="64" textAnchor="middle" fontWeight="600">Консенсус-движок</text>
          <text x="750" y="86" textAnchor="middle" fontSize="13" fill="#A8B3C7">C++ · через CGO-мост</text>

          <rect x="640" y="150" width="220" height="80" rx="14" className={box} />
          <text x="750" y="184" textAnchor="middle" fontWeight="600">Криптомодуль</text>
          <text x="750" y="206" textAnchor="middle" fontSize="13" fill="#A8B3C7">Rust · Ed25519, BLAKE3</text>

          <rect x="640" y="270" width="220" height="80" rx="14" className={box} />
          <text x="750" y="304" textAnchor="middle" fontWeight="600">P2P-сеть</text>
          <text x="750" y="326" textAnchor="middle" fontSize="13" fill="#A8B3C7">шифрование Noise</text>
        </g>
        <g stroke="#5B8CFF" strokeWidth="1.6" fill="none" markerEnd="url(#arr)">
          <path d="M105 112 V246" strokeDasharray="5 5" />
          <path d="M192 285 C250 285 250 210 296 205" />
          <path d="M532 165 C590 150 590 75 636 72" />
          <path d="M532 190 H636" />
          <path d="M532 215 C590 230 590 305 636 308" />
        </g>
        <text x="20" y="372" fontSize="12" fill="#A8B3C7" fontFamily="var(--font-inter)">Схема упрощена. Нода и модули — собственная разработка, не форк.</text>
      </svg>
    </figure>
  );
}
