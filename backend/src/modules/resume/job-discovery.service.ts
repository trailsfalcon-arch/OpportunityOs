import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { JobSourcingAgent } from '../ai/agents/job-sourcing.agent';
import { ConfigService } from '@nestjs/config';
import { SettingsService } from '../settings/settings.service';
import { AiProvidersService } from '../ai-providers/ai-providers.service';
import FirecrawlApp from '@mendable/firecrawl-js';

const ATS_SITES = 'site:boards.greenhouse.io OR site:jobs.lever.co OR site:jobs.ashbyhq.com OR site:apply.workable.com OR site:remotive.com';

const VERIFIED_DOMAINS = [
  'greenhouse.io',
  'lever.co',
  'ashbyhq.com',
  'workable.com',
  'smartrecruiters.com',
  'jobvite.com',
  'breezy.hr',
  'recruitee.com',
  'remotive.com',
  'weworkremotely.com',
  'remoteok.com',
  'wellfound.com',
  'linkedin.com/jobs',
  'indeed.com',
];

@Injectable()
export class JobDiscoveryService {
  private readonly logger = new Logger(JobDiscoveryService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly sourcingAgent: JobSourcingAgent,
    private readonly config: ConfigService,
    private readonly settings: SettingsService,
    private readonly providers: AiProvidersService,
  ) {}

