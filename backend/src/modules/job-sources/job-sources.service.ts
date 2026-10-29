import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { CryptoService } from '../../common/crypto/crypto.service';
import { ConfigService } from '@nestjs/config';
import {
  NormalizedJob, fetchGreenhouse, fetchLever, fetchAshby, fetchRemotive, fetchAdzuna, fetchFirecrawlJobs,
} from './connectors';

const MAX_PER_SYNC = 150;

export const JOB_SOURCE_PROVIDERS = [
  { id: 'greenhouse', label: 'Greenhouse — company board', requiresKey: false, tokenLabel: 'Board token', help: 'The slug in boards.greenhouse.io/<token> (e.g. "stripe", "airbnb").' },
  { id: 'lever', label: 'Lever — company board', requiresKey: false, tokenLabel: 'Company slug', help: 'The slug in jobs.lever.co/<slug> (e.g. "netflix").' },
  { id: 'ashby', label: 'Ashby — company board', requiresKey: false, tokenLabel: 'Board name', help: 'The name in jobs.ashbyhq.com/<name>.' },
  { id: 'remotive', label: 'Remotive — remote jobs', requiresKey: false, tokenLabel: 'Search query (optional)', help: 'Free remote roles. Optionally filter by keyword.' },
  { id: 'adzuna', label: 'Adzuna — aggregator', requiresKey: true, tokenLabel: 'App ID', help: 'Free key at developer.adzuna.com. Also set country (e.g. "in") and a search term.' },
  { id: 'firecrawl', label: 'Firecrawl — scraper', requiresKey: false, tokenLabel: 'URL', help: 'Scrape career pages using AI. Requires FIRECRAWL_API_KEY in .env.' },
];

@Injectable()
export class JobSourcesService {
  private readonly logger = new Logger(JobSourcesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly config: ConfigService,
  ) {}

  providers() {
    return JOB_SOURCE_PROVIDERS;
  }

  async list() {
    const rows = await this.prisma.jobSource.findMany({ orderBy: { createdAt: 'asc' } });
    return rows.map((r) => this.toSafe(r));
  }

  async create(dto: {
    provider: string; label: string; token?: string; secret?: string; config?: any;
  }) {
    if (!JOB_SOURCE_PROVIDERS.some((p) => p.id === dto.provider)) {
      throw new BadRequestException('Unknown provider');
    }
    if (['greenhouse', 'lever', 'ashby', 'firecrawl'].includes(dto.provider) && !dto.token) {
      throw new BadRequestException('This provider needs a board token / company slug or URL.');
    }
    if (dto.provider === 'adzuna' && (!dto.token || !dto.secret)) {
      throw new BadRequestException('Adzuna needs both an App ID and an App Key.');
    }
    const row = await this.prisma.jobSource.create({
      data: {
        provider: dto.provider,
        label: dto.label,
        token: dto.token || null,
        secretEnc: dto.secret ? this.crypto.encrypt(dto.secret) : null,
        config: (dto.config ?? {}) as Prisma.InputJsonValue,
      },
    });
    return this.toSafe(row);
  }

  async remove(id: string) {
    await this.owned(id);
    await this.prisma.jobSource.delete({ where: { id } });
    return { deleted: true };
  }

  async setActive(id: string, isActive: boolean) {
    await this.owned(id);
    const row = await this.prisma.jobSource.update({ where: { id }, data: { isActive } });
    return this.toSafe(row);
  }

  /** Fetch from the source's provider and upsert normalized jobs into the DB. */
  async sync(id: string) {
    const src = await this.owned(id);
    let jobs: NormalizedJob[] = [];
    try {
      jobs = await this.fetchFor(src);
    } catch (e: any) {
      throw new BadRequestException(this.friendlyError(src.provider, e));
    }

    const slice = jobs.slice(0, MAX_PER_SYNC);
    let upserted = 0;
    const tier = (src.config as any)?.tier;
    for (const n of slice) {
      if (!n.externalId || !n.title) continue;
      try {
        await this.prisma.job.upsert({
          where: { provider_externalId: { provider: n.provider, externalId: n.externalId } },
          create: { ...this.toJobData(n, tier), isActive: true },
          update: { ...this.toJobData(n, tier), isActive: true },
        });
        upserted++;
      } catch (e: any) {
        this.logger.warn(`upsert failed for ${n.provider}:${n.externalId} — ${e.message}`);
      }
    }

    await this.prisma.jobSource.update({
      where: { id },
      data: { lastSyncedAt: new Date(), lastCount: upserted },
    });
    return { fetched: jobs.length, upserted, provider: src.provider, label: src.label };
  }

