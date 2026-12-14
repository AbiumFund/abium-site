import Link from 'next/link';
import { Hippo } from '@/components/hippo';

export default function NotFound() {
  return (
    <div className="container-x flex flex-col items-center py-20 text-center">
      <div className="w-56"><Hippo mood="lost" /></div>
      <h1 className="mt-6 font-display text-4xl font-bold">Страница не найдена</h1>
      <p className="mt-3 text-fg-2">Бегемотик поискал везде, но такого блока нет. Ошибка 404.</p>
      <Link href="/" className="btn btn-primary mt-8">На главную</Link>
    </div>
  );
}
