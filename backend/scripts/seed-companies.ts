/**
 * Seed script to populate the JobSource table with Fortune 500 and Top Startups for Firecrawl scraping.
 * Run with: npm run ts-node scripts/seed-companies.ts
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const COMPANIES = [
  { provider: 'firecrawl', label: 'Microsoft', token: 'https://careers.microsoft.com/v2/global/en/home.html', config: { tier: 'Fortune 500' } },
  { provider: 'firecrawl', label: 'Google', token: 'https://careers.google.com/jobs/results/', config: { tier: 'Fortune 500' } },
  { provider: 'firecrawl', label: 'Amazon', token: 'https://www.amazon.jobs/en/', config: { tier: 'Fortune 500' } },
  { provider: 'firecrawl', label: 'Apple', token: 'https://jobs.apple.com/en-us/search', config: { tier: 'Fortune 500' } },
  { provider: 'firecrawl', label: 'Meta', token: 'https://www.metacareers.com/jobs/', config: { tier: 'Fortune 500' } },
  { provider: 'firecrawl', label: 'Stripe', token: 'https://stripe.com/jobs/search', config: { tier: 'Startup / Unicorn' } },
  { provider: 'firecrawl', label: 'Airbnb', token: 'https://careers.airbnb.com/positions/', config: { tier: 'Startup / Unicorn' } },
];

async function main() {
  console.log('Seeding company job sources...');
  let count = 0;
  for (const c of COMPANIES) {
    const existing = await prisma.jobSource.findFirst({
      where: { provider: c.provider, label: c.label }
    });

    if (!existing) {
      await prisma.jobSource.create({
        data: {
          provider: c.provider,
          label: c.label,
          token: c.token,
          config: c.config as any,
          isActive: true
        }
      });
      console.log(`+ Added ${c.label} (${c.config.tier})`);
      count++;
    } else {
      console.log(`- Skipped ${c.label} (already exists)`);
    }
  }
  console.log(`Finished seeding ${count} new company sources.`);
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
