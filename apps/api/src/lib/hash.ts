import { blake3 } from '@noble/hashes/blake3.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';

/** BLAKE3-256 от строки в виде hex. */
export function blake3Hex(input: string): string {
  return bytesToHex(blake3(utf8ToBytes(input)));
}

/** Детерминированное 32-битное число из строки (для генерации демо-данных). */
export function seededUint32(seed: string): number {
  const bytes = blake3(utf8ToBytes(seed), { dkLen: 4 });
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0);
}
