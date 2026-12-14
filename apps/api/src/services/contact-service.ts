import { randomUUID } from 'node:crypto';
import type { FastifyBaseLogger } from 'fastify';
import type { ContactInput } from '../schemas/domain.js';
import type { ContactStore } from '../storage/contact-store.js';

export const CONTACT_SUCCESS_MESSAGE = 'Спасибо! Заявка получена — команда Abium свяжется с вами.';

export class ContactService {
  constructor(
    private readonly store: ContactStore,
    private readonly logger: FastifyBaseLogger,
  ) {}

  async submit(input: ContactInput): Promise<{ id: string; message: string }> {
    // Поле-ловушка: люди его не видят, а боты заполняют. Отвечаем «успехом», но не сохраняем.
    if (input.website && input.website.trim() !== '') {
      this.logger.warn('Заявка отклонена антиспам-фильтром (honeypot)');
      return { id: randomUUID(), message: CONTACT_SUCCESS_MESSAGE };
    }

    const record = await this.store.save({
      name: input.name,
      email: input.email,
      organization: input.organization?.trim() || null,
      topic: input.topic,
      message: input.message,
    });
    this.logger.info({ contactId: record.id, topic: record.topic }, 'Получена заявка обратной связи');
    return { id: record.id, message: CONTACT_SUCCESS_MESSAGE };
  }
}
