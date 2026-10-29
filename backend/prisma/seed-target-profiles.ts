import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface TargetRoleData {
  id: string;
  title: string;
  tier: number;
  tierName: string;
  fitScore: number;
  difficulty: 'Easy' | 'Easy-Medium' | 'Medium' | 'Medium-Hard' | 'Hard';
  incomePotential: 'Medium' | 'Medium-High' | 'High' | 'Very High' | 'Top Tier';
  salaryIndia?: string;
  salaryGlobal?: string;
  rankingScore: number;
  breakdown: {
    experienceFit: number;      // 30% weight
    easeOfLanding: number;      // 20% weight
    incomePotential: number;    // 20% weight
    futureGrowth: number;       // 20% weight
    uniquenessAdvantage: number;// 10% weight
  };
  whyMatched: string;
  possibleEmployers?: string[];
  keySkillsRequired?: string[];
  topRank?: number;
}

export const TARGET_ROLES: TargetRoleData[] = [
  // ─── Tier 1: Best Fit + High Income Potential (Top Priority) ───────────
  {
    id: 'ai-solutions-consultant',
    title: 'AI Solutions Consultant / AI Automation Consultant',
    tier: 1,
    tierName: 'Tier 1: Best Fit + High Income Potential',
    fitScore: 95,
    difficulty: 'Medium',
    incomePotential: 'Very High',
    salaryIndia: '₹12–35 LPA',
    salaryGlobal: '$50k–150k+',
    topRank: 1,
    rankingScore: 94,
    breakdown: { experienceFit: 95, easeOfLanding: 88, incomePotential: 96, futureGrowth: 98, uniquenessAdvantage: 96 },
    whyMatched: 'Combines your proven ability to build B2B travel portals, ProjectOS, websites, and marketing automation with enterprise demand for AI automation.',
    possibleEmployers: ['AI startups', 'SaaS companies', 'Consulting firms', 'Digital Agencies'],
    keySkillsRequired: ['n8n/Make', 'Workflow Automation', 'LLMs/AI Prompting', 'Client Discovery', 'API Integrations']
  },
  {
    id: 'forward-deployed-engineer',
    title: 'Forward Deployed Engineer (FDE)',
    tier: 1,
    tierName: 'Tier 1: Best Fit + High Income Potential',
    fitScore: 90,
    difficulty: 'Medium-Hard',
    incomePotential: 'Very High',
    salaryIndia: '₹15–50 LPA',
    salaryGlobal: '$100k+',
    topRank: 3,
    rankingScore: 91,
    breakdown: { experienceFit: 88, easeOfLanding: 82, incomePotential: 98, futureGrowth: 98, uniquenessAdvantage: 95 },
    whyMatched: 'High-leverage bridge role: you understand business problems, communicate with C-suite clients, and can rapidly prototype AI/software solutions.',
    possibleEmployers: ['Palantir-style startups', 'Enterprise AI Vendors', 'SaaS Scale-ups'],
    keySkillsRequired: ['Python/TypeScript', 'API Integration', 'Cloud/Databases', 'Client Solutions Architecture']
  },
  {
    id: 'product-manager-ai-saas-travel',
    title: 'Product Manager - AI / SaaS / Travel Tech',
    tier: 1,
    tierName: 'Tier 1: Best Fit + High Income Potential',
    fitScore: 95,
    difficulty: 'Medium',
    incomePotential: 'Very High',
    salaryIndia: '₹15–45 LPA',
    salaryGlobal: '$80k–160k',
    topRank: 2,
    rankingScore: 93,
    breakdown: { experienceFit: 96, easeOfLanding: 88, incomePotential: 94, futureGrowth: 95, uniquenessAdvantage: 92 },
    whyMatched: 'One of your strongest natural fits: you have built travel portals from scratch, understand user psychology, sales funnels, operations, and AI tools.',
    possibleEmployers: ['Travel SaaS', 'Hospitality Tech Platforms', 'CRM & AI Product Startups'],
    keySkillsRequired: ['Roadmapping', 'User Journey Mapping', 'Sprint Planning', 'Travel Booking Engines', 'AI Product Features']
  },
  {
    id: 'bdm-saas-ai-travel',
    title: 'Business Development Manager - SaaS / AI / Travel Technology',
    tier: 1,
    tierName: 'Tier 1: Best Fit + High Income Potential',
    fitScore: 95,
    difficulty: 'Easy-Medium',
    incomePotential: 'Very High',
    salaryIndia: '₹10–30 LPA + Incentives',
    salaryGlobal: '$70k–140k + Commission',
    topRank: 4,
    rankingScore: 92,
    breakdown: { experienceFit: 98, easeOfLanding: 94, incomePotential: 92, futureGrowth: 90, uniquenessAdvantage: 88 },
    whyMatched: 'Fastest high-paying transition: 15+ years closing B2B deals, managing travel agents, hotel partnerships, and enterprise accounts.',
    possibleEmployers: ['SaaS Scaleups', 'Hospitality Technology Providers', 'Enterprise Tech Platforms'],
    keySkillsRequired: ['B2B Enterprise Sales', 'Pipeline Management', 'Contract Negotiation', 'Strategic Partnerships']
  },
  {
    id: 'digital-transformation-consultant',
    title: 'Digital Transformation Consultant',
    tier: 1,
    tierName: 'Tier 1: Best Fit + High Income Potential',
    fitScore: 90,
    difficulty: 'Medium',
    incomePotential: 'High',
    salaryIndia: '₹15–40 LPA',
    salaryGlobal: '$60k–130k',
    topRank: 8,
    rankingScore: 89,
    breakdown: { experienceFit: 92, easeOfLanding: 86, incomePotential: 90, futureGrowth: 92, uniquenessAdvantage: 85 },
    whyMatched: 'Help mid-market and traditional businesses digitize: automate manual workflows, build modern web portals, implement CRMs, and improve sales efficiency.',
    possibleEmployers: ['Consulting Agencies', 'System Integrators', 'Independent Advisory'],
    keySkillsRequired: ['Business Process Automation', 'CRM Setup', 'Digital Tooling Strategy', 'Change Management']
  },

  // ─── Tier 2: Very Realistic Jobs You Can Land Faster ───────────────────
  {
    id: 'senior-digital-marketing-manager',
    title: 'Senior Digital Marketing Manager',
    tier: 2,
    tierName: 'Tier 2: Very Realistic Jobs You Can Land Faster',
    fitScore: 90,
    difficulty: 'Easy-Medium',
    incomePotential: 'High',
    salaryIndia: '₹8–25 LPA',
    salaryGlobal: '$50k–100k',
    rankingScore: 88,
    breakdown: { experienceFit: 94, easeOfLanding: 92, incomePotential: 82, futureGrowth: 85, uniquenessAdvantage: 82 },
    whyMatched: 'Deep expertise across Google Ads, SEO, digital campaign optimization, conversion funnels, and landing page architecture.',
    keySkillsRequired: ['Google Ads', 'SEO/SEM', 'Landing Page CRO', 'Performance Marketing', 'ROI Tracking']
  },
  {
    id: 'growth-manager-startup',
    title: 'Growth Manager (Startup)',
    tier: 2,
    tierName: 'Tier 2: Very Realistic Jobs You Can Land Faster',
    fitScore: 90,
    difficulty: 'Medium',
    incomePotential: 'High',
    salaryIndia: '₹12–35 LPA',
    salaryGlobal: '$60k–120k',
    topRank: 6,
    rankingScore: 89,
    breakdown: { experienceFit: 90, easeOfLanding: 86, incomePotential: 90, futureGrowth: 92, uniquenessAdvantage: 90 },
    whyMatched: 'Rare combination of performance marketing + technical website building + direct B2B/B2C sales experience.',
    keySkillsRequired: ['User Acquisition', 'A/B Testing', 'Viral Loops', 'Conversion Funnels', 'Product Analytics']
  },
  {
    id: 'head-of-growth',
    title: 'Head of Growth',
    tier: 2,
    tierName: 'Tier 2: Very Realistic Jobs You Can Land Faster',
    fitScore: 85,
    difficulty: 'Medium-Hard',
    incomePotential: 'Very High',
    salaryIndia: '₹20–50 LPA',
    salaryGlobal: '$90k–180k',
    topRank: 10,
    rankingScore: 88,
    breakdown: { experienceFit: 86, easeOfLanding: 80, incomePotential: 96, futureGrowth: 94, uniquenessAdvantage: 88 },
    whyMatched: 'Startup leadership role overseeing full-funnel acquisition, paid channels, organic SEO, strategic partnerships, and conversion pipelines.',
    keySkillsRequired: ['Growth Strategy', 'Team Leadership', 'Budget Allocation', 'Multi-channel Marketing']
  },
  {
    id: 'partnerships-manager',
    title: 'Partnerships Manager',
    tier: 2,
    tierName: 'Tier 2: Very Realistic Jobs You Can Land Faster',
    fitScore: 95,
    difficulty: 'Easy-Medium',
    incomePotential: 'High',
    salaryIndia: '₹10–30 LPA',
    salaryGlobal: '$65k–130k',
    topRank: 9,
    rankingScore: 90,
    breakdown: { experienceFit: 98, easeOfLanding: 92, incomePotential: 88, futureGrowth: 86, uniquenessAdvantage: 84 },
    whyMatched: '15+ years managing high-value relationships with hotels, travel agents, and corporate clients across travel tech, SaaS, and fintech.',
    keySkillsRequired: ['Affiliate/Partner Networks', 'Co-Marketing', 'B2B Deal Structuring', 'Vendor Management']
  },
  {
    id: 'strategic-account-manager',
    title: 'Strategic Account Manager',
    tier: 2,
    tierName: 'Tier 2: Very Realistic Jobs You Can Land Faster',
    fitScore: 90,
    difficulty: 'Easy-Medium',
    incomePotential: 'High',
    salaryIndia: '₹12–35 LPA',
    salaryGlobal: '$70k–130k',
    rankingScore: 87,
    breakdown: { experienceFit: 94, easeOfLanding: 90, incomePotential: 88, futureGrowth: 82, uniquenessAdvantage: 80 },
    whyMatched: 'Managing relationships and expansion revenue with enterprise accounts across SaaS and hospitality tech platforms.',
    keySkillsRequired: ['Account Retention', 'Upselling/Cross-selling', 'Stakeholder Management', 'QBR Delivery']
  },

  // ─── Tier 3: Travel Industry Roles (Strong Immediate Backup) ───────────
  {
    id: 'director-of-sales-hospitality',
    title: 'Director of Sales - Hospitality',
    tier: 3,
    tierName: 'Tier 3: Travel Industry Roles',
    fitScore: 95,
    difficulty: 'Easy-Medium',
    incomePotential: 'High',
    salaryIndia: '₹15–40 LPA',
    salaryGlobal: '$80k–150k',
    rankingScore: 89,
    breakdown: { experienceFit: 99, easeOfLanding: 95, incomePotential: 90, futureGrowth: 78, uniquenessAdvantage: 82 },
    whyMatched: 'Decade-plus hospitality and DMC leadership with direct network of corporate clients and travel agents.',
    keySkillsRequired: ['Hospitality Sales', 'Revenue Management', 'Contracting', 'Travel Agent Networks']
  },
  {
    id: 'business-development-head-travel',
    title: 'Business Development Head - Travel Company',
    tier: 3,
    tierName: 'Tier 3: Travel Industry Roles',
    fitScore: 95,
    difficulty: 'Easy-Medium',
    incomePotential: 'High',
    salaryIndia: '₹15–45 LPA',
    salaryGlobal: '$80k–160k',
    rankingScore: 90,
    breakdown: { experienceFit: 99, easeOfLanding: 94, incomePotential: 92, futureGrowth: 80, uniquenessAdvantage: 84 },
    whyMatched: 'Unfair advantage in travel market expansion, DMC network creation, and B2B holiday packages distribution.',
    keySkillsRequired: ['B2B Travel Operations', 'Distribution Channels', 'P&L Ownership', 'Team Leadership']
  },
  {
    id: 'dmc-sales-head',
    title: 'DMC Sales Head',
    tier: 3,
    tierName: 'Tier 3: Travel Industry Roles',
    fitScore: 95,
    difficulty: 'Easy',
    incomePotential: 'High',
    salaryIndia: '₹12–35 LPA',
    salaryGlobal: '$60k–120k',
    rankingScore: 88,
    breakdown: { experienceFit: 99, easeOfLanding: 96, incomePotential: 86, futureGrowth: 75, uniquenessAdvantage: 80 },
    whyMatched: 'Direct experience leading inbound/outbound destination management operations, pricing, and agent tie-ups.',
    keySkillsRequired: ['DMC Operations', 'Itinerary Costing', 'B2B Sales', 'Supplier Negotiation']
  },
  {
    id: 'hotel-chain-corporate-sales-manager',
    title: 'Hotel Chain Corporate Sales Manager',
    tier: 3,
    tierName: 'Tier 3: Travel Industry Roles',
    fitScore: 90,
    difficulty: 'Easy-Medium',
    incomePotential: 'Medium-High',
    salaryIndia: '₹8–25 LPA',
    salaryGlobal: '$50k–100k',
    rankingScore: 84,
    breakdown: { experienceFit: 95, easeOfLanding: 92, incomePotential: 82, futureGrowth: 75, uniquenessAdvantage: 76 },
    whyMatched: 'Corporate travel tie-ups with global hotel brands (Marriott, IHCL, Radisson, Accor).',
    keySkillsRequired: ['Corporate RFP Contracting', 'MICE Sales', 'Key Account Management', 'Rate Negotiations']
  },
  {
    id: 'travel-technology-consultant',
    title: 'Travel Technology Consultant',
    tier: 3,
    tierName: 'Tier 3: Travel Industry Roles',
    fitScore: 95,
    difficulty: 'Medium',
    incomePotential: 'High',
    salaryIndia: '₹15–40 LPA',
    salaryGlobal: '$75k–150k',
    topRank: 7,
    rankingScore: 91,
    breakdown: { experienceFit: 98, easeOfLanding: 90, incomePotential: 90, futureGrowth: 90, uniquenessAdvantage: 94 },
    whyMatched: 'Rare intersection of deep travel operations knowledge with modern booking API engines, B2B portals, and CRM workflows.',
    keySkillsRequired: ['GDS/Booking Engine APIs', 'Travel Portals', 'OTA Operations', 'Automation Tools']
  },

  // ─── Tier 4: Technology Transition Roles ───────────────────────────────
  {
    id: 'no-code-low-code-automation-specialist',
    title: 'No-Code / Low-Code Automation Specialist',
    tier: 4,
    tierName: 'Tier 4: Technology Transition Roles',
    fitScore: 90,
    difficulty: 'Easy-Medium',
    incomePotential: 'High',
    salaryIndia: '₹8–30 LPA',
    salaryGlobal: '$50k–110k',
    rankingScore: 86,
    breakdown: { experienceFit: 88, easeOfLanding: 92, incomePotential: 84, futureGrowth: 92, uniquenessAdvantage: 84 },
    whyMatched: 'Hands-on experience building systems with n8n, Make, Zapier, Webhooks, and AI agents.',
    keySkillsRequired: ['n8n', 'Make.com', 'Zapier', 'Webhooks', 'REST APIs', 'AI Prompts']
  },
  {
    id: 'ai-agent-developer',
    title: 'AI Agent Developer',
    tier: 4,
    tierName: 'Tier 4: Technology Transition Roles',
    fitScore: 80,
    difficulty: 'Medium-Hard',
    incomePotential: 'Very High',
    salaryIndia: '₹12–40 LPA',
    salaryGlobal: '$80k–160k',
    rankingScore: 84,
    breakdown: { experienceFit: 78, easeOfLanding: 76, incomePotential: 95, futureGrowth: 99, uniquenessAdvantage: 88 },
    whyMatched: 'Building multi-agent workflows, prompt engineering, agentic tools, and LLM integrations.',
    keySkillsRequired: ['Agentic Frameworks', 'Python/JS', 'Vector DBs', 'System Architecture']
  },
  {
    id: 'technical-product-manager',
    title: 'Technical Product Manager',
    tier: 4,
    tierName: 'Tier 4: Technology Transition Roles',
    fitScore: 85,
    difficulty: 'Medium-Hard',
    incomePotential: 'Very High',
    salaryIndia: '₹20–50 LPA',
    salaryGlobal: '$90k–170k',
    rankingScore: 87,
    breakdown: { experienceFit: 84, easeOfLanding: 80, incomePotential: 96, futureGrowth: 95, uniquenessAdvantage: 86 },
    whyMatched: 'Translating business requirements into technical specs, schema designs, and developer tasks.',
    keySkillsRequired: ['System Architecture', 'API Design', 'Scrum/Agile', 'Product Roadmapping']
  },
  {
    id: 'solutions-engineer',
    title: 'Solutions Engineer',
    tier: 4,
    tierName: 'Tier 4: Technology Transition Roles',
    fitScore: 90,
    difficulty: 'Medium',
    incomePotential: 'Very High',
    salaryIndia: '₹15–45 LPA',
    salaryGlobal: '$80k–150k',
    topRank: 5,
    rankingScore: 91,
    breakdown: { experienceFit: 92, easeOfLanding: 88, incomePotential: 94, futureGrowth: 94, uniquenessAdvantage: 90 },
    whyMatched: 'Business + tech bridge: partnering with sales to run client demos, design custom integrations, and build proof-of-concept prototypes.',
    keySkillsRequired: ['Technical Pre-Sales', 'API Demos', 'Custom Scripting', 'Client Solutioning']
  },
  {
    id: 'pre-sales-consultant',
    title: 'Pre-Sales Consultant',
    tier: 4,
    tierName: 'Tier 4: Technology Transition Roles',
    fitScore: 90,
    difficulty: 'Easy-Medium',
    incomePotential: 'High',
    salaryIndia: '₹15–40 LPA',
    salaryGlobal: '$75k–140k',
    rankingScore: 88,
    breakdown: { experienceFit: 94, easeOfLanding: 90, incomePotential: 90, futureGrowth: 88, uniquenessAdvantage: 82 },
    whyMatched: 'Explaining complex software and AI capabilities to non-technical executive buyers.',
    keySkillsRequired: ['RFP Responses', 'Software Demos', 'Value Selling', 'Technical Discovery']
  },

  // ─── Tier 5: Easier to Land Remote / Freelance Roles ───────────────────
  {
    id: 'ai-automation-freelancer',
    title: 'AI Automation Freelancer',
    tier: 5,
    tierName: 'Tier 5: Easier to Land Remote/Freelance Roles',
    fitScore: 92,
    difficulty: 'Easy-Medium',
    incomePotential: 'High',
    salaryIndia: '₹1–5 Lakh / month',
    salaryGlobal: '$3k–10k / month',
    rankingScore: 88,
    breakdown: { experienceFit: 90, easeOfLanding: 94, incomePotential: 90, futureGrowth: 96, uniquenessAdvantage: 86 },
    whyMatched: 'Direct client freelancing on Upwork/direct outreach building lead scrapers, CRM syncs, and AI chatbots.',
    keySkillsRequired: ['n8n', 'Zapier', 'Make', 'AI Chatbots', 'Client Onboarding']
  },
  { id: 'seo-consultant', title: 'SEO Consultant', tier: 5, tierName: 'Tier 5: Easier to Land Remote/Freelance Roles', fitScore: 88, difficulty: 'Easy', incomePotential: 'Medium-High', rankingScore: 82, breakdown: { experienceFit: 92, easeOfLanding: 95, incomePotential: 80, futureGrowth: 80, uniquenessAdvantage: 75 }, whyMatched: 'Search engine optimization, keyword clustering, and programmatic SEO.' },
  { id: 'google-ads-consultant', title: 'Google Ads Consultant', tier: 5, tierName: 'Tier 5: Easier to Land Remote/Freelance Roles', fitScore: 90, difficulty: 'Easy', incomePotential: 'Medium-High', rankingScore: 84, breakdown: { experienceFit: 94, easeOfLanding: 95, incomePotential: 82, futureGrowth: 80, uniquenessAdvantage: 76 }, whyMatched: 'Paid search campaign management, conversion tracking, and CAC reduction.' },
  { id: 'website-conversion-consultant', title: 'Website Conversion Consultant', tier: 5, tierName: 'Tier 5: Easier to Land Remote/Freelance Roles', fitScore: 88, difficulty: 'Easy-Medium', incomePotential: 'Medium-High', rankingScore: 83, breakdown: { experienceFit: 90, easeOfLanding: 92, incomePotential: 82, futureGrowth: 82, uniquenessAdvantage: 78 }, whyMatched: 'Landing page copy, layout optimization, and conversion rate improvement.' },
  { id: 'travel-website-consultant', title: 'Travel Website Consultant', tier: 5, tierName: 'Tier 5: Easier to Land Remote/Freelance Roles', fitScore: 95, difficulty: 'Easy', incomePotential: 'Medium-High', rankingScore: 87, breakdown: { experienceFit: 98, easeOfLanding: 96, incomePotential: 84, futureGrowth: 80, uniquenessAdvantage: 86 }, whyMatched: 'Building and optimizing tour booking websites, package inquiries, and payment gateways.' },
  { id: 'crm-implementation-consultant', title: 'CRM Implementation Consultant', tier: 5, tierName: 'Tier 5: Easier to Land Remote/Freelance Roles', fitScore: 90, difficulty: 'Easy-Medium', incomePotential: 'High', rankingScore: 86, breakdown: { experienceFit: 92, easeOfLanding: 90, incomePotential: 88, futureGrowth: 88, uniquenessAdvantage: 82 }, whyMatched: 'Configuring lead pipelines, email automation, and sales stages for SMBs.' },
  { id: 'hubspot-consultant', title: 'HubSpot Consultant', tier: 5, tierName: 'Tier 5: Easier to Land Remote/Freelance Roles', fitScore: 85, difficulty: 'Easy-Medium', incomePotential: 'High', rankingScore: 84, breakdown: { experienceFit: 86, easeOfLanding: 90, incomePotential: 88, futureGrowth: 88, uniquenessAdvantage: 80 }, whyMatched: 'HubSpot marketing hub and sales CRM workflows setup.' },
  { id: 'zoho-crm-consultant', title: 'Zoho CRM Consultant', tier: 5, tierName: 'Tier 5: Easier to Land Remote/Freelance Roles', fitScore: 85, difficulty: 'Easy', incomePotential: 'Medium-High', rankingScore: 83, breakdown: { experienceFit: 88, easeOfLanding: 92, incomePotential: 84, futureGrowth: 82, uniquenessAdvantage: 78 }, whyMatched: 'Zoho CRM customization, Deluge scripts, and lead routing rules.' },
  { id: 'marketing-automation-specialist', title: 'Marketing Automation Specialist', tier: 5, tierName: 'Tier 5: Easier to Land Remote/Freelance Roles', fitScore: 90, difficulty: 'Easy-Medium', incomePotential: 'High', rankingScore: 86, breakdown: { experienceFit: 92, easeOfLanding: 92, incomePotential: 86, futureGrowth: 88, uniquenessAdvantage: 82 }, whyMatched: 'Drip campaigns, lead scoring, and automated customer follow-ups.' },
  { id: 'funnel-builder', title: 'Funnel Builder', tier: 5, tierName: 'Tier 5: Easier to Land Remote/Freelance Roles', fitScore: 88, difficulty: 'Easy', incomePotential: 'Medium-High', rankingScore: 83, breakdown: { experienceFit: 90, easeOfLanding: 94, incomePotential: 82, futureGrowth: 80, uniquenessAdvantage: 76 }, whyMatched: 'High-converting sales funnels, webinar pages, and checkout flows.' },

  // ─── Tier 6: Entrepreneurship-Aligned Roles ───────────────────────────
  { id: 'startup-founder-in-residence', title: 'Startup Founder-in-Residence', tier: 6, tierName: 'Tier 6: Entrepreneurship-Aligned Roles', fitScore: 85, difficulty: 'Medium', incomePotential: 'Very High', rankingScore: 85, breakdown: { experienceFit: 88, easeOfLanding: 80, incomePotential: 92, futureGrowth: 94, uniquenessAdvantage: 88 }, whyMatched: 'Incubating new software or vertical travel products inside venture studios.' },
  { id: 'venture-studio-builder', title: 'Venture Studio Builder', tier: 6, tierName: 'Tier 6: Entrepreneurship-Aligned Roles', fitScore: 85, difficulty: 'Medium', incomePotential: 'Very High', rankingScore: 85, breakdown: { experienceFit: 88, easeOfLanding: 80, incomePotential: 92, futureGrowth: 94, uniquenessAdvantage: 88 }, whyMatched: 'Rapid MVP prototyping and go-to-market testing for portfolio startups.' },
  { id: 'entrepreneur-in-residence', title: 'Entrepreneur-in-Residence (EIR)', tier: 6, tierName: 'Tier 6: Entrepreneurship-Aligned Roles', fitScore: 85, difficulty: 'Medium', incomePotential: 'High', rankingScore: 84, breakdown: { experienceFit: 88, easeOfLanding: 80, incomePotential: 90, futureGrowth: 92, uniquenessAdvantage: 86 }, whyMatched: 'Advising early-stage founders on sales distribution and operational scaling.' },
  { id: 'startup-operations-lead', title: 'Startup Operations Lead', tier: 6, tierName: 'Tier 6: Entrepreneurship-Aligned Roles', fitScore: 90, difficulty: 'Easy-Medium', incomePotential: 'High', rankingScore: 86, breakdown: { experienceFit: 94, easeOfLanding: 90, incomePotential: 86, futureGrowth: 88, uniquenessAdvantage: 82 }, whyMatched: 'Cross-functional operations, team coordination, vendor management, and process creation.' },
  { id: 'business-operations-manager', title: 'Business Operations Manager', tier: 6, tierName: 'Tier 6: Entrepreneurship-Aligned Roles', fitScore: 90, difficulty: 'Easy-Medium', incomePotential: 'High', rankingScore: 86, breakdown: { experienceFit: 94, easeOfLanding: 90, incomePotential: 88, futureGrowth: 86, uniquenessAdvantage: 80 }, whyMatched: 'Optimizing internal efficiency, tools, and operational workflows.' },

  // ─── Tier 7: Project / Infrastructure Related ─────────────────────────
  { id: 'project-coordinator', title: 'Project Coordinator', tier: 7, tierName: 'Tier 7: Project / Infrastructure Related', fitScore: 90, difficulty: 'Easy', incomePotential: 'Medium', rankingScore: 81, breakdown: { experienceFit: 94, easeOfLanding: 95, incomePotential: 75, futureGrowth: 78, uniquenessAdvantage: 74 }, whyMatched: 'Khilari STP and project management background for tracking deliverables.' },
  { id: 'project-manager', title: 'Project Manager', tier: 7, tierName: 'Tier 7: Project / Infrastructure Related', fitScore: 88, difficulty: 'Easy-Medium', incomePotential: 'High', salaryIndia: '₹10–25 LPA', rankingScore: 83, breakdown: { experienceFit: 90, easeOfLanding: 88, incomePotential: 84, futureGrowth: 80, uniquenessAdvantage: 76 }, whyMatched: 'End-to-end execution, vendor oversight, and timeline governance.' },
  { id: 'pmo-analyst', title: 'PMO Analyst', tier: 7, tierName: 'Tier 7: Project / Infrastructure Related', fitScore: 82, difficulty: 'Easy-Medium', incomePotential: 'Medium-High', rankingScore: 79, breakdown: { experienceFit: 82, easeOfLanding: 86, incomePotential: 82, futureGrowth: 80, uniquenessAdvantage: 72 }, whyMatched: 'Portfolio governance, status reporting, and KPI milestone tracking.' },
  { id: 'digital-project-manager', title: 'Digital Project Manager', tier: 7, tierName: 'Tier 7: Project / Infrastructure Related', fitScore: 90, difficulty: 'Easy-Medium', incomePotential: 'High', salaryIndia: '₹12–28 LPA', rankingScore: 85, breakdown: { experienceFit: 92, easeOfLanding: 90, incomePotential: 86, futureGrowth: 86, uniquenessAdvantage: 80 }, whyMatched: 'Managing web development, portal launches, and digital delivery.' },
  { id: 'construction-technology-consultant', title: 'Construction Technology Consultant', tier: 7, tierName: 'Tier 7: Project / Infrastructure Related', fitScore: 78, difficulty: 'Medium', incomePotential: 'High', rankingScore: 78, breakdown: { experienceFit: 78, easeOfLanding: 80, incomePotential: 86, futureGrowth: 82, uniquenessAdvantage: 78 }, whyMatched: 'Digital tools for project site tracking and infrastructure procurement.' },

  // ─── Tier 8: Content / Marketing Leadership ───────────────────────────
  { id: 'content-strategy-manager', title: 'Content Strategy Manager', tier: 8, tierName: 'Tier 8: Content / Marketing Leadership', fitScore: 85, difficulty: 'Easy-Medium', incomePotential: 'Medium-High', rankingScore: 81, breakdown: { experienceFit: 88, easeOfLanding: 90, incomePotential: 80, futureGrowth: 80, uniquenessAdvantage: 76 }, whyMatched: 'Editorial calendars, SEO content clusters, and brand messaging.' },
  { id: 'seo-lead', title: 'SEO Lead', tier: 8, tierName: 'Tier 8: Content / Marketing Leadership', fitScore: 88, difficulty: 'Easy-Medium', incomePotential: 'High', salaryIndia: '₹10–25 LPA', rankingScore: 83, breakdown: { experienceFit: 92, easeOfLanding: 90, incomePotential: 84, futureGrowth: 80, uniquenessAdvantage: 78 }, whyMatched: 'Leading technical SEO audits, backlink strategy, and organic growth.' },
  { id: 'brand-manager', title: 'Brand Manager', tier: 8, tierName: 'Tier 8: Content / Marketing Leadership', fitScore: 82, difficulty: 'Medium', incomePotential: 'High', rankingScore: 80, breakdown: { experienceFit: 84, easeOfLanding: 84, incomePotential: 86, futureGrowth: 78, uniquenessAdvantage: 76 }, whyMatched: 'Brand identity, visual positioning, and corporate communications.' },
  { id: 'marketing-operations-manager', title: 'Marketing Operations Manager', tier: 8, tierName: 'Tier 8: Content / Marketing Leadership', fitScore: 90, difficulty: 'Easy-Medium', incomePotential: 'High', salaryIndia: '₹12–30 LPA', rankingScore: 86, breakdown: { experienceFit: 92, easeOfLanding: 90, incomePotential: 88, futureGrowth: 88, uniquenessAdvantage: 82 }, whyMatched: 'Managing marketing technology stack, attribution, and lead flow analytics.' },
  { id: 'performance-marketing-lead', title: 'Performance Marketing Lead', tier: 8, tierName: 'Tier 8: Content / Marketing Leadership', fitScore: 88, difficulty: 'Easy-Medium', incomePotential: 'High', salaryIndia: '₹12–32 LPA', rankingScore: 85, breakdown: { experienceFit: 90, easeOfLanding: 88, incomePotential: 88, futureGrowth: 84, uniquenessAdvantage: 80 }, whyMatched: 'Managing large-scale paid media budgets and ROAS optimization.' },

  // ─── Tier 9: Global Remote Roles ───────────────────────────────────────
  { id: 'customer-success-manager-saas', title: 'Customer Success Manager (SaaS)', tier: 9, tierName: 'Tier 9: Global Remote Roles', fitScore: 90, difficulty: 'Easy-Medium', incomePotential: 'High', salaryGlobal: '$60k–110k', rankingScore: 86, breakdown: { experienceFit: 92, easeOfLanding: 92, incomePotential: 86, futureGrowth: 88, uniquenessAdvantage: 80 }, whyMatched: 'Onboarding enterprise SaaS users, driving product adoption, and preventing churn.' },
  { id: 'implementation-manager', title: 'Implementation Manager', tier: 9, tierName: 'Tier 9: Global Remote Roles', fitScore: 90, difficulty: 'Easy-Medium', incomePotential: 'High', salaryGlobal: '$65k–120k', rankingScore: 87, breakdown: { experienceFit: 92, easeOfLanding: 90, incomePotential: 88, futureGrowth: 88, uniquenessAdvantage: 82 }, whyMatched: 'Managing post-sale software rollout, user data migration, and training.' },
  { id: 'client-success-director', title: 'Client Success Director', tier: 9, tierName: 'Tier 9: Global Remote Roles', fitScore: 88, difficulty: 'Medium', incomePotential: 'Very High', salaryGlobal: '$90k–160k', rankingScore: 88, breakdown: { experienceFit: 90, easeOfLanding: 84, incomePotential: 95, futureGrowth: 90, uniquenessAdvantage: 84 }, whyMatched: 'Leading global account management and customer lifetime value growth.' },
  { id: 'solutions-consultant-global', title: 'Solutions Consultant', tier: 9, tierName: 'Tier 9: Global Remote Roles', fitScore: 92, difficulty: 'Medium', incomePotential: 'Very High', salaryGlobal: '$80k–150k', rankingScore: 90, breakdown: { experienceFit: 94, easeOfLanding: 88, incomePotential: 94, futureGrowth: 92, uniquenessAdvantage: 88 }, whyMatched: 'Remote consulting on software fit, API feasibility, and business architecture.' },
  { id: 'revenue-operations-manager', title: 'Revenue Operations Manager (RevOps)', tier: 9, tierName: 'Tier 9: Global Remote Roles', fitScore: 88, difficulty: 'Medium', incomePotential: 'Very High', salaryGlobal: '$80k–150k', rankingScore: 88, breakdown: { experienceFit: 90, easeOfLanding: 84, incomePotential: 94, futureGrowth: 94, uniquenessAdvantage: 84 }, whyMatched: 'Aligning marketing, sales, and customer success tech stacks and revenue data.' }
];

async function seed() {
  console.log('Seeding 50+ target profiles and ranking framework...');

  // Get active user profile
  const user = await prisma.user.findFirst({
    orderBy: { createdAt: 'asc' },
    include: { profile: true }
  });

  if (!user || !user.profile) {
    console.error('No active user profile found to seed target profiles.');
    return;
  }

  const suggestedRoleTitles = TARGET_ROLES.slice(0, 15).map(r => r.title);

  await prisma.userProfile.update({
    where: { id: user.profile.id },
    data: {
      suggestedRoles: suggestedRoleTitles,
      targetRoles: TARGET_ROLES as any,
    }
  });

  console.log(`Successfully seeded ${TARGET_ROLES.length} target roles into user profile for ${user.email}!`);
}

seed()
  .catch((e) => {
    console.error('Error seeding target profiles:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
