import type { Metadata } from 'next';
import spec from '@abium/api-client/openapi.json';
import { site } from '@/lib/site';

export const metadata: Metadata = { title: 'Справочник API', description: 'Эндпоинты Abium API v1.' };

type Op = { summary?: string; description?: string; operationId?: string };

export default function ApiReferencePage() {
  const base = site.apiUrl || 'http://localhost:4000';
  const paths = spec.paths as unknown as Record<string, Record<string, Op>>;
  return (
    <div className="container-x py-16">
      <h1 className="font-display text-4xl font-bold tracking-tight md:text-5xl">Справочник API</h1>
      <p className="mt-4 max-w-2xl text-fg-2">Сформирован из OpenAPI-спецификации шлюза. {site.apiUrl ? (
          <>Интерактивная версия — <a className="text-accent-soft underline" href={`${site.apiUrl}/docs`}>{site.apiUrl}/docs</a>.</>
        ) : (
          <>Спецификация — <a className="text-accent-soft underline" href={`${site.repo}/blob/main/packages/api-client/openapi.json`}>openapi.json</a>; интерактивная версия открывается на <code className="font-mono">/docs</code> запущенного API.</>
        )}</p>
      <div className="mt-10 space-y-5">
        {Object.entries(paths).flatMap(([path, ops]) =>
          Object.entries(ops).map(([method, op]) => (
            <section key={method + path} className="card p-6" aria-label={op.summary}>
              <div className="flex flex-wrap items-center gap-3">
                <span className={`rounded-md px-2 py-0.5 font-mono text-xs font-bold uppercase ${method === 'get' ? 'bg-accent/15 text-accent-soft' : 'bg-emerald-400/15 text-emerald-200'}`}>{method}</span>
                <code className="font-mono text-sm break-all text-fg">{path}</code>
              </div>
              <h2 className="mt-3 font-display text-lg font-semibold">{op.summary}</h2>
              {op.description && <p className="mt-1 text-sm text-fg-2">{op.description}</p>}
              <pre className="mt-4 overflow-x-auto rounded-xl border border-line bg-[#0a101c] p-4 font-mono text-xs text-[#cfd8ea]">
                {method === 'get' ? `curl ${base}${path}` : `curl -X POST ${base}${path} -H 'content-type: application/json' -d '{…}'`}
              </pre>
            </section>
          )),
        )}
      </div>
    </div>
  );
}
