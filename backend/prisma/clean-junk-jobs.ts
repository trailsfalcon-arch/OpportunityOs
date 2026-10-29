import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function clean() {
  const deleted = await prisma.job.deleteMany({
    where: {
      provider: 'firecrawl_search',
      OR: [
        { title: { startsWith: 'What is' } },
        { title: { startsWith: 'Digital Transformation In Tourism' } },
        { title: { startsWith: 'Ladakh embracing' } },
        { title: { startsWith: '#DTS2021' } },
        { title: { startsWith: 'Remote Ladakh' } },
        { title: { contains: 'testbed for tech' } },
        { title: { contains: 'How Technology' } }
      ]
    }
  });
  console.log(`Cleaned ${deleted.count} junk articles from jobs table.`);
}

clean()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
