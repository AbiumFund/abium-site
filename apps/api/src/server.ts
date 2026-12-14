import { buildApp } from './app.js';
import { ConfigError, loadConfig, loadDotEnv } from './config.js';

loadDotEnv();

async function main(): Promise<void> {
  let config;
  try {
    config = loadConfig();
  } catch (error) {
    if (error instanceof ConfigError) {
      console.error(error.message);
      process.exit(1);
    }
    throw error;
  }

  const app = await buildApp({ config });

  const shutdown = async (signal: string) => {
    app.log.info(`Получен сигнал ${signal}, завершаем работу…`);
    try {
      await app.close();
      process.exit(0);
    } catch (error) {
      app.log.error({ err: error }, 'Ошибка при остановке сервиса');
      process.exit(1);
    }
  };
  process.once('SIGINT', () => void shutdown('SIGINT'));
  process.once('SIGTERM', () => void shutdown('SIGTERM'));

  try {
    await app.listen({ host: config.host, port: config.port });
    app.log.info(
      `Abium API запущен: адаптер ноды «${config.nodeClient}», документация — ${config.publicApiUrl}/docs`,
    );
  } catch (error) {
    app.log.fatal({ err: error }, 'Не удалось запустить сервис');
    process.exit(1);
  }
}

void main();
