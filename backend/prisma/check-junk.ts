import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function listJunk() {
  const jobs = await prisma.job.findMany({
    where: { provider: 'firecrawl_search' },
    select: { id: true, title: true, company: true }
  });
  console.log(`Found ${jobs.length} firecrawl_search jobs.`);
  jobs.forEach((j, i) => {
    console.log(`${i + 1}. [${j.company}] "${j.title}" (${j.id})`);
  });
}

listJunk().finally(() => prisma.$disconnect());
