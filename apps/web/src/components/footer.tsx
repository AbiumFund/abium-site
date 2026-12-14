import Link from 'next/link';
import { site } from '@/lib/site';
import { Logo } from './logo';

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line bg-bg-2">
      <div className="container-x grid gap-10 py-14 md:grid-cols-12">
        <div className="md:col-span-5">
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-fg-2">
            Собственная технология распределённого реестра для бизнеса, вузов и интеграторов.
          </p>
        </div>
        <nav aria-label="Ссылки в подвале" className="grid grid-cols-2 gap-6 text-sm md:col-span-7 md:grid-cols-3">
          <div>
            <p className="mb-3 font-semibold text-fg">Проект</p>
            <ul className="space-y-2 text-fg-2">
              <li><Link className="hover:text-fg" href="/about">Кто мы</Link></li>
              <li><Link className="hover:text-fg" href="/status">Статус testnet</Link></li>
              <li><Link className="hover:text-fg" href="/about#contact">Связаться</Link></li>
            </ul>
          </div>
          <div>
            <p className="mb-3 font-semibold text-fg">Разработчикам</p>
            <ul className="space-y-2 text-fg-2">
              <li><Link className="hover:text-fg" href="/docs">Документация</Link></li>
              <li><Link className="hover:text-fg" href="/api-reference">Справочник API</Link></li>
              <li><Link className="hover:text-fg" href="/docs/quickstart">Быстрый старт</Link></li>
            </ul>
          </div>
          <div>
            <p className="mb-3 font-semibold text-fg">Правовое</p>
            <ul className="space-y-2 text-fg-2">
              <li><Link className="hover:text-fg" href="/docs/abm-model">Модель ABM</Link></li>
              <li><Link className="hover:text-fg" href="/docs/security">Безопасность</Link></li>
            </ul>
          </div>
        </nav>
      </div>
      <div className="border-t border-line">
        <div className="container-x py-6">
          <p role="note" className="rounded-xl border border-accent/30 bg-accent/5 p-4 text-sm leading-relaxed text-fg-2">
            <strong className="text-fg">Важно.</strong> {site.disclaimer}
          </p>
          <p className="mt-4 text-xs text-fg-2">© {new Date().getFullYear()} Abium. Все материалы носят информационный характер.</p>
        </div>
      </div>
    </footer>
  );
}
