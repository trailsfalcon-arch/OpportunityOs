import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function cleanJunk() {
  const idsToDelete = [
    'eeffb302-4340-47d0-a338-938b4a5d303a',
    '4701f6a4-5cba-457b-bce3-f8962bac094f',
    '826a39c2-d043-4a1d-84cc-c31905cf6a3d',
    'de797ced-6632-4147-9958-a2c26cbed309',
    '438fbc4c-822e-421e-8a12-c5b68a7db89c',
    '596330f5-176c-4e7a-bf3f-b8f1c5b227be'
  ];
  
  // also let's delete anything with provider firecrawl_search that is not a real job
  const deleted1 = await prisma.job.deleteMany({
    where: { id: { in: idsToDelete } }
  });
  
  const deleted2 = await prisma.job.deleteMany({
    where: {
      provider: 'firecrawl_search',
      OR: [
        { title: { contains: 'Search Engine Land' } },
        { title: { contains: 'SEM Agency' } },
        { title: { contains: 'How Google Ads' } },
        { title: { contains: 'Direct Travel' } },
        { company: { contains: 'Direct Travel' } },
        { company: { contains: 'Search Engine Land' } },
        { company: { contains: 'SEM Agency' } }
      ]
    }
  });

  console.log(`Deleted ${deleted1.count + deleted2.count} junk jobs`);
}

cleanJunk()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
