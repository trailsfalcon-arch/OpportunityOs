import { Injectable } from '@nestjs/common';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';

/**
 * Symmetric encryption for secrets at rest (per-user AI provider API keys).
 * AES-256-GCM with a key derived from ENCRYPTION_SECRET (falls back to
 * JWT_SECRET so it works out of the box). Ciphertext format: iv:tag:data (base64).
 */
@Injectable()
export class CryptoService {
  private readonly key: Buffer;

  constructor() {
    const secret =
      process.env.ENCRYPTION_SECRET || process.env.JWT_SECRET || 'opportunityos-dev-fallback-secret';
    this.key = createHash('sha256').update(secret).digest(); // 32 bytes
  }

  encrypt(plain: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key, iv);
    const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return [iv.toString('base64'), tag.toString('base64'), enc.toString('base64')].join(':');
  }

  decrypt(payload: string): string {
    const [ivB, tagB, dataB] = payload.split(':');
    if (!ivB || !tagB || !dataB) throw new Error('Malformed ciphertext');
    const decipher = createDecipheriv('aes-256-gcm', this.key, Buffer.from(ivB, 'base64'));
    decipher.setAuthTag(Buffer.from(tagB, 'base64'));
    const dec = Buffer.concat([decipher.update(Buffer.from(dataB, 'base64')), decipher.final()]);
    return dec.toString('utf8');
  }

  /** Last 4 characters, for showing a masked hint in the UI. */
  hint(plain: string): string {
    return plain.length <= 4 ? '••••' : `••••${plain.slice(-4)}`;
  }
}