  async discoverJobsForUser(userId: string, customQuery?: string) {
    const apiKey =
      (await this.settings.getIntegrationKey(userId, 'firecrawl')) ||
      this.config.get<string>('FIRECRAWL_API_KEY');

    if (!apiKey) {
      throw new BadRequestException('Firecrawl API key is missing. Please add your key in Settings → Integrations.');
    }

    const provider = await this.providers.resolve(userId);
    let queries: string[] = [];

    if (customQuery && customQuery.trim()) {
      const clean = customQuery.trim().replace(/\b(remote|jobs|hiring)\b/gi, '').trim();
      queries = [`(${ATS_SITES}) "${clean}"`];
    } else {
      const [baseResume, profile] = await Promise.all([
        this.prisma.resume.findFirst({ where: { userId, isDefault: true } }),
        this.prisma.userProfile.findUnique({ where: { userId } }),
      ]);

      const targetRoles = ((profile as any)?.targetRoles as any[]) || [];
      const topRoles = targetRoles
        .filter((r: any) => r.topRank)
        .sort((a: any, b: any) => (a.topRank ?? 99) - (b.topRank ?? 99))
        .map((r: any) => r.title);

      const fallbackRoles = topRoles.length > 0 ? topRoles : ((profile as any)?.suggestedRoles || []);

      if (fallbackRoles.length > 0) {
        queries = fallbackRoles.slice(0, 2).map((r: string) => {
          const clean = r.replace(/\/.*|\(.*\)/g, '').trim();
          return `(${ATS_SITES}) "${clean}"`;
        });
      } else {
        queries = [
          `(${ATS_SITES}) "AI Solutions Consultant"`,
          `(${ATS_SITES}) "Solutions Engineer" OR "Product Manager"`
        ];
      }
    }

    this.logger.log(`Running precision ATS discovery for queries: ${queries.join(' | ')}`);

    const app = new FirecrawlApp({ apiKey });
    let totalFound = 0;

    for (const query of queries) {
      try {
        this.logger.log(`Executing precision ATS search: "${query}"`);
        const searchPromise = app.search(query, {
          timeout: 25000,
          limit: 10,
          scrapeOptions: {
            formats: ['markdown'],
          },
        });

        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Firecrawl search timed out after 30s')), 30000),
        );

        const result: any = await Promise.race([searchPromise, timeoutPromise]);

        let items: any[] = [];
        if (result && Array.isArray(result.web)) {
          items = result.web;
        } else if (Array.isArray(result)) {
          items = result;
        } else if (result && typeof result === 'object') {
          items = result.web || [];
        }

        this.logger.log(`Firecrawl returned ${items.length} raw items for query "${query}"`);

        if (items && items.length > 0) {
          // Strict verification: only allow verified ATS / recruitment URLs
          const validItems = items.filter((item: any) => {
            if (!item.url || !item.title) return false;
            const u = item.url.toLowerCase();
            const isVerifiedAts = VERIFIED_DOMAINS.some((d) => u.includes(d));
            return isVerifiedAts;
          });

          // Extract company from ATS URL or title
          const extractAtsCompany = (url: string, title: string): string => {
            try {
              const parsed = new URL(url);
              const host = parsed.hostname.toLowerCase();
              const pathParts = parsed.pathname.split('/').filter(Boolean);

              if (host.includes('greenhouse.io') && pathParts.length > 0) {
                return capitalize(pathParts[0]);
              }
              if (host.includes('lever.co') && pathParts.length > 0) {
                return capitalize(pathParts[0]);
              }
              if (host.includes('ashbyhq.com') && pathParts.length > 0) {
                return capitalize(pathParts[0]);
              }
              if (host.includes('workable.com') && pathParts.length > 0) {
                return capitalize(pathParts[0]);
              }
            } catch {}

            const atMatch = title.match(/(?:at|@|–|-|\|)\s+([A-Za-z0-9\s&.,'-]+?)(?:\s+in|\s+remote|\s+hiring|\s*\(|$)/i);
            if (atMatch && atMatch[1]?.trim().length > 1 && atMatch[1].trim().length < 40) {
              return atMatch[1].trim();
            }
            return 'Tech Company';
          };

          for (const item of validItems) {
            const companyName = extractAtsCompany(item.url, item.title);
            const cleanTitle = item.title
              .replace(/[-|–].*greenhouse.*|[-|–].*lever.*|[-|–].*ashby.*/gi, '')
              .replace(/\s+jobs?\s*$/i, '')
              .trim();

            const description = item.markdown || item.content || item.description || cleanTitle;
            const textLower = (cleanTitle + ' ' + (description || '')).toLowerCase();

            const extractedSkills = [
              'Remote',
              /ai|machine learning|llm/i.test(textLower) ? 'AI' : null,
              /sales|business development|bdm|account executive/i.test(textLower) ? 'B2B Sales' : null,
              /product manager|product management|pm\b/i.test(textLower) ? 'Product Management' : null,
              /solutions engineer|solutions architect|fde/i.test(textLower) ? 'Solutions Architecture' : null,
              /travel|tourism|hospitality/i.test(textLower) ? 'Travel Tech' : null,
              /automation|n8n|make|zapier|workflow/i.test(textLower) ? 'Automation' : null,
              /growth|marketing|seo|google ads/i.test(textLower) ? 'Growth Marketing' : null,
              /crm|hubspot|salesforce/i.test(textLower) ? 'CRM' : null,
            ].filter(Boolean) as string[];

            await this.prisma.job.upsert({
              where: { provider_externalId: { provider: 'firecrawl_search', externalId: item.url } },
              create: {
                provider: 'firecrawl_search',
                externalId: item.url,
                title: cleanTitle.slice(0, 300),
                company: companyName,
                companyCategory: 'TOP_COMPANY',
                country: 'Global',
                description: description.slice(0, 30000),
                applyUrl: item.url,
                sourceUrl: item.url,
                workMode: 'REMOTE',
                skills: extractedSkills,
                isActive: true,
                postedAt: new Date(),
              },
              update: {
                title: cleanTitle.slice(0, 300),
                company: companyName,
                companyCategory: 'TOP_COMPANY',
                country: 'Global',
                description: description.slice(0, 30000),
                skills: extractedSkills.length > 0 ? extractedSkills : undefined,
                isActive: true,
              },
            });
            totalFound++;
          }
        }
      } catch (err: any) {
        this.logger.error(`Firecrawl ATS search error for query "${query}": ${err.message}`);
      }
    }

    return {
      jobsDiscovered: totalFound,
      message: totalFound > 0
        ? `Discovered and ingested ${totalFound} verified ATS job openings with full descriptions!`
        : `Search completed. No new ATS postings found for this exact role. Try Job Boards Sync.`,
    };
  }
}

function capitalize(s: string): string {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1).replace(/[-_]/g, ' ');
}
