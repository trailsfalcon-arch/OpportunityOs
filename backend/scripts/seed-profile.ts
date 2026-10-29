import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const CAREER_HISTORY = `
15+ years travel/business operations experience.
Started around April 2010 as a Tour Guide at Distant Holidays (until March 2022).
Managing Partner at Chasing Horizons (Srinagar DMC) from April 2022 to May 2025.
Digital marketing & technology since 2017: Google Ads, Facebook/Instagram ads, Landing pages, SEO, WordPress, HTML/PHP, Cloudflare, lead generation.
Entrepreneurship: Falcon Trails, Shaheen Expo, Himalayan Delights, Himalayan Homecrafts.
Export/business development: APEDA, FSSAI, IEC, trademark processes.
Technical/product interests: React / Next.js, Node/NestJS, PostgreSQL, AI tools and automation, SaaS/product building.
Projects: Developed B2B portals connecting travel agents with hotels, ProjectOS (project management software).
`;

const SUGGESTED_TITLES = [
  "AI Solutions Consultant",
  "AI Automation Consultant",
  "Forward Deployed Engineer (FDE)",
  "Product Manager - AI/SaaS/Travel Tech",
  "Business Development Manager - SaaS/AI/Travel Technology",
  "Digital Transformation Consultant",
  "Senior Digital Marketing Manager",
  "Growth Manager",
  "Head of Growth",
  "Partnerships Manager",
  "Strategic Account Manager",
  "Travel Technology Consultant",
  "Technical Product Manager",
  "Solutions Engineer"
];

async function main() {
  console.log('Finding admin user...');
  let user = await prisma.user.findFirst({
    where: { role: 'ADMIN' }
  });

  if (!user) {
    user = await prisma.user.findFirst();
  }

  if (!user) {
    console.error('No users found in database to attach profile to.');
    return;
  }

  console.log(`Setting base resume for user ${user.email}...`);

  const existingResume = await prisma.resume.findFirst({
    where: { userId: user.id, isDefault: true }
  });

  const fullResumeText = `${CAREER_HISTORY}\n\nSuggested Target Roles:\n${SUGGESTED_TITLES.map(t => '- ' + t).join('\n')}`;

  if (existingResume) {
    await prisma.resume.update({
      where: { id: existingResume.id },
      data: {
        rawText: fullResumeText,
        content: { text: fullResumeText }
      }
    });
    console.log('Updated existing base resume.');
  } else {
    await prisma.resume.create({
      data: {
        userId: user.id,
        name: 'Base Resume',
        rawText: fullResumeText,
        content: { text: fullResumeText },
        isDefault: true
      }
    });
    console.log('Created new base resume.');
  }

  console.log('Done!');
}

main().catch(console.error).finally(() => prisma.$disconnect());
