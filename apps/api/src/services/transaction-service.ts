import type { NodeClient } from '../adapters/node-client.js';
import { errors } from '../errors.js';
import { formatAbm } from '../schemas/common.js';
import type { SubmitTransactionInput, SubmitTransactionResult } from '../schemas/domain.js';

/**
 * Приём тестовых транзакций.
 *
 * Шлюз проверяет формат и ограничения комиссии. Криптографическую проверку
 * подписи Ed25519 и учёт входов/выходов (включая сдачу) выполняет нода.
 */
export class TransactionService {
  constructor(
    private readonly node: NodeClient,
    private readonly feeCap: bigint,
  ) {}

  async submit(input: SubmitTransactionInput): Promise<SubmitTransactionResult> {
    const amount = BigInt(input.amount);
    const fee = BigInt(input.fee);

    if (input.maxFee !== undefined && fee > BigInt(input.maxFee)) {
      throw errors.feeLimitExceeded(
        `Комиссия ${formatAbm(fee)} ABM превышает ограничение кошелька ${formatAbm(BigInt(input.maxFee))} ABM.`,
      );
    }
    if (fee > this.feeCap) {
      throw errors.feeLimitExceeded(
        `Комиссия ${formatAbm(fee)} ABM превышает предельную комиссию сети ${formatAbm(this.feeCap)} ABM.`,
      );
    }

    const receipt = await this.node.submitTransfer({
      from: input.from,
      to: input.to,
      amount,
      fee,
      changeAddress: input.changeAddress ?? input.from,
      nonce: input.nonce,
      publicKey: input.publicKey,
      signature: input.signature,
      memo: input.memo,
    });

    return {
      hash: receipt.hash,
      status: 'pending',
      fee: fee.toString(),
      acceptedAt: receipt.acceptedAt.toISOString(),
      demo: this.node.isDemo,
    };
  }
}
