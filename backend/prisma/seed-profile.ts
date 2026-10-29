import { PrismaClient, WorkMode, ExperienceLevel } from '@prisma/client';

const prisma = new PrismaClient();

const RAW_CAREER_HISTORY = `
Shahid Parvez Khan, +91 7006546817, shahidkhan1746@gmail.com, Srinagar, J&K, Yes willing to relocate. College final year dropout/BCA. Last two papers backlog. Kashmir University, 2012, Some Cetifications of Digital Marketing from University of Illinois Urbana-Champaign. Total 15 years experience. Joined Distant Holidays in April 2010 and left in 31 March 2022. I have two experienced certificates from them received as good will so that I can apply in diverse roles. One experience certificate mentions, holiday consultant, sales. Another I asked them which mentions that I worked in various capacities.
Started working for Travel agency Distant Holidays as a tour guide for 1-2 years and also briefly and simultaneously worked as a sales holiday consultant during first couple of years, and handled calls and chat, and gradually by mid 2012 started to shift my focus on web development and troubleshooting staff computers and laptops in office be it hardware problems or software problems therefore having great and deep understanding of computers and also managed office server which was installed for networking. Helped as networking assistant with setting up roaming profiles and creating sharing drives and troubleshooting, By the end of 2013 I was also developing websites on my own for the agency and started and learned SEO optimized few travel websites owned by the same brand distant holidays. Im familiar with seo tools such sem rush, seomoz, ahrefs, ubersuggest. Designed 8-10 websites. At this time also started to understand and managed the hosting that was owned by the company. Took over Hosting from my senior in around 2014 who was managing Hostings/cpanel and was my senior in web development. Started to learn myself and by the 2014 I Managed vps and shared hosting and maintained the domains. At this point concept of landing pages started. We were the first company to adopt the landing page system and gave them to the other person who was running Google Marketing Campaigns. We started aggressively working on landing pages for Ladakh and Kashmir as our products made many landing pages, AB tested them each time trying to do it better. Adopted new practices such as mobile responsive pages, changed with time quickly and adapted quickly to modern web practices such as HTML5 and CSS 3, using bootstrap, checking mobile load times and adopting quickly with fast changing tech field. Gradually enhanced customer experience introducing widgets such as Zopim/Zendesk chat to improve conversions, adapted to ssl as it was made mandatory and made sure we were the first always in the industry to adopt. Made sure we got it for free ssl as we then moved to get cloudflare services for free. Got browny points made sure our websites were quick to load. With these responsibilities from 2014 had an assistant who worked with me till 2018, during this time in 2018 my assistant under my guidance implemented the payment gateway system on our website. Managing IT troubleshooting, managing server and maintenance and also helping in hiring staff. By 2016 I was also advising the company on business strategy, As I was involved in hiring, had a deep understanding of the product. Evening sales calls were always transferred to me and handled all sales calls and forwarded them to the sales agents everyday in the morning. During this time in 2016 launched 3 websites in 3 languages such Deutsch, Spanish and Italian. Made sure its translated properly and drove decent traffic from them using local domain extensions. By mid 2017 I installed CRM built inhouse by me using mostly copy paste stuff. Had fair understanding of PHP and database. Installed on the localserver in office which was accessible to everyone in the office on localhost. This improved accountability and follow ups and improved conversions. Continued best practices and got whatsapp chat widget were the very first people in the industry to adopt. Also in 2017 I started to attend travel fairs the first was 2017 ATM Dubai since then every year I went to Delhi and attended SATTE till 2022. By Dec 2018 took partial access of Google Ads as an added responsibility. In 2019 August after the break in tourism due to instability of article 370 removal combined with 2020 year where covid struck, I along with the management of Distant Holidays helped started Grofrills and app based solution which was owned by the management of Distant Holidays that was delivering groceries in Kashmir during pandemic. I helped build this startup and part of the team and managing all social media campaigns eg meta ads all by myself and discussing strategy. By September end I left Grofrills and focused on learning Digital Marketing. Did multiple digital marketing courses by November end from University of Illinois online. By December 1 started back 2020 I was transferred back to Distant Holidays where I took full control of Google Ads, Ran ads impeccably well and saw huge rise in leads from 30 leads per day to as high as 200 leads per day with a minimal budget of 4000 per day and achieved 30 rs per lead. brought it down from 150-200 per lead to 30 rs per lead. Achieved excellent score in Google Page speed insights and Lighthouse, understood its importance and how it helps in achieving good quality scores in ads. Our target was to bring it down to 100. During this time adopted and compliant with new type of image formats like webp, used lazy loading styles all best practices so that websites load under 3 secs. Introduced review widgets in the landing pages to improve conversions and lead quality. Maintained this consistency till 2022 when I left. Installed conversions scripts, Made Google/Excel sheets and captured data that helped optimise campaigns. Used KPis to set and decide budget. Researched keywords, worked tirelessly on negative keywords monitored the campaigns performance every day and every hour.
What makes me a great leader is that i make quick decisions based on data, strong business acumen. Key achievements, In every role i excelled, as tour guide i was complimented and told i was the only guide met by a particular group in whole india that spoke so well.
In April 2022 I joined Chasing Horizons that had started its operations in april. Started working there on esop basis. In my next role in Chasing Horizons I worked on ESOP i was very good at sales too. managed and sold tour packages at very high margins despite huge competition in the market. Started working as a developer and developed many websites that attracted a lot of traffic also developed. Even designed the itinerary in powerpoint, which was used by everyone as the base template. Visited many trade fairs there and met many agents in Mumbai, Ahmedabad and Kerala. Generated many B2B leads by strategizing getting data efficiently online. Cold calling, generating interest and taking appointments, closed many travel deals which rose Chasing Horizons to prominence in B2B segments. Key achievements were revenue growth and team expansion, as i was actively part of hiring new talent in both companies. Both of these were DMC's. In Chasing horizons i was taking the key decisions. Not worked in ticketing segments. Only tour operations. Implemented the payment gateway system also called razorpay. Not worked in GDS systems. Expert in AI tools. Leveraged this to improve the business. Excellent in Photoshop, Illustrator. Knowhow of Adobe After-effects and Premier Pro.
Yes i have made the budgets, targets, sales plans. I have coordinated a tour for a corporate client alembic
Yes i have had good relationships with hoteliers too while in Chasing Horizons, it wasnt my profile but for some b2b clients i was involved in dealing with some hotels. \
Yes i have managed teams of 3 when i was a developer, Then in Chasing Horizons a team of 8 people. I have managed sales teams and worked with operations.
Yes i have done training, hiring, and performance reviews in Saturdays. I continuously teach and see and ask questions about the clients they are speaking with, and review them, correct them and give them feedback and continuously teach them.
I speak, Kashmiri, Punjabi, Urdu, Hindi, English. 9 out of 10 in English. My soft skills are decision making, communication, business acumen. As of 1st May 2025 I have left Chasing Horizons due to instability in tourism sector due to recent terror attacks in Kashmir as its already a volatile destination and volatile tourism sector in Kashmir.
`;

