/** Строки интерфейса (i18n: сейчас только русский; ключи готовы для перевода). */
export const site = {
  name: 'Abium',
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
  /** Адрес API. Пустая строка — API нет (статическая версия), сайт работает на демо-данных. */
  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000',
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? '',
  // TODO: заменить на реальный адрес почты команды.
  email: 'team@abium.example',
  repo: 'https://github.com/AbiumFund/abium-site',
  description:
    'Abium — платформа распределённого реестра на собственном стеке: нода на Go, консенсус на C++, криптография на Rust, P2P-сеть с Noise-шифрованием.',
  disclaimer:
    'ABM — расчётная единица внутри сети Abium. Она не является платёжным средством, ценной бумагой или инвестиционным инструментом. Сеть работает в режиме testnet: testnet-ABM не имеют денежной ценности.',
  nav: [
    { href: '/about', label: 'Кто мы' },
    { href: '/docs', label: 'Документация' },
    { href: '/api-reference', label: 'API' },
    { href: '/status', label: 'Статус testnet' },
  ],
} as const;
