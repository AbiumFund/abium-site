import Link from 'next/link';
import { ArrowRight, Boxes, Cpu, GraduationCap, KeyRound, Network, Building2, Workflow } from 'lucide-react';
import { Architecture } from '@/components/architecture';
import { Hippo } from '@/components/hippo';
import { Roadmap } from '@/components/roadmap';

const features = [
  { icon: Boxes, title: 'Нода на Go', text: 'Хранение состояния, приём транзакций и RPC. Компактная и предсказуемая в эксплуатации.' },
  { icon: Cpu, title: 'Консенсус на C++', text: 'Отдельный движок консенсуса, подключённый к ноде через CGO-мост.' },
  { icon: KeyRound, title: 'Криптография на Rust', text: 'Подписи Ed25519 и хэширование BLAKE3 в изолированном модуле.' },
  { icon: Network, title: 'P2P-сеть с Noise', text: 'Узлы обмениваются данными по зашифрованным каналам протокола Noise.' },
];

const audiences = [
  { icon: Building2, title: 'Технологическим компаниям и стартапам', text: 'Расчётная инфраструктура для внутренних и пилотных проектов без зависимости от тяжёлых публичных сетей.' },
  { icon: GraduationCap, title: 'Вузам и исследователям', text: 'Полигон для экспериментов с распределённым реестром: открытая документация и тестовая сеть.' },
  { icon: Workflow, title: 'Локальным интеграторам', text: 'Готовая основа, чтобы встроить распределённый реестр в свои продукты, не создавая его с нуля.' },
];

export default function HomePage() {
  return (
    <>
      <section className="glow relative overflow-hidden">
        <div className="container-x grid items-center gap-10 py-16 md:grid-cols-12 md:py-24">
          <div className="md:col-span-7">
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-white/[.03] px-3 py-1 text-sm text-fg-2">
              <span className="h-2 w-2 rounded-full bg-accent shadow-[0_0_10px_#5B8CFF]" /> Закрытый testnet
            </p>
            <h1 className="mt-6 font-display text-4xl leading-[1.08] font-bold tracking-tight text-fg sm:text-5xl lg:text-6xl">
              Распределённый реестр на собственном стеке
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-fg-2">
              Abium — технология для B2B-сценариев: нода на Go, консенсус на C++, криптография на Rust и
              зашифрованная P2P-сеть. Не форк — собственная разработка.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/docs" className="btn btn-primary">Документация <ArrowRight size={18} aria-hidden="true" /></Link>
              <Link href="/about" className="btn btn-ghost">О проекте</Link>
            </div>
          </div>
          <div className="mx-auto w-full max-w-[340px] md:col-span-5">
            <Hippo />
            <p className="mt-2 text-center text-sm text-fg-2">Наш тотем — бегемотик. Нажмите, чтобы поздороваться.</p>
          </div>
        </div>
      </section>

      <section className="container-x py-16" aria-labelledby="features">
        <h2 id="features" className="font-display text-3xl font-bold tracking-tight">Четыре компонента стека</h2>
        <p className="mt-3 max-w-2xl text-fg-2">Каждый модуль написан на языке, который лучше всего подходит для его задачи.</p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, text }) => (
            <article key={title} className="card reveal p-6 transition hover:-translate-y-1 hover:border-accent/40">
              <Icon className="text-accent" size={26} aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-fg-2">{text}</p>
            </article>
          ))}
        </div>
        <p className="mt-6 text-fg-2">
          Кошелёк поддерживает сдачу (change-output) и ограничение комиссии.{' '}
          <Link href="/docs/wallet" className="text-accent-soft underline underline-offset-4">Подробнее</Link>
        </p>
      </section>

      <section className="bg-bg-2 py-16" aria-labelledby="arch">
        <div className="container-x">
          <h2 id="arch" className="font-display text-3xl font-bold tracking-tight">Архитектура</h2>
          <p className="mt-3 mb-10 max-w-2xl text-fg-2">Сайт и партнёрские системы работают с сетью через API-шлюз — его можно подключить к реальной ноде без переписывания клиентов.</p>
          <Architecture />
        </div>
      </section>

      <section className="container-x py-16" aria-labelledby="audience">
        <h2 id="audience" className="font-display text-3xl font-bold tracking-tight">Для кого</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {audiences.map(({ icon: Icon, title, text }) => (
            <article key={title} className="card reveal p-6">
              <Icon className="text-accent" size={26} aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-fg-2">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="container-x grid gap-10 py-16 md:grid-cols-12" aria-labelledby="roadmap">
        <div className="md:col-span-5">
          <h2 id="roadmap" className="font-display text-3xl font-bold tracking-tight">Статус и дорожная карта</h2>
          <p className="mt-3 text-fg-2">Сейчас работает закрытый testnet. Следующие шаги — пилоты, независимый аудит и ограниченный mainnet.</p>
          <Link href="/status" className="btn btn-ghost mt-6">Статус testnet <ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
        <div className="md:col-span-7"><Roadmap /></div>
      </section>

      <section className="container-x pt-8" aria-labelledby="cta">
        <div className="card glow flex flex-col items-start gap-6 p-8 md:flex-row md:items-center md:justify-between md:p-12">
          <div>
            <h2 id="cta" className="font-display text-2xl font-bold tracking-tight md:text-3xl">Обсудим пилот?</h2>
            <p className="mt-2 max-w-xl text-fg-2">Расскажите о задаче — покажем testnet и предложим сценарий внедрения.</p>
          </div>
          <Link href="/about#contact" className="btn btn-primary">Связаться с командой <ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
      </section>
    </>
  );
}
