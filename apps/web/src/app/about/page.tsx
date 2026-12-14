import type { Metadata } from 'next';
import { Compass, Scale, Eye, Layers } from 'lucide-react';
import { ContactForm } from '@/components/contact-form';
import { site } from '@/lib/site';

export const metadata: Metadata = { title: 'Кто мы', description: 'Миссия, команда и принципы Abium.' };

const team = [
  { role: 'Руководитель проекта', text: 'Архитектура, консенсус, криптография и общее управление.' },
  { role: 'Технический директор', text: 'Интеграция компонентов (Go, Rust, C++), CI и тестирование.' },
  { role: 'Аналитик', text: 'Рыночный и правовой анализ, бизнес-модель, работа с рисками.' },
];

const principles = [
  { icon: Layers, title: 'Собственный стек', text: 'Нода, консенсус, криптография и сеть — наша разработка, а не форк чужого проекта.' },
  { icon: Scale, title: 'Соответствие законодательству РФ', text: 'ABM — расчётная единица внутри сети, а не платёжное средство и не инвестиционный инструмент.' },
  { icon: Eye, title: 'Прозрачность', text: 'Публичная документация, демонстрация testnet и независимый аудит перед mainnet.' },
];

export default function AboutPage() {
  return (
    <div className="container-x py-16">
      <section className="glow grid gap-8 md:grid-cols-12">
        <div className="md:col-span-8">
          <p className="text-sm text-accent-soft">Кто мы</p>
          <h1 className="mt-3 font-display text-4xl font-bold tracking-tight md:text-5xl">Делаем распределённый реестр понятным для бизнеса</h1>
          <p className="mt-6 text-lg leading-relaxed text-fg-2">
            <Compass className="mr-2 inline text-accent" size={20} aria-hidden="true" />
            Миссия Abium — дать компаниям, вузам и интеграторам компактную технологию распределённого реестра,
            которую можно развернуть в своей инфраструктуре и проверить на практике. Мы зарабатываем на
            B2B-лицензировании, внедрении и технической поддержке.
          </p>
        </div>
      </section>

      <section className="mt-20" aria-labelledby="team">
        <h2 id="team" className="font-display text-3xl font-bold tracking-tight">Команда</h2>
        <p className="mt-3 text-fg-2">Небольшая команда из трёх ролей. Состав будет расширяться по мере роста проекта.</p>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {team.map((m) => (
            <article key={m.role} className="card p-6">
              <div aria-hidden="true" className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/15 font-display font-bold text-accent-soft">{m.role[0]}</div>
              <h3 className="mt-4 font-display text-lg font-semibold">{m.role}</h3>
              <p className="mt-2 text-sm text-fg-2">{m.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-20" aria-labelledby="principles">
        <h2 id="principles" className="font-display text-3xl font-bold tracking-tight">Принципы</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {principles.map(({ icon: Icon, title, text }) => (
            <article key={title} className="card p-6">
              <Icon className="text-accent" size={26} aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-fg-2">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="contact" className="mt-20 grid scroll-mt-24 gap-10 md:grid-cols-12" aria-labelledby="contact-title">
        <div className="md:col-span-4">
          <h2 id="contact-title" className="font-display text-3xl font-bold tracking-tight">Связаться</h2>
          <p className="mt-3 text-fg-2">Пилоты, интеграции, исследования — напишите, и мы ответим.</p>
          {/* TODO: добавить реальный адрес почты команды (site.email), когда он появится */}
          <p className="mt-6 text-sm text-fg-2">
            Также можно написать через{' '}
            <a className="text-accent-soft underline" href={`${site.repo}/issues`} rel="noopener noreferrer">обращения на GitHub</a>.
          </p>
        </div>
        <div className="md:col-span-8"><ContactForm /></div>
      </section>
    </div>
  );
}
