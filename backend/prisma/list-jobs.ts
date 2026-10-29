import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function list() {
  const jobs = await prisma.job.findMany({
    orderBy: { createdAt: 'desc' },
    select: { id: true, title: true, company: true, provider: true, applyUrl: true }
  });
  console.log(`Total jobs in DB: ${jobs.length}`);
  jobs.slice(0, 30).forEach((j, i) => {
    console.log(`${i + 1}. [${j.company}] "${j.title}" (Provider: ${j.provider})`);
    console.log(`   URL: ${j.applyUrl}`);
  });
}

list()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