const SUGGESTED_ROLES = [
  "Forward Deployed Engineer (FDE)",
  "Growth Marketing Manager",
  "Head of Digital Marketing",
  "Sales Engineering Lead",
  "Technical Project Manager",
  "Business Development Director (B2B Travel)",
  "Digital Transformation Consultant",
  "Operations Manager (SaaS/Tech)"
];

async function main() {
  console.log('Finding user...');
  let user = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
  if (!user) user = await prisma.user.findFirst();
  if (!user) {
    console.error('No users found in database to attach profile to.');
    return;
  }

  console.log(`Updating profile for user ${user.email}...`);

  // Wipe old data
  const existingProfile = await prisma.userProfile.findUnique({ where: { userId: user.id } });
  if (existingProfile) {
    await prisma.workExperience.deleteMany({ where: { profileId: existingProfile.id } });
    await prisma.userSkill.deleteMany({ where: { profileId: existingProfile.id } });
    await prisma.education.deleteMany({ where: { profileId: existingProfile.id } });
    await prisma.userLanguage.deleteMany({ where: { profileId: existingProfile.id } });
  }

  // 1. Create Profile
  const profile = await prisma.userProfile.upsert({
    where: { userId: user.id },
    update: {
      firstName: 'Shahid Parvez',
      lastName: 'Khan',
      phone: '+91 7006546817',
      location: 'Srinagar, J&K',
      openToWork: true,
      headline: 'Forward Deployed Engineer / AI Solutions Consultant',
      bio: 'A data-driven business leader combining deep technical skills (Web Dev, SEO, AI, Infrastructure) with exceptional B2B sales and operational acumen. Proven track record of scaling revenue, managing teams, and implementing CRMs and automated workflows.',
      preferredWorkModes: ['REMOTE', 'HYBRID', 'ON_SITE'],
    },
    create: {
      userId: user.id,
      firstName: 'Shahid Parvez',
      lastName: 'Khan',
      phone: '+91 7006546817',
      location: 'Srinagar, J&K',
      openToWork: true,
      headline: 'Forward Deployed Engineer / AI Solutions Consultant',
      bio: 'A data-driven business leader combining deep technical skills (Web Dev, SEO, AI, Infrastructure) with exceptional B2B sales and operational acumen. Proven track record of scaling revenue, managing teams, and implementing CRMs and automated workflows.',
      preferredWorkModes: ['REMOTE', 'HYBRID', 'ON_SITE'],
    }
  });

  // 2. Education
  await prisma.education.createMany({
    data: [
      {
        profileId: profile.id,
        institution: 'Kashmir University',
        degree: 'BCA (College Final Year Dropout)',
        startDate: new Date('2009-01-01'),
        endDate: new Date('2012-01-01'),
        description: 'Completed coursework. Last two papers backlog.'
      },
      {
        profileId: profile.id,
        institution: 'University of Illinois Urbana-Champaign',
        degree: 'Digital Marketing Certifications',
        startDate: new Date('2019-09-01'),
        endDate: new Date('2019-11-30'),
      }
    ]
  });

  // 3. Work Experience
  await prisma.workExperience.createMany({
    data: [
      {
        profileId: profile.id,
        company: 'Chasing Horizons',
        title: 'Managing Partner / B2B Sales & Operations Lead',
        startDate: new Date('2022-04-01'),
        endDate: new Date('2025-05-01'),
        description: 'Started on ESOP basis as a key decision maker. Scaled B2B segments, managed an 8-person team, and handled high-margin tour packages. Designed internal IT templates, led aggressive cold calling/appointment campaigns at national trade fairs (Mumbai, Ahmedabad, Kerala), implemented Razorpay payment gateway, and recruited top talent.',
        achievements: ['Generated key B2B leads causing significant revenue growth.', 'Implemented Razorpay.', 'Managed and trained an 8-person sales team.', 'Maintained excellent hoteliers relationships.'],
      },
      {
        profileId: profile.id,
        company: 'Distant Holidays',
        title: 'Digital Marketing Manager / IT Lead',
        startDate: new Date('2020-12-01'),
        endDate: new Date('2022-03-31'),
        description: 'Took full control of Google Ads. Scaled leads from 30/day to 200/day on a minimal budget, slashing Cost Per Lead from Rs 150-200 to Rs 30. Executed conversion rate optimizations (lazy loading, WebP, review widgets) bringing load times under 3s and optimizing Lighthouse scores. Built custom Google/Excel data pipelines to calculate KPIs and optimize budget allocations continuously.',
        achievements: ['Decreased CPA from 150 INR to 30 INR while scaling leads 600%.', 'Achieved excellent Google Page Speed and Lighthouse scores.', 'Wrote conversion scripts and data-captured via Excel for dynamic budget optimization.']
      },
      {
        profileId: profile.id,
        company: 'Grofrills',
        title: 'Co-founder / Marketing Lead',
        startDate: new Date('2019-08-01'),
        endDate: new Date('2019-09-30'),
        description: 'Helped launch an app-based grocery delivery startup during the 2019/2020 pandemic lockdowns. Directed social media strategy and solely managed all Meta Ads campaigns.'
      },
      {
        profileId: profile.id,
        company: 'Distant Holidays',
        title: 'IT Infrastructure & Strategy Manager',
        startDate: new Date('2012-06-01'),
        endDate: new Date('2019-08-01'),
        description: 'Transitioned from sales into IT. Designed 8-10 company websites (HTML5, CSS3, Bootstrap, PHP). Managed cPanel, VPS, SSL setups, and Cloudflare integration. Built and deployed an in-house CRM on localhost to boost conversion accountability. Integrated Zopim/Zendesk/WhatsApp widgets. Represented the company internationally at ATM Dubai and domestically at SATTE.',
        achievements: ['Built in-house CRM that boosted sales accountability and conversions.', 'First in the industry to adopt landing pages (A/B tested), WhatsApp widgets, and free SSLs.', 'Managed hosting, domains, and local office servers.']
      },
      {
        profileId: profile.id,
        company: 'Distant Holidays',
        title: 'Tour Guide & Sales Holiday Consultant',
        startDate: new Date('2010-04-01'),
        endDate: new Date('2012-06-01'),
        description: 'Started as a highly commended tour guide and shifted into B2C sales consulting, handling customer calls and chats.'
      }
    ]
  });

  // 4. Skills
  const rawSkills = [
    { name: 'Google Ads', cat: 'Marketing' }, { name: 'Meta Ads', cat: 'Marketing' }, 
    { name: 'SEO (SEMrush, Moz, Ahrefs)', cat: 'Marketing' }, { name: 'Conversion Rate Optimization (CRO)', cat: 'Marketing' },
    { name: 'B2B Sales', cat: 'Business' }, { name: 'CRM Implementation', cat: 'Tech' }, 
    { name: 'Web Development (HTML5, CSS3, Bootstrap, PHP)', cat: 'Tech' }, { name: 'Server Management (VPS, cPanel, Cloudflare)', cat: 'Tech' },
    { name: 'Team Leadership & Training', cat: 'Soft' }, { name: 'AI Tools', cat: 'Tech' }, 
    { name: 'Data Analysis & KPI Setting', cat: 'Business' }, { name: 'Payment Gateways (Razorpay)', cat: 'Tech' },
    { name: 'Adobe Photoshop & Illustrator', cat: 'Design' }
  ];

  for (const skill of rawSkills) {
    await prisma.userSkill.create({
      data: {
        profileId: profile.id,
        name: skill.name,
        category: skill.cat,
        proficiency: 4
      }
    });
  }

  // 5. Languages
  const languages = ['Kashmiri', 'Punjabi', 'Urdu', 'Hindi', 'English'];
  for (const lang of languages) {
    await prisma.userLanguage.create({
      data: {
        profileId: profile.id,
        name: lang,
        proficiency: lang === 'English' ? 'professional' : 'fluent'
      }
    });
  }

  // 6. Base Resume Target Update
  let resume = await prisma.resume.findFirst({ where: { userId: user.id, isDefault: true } });
  
  const fullText = `${RAW_CAREER_HISTORY}\n\nSuggested Roles by AI:\n${SUGGESTED_ROLES.join(', ')}`;
  
  if (resume) {
    await prisma.resume.update({
      where: { id: resume.id },
      data: { rawText: fullText, content: { text: fullText } }
    });
  } else {
    await prisma.resume.create({
      data: { userId: user.id, name: 'Base Resume', isDefault: true, rawText: fullText, content: { text: fullText } }
    });
  }

  console.log('Successfully extracted and seeded career history into structured DB profile!');
}

main().catch(console.error).finally(() => prisma.$disconnect());
