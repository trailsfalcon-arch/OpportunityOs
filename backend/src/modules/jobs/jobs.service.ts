import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { SearchService } from '../../infrastructure/search/search.service';
import { AiGatewayService } from '../../infrastructure/ai/ai-gateway.service';
import { ConfigService } from '@nestjs/config';
import { SettingsService } from '../settings/settings.service';
import FirecrawlApp from '@mendable/firecrawl-js';
import axios from 'axios';

@Injectable()
export class JobsService {
  private readonly logger = new Logger(JobsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly search: SearchService,
    private readonly ai: AiGatewayService,
    private readonly settings: SettingsService,
    private readonly config: ConfigService,
  ) {}

  async findAll(userId: string, params: any = {}) {
    const { q, workMode, employmentType, salaryMin, provider, companyCategory, country, page = 1, limit = 20 } = params;

    // Use Meilisearch when available; otherwise fall through to Postgres.
    if (q && this.search.isEnabled) {
      const results = await this.search.search('jobs', q, { limit, offset: (page - 1) * limit });
      return { data: results.hits, meta: { total: results.estimatedTotalHits, page, limit } };
    }

    const where: any = { isActive: true };
    if (workMode) where.workMode = workMode;
    if (employmentType) where.employmentType = employmentType;
    if (salaryMin) where.salaryMin = { gte: salaryMin };
    if (provider) where.provider = provider;
    if (companyCategory) where.companyCategory = companyCategory;
    if (country) where.country = country;
    // No search server: do a simple case-insensitive match across key fields.
    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { company: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
      ];
    }
    return this.prisma.paginate(this.prisma.job, { where, orderBy: { postedAt: 'desc' } }, { page, limit });
  }

  async findOne(id: string) {
    return this.prisma.job.findUniqueOrThrow({ where: { id } });
  }

  async getApplications(userId: string, params: any) {
    const { status, page = 1, limit = 20 } = params;
    const where: any = { userId };
    if (status) where.status = status;
    return this.prisma.paginate(this.prisma.application, { where, orderBy: { updatedAt: 'desc' } }, { page, limit });
  }

  async createApplication(userId: string, data: any) {
    return this.prisma.application.create({ data: { ...data, userId } });
  }

  async updateApplication(id: string, userId: string, data: any) {
    return this.prisma.application.update({ where: { id, userId }, data });
  }

  async scrapeFullJob(id: string, userId: string) {
    const job = await this.prisma.job.findUniqueOrThrow({ where: { id } });
    const url = job.applyUrl || job.sourceUrl;
    if (!url) {
      return job;
    }

    let markdown: string | null = null;

    const apiKey =
      (await this.settings.getIntegrationKey(userId, 'firecrawl')) ||
      this.config.get<string>('FIRECRAWL_API_KEY');

    if (apiKey) {
      try {
        const app = new FirecrawlApp({ apiKey });
        const result: any = await app.scrapeUrl(url, { formats: ['markdown'] });
        markdown = result?.markdown || result?.data?.markdown || result?.content;
      } catch (err: any) {
        this.logger.warn(`Firecrawl scrape failed for ${url}: ${err.message}. Attempting direct fetch...`);
      }
    }

    if (!markdown || markdown.length < 50) {
      try {
        const res = await axios.get(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          },
          timeout: 10000,
        });
        const html = typeof res.data === 'string' ? res.data : JSON.stringify(res.data);
        const cleaned = html
          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
          .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
          .replace(/<header\b[^<]*(?:(?!<\/header>)<[^<]*)*<\/header>/gi, '')
          .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, '')
          .replace(/<[^>]+>/g, '\n')
          .replace(/\n\s*\n+/g, '\n\n')
          .trim();
        if (cleaned.length > 50) {
          markdown = cleaned;
        }
      } catch (err: any) {
        this.logger.warn(`Direct fetch also failed for ${url}: ${err.message}`);
      }
    }

    if (markdown && markdown.length > 50) {
      return this.prisma.job.update({
        where: { id },
        data: {
          description: markdown.slice(0, 30000),
        },
      });
    }

    return job;
  }
}
