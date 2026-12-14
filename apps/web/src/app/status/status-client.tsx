'use client';

import type { NetworkStatus } from '@abium/api-client';
import { Activity, Blocks, Clock, Server, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { demoNetworkStatus } from '@/lib/demo-network';
import { site } from '@/lib/site';

/** Без API (статическая версия сайта) статус считается в браузере. */
const offlineDemo = !site.apiUrl;

const STATUS = { online: 'Работает', degraded: 'Частично доступна', offline: 'Недоступна' } as const;
const NODE = { online: 'в сети', syncing: 'синхронизация', offline: 'не в сети' } as const;

export function StatusClient() {
  const [data, setData] = useState<NetworkStatus | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    if (offlineDemo) {
      setData(demoNetworkStatus());
      return;
    }
    try {
      const { data: status } = await api.GET('/api/v1/network/status');
      if (status) { setData(status); setFailed(false); } else setFailed(true);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    const first = window.setTimeout(load, 0);
    const timer = window.setInterval(load, 10_000);
    return () => { window.clearTimeout(first); window.clearInterval(timer); };
  }, [load]);

  if (failed && !data) {
    return (
      <div role="alert" className="card p-8">
        <p className="font-semibold text-fg">API недоступен</p>
        <p className="mt-2 text-fg-2">Не удалось получить данные сети. Проверьте, что API запущен, и повторите попытку.</p>
        <button type="button" onClick={load} className="btn btn-ghost mt-4"><RefreshCw size={16} aria-hidden="true" /> Повторить</button>
      </div>
    );
  }
  if (!data) return <p className="text-fg-2" aria-live="polite">Загружаем данные сети…</p>;

  const cards = [
    { icon: Blocks, label: 'Высота блока', value: data.height.toLocaleString('ru-RU') },
    { icon: Server, label: 'Узлы в сети', value: `${data.nodesOnline} из ${data.nodeCount}` },
    { icon: Activity, label: 'Состояние', value: STATUS[data.status] },
    { icon: Clock, label: 'Интервал блоков', value: `${(data.averageBlockTimeMs / 1000).toLocaleString('ru-RU')} с` },
  ];

  return (
    <div aria-live="polite">
      {data.demo && (
        <p className="mb-6 rounded-xl border border-amber-300/30 bg-amber-300/10 p-4 text-sm text-amber-100">
          <strong>Демо-данные.</strong> Нода ещё не подключена к сайту: значения {offlineDemo ? 'вычисляются в браузере' : 'генерируются демо-адаптером API'} и не отражают реальное состояние закрытого testnet.
        </p>
      )}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ icon: Icon, label, value }) => (
          <div key={label} className="card p-6">
            <Icon className="text-accent" size={22} aria-hidden="true" />
            <p className="mt-4 text-sm text-fg-2">{label}</p>
            <p className="mt-1 font-display text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div>
      <div className="card mt-6 overflow-x-auto p-6">
        <div className="flex flex-wrap gap-x-8 gap-y-2 text-sm text-fg-2">
          <span>Режим: <strong className="text-fg">{data.mode}</strong></span>
          <span>Протокол: <strong className="font-mono text-fg">{data.protocolVersion}</strong></span>
          <span>Обновлено: <strong className="text-fg">{new Date(data.updatedAt).toLocaleTimeString('ru-RU')}</strong></span>
        </div>
        <p className="mt-4 text-sm text-fg-2">Хэш последнего блока</p>
        <p className="mt-1 font-mono text-sm break-all text-fg">{data.latestBlockHash}</p>
        <table className="mt-6 w-full text-left text-sm">
          <caption className="sr-only">Узлы сети</caption>
          <thead className="text-fg-2"><tr><th className="py-2 pr-4">Узел</th><th className="py-2 pr-4">Роль</th><th className="py-2 pr-4">Статус</th><th className="py-2">Высота</th></tr></thead>
          <tbody>
            {data.nodes.map((n) => (
              <tr key={n.id} className="border-t border-line">
                <td className="py-2 pr-4 font-mono">{n.id}</td>
                <td className="py-2 pr-4">{n.role === 'validator' ? 'валидатор' : 'наблюдатель'}</td>
                <td className="py-2 pr-4">{NODE[n.status]}</td>
                <td className="py-2 font-mono">{n.height.toLocaleString('ru-RU')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
