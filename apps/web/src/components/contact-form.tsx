'use client';

import { errorMessage } from '@abium/api-client';
import { useState } from 'react';
import { api } from '@/lib/api';
import { site } from '@/lib/site';

type State = { kind: 'idle' | 'sending' | 'ok' | 'error'; message?: string };
const field = 'w-full rounded-xl border border-line bg-bg-2 px-4 py-3 text-fg placeholder:text-fg-2/60 focus:border-accent';

export function ContactForm() {
  const [state, setState] = useState<State>({ kind: 'idle' });

  if (!site.apiUrl) {
    return (
      <div className="card p-6 md:p-8">
        <p className="font-semibold text-fg">Форма заработает после подключения API</p>
        <p className="mt-2 text-fg-2">
          Это статическая версия сайта без серверной части. Пока напишите нам через обращение в
          репозитории проекта на GitHub.
        </p>
        <a href={`${site.repo}/issues/new`} className="btn btn-primary mt-6" rel="noopener noreferrer">
          Написать на GitHub
        </a>
      </div>
    );
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setState({ kind: 'sending' });
    try {
      const { data, error } = await api.POST('/api/v1/contact', {
        body: {
          name: String(form.get('name') ?? ''),
          email: String(form.get('email') ?? ''),
          organization: String(form.get('organization') ?? '') || undefined,
          topic: String(form.get('topic') ?? 'other') as 'pilot',
          message: String(form.get('message') ?? ''),
          consent: (form.get('consent') === 'on') as true,
          website: String(form.get('website') ?? ''),
        },
      });
      if (error) {
        const details = 'error' in error && error.error.details?.map((d) => d.message).join(' ');
        setState({ kind: 'error', message: details || errorMessage(error) });
        return;
      }
      setState({ kind: 'ok', message: data?.message });
      (event.target as HTMLFormElement).reset();
    } catch {
      setState({ kind: 'error', message: 'Сервис временно недоступен. Попробуйте позже.' });
    }
  }

  return (
    <form onSubmit={onSubmit} className="card grid gap-4 p-6 md:p-8" noValidate={false}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm">Имя<input name="name" required minLength={2} maxLength={100} className={field} autoComplete="name" /></label>
        <label className="grid gap-1.5 text-sm">Электронная почта<input name="email" type="email" required className={field} autoComplete="email" /></label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm">Организация (необязательно)<input name="organization" maxLength={150} className={field} autoComplete="organization" /></label>
        <label className="grid gap-1.5 text-sm">Тема
          <select name="topic" className={field} defaultValue="pilot">
            <option value="pilot">Пилотный проект</option>
            <option value="integration">Интеграция</option>
            <option value="research">Исследования и обучение</option>
            <option value="other">Другое</option>
          </select>
        </label>
      </div>
      <label className="grid gap-1.5 text-sm">Сообщение<textarea name="message" required minLength={10} maxLength={3000} rows={5} className={field} /></label>
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label>Сайт<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <label className="flex items-start gap-3 text-sm text-fg-2">
        <input name="consent" type="checkbox" required className="mt-1 h-4 w-4 accent-[#5B8CFF]" />
        Согласен(на) на обработку персональных данных для ответа на заявку.
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className="btn btn-primary" disabled={state.kind === 'sending'}>
          {state.kind === 'sending' ? 'Отправляем…' : 'Отправить заявку'}
        </button>
        <p aria-live="polite" className={state.kind === 'error' ? 'text-sm text-red-300' : 'text-sm text-accent-soft'}>
          {state.message}
        </p>
      </div>
    </form>
  );
}
