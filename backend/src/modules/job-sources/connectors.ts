import axios from 'axios';

export interface NormalizedJob {
  externalId: string;
  provider: string;
  title: string;
  company: string;
  location?: string;
  description?: string;
  applyUrl?: string;
  sourceUrl?: string;
  workMode?: 'REMOTE' | 'HYBRID' | 'ON_SITE';
  employmentType?: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'FREELANCE' | 'INTERNSHIP' | 'TEMPORARY';
  salaryMin?: number;
  salaryMax?: number;
  postedAt?: Date;
  isRemoteFriendly?: boolean;
}

const http = axios.create({ timeout: 20000, headers: { 'User-Agent': 'OpportunityOS/1.0 (+job-aggregator)' } });

/** Strip HTML tags + decode common entities to plain text (for ATS keyword matching). */
export function htmlToText(html?: string): string {
  if (!html) return '';
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<\/(p|div|li|br|h[1-6]|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#39;|&rsquo;|&lsquo;/gi, "'")
    .replace(/&quot;|&ldquo;|&rdquo;/gi, '"')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function inferRemote(text: string): { workMode?: NormalizedJob['workMode']; isRemoteFriendly?: boolean } {
  if (/\bremote\b/i.test(text)) return { workMode: 'REMOTE', isRemoteFriendly: true };
  if (/\bhybrid\b/i.test(text)) return { workMode: 'HYBRID' };
  return {};
}

function mapEmployment(s?: string): NormalizedJob['employmentType'] {
  if (!s) return undefined;
  const t = s.toLowerCase();
  if (t.includes('full')) return 'FULL_TIME';
  if (t.includes('part')) return 'PART_TIME';
  if (t.includes('contract')) return 'CONTRACT';
  if (t.includes('intern')) return 'INTERNSHIP';
  if (t.includes('temp')) return 'TEMPORARY';
  if (t.includes('freelance')) return 'FREELANCE';
  return undefined;
}

// ─── Greenhouse (public board API, no key) ───────────────────────────────────
export async function fetchGreenhouse(token: string, company: string): Promise<NormalizedJob[]> {
  const url = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(token)}/jobs?content=true`;
  const { data } = await http.get(url);
  return (data.jobs ?? []).map((j: any) => {
    const loc = j.location?.name ?? '';
    return {
      externalId: String(j.id),
      provider: 'greenhouse',
      title: j.title,
      company,
      location: loc,
      description: htmlToText(j.content),
      applyUrl: j.absolute_url,
      sourceUrl: j.absolute_url,
      postedAt: j.updated_at ? new Date(j.updated_at) : undefined,
      ...inferRemote(`${j.title} ${loc}`),
    };
  });
}

// ─── Lever (public postings API, no key) ─────────────────────────────────────
export async function fetchLever(companySlug: string, company: string): Promise<NormalizedJob[]> {
  const url = `https://api.lever.co/v0/postings/${encodeURIComponent(companySlug)}?mode=json`;
  const { data } = await http.get(url);
  return (data ?? []).map((j: any) => {
    const loc = j.categories?.location ?? '';
    return {
      externalId: String(j.id),
      provider: 'lever',
      title: j.text,
      company,
      location: loc,
      description: j.descriptionPlain || htmlToText(j.description),
      applyUrl: j.applyUrl || j.hostedUrl,
      sourceUrl: j.hostedUrl,
      employmentType: mapEmployment(j.categories?.commitment),
      postedAt: j.createdAt ? new Date(j.createdAt) : undefined,
      ...inferRemote(`${j.text} ${loc} ${j.workplaceType ?? ''}`),
    };
  });
}

// ─── Ashby (public job board API, no key) ────────────────────────────────────
export async function fetchAshby(boardName: string, company: string): Promise<NormalizedJob[]> {
  const url = `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(boardName)}?includeCompensation=true`;
  const { data } = await http.get(url);
  return (data.jobs ?? []).map((j: any) => {
    const loc = j.location ?? '';
    return {
      externalId: String(j.id),
      provider: 'ashby',
      title: j.title,
      company: company || data.name || boardName,
      location: loc,
      description: j.descriptionPlain || htmlToText(j.descriptionHtml),
      applyUrl: j.applyUrl || j.jobUrl,
      sourceUrl: j.jobUrl,
      employmentType: mapEmployment(j.employmentType),
      workMode: j.isRemote ? 'REMOTE' : inferRemote(`${j.title} ${loc}`).workMode,
      isRemoteFriendly: !!j.isRemote,
    };
  });
}

// ─── Remotive (free remote-jobs API, no key) ─────────────────────────────────
export async function fetchRemotive(query?: string, limit = 50): Promise<NormalizedJob[]> {
  const url = `https://remotive.com/api/remote-jobs${query ? `?search=${encodeURIComponent(query)}` : ''}`;
  const { data } = await http.get(url);
  return (data.jobs ?? []).slice(0, limit).map((j: any) => ({
    externalId: String(j.id),
    provider: 'remotive',
    title: j.title,
    company: j.company_name,
    location: j.candidate_required_location || 'Remote',
    description: htmlToText(j.description),
    applyUrl: j.url,
    sourceUrl: j.url,
    employmentType: mapEmployment(j.job_type),
    workMode: 'REMOTE',
    isRemoteFriendly: true,
    postedAt: j.publication_date ? new Date(j.publication_date) : undefined,
  }));
}

// ─── Adzuna (free aggregator API, needs app_id + app_key) ────────────────────
export async function fetchAdzuna(
  appId: string,
  appKey: string,
  opts: { country?: string; what?: string; where?: string } = {},
): Promise<NormalizedJob[]> {
  const country = (opts.country || 'in').toLowerCase();
  const params: Record<string, string> = {
    app_id: appId,
    app_key: appKey,
    results_per_page: '50',
    'content-type': 'application/json',
  };
  if (opts.what) params.what = opts.what;
  if (opts.where) params.where = opts.where;
  const url = `https://api.adzuna.com/v1/api/jobs/${country}/search/1`;
  const { data } = await http.get(url, { params });
  return (data.results ?? []).map((j: any) => {
    const loc = j.location?.display_name ?? '';
    return {
      externalId: String(j.id),
      provider: 'adzuna',
      title: j.title,
      company: j.company?.display_name ?? 'Unknown',
      location: loc,
      description: htmlToText(j.description),
      applyUrl: j.redirect_url,
      sourceUrl: j.redirect_url,
      employmentType: j.contract_time === 'part_time' ? 'PART_TIME' : j.contract_time === 'full_time' ? 'FULL_TIME' : undefined,
      salaryMin: j.salary_min ? Math.round(j.salary_min) : undefined,
      salaryMax: j.salary_max ? Math.round(j.salary_max) : undefined,
      postedAt: j.created ? new Date(j.created) : undefined,
      ...inferRemote(`${j.title} ${loc}`),
    };
  });
}

// ─── Firecrawl (Scraping arbitrary company pages) ────────────────────────────
import FirecrawlApp from '@mendable/firecrawl-js';

export async function fetchFirecrawlJobs(url: string, apiKey: string, company: string): Promise<NormalizedJob[]> {
  const app = new FirecrawlApp({ apiKey });

  const extractionPrompt = `
    Extract all job listings from this page that are open to candidates in India, or are globally remote / Work From Home (WFH). 
    Do NOT extract jobs that explicitly require physical presence in another country or are only remote within a specific non-India region (e.g., US Remote only).
  `;

  // We define a schema for the extraction
  const schema = {
    type: 'object',
    properties: {
      jobs: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            location: { type: 'string' },
            description: { type: 'string' },
            applyUrl: { type: 'string' },
            workMode: { type: 'string', enum: ['REMOTE', 'HYBRID', 'ON_SITE'] },
            employmentType: { type: 'string', enum: ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'FREELANCE', 'INTERNSHIP', 'TEMPORARY'] },
            isRemoteFriendly: { type: 'boolean' }
          },
          required: ['title', 'applyUrl']
        }
      }
    },
    required: ['jobs']
  };

  const response: any = await (app as any).extract([url], {
    prompt: extractionPrompt,
    schema: schema
  });

  if (!response.success) {
    throw new Error(`Firecrawl extraction failed: ${response.error}`);
  }

  const jobsData = response.data?.jobs || response.data || [];

  return jobsData.map((j: any) => ({
    // Use the applyUrl as externalId since it's the most unique identifier we have
    externalId: j.applyUrl,
    provider: 'firecrawl',
    title: j.title,
    company: company,
    location: j.location,
    description: j.description,
    applyUrl: j.applyUrl,
    sourceUrl: url,
    workMode: j.workMode as NormalizedJob['workMode'],
    employmentType: j.employmentType as NormalizedJob['employmentType'],
    isRemoteFriendly: j.isRemoteFriendly || false,
    postedAt: new Date(),
  }));
}
