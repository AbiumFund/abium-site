import type { Metadata } from 'next';
import { StatusClient } from './status-client';

export const metadata: Metadata = { title: 'Статус testnet', description: 'Высота блока, узлы и состояние сети Abium testnet.' };

export default function StatusPage() {
  return (
    <div className="container-x py-16">
      <h1 className="font-display text-4xl font-bold tracking-tight md:text-5xl">Статус testnet</h1>
      <p className="mt-4 mb-10 max-w-2xl text-fg-2">Данные запрашиваются у API-шлюза Abium и обновляются каждые 10 секунд.</p>
      <StatusClient />
    </div>
  );
}
