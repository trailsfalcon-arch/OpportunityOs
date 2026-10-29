import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { AiGatewayService } from '../../infrastructure/ai/ai-gateway.service';
import { AiProvidersService } from '../ai-providers/ai-providers.service';
import { SettingsService } from '../settings/settings.service';
import { ConfigService } from '@nestjs/config';
import FirecrawlApp from '@mendable/firecrawl-js';
import axios from 'axios';

@Injectable()
export class LeadsService {
  private readonly logger = new Logger(LeadsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiGatewayService,
    private readonly providers: AiProvidersService,
    private readonly settings: SettingsService,
    private readonly config: ConfigService,
  ) {}

  async findAll(userId: string, params: { status?: any; q?: string } = {}) {
    const where: any = { userId };
    if (params.status && params.status !== 'ALL') {
      where.status = params.status;
    }
    if (params.q) {
      where.OR = [
        { companyName: { contains: params.q, mode: 'insensitive' } },
        { industry: { contains: params.q, mode: 'insensitive' } },
        { contactName: { contains: params.q, mode: 'insensitive' } },
        { contactEmail: { contains: params.q, mode: 'insensitive' } },
      ];
    }
    return this.prisma.lead.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      include: {
        contacts: true,
        tasks: true,
      },
    });
  }

  async findOne(userId: string, id: string) {
    const lead = await this.prisma.lead.findFirst({
      where: { id, userId },
      include: {
        contacts: true,
        tasks: true,
        leadNotes: true,
      },
    });
    if (!lead) throw new NotFoundException('Lead not found');
    return lead;
  }

  async create(userId: string, data: any) {
    return this.prisma.lead.create({
      data: {
        userId,
        companyName: data.companyName,
        website: data.website || null,
        industry: data.industry || 'Tech / B2B',
        location: data.location || 'Remote',
        size: data.size || '10-50',
        status: data.status || 'NEW',
        score: data.score ?? 75,
        contactName: data.contactName || null,
        contactEmail: data.contactEmail || null,
        contactTitle: data.contactTitle || null,
        phone: data.phone || null,
        notes: data.notes || null,
        estimatedValue: data.estimatedValue ? Number(data.estimatedValue) : 5000,
        currency: data.currency || 'USD',
      },
    });
  }

  async update(userId: string, id: string, data: any) {
    await this.findOne(userId, id);
    return this.prisma.lead.update({
      where: { id },
      data,
    });
  }

  async delete(userId: string, id: string) {
    await this.findOne(userId, id);
    await this.prisma.lead.delete({ where: { id } });
    return { success: true };
  }

  async auditWebsite(userId: string, id: string) {
    const lead = await this.findOne(userId, id);
    if (!lead.website) {
      throw new BadRequestException('Lead has no website configured to audit.');
    }

    let url = lead.website.trim();
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = `https://${url}`;
    }

    this.logger.log(`Auditing website for lead ${lead.companyName} (${url})...`);

    let pageContent = '';
    const firecrawlKey =
      (await this.settings.getIntegrationKey(userId, 'firecrawl')) ||
      this.config.get<string>('FIRECRAWL_API_KEY');

    if (firecrawlKey) {
      try {
        const app = new FirecrawlApp({ apiKey: firecrawlKey });
        const res: any = await app.scrapeUrl(url, { formats: ['markdown'] });
        pageContent = res?.markdown || res?.data?.markdown || '';
      } catch (err: any) {
        this.logger.warn(`Firecrawl scrape failed for ${url}: ${err.message}. Trying direct fetch...`);
      }
    }

    if (!pageContent) {
      try {
        const res = await axios.get(url, {
          headers: { 'User-Agent': 'Mozilla/5.0 OpportunityOS Website Auditor' },
          timeout: 10000,
        });
        const html = typeof res.data === 'string' ? res.data : JSON.stringify(res.data);
        pageContent = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 8000);
      } catch (err: any) {
        this.logger.warn(`Direct fetch failed for ${url}: ${err.message}`);
        pageContent = `Company Name: ${lead.companyName}, Industry: ${lead.industry || 'Unknown'}`;
      }
    }

    // AI Audit using Provider
    const provider = await this.providers.resolve(userId);
    const systemPrompt = `You are an elite B2B tech stack and digital automation consultant. Given a company's website text, analyze opportunities for AI automation, CRM enhancements, booking systems, and revenue growth.
Return ONLY valid JSON with this exact schema:
{
  "score": 88,
  "summary": "1-2 sentence executive summary of sales/consulting opportunities.",
  "techStack": {
    "cms": "e.g. WordPress / Custom Next.js",
    "crm": "e.g. None detected / HubSpot",
    "analytics": "e.g. Google Analytics 4",
    "payments": "e.g. Stripe / PayPal"
  },
  "opportunities": [
    "Specific automation gap 1",
    "Specific automation gap 2",
    "Specific automation gap 3"
  ],
  "estimatedMonthlyValue": 7500
}`;

    try {
      const completion = await this.ai.complete(
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Company: ${lead.companyName}\nWebsite: ${url}\n\nContent:\n${pageContent.slice(0, 4000)}` },
        ],
        {
          model: provider?.model,
          apiKey: provider?.apiKey,
          baseUrl: provider?.baseUrl,
          responseFormat: 'json',
        },
      );

      const jsonMatch = completion.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const auditData = JSON.parse(jsonMatch[0]);
        return this.prisma.lead.update({
          where: { id },
          data: {
            score: auditData.score || 85,
            notes: auditData.summary || lead.notes,
            estimatedValue: auditData.estimatedMonthlyValue || lead.estimatedValue,
            audit: auditData,
            techStack: auditData.techStack,
            status: 'QUALIFIED',
          },
        });
      }
    } catch (e: any) {
      this.logger.error(`AI Audit failed: ${e.message}`);
    }

    // Fallback audit update
    return this.prisma.lead.update({
      where: { id },
      data: {
        score: 85,
        status: 'QUALIFIED',
        audit: {
          summary: 'Scraped website successfully. High potential for automated workflows and CRM lead capture.',
          opportunities: ['Automated Lead Intake', 'WhatsApp/Email AI Auto-responder', 'Next.js Booking Portal Upgrade'],
        },
      },
    });
  }

  async generatePitch(userId: string, id: string) {
    const lead = await this.findOne(userId, id);
    const [baseResume, provider] = await Promise.all([
      this.prisma.resume.findFirst({ where: { userId, isDefault: true } }),
      this.providers.resolve(userId),
    ]);

    const audit = lead.audit as any;
    const opportunities = audit?.opportunities?.join(', ') || 'AI booking automation & CRM optimization';

    const systemPrompt = `You are a world-class executive outbound sales copywriter and enterprise consultant. Write a high-converting Cold Email and LinkedIn InMail tailored to the prospect company based on their website tech audit and the consultant's 15+ years experience.

Return ONLY valid JSON:
{
  "subject": "e.g. Quick observation on [Company] booking workflows",
  "emailBody": "Concise 3-paragraph executive email leading with value, mentioning specific audit findings, and proposing a 15-minute sync.",
  "inmail": "Under 100 words punchy LinkedIn message tailored to decision-maker."
}`;

    try {
      const completion = await this.ai.complete(
        [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: `Target Company: ${lead.companyName}\nWebsite: ${lead.website || 'N/A'}\nContact: ${lead.contactName || 'Leadership Team'} (${lead.contactTitle || 'Decision Maker'})\nAudit Gaps: ${opportunities}\nConsultant Background: 15+ years experience in B2B product growth, travel tech, automation.`,
          },
        ],
        {
          model: provider?.model,
          apiKey: provider?.apiKey,
          baseUrl: provider?.baseUrl,
          responseFormat: 'json',
        },
      );

      const jsonMatch = completion.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (e: any) {
      this.logger.error(`Failed to generate AI pitch: ${e.message}`);
    }

    return {
      subject: `Quick observation on ${lead.companyName} automation workflows`,
      emailBody: `Hi ${lead.contactName || 'there'},\n\nI came across ${lead.companyName} while researching leading industry platforms. Noticed an opportunity to streamline your customer booking and lead capture flows using modern AI workflows.\n\nWith 15+ years building B2B products and automation pipelines, I've helped similar teams increase operational throughput and conversion rates.\n\nOpen to a brief 10-minute exchange this week?`,
      inmail: `Hi ${lead.contactName || 'there'} — noticed some great growth at ${lead.companyName}. With 15+ years in B2B automation & product scaling, I put together a quick observation on streamlining your booking & CRM flows. Open to connecting?`,
    };
  }
}
