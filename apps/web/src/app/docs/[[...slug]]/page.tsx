import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DOCS_NAV, DOC_SLUGS, getDoc, getDocTitles } from '@/lib/docs';
import { site } from '@/lib/site';

type Props = { params: Promise<{ slug?: string[] }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return [{ slug: [] }, ...DOC_SLUGS.map((s) => ({ slug: [s] }))];
}

function resolve(slug?: string[]) {
  return slug?.[0] ?? 'introduction';
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const doc = getDoc(resolve((await params).slug));
  return doc ? { title: doc.title, description: doc.description } : {};
}

export default async function DocPage({ params }: Props) {
  const slug = resolve((await params).slug);
  const doc = getDoc(slug);
  if (!doc) notFound();
  const titles = getDocTitles();
  const index = DOC_SLUGS.indexOf(slug);
  const prev = DOC_SLUGS[index - 1];
  const next = DOC_SLUGS[index + 1];

  return (
    <div className="container-x grid gap-10 py-10 lg:grid-cols-[220px_minmax(0,1fr)_200px]">
      <aside aria-label="Разделы документации" className="lg:sticky lg:top-24 lg:self-start">
        <details className="card p-4 lg:hidden">
          <summary className="cursor-pointer text-sm font-semibold">Меню документации</summary>
          <DocsNav current={slug} titles={titles} />
        </details>
        <div className="hidden lg:block"><DocsNav current={slug} titles={titles} /></div>
      </aside>

      <article className="min-w-0">
        <nav aria-label="Хлебные крошки" className="mb-6 text-sm text-fg-2">
          <ol className="flex flex-wrap gap-2">
            <li><Link href="/docs" className="hover:text-fg">Документация</Link></li>
            <li aria-hidden="true">/</li>
            <li>{doc.group}</li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-fg">{doc.title}</li>
          </ol>
        </nav>
        <div className="prose" dangerouslySetInnerHTML={{ __html: doc.html }} />
        {slug === 'abm-model' || slug === 'introduction' ? (
          <p role="note" className="mt-8 max-w-[72ch] rounded-xl border border-accent/30 bg-accent/5 p-4 text-sm text-fg-2">
            <strong className="text-fg">Дисклеймер.</strong> {site.disclaimer}
          </p>
        ) : null}
        <nav aria-label="Соседние разделы" className="mt-12 grid max-w-[72ch] gap-4 sm:grid-cols-2">
          {prev ? (
            <Link href={`/docs/${prev}`} className="card p-4 hover:border-accent/50">
              <span className="flex items-center gap-1 text-xs text-fg-2"><ChevronLeft size={14} aria-hidden="true" /> Предыдущий</span>
              <span className="mt-1 block font-semibold">{titles[prev]}</span>
            </Link>
          ) : <span />}
          {next ? (
            <Link href={`/docs/${next}`} className="card p-4 text-right hover:border-accent/50">
              <span className="flex items-center justify-end gap-1 text-xs text-fg-2">Следующий <ChevronRight size={14} aria-hidden="true" /></span>
              <span className="mt-1 block font-semibold">{titles[next]}</span>
            </Link>
          ) : null}
        </nav>
      </article>

      <aside aria-label="На этой странице" className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
        <p className="mb-3 text-xs font-semibold tracking-wider text-fg-2 uppercase">На этой странице</p>
        <ul className="space-y-2 text-sm">
          {doc.headings.map((h) => (
            <li key={h.id} className={h.level === 3 ? 'pl-3' : ''}>
              <a href={`#${h.id}`} className="text-fg-2 hover:text-fg">{h.text}</a>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

function DocsNav({ current, titles }: { current: string; titles: Record<string, string> }) {
  return (
    <nav className="mt-3 space-y-6 lg:mt-0">
      {DOCS_NAV.map((g) => (
        <div key={g.group}>
          <p className="mb-2 text-xs font-semibold tracking-wider text-fg-2 uppercase">{g.group}</p>
          <ul className="space-y-1">
            {g.items.map((s) => (
              <li key={s}>
                <Link
                  href={`/docs/${s}`}
                  aria-current={s === current ? 'page' : undefined}
                  className={`block rounded-lg px-3 py-1.5 text-sm ${s === current ? 'bg-accent/10 text-fg' : 'text-fg-2 hover:text-fg'}`}
                >
                  {titles[s]}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