  @Cron(CronExpression.EVERY_6_HOURS)
  async handleCronSync() {
    this.logger.log('Executing automated 6-hour background job board sync...');
    try {
      const res = await this.syncAll();
      this.logger.log(`Automated job sync finished: ${res.totalIngested} new jobs ingested across ${res.sources.length} sources.`);
    } catch (err: any) {
      this.logger.error(`Automated job sync error: ${err.message}`);
    }
  }

  async syncAll(): Promise<{ totalIngested: number; sources: any[] }> {
    const sources = await this.prisma.jobSource.findMany({ where: { isActive: true } });
    const results: any[] = [];
    let totalIngested = 0;
    for (const s of sources) {
      try {
        const res = await this.sync(s.id);
        totalIngested += res.upserted;
        results.push(res);
      } catch (e: any) {
        results.push({ label: s.label, provider: s.provider, error: e.message });
      }
    }
    return { totalIngested, sources: results };
  }

  // ─── helpers ───────────────────────────────────────────────────────────────
  private async fetchFor(src: any): Promise<NormalizedJob[]> {
    const cfg = (src.config ?? {}) as any;
    switch (src.provider) {
      case 'greenhouse':
        return fetchGreenhouse(src.token, src.label);
      case 'lever':
        return fetchLever(src.token, src.label);
      case 'ashby':
        return fetchAshby(src.token, src.label);
      case 'remotive':
        return fetchRemotive(cfg.query || src.token || undefined);
      case 'adzuna':
        return fetchAdzuna(src.token, this.crypto.decrypt(src.secretEnc), {
          country: cfg.country, what: cfg.what, where: cfg.where,
        });
      case 'firecrawl':
        const apiKey = this.config.get<string>('FIRECRAWL_API_KEY');
        if (!apiKey) throw new BadRequestException('FIRECRAWL_API_KEY is missing from environment');
        return fetchFirecrawlJobs(src.token, apiKey, src.label);
      default:
        throw new BadRequestException('Unknown provider');
    }
  }

  private toJobData(n: NormalizedJob, tier?: string) {
    const metadata: any = {};
    if (tier) metadata.companyTier = tier;

    return {
      provider: n.provider,
      externalId: n.externalId,
      title: n.title.slice(0, 300),
      company: (n.company || 'Unknown').slice(0, 200),
      location: n.location?.slice(0, 200) ?? null,
      description: n.description?.slice(0, 12000) ?? null,
      applyUrl: n.applyUrl ?? null,
      sourceUrl: n.sourceUrl ?? null,
      workMode: n.workMode ?? null,
      employmentType: n.employmentType ?? null,
      salaryMin: n.salaryMin ?? null,
      salaryMax: n.salaryMax ?? null,
      isRemoteFriendly: n.isRemoteFriendly ?? null,
      postedAt: n.postedAt ?? new Date(),
      metadata,
    };
  }

  private async owned(id: string) {
    const row = await this.prisma.jobSource.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Job source not found');
    return row;
  }

  private toSafe(r: any) {
    return {
      id: r.id,
      provider: r.provider,
      label: r.label,
      token: r.token,
      hasSecret: !!r.secretEnc,
      config: r.config,
      isActive: r.isActive,
      lastSyncedAt: r.lastSyncedAt,
      lastCount: r.lastCount,
      createdAt: r.createdAt,
    };
  }

  private friendlyError(provider: string, e: any): string {
    const status = e?.response?.status;
    if (status === 404) return `${provider}: not found — check the board token / company slug.`;
    if (status === 401 || status === 403) return `${provider}: authentication failed — check the API key.`;
    if (/ENOTFOUND|ECONNREFUSED|timeout|ETIMEDOUT/i.test(e?.message ?? '')) return `${provider}: could not reach the endpoint.`;
    return `${provider}: ${e?.message?.slice(0, 140) ?? 'fetch failed'}`;
  }
}
