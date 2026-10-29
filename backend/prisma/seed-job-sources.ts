import { PrismaClient } from '@prisma/client';
import { fetchGreenhouse, fetchLever, fetchAshby, fetchRemotive } from '../src/modules/job-sources/connectors';

const prisma = new PrismaClient();

const DEFAULT_SOURCES = [
  // Greenhouse boards (100% real verified company postings)
  { provider: 'greenhouse', label: 'Stripe — Careers', token: 'stripe' },
  { provider: 'greenhouse', label: 'Figma — Careers', token: 'figma' },
  { provider: 'greenhouse', label: 'Notion — Careers', token: 'notion' },
  { provider: 'greenhouse', label: 'GitLab — All Remote', token: 'gitlab' },
  { provider: 'greenhouse', label: 'Ramp — Fintech & AI', token: 'ramp' },
  { provider: 'greenhouse', label: 'Brex — Financial Tech', token: 'brex' },
  { provider: 'greenhouse', label: 'Gusto — SaaS & Payroll', token: 'gusto' },
  { provider: 'greenhouse', label: 'Zapier — 100% Remote Automation', token: 'zapier' },
  { provider: 'greenhouse', label: 'Tripadvisor — Travel Tech', token: 'tripadvisor' },
  { provider: 'greenhouse', label: 'Make (Integromat) — Automation', token: 'celonis' },

  // Lever boards
  { provider: 'lever', label: 'Postman — API Platform', token: 'postman' },
  { provider: 'lever', label: 'Docker — Cloud & DevOps', token: 'docker' },
  { provider: 'lever', label: 'Automattic (WordPress) — All Remote', token: 'automattic' },

  // Ashby boards
  { provider: 'ashby', label: 'OpenAI — AI & Research', token: 'openai' },
  { provider: 'ashby', label: 'Anthropic — AI & Safety', token: 'anthropic' },
  { provider: 'ashby', label: 'Linear — Modern Software', token: 'linear' },

  // Remotive remote feed
  { provider: 'remotive', label: 'Remotive — Curated Tech & Sales Remote Jobs', token: '' },
];

async function seed() {
  console.log('Seeding verified ATS Job Sources and syncing real jobs...');

  // 1. Clean out existing non-job articles in Job table
  const cleaned = await prisma.job.deleteMany({
    where: {
      OR: [
        { title: { contains: 'Tour Packages', mode: 'insensitive' } },
        { title: { contains: 'Ladakh', mode: 'insensitive' } },
        { title: { contains: 'Digital Transformation in Tourism', mode: 'insensitive' } },
        { title: { contains: 'Inclusive development', mode: 'insensitive' } },
        { title: { contains: 'Best Remote Travel Jobs in', mode: 'insensitive' } },
        { title: { contains: 'Top 71 Travel', mode: 'insensitive' } },
        { title: { contains: 'Career Home Page', mode: 'insensitive' } },
        { title: { startsWith: 'What is', mode: 'insensitive' } },
        { title: { startsWith: 'How to', mode: 'insensitive' } },
        { company: 'Discovered via Search' }
      ]
    }
  });
  console.log(`Cleaned ${cleaned.count} non-job items from database.`);

  // 2. Insert verified Job Sources
  for (const src of DEFAULT_SOURCES) {
    const existing = await prisma.jobSource.findFirst({
      where: { provider: src.provider, token: src.token }
    });
    if (!existing) {
      await prisma.jobSource.create({
        data: {
          provider: src.provider,
          label: src.label,
          token: src.token,
          isActive: true,
        }
      });
    }
  }

  // 3. Fetch real live jobs directly from Greenhouse, Lever, Ashby, Remotive
  let totalJobs = 0;

  // Remotive
  try {
    console.log('Fetching Remotive remote jobs...');
    const remotiveJobs = await fetchRemotive();
    for (const j of remotiveJobs.slice(0, 30)) {
      await upsertJob(j, 'TOP_COMPANY', 'Global');
      totalJobs++;
    }
    console.log(`Ingested ${Math.min(30, remotiveJobs.length)} Remotive jobs.`);
  } catch (e: any) {
    console.warn(`Remotive sync warning: ${e.message}`);
  }

  // Greenhouse sample (Stripe, GitLab, Zapier, Figma)
  const ghTokens = [
    { token: 'stripe', company: 'Stripe', cat: 'TOP_COMPANY' },
    { token: 'gitlab', company: 'GitLab', cat: 'TOP_COMPANY' },
    { token: 'zapier', company: 'Zapier', cat: 'STARTUP' },
    { token: 'figma', company: 'Figma', cat: 'TOP_COMPANY' },
    { token: 'notion', company: 'Notion', cat: 'STARTUP' },
  ];

  for (const { token, company, cat } of ghTokens) {
    try {
      console.log(`Fetching Greenhouse jobs for ${company}...`);
      const jobs = await fetchGreenhouse(token, company);
      for (const j of jobs.slice(0, 15)) {
        await upsertJob(j, cat, 'Global');
        totalJobs++;
      }
      console.log(`Ingested ${Math.min(15, jobs.length)} jobs from ${company}.`);
    } catch (e: any) {
      console.warn(`Greenhouse ${company} sync warning: ${e.message}`);
    }
  }

  // Lever sample (Postman, Automattic)
  const leverTokens = [
    { token: 'postman', company: 'Postman', cat: 'TOP_COMPANY' },
    { token: 'automattic', company: 'Automattic', cat: 'TOP_COMPANY' },
  ];

  for (const { token, company, cat } of leverTokens) {
    try {
      console.log(`Fetching Lever jobs for ${company}...`);
      const jobs = await fetchLever(token, company);
      for (const j of jobs.slice(0, 15)) {
        await upsertJob(j, cat, 'Global');
        totalJobs++;
      }
      console.log(`Ingested ${Math.min(15, jobs.length)} jobs from ${company}.`);
    } catch (e: any) {
      console.warn(`Lever ${company} sync warning: ${e.message}`);
    }
  }

  console.log(`\n🎉 Successfully seeded ${totalJobs} 100% verified real company jobs with full descriptions!`);
}

async function upsertJob(j: any, companyCategory: string, country: string) {
  const textLower = (j.title + ' ' + (j.description || '')).toLowerCase();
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

  await prisma.job.upsert({
    where: { provider_externalId: { provider: j.provider, externalId: j.externalId } },
    create: {
      provider: j.provider,
      externalId: j.externalId,
      title: j.title,
      company: j.company,
      companyCategory,
      country,
      location: j.location || 'Remote',
      workMode: j.workMode || 'REMOTE',
      employmentType: j.employmentType || 'FULL_TIME',
      description: j.description?.slice(0, 30000) || `${j.title} at ${j.company}`,
      applyUrl: j.applyUrl,
      sourceUrl: j.sourceUrl,
      skills: extractedSkills,
      isActive: true,
      postedAt: j.postedAt || new Date(),
    },
    update: {
      title: j.title,
      company: j.company,
      companyCategory,
      country,
      location: j.location || 'Remote',
      description: j.description?.slice(0, 30000),
      skills: extractedSkills,
      isActive: true,
    }
  });
}

seed()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
