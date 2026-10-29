import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { CryptoService } from '../../common/crypto/crypto.service';

@Injectable()
export class SettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
  ) {}

  async getIntegrations(userId: string): Promise<Record<string, string>> {
    const rows = await this.prisma.integration.findMany({
      where: { userId, isActive: true },
    });

    const result: Record<string, string> = {};
    for (const row of rows) {
      try {
        result[row.provider] = this.crypto.decrypt(row.keyEnc);
      } catch {
        // Key unreadable (encryption secret changed) — skip
      }
    }
    return result;
  }

  async getIntegrationKey(userId: string, provider: string): Promise<string | null> {
    const userIntegrations = await this.getIntegrations(userId);
    if (userIntegrations[provider]) {
      return userIntegrations[provider];
    }
    const anyRow = await this.prisma.integration.findFirst({
      where: { provider, isActive: true },
    });
    if (anyRow) {
      try {
        return this.crypto.decrypt(anyRow.keyEnc);
      } catch {
        return null;
      }
    }
    return null;
  }

  async getIntegrationStatus(userId: string): Promise<Record<string, boolean>> {
    const rows = await this.prisma.integration.findMany({
      where: { userId, isActive: true },
    });
    const result: Record<string, boolean> = {};
    for (const row of rows) {
      result[row.provider] = true;
    }
    return result;
  }

  async updateIntegrations(userId: string, data: Record<string, string>) {
    for (const [provider, key] of Object.entries(data)) {
      if (!key) {
        await this.prisma.integration.deleteMany({
          where: { userId, provider },
        });
      } else {
        await this.prisma.integration.upsert({
          where: { userId_provider: { userId, provider } },
          create: {
            userId,
            provider,
            keyEnc: this.crypto.encrypt(key),
          },
          update: {
            keyEnc: this.crypto.encrypt(key),
            isActive: true,
          },
        });
      }
    }
    return this.getIntegrationStatus(userId);
  }
}
