'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { site } from '@/lib/site';
import { Logo } from './logo';

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/80 backdrop-blur-xl">
      <div className="container-x flex h-16 items-center justify-between">
        <Link href="/" aria-label="Abium — на главную" onClick={() => setOpen(false)}>
          <Logo />
        </Link>
        <nav aria-label="Основная навигация" className="hidden items-center gap-1 md:flex">
          {site.nav.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`rounded-full px-4 py-2 text-sm transition ${active ? 'bg-white/5 text-fg' : 'text-fg-2 hover:text-fg'}`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link href="/about#contact" className="btn btn-primary ml-2 py-2 text-sm">Связаться</Link>
        </nav>
        <button
          type="button"
          className="rounded-lg p-2 text-fg md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? 'Закрыть меню' : 'Открыть меню'}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Мобильная навигация" className="border-t border-line bg-bg md:hidden">
          <ul className="container-x flex flex-col py-3">
            {site.nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} onClick={() => setOpen(false)} className="block py-3 text-fg">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/about#contact" onClick={() => setOpen(false)} className="btn btn-primary mt-2 w-full justify-center">
                Связаться
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
