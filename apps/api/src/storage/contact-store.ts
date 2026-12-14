import { randomUUID } from 'node:crypto';
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

export interface ContactRecord {
  id: string;
  createdAt: string;
  name: string;
  email: string;
  organization: string | null;
  topic: string;
  message: string;
}

export interface ContactStore {
  save(record: Omit<ContactRecord, 'id' | 'createdAt'>): Promise<ContactRecord>;
  list(): Promise<ContactRecord[]>;
}

/**
 * Файловое хранилище заявок в формате JSON Lines (одна заявка — одна строка).
 * Не требует внешних утилит и сервисов. Для продакшена с несколькими экземплярами
 * API замените на базу данных, реализовав интерфейс `ContactStore`.
 */
export class JsonlContactStore implements ContactStore {
  private readonly filePath: string;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly dataDir: string) {
    this.filePath = join(dataDir, 'contact-requests.jsonl');
  }

  async save(input: Omit<ContactRecord, 'id' | 'createdAt'>): Promise<ContactRecord> {
    const record: ContactRecord = { id: randomUUID(), createdAt: new Date().toISOString(), ...input };
    // Последовательная запись, чтобы строки не перемешивались при параллельных запросах.
    const write = this.queue.then(async () => {
      await mkdir(this.dataDir, { recursive: true });
      await appendFile(this.filePath, `${JSON.stringify(record)}\n`, { encoding: 'utf8', mode: 0o600 });
    });
    this.queue = write.catch(() => undefined);
    await write;
    return record;
  }

  async list(): Promise<ContactRecord[]> {
    try {
      const content = await readFile(this.filePath, 'utf8');
      return content
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line) as ContactRecord);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
      throw error;
    }
  }
}

/** Хранилище в памяти — для тестов. */
export class MemoryContactStore implements ContactStore {
  readonly records: ContactRecord[] = [];

  async save(input: Omit<ContactRecord, 'id' | 'createdAt'>): Promise<ContactRecord> {
    const record: ContactRecord = { id: randomUUID(), createdAt: new Date().toISOString(), ...input };
    this.records.push(record);
    return record;
  }

  async list(): Promise<ContactRecord[]> {
    return [...this.records];
  }
}
