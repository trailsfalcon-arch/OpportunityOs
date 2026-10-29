import { PrismaClient, UserRole, UserStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ─── Admin user ─────────────────────────────────────────────────────────────
  const adminHash = await bcrypt.hash('Admin123!', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@opportunityos.com' },
    create: {
      email: 'admin@opportunityos.com',
      passwordHash: adminHash,
      role: UserRole.SUPER_ADMIN,
      status: UserStatus.ACTIVE,
      emailVerified: new Date(),
      profile: { create: { firstName: 'Super', lastName: 'Admin', headline: 'Platform Administrator' } },
    },
    update: {},
  });
  console.log(`✅ Admin user: ${admin.email}`);

  // ─── Demo user ───────────────────────────────────────────────────────────────
  const userHash = await bcrypt.hash('Demo123!', 12);
  const demo = await prisma.user.upsert({
    where: { email: 'demo@opportunityos.com' },
    create: {
      email: 'demo@opportunityos.com',
      passwordHash: userHash,
      role: UserRole.USER,
      status: UserStatus.ACTIVE,
      emailVerified: new Date(),
      profile: {
        create: {
          firstName: 'Demo',
          lastName: 'User',
          headline: 'Full-Stack Developer',
          skills: {
            create: [
              { name: 'TypeScript', proficiency: 5, yearsExp: 4 },
              { name: 'React', proficiency: 5, yearsExp: 4 },
              { name: 'Node.js', proficiency: 4, yearsExp: 3 },
              { name: 'PostgreSQL', proficiency: 4, yearsExp: 3 },
            ],
          },
        },
      },
    },
    update: {},
  });
  console.log(`✅ Demo user: ${demo.email}`);

  // ─── Feature flags ───────────────────────────────────────────────────────────
  const flags = [
    { key: 'ai_agents', name: 'AI Agents', isEnabled: true },
    { key: 'freelance_discovery', name: 'Freelance Discovery', isEnabled: true },
    { key: 'business_leads', name: 'Business Leads', isEnabled: true },
    { key: 'resume_parser', name: 'Resume Parser', isEnabled: true },
    { key: 'ai_memory', name: 'AI Memory', isEnabled: true },
  ];

  for (const flag of flags) {
    await prisma.featureFlag.upsert({ where: { key: flag.key }, create: flag, update: {} });
  }
  console.log(`✅ Feature flags seeded`);

  // ─── Sample jobs ─────────────────────────────────────────────────────────────
  const jobs = [
    {
      externalId: 'sample-001', provider: 'sample',
      title: 'Senior Full-Stack Engineer', company: 'TechCorp Inc.',
      location: 'San Francisco, CA', workMode: 'REMOTE' as const,
      employmentType: 'FULL_TIME' as const, salaryMin: 150000, salaryMax: 200000,
      skills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'AWS'],
      description: 'Join our platform team to build next-generation developer tools.',
      postedAt: new Date(),
    },
    {
      externalId: 'sample-002', provider: 'sample',
      title: 'AI/ML Engineer', company: 'AI Startup',
      location: 'Remote', workMode: 'REMOTE' as const,
      employmentType: 'FULL_TIME' as const, salaryMin: 160000, salaryMax: 220000,
      skills: ['Python', 'PyTorch', 'LangChain', 'FastAPI', 'MLOps'],
      description: 'Help us build AI-powered products used by millions.',
      postedAt: new Date(),
    },
  ];

  for (const job of jobs) {
    await prisma.job.upsert({
      where: { provider_externalId: { provider: job.provider, externalId: job.externalId } },
      create: job, update: {},
    });
  }
  console.log(`✅ Sample jobs seeded`);

  // ─── Prompt templates ────────────────────────────────────────────────────────
  const templates = [
    {
      name: 'ATS Resume Optimizer', isSystem: true, agentType: 'ATS_AGENT' as const,
      content: 'You are an ATS optimization expert. Analyze the resume against the job description and provide specific improvements to maximize ATS score. Format as JSON with fields: score (0-100), issues (array), improvements (array).',
    },
    {
      name: 'Cover Letter Writer', isSystem: true, agentType: 'COVER_LETTER_WRITER' as const,
      content: 'You are an expert cover letter writer. Write a compelling, personalized cover letter based on the job description and candidate profile. Keep it under 400 words, professional, and specific.',
    },
    {
      name: 'Career Coach', isSystem: true, agentType: 'CAREER_COACH' as const,
      content: 'You are an experienced career coach. Provide specific, actionable career advice based on the user\'s background, goals, and the current job market. Be direct and practical.',
    },
  ];

  for (const t of templates) {
    await prisma.promptTemplate.upsert({
      where: { id: t.name },
      create: { ...t, isActive: true, version: 1 },
      update: {},
    }).catch(() => prisma.promptTemplate.create({ data: { ...t, isActive: true, version: 1 } }));
  }
  console.log(`✅ Prompt templates seeded`);

  console.log('\n🎉 Database seeded successfully!');
  console.log('📧 Admin: admin@opportunityos.com / Admin123!');
  console.log('📧 Demo:  demo@opportunityos.com  / Demo123!');
}

main()
  .catch((e) => { console.error('Seed failed:', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
