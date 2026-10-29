import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { CryptoService } from '../../common/crypto/crypto.service';
import { AiGatewayService } from '../../infrastructure/ai/ai-gateway.service';
import { AI_PROVIDER_PRESETS } from './ai-provider.presets';
import { CreateAiProviderDto } from './dto/create-ai-provider.dto';
import { UpdateAiProviderDto } from './dto/update-ai-provider.dto';

export interface ResolvedProvider {
  apiKey: string;
  baseUrl?: string;
  model: string;
  provider: string;
  keyless: boolean;
  source: 'user' | 'env';
}

@Injectable()
export class AiProvidersService {
  private readonly logger = new Logger(AiProvidersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly config: ConfigService,
    private readonly ai: AiGatewayService,
  ) {}

  presets() {
    return AI_PROVIDER_PRESETS;
  }

  async list(userId: string) {
    const rows = await this.prisma.aiProviderConfig.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    });
    return rows.map((r) => this.toSafe(r));
  }

  async create(userId: string, dto: CreateAiProviderDto) {
    const count = await this.prisma.aiProviderConfig.count({ where: { userId } });
    const makeDefault = dto.isDefault || count === 0;
    if (makeDefault) {
      await this.prisma.aiProviderConfig.updateMany({ where: { userId }, data: { isDefault: false } });
    }
    const row = await this.prisma.aiProviderConfig.create({
      data: {
        userId,
        label: dto.label,
        provider: dto.provider,
        baseUrl: dto.baseUrl || null,
        apiKeyEnc: dto.apiKey ? this.crypto.encrypt(dto.apiKey) : null,
        model: dto.model,
        isDefault: makeDefault,
      },
    });
    return this.toSafe(row);
  }

  async update(userId: string, id: string, dto: UpdateAiProviderDto) {
    await this.owned(userId, id);
    if (dto.isDefault) {
      await this.prisma.aiProviderConfig.updateMany({ where: { userId }, data: { isDefault: false } });
    }
    const data: any = {};
    if (dto.label !== undefined) data.label = dto.label;
    if (dto.baseUrl !== undefined) data.baseUrl = dto.baseUrl || null;
    if (dto.model !== undefined) data.model = dto.model;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;
    if (dto.isDefault !== undefined) data.isDefault = dto.isDefault;
    if (dto.apiKey !== undefined) data.apiKeyEnc = dto.apiKey ? this.crypto.encrypt(dto.apiKey) : null;

    const row = await this.prisma.aiProviderConfig.update({ where: { id }, data });
    return this.toSafe(row);
  }

  async setDefault(userId: string, id: string) {
    await this.owned(userId, id);
    await this.prisma.aiProviderConfig.updateMany({ where: { userId }, data: { isDefault: false } });
    const row = await this.prisma.aiProviderConfig.update({ where: { id }, data: { isDefault: true, isActive: true } });
    return this.toSafe(row);
  }

  async remove(userId: string, id: string) {
    const existing = await this.owned(userId, id);
    await this.prisma.aiProviderConfig.delete({ where: { id } });
    // If we removed the default, promote the most recent remaining config.
    if (existing.isDefault) {
      const next = await this.prisma.aiProviderConfig.findFirst({ where: { userId }, orderBy: { createdAt: 'desc' } });
      if (next) await this.prisma.aiProviderConfig.update({ where: { id: next.id }, data: { isDefault: true } });
    }
    return { deleted: true };
  }

  /** Live check: send a tiny completion through this config's provider. */
  async test(userId: string, id: string) {
    const c = await this.owned(userId, id);
    const key = this.safeDecrypt(c.apiKeyEnc);
    const isOllama = c.provider === 'ollama';
    if (!key && !isOllama) {
      return { ok: false, error: 'No API key saved for this provider.' };
    }
    const started = Date.now();
    try {
      const res = await this.ai.complete(
        [{ role: 'user', content: 'Reply with the single word: ok' }],
        { model: c.model, maxTokens: 5, temperature: 0, apiKey: key || 'ollama', baseUrl: c.baseUrl || undefined },
      );
      return { ok: true, latencyMs: Date.now() - started, model: c.model, reply: res.content.trim().slice(0, 40) };
    } catch (e: any) {
      return { ok: false, error: this.friendlyError(e), latencyMs: Date.now() - started };
    }
  }

  /** Effective provider for an AI call: the user's default (or first) usable config, else the env fallback. */
  async resolve(userId: string): Promise<ResolvedProvider | null> {
    const c =
      (await this.prisma.aiProviderConfig.findFirst({ where: { userId, isDefault: true, isActive: true } })) ??
      (await this.prisma.aiProviderConfig.findFirst({ where: { userId, isActive: true }, orderBy: { createdAt: 'asc' } }));

    if (c) {
      const key = this.safeDecrypt(c.apiKeyEnc);
      const isOllama = c.provider === 'ollama';
      if (key || isOllama) {
        return { apiKey: key || 'ollama', baseUrl: c.baseUrl || undefined, model: c.model, provider: c.provider, keyless: !key, source: 'user' };
      }
    }

    const envKey = this.config.get<string>('ai.apiKey');
    if (envKey) {
      return {
        apiKey: envKey,
        baseUrl: this.config.get<string>('ai.baseUrl') || undefined,
        model: this.config.get<string>('ai.defaultModel', 'gpt-4o-mini'),
        provider: 'env',
        keyless: false,
        source: 'env',
      };
    }
    return null;
  }

  async status(userId: string) {
    const r = await this.resolve(userId);
    return { aiEnabled: !!r, provider: r?.provider ?? null, model: r?.model ?? null, source: r?.source ?? null };
  }

  // ─── helpers ───────────────────────────────────────────────────────────────
  private async owned(userId: string, id: string) {
    const row = await this.prisma.aiProviderConfig.findFirst({ where: { id, userId } });
    if (!row) throw new NotFoundException('AI provider config not found');
    return row;
  }

  private safeDecrypt(enc: string | null): string {
    if (!enc) return '';
    try {
      return this.crypto.decrypt(enc);
    } catch {
      this.logger.warn('Failed to decrypt a stored API key (encryption secret may have changed).');
      return '';
    }
  }

  private toSafe(r: any) {
    const key = this.safeDecrypt(r.apiKeyEnc);
    return {
      id: r.id,
      label: r.label,
      provider: r.provider,
      baseUrl: r.baseUrl,
      model: r.model,
      isDefault: r.isDefault,
      isActive: r.isActive,
      hasKey: !!r.apiKeyEnc,
      keyHint: key ? this.crypto.hint(key) : null,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    };
  }

  private friendlyError(e: any): string {
    const msg = e?.message ?? String(e);
    if (/ECONNREFUSED|fetch failed|ENOTFOUND/i.test(msg)) return 'Could not reach the endpoint (is the base URL correct / server running?).';
    if (/401|invalid api key|unauthor/i.test(msg)) return 'Authentication failed — check the API key.';
    if (/404|model/i.test(msg)) return 'Model not found — check the model name.';
    return msg.slice(0, 160);
  }
}
