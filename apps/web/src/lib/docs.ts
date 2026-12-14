import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { Marked } from 'marked';

/** Порядок и группы разделов документации. Контент — в /docs-content/*.md. */
export const DOCS_NAV = [
  { group: 'Начало', items: ['introduction', 'quickstart'] },
  { group: 'Технология', items: ['architecture', 'wallet', 'security'] },
  { group: 'Проект', items: ['abm-model', 'roadmap', 'faq', 'glossary'] },
] as const;

export const DOC_SLUGS: string[] = DOCS_NAV.flatMap((g) => [...g.items]);

const DOCS_DIR = [path.join(process.cwd(), '../../docs-content'), path.join(process.cwd(), 'docs-content')].find(existsSync) ?? '';

export type Heading = { id: string; text: string; level: number };
export type Doc = { slug: string; title: string; description: string; html: string; headings: Heading[]; group: string };

function slugify(text: string) {
  return text.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s+/g, '-');
}

export function getDoc(slug: string): Doc | null {
  if (!DOC_SLUGS.includes(slug)) return null;
  const file = path.join(DOCS_DIR, `${slug}.md`);
  if (!existsSync(file)) return null;
  const { data, content } = matter(readFileSync(file, 'utf8'));
  const headings: Heading[] = [];
  const marked = new Marked({
    renderer: {
      heading({ tokens, depth }) {
        const text = this.parser.parseInline(tokens);
        const id = slugify(text);
        if (depth === 2 || depth === 3) headings.push({ id, text: text.replace(/<[^>]+>/g, ''), level: depth });
        return `<h${depth} id="${id}">${text}</h${depth}>`;
      },
      link({ href, title, tokens }) {
        const text = this.parser.parseInline(tokens);
        const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
        const url = href.startsWith('/') ? `${base}${href}` : href;
        const external = /^https?:/.test(href);
        return `<a href="${url}"${title ? ` title="${title}"` : ''}${external ? ' rel="noopener noreferrer"' : ''}>${text}</a>`;
      },
    },
  });
  const html = marked.parse(content, { async: false }) as string;
  const group = DOCS_NAV.find((g) => (g.items as readonly string[]).includes(slug))?.group ?? '';
  return { slug, title: String(data.title ?? slug), description: String(data.description ?? ''), html, headings, group };
}

export function getDocTitles() {
  return Object.fromEntries(DOC_SLUGS.map((s) => [s, getDoc(s)?.title ?? s]));
}
