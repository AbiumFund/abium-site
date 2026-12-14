import { roadmap } from '@/lib/roadmap';

const LABEL = { done: 'Пройдено', current: 'Сейчас', next: 'Планируется' } as const;

export function Roadmap() {
  return (
    <ol className="relative space-y-6 border-l border-line pl-8">
      {roadmap.map((m) => (
        <li key={m.period} className="reveal relative">
          <span
            aria-hidden="true"
            className={`absolute top-1.5 -left-[39px] h-3.5 w-3.5 rounded-full border-2 ${m.state === 'current' ? 'border-accent bg-accent shadow-[0_0_16px_#5B8CFF]' : m.state === 'done' ? 'border-accent bg-bg' : 'border-white/25 bg-bg'}`}
          />
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-sm text-accent-soft">{m.period}</span>
            <span className={`rounded-full px-2.5 py-0.5 text-xs ${m.state === 'current' ? 'bg-accent/15 text-accent-soft' : 'bg-white/5 text-fg-2'}`}>{LABEL[m.state]}</span>
          </div>
          <h3 className="mt-1 font-display text-lg font-semibold text-fg">{m.title}</h3>
          <p className="mt-1 text-fg-2">{m.text}</p>
        </li>
      ))}
    </ol>
  );
}
