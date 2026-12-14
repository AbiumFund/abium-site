'use client';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container-x py-24 text-center">
      <h1 className="font-display text-4xl font-bold">Что-то пошло не так</h1>
      <p className="mt-3 text-fg-2">Произошла ошибка при загрузке страницы.</p>
      <button type="button" onClick={reset} className="btn btn-primary mt-8">Попробовать снова</button>
    </div>
  );
}
