import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface CompanySeed {
  name: string;
  category: string;
  country: string;
  industry: string;
  website: string;
  careersUrl: string;
  rank?: number;
  employees?: string;
}

const FORTUNE_500_USA: CompanySeed[] = [
  { name: 'Apple', category: 'FORTUNE_500', country: 'USA', industry: 'Technology', website: 'https://apple.com', careersUrl: 'https://jobs.apple.com', rank: 1, employees: '160000+' },
  { name: 'Microsoft', category: 'FORTUNE_500', country: 'USA', industry: 'Technology', website: 'https://microsoft.com', careersUrl: 'https://careers.microsoft.com', rank: 2, employees: '220000+' },
  { name: 'Amazon', category: 'FORTUNE_500', country: 'USA', industry: 'Technology / E-commerce', website: 'https://amazon.com', careersUrl: 'https://amazon.jobs', rank: 3, employees: '1500000+' },
  { name: 'Alphabet (Google)', category: 'FORTUNE_500', country: 'USA', industry: 'Technology', website: 'https://google.com', careersUrl: 'https://careers.google.com', rank: 4, employees: '180000+' },
  { name: 'Meta', category: 'FORTUNE_500', country: 'USA', industry: 'Technology / Social Media', website: 'https://meta.com', careersUrl: 'https://metacareers.com', rank: 5, employees: '70000+' },
  { name: 'NVIDIA', category: 'FORTUNE_500', country: 'USA', industry: 'Semiconductors / AI', website: 'https://nvidia.com', careersUrl: 'https://nvidia.com/en-us/about-nvidia/careers', rank: 6, employees: '30000+' },
  { name: 'Tesla', category: 'FORTUNE_500', country: 'USA', industry: 'Automotive / Energy', website: 'https://tesla.com', careersUrl: 'https://tesla.com/careers', rank: 7, employees: '140000+' },
  { name: 'JPMorgan Chase', category: 'FORTUNE_500', country: 'USA', industry: 'Financial Services', website: 'https://jpmorganchase.com', careersUrl: 'https://careers.jpmorgan.com', rank: 8, employees: '290000+' },
  { name: 'Walmart', category: 'FORTUNE_500', country: 'USA', industry: 'Retail', website: 'https://walmart.com', careersUrl: 'https://careers.walmart.com', rank: 9, employees: '2100000+' },
  { name: 'UnitedHealth Group', category: 'FORTUNE_500', country: 'USA', industry: 'Healthcare', website: 'https://unitedhealthgroup.com', careersUrl: 'https://careers.unitedhealthgroup.com', rank: 10, employees: '400000+' },
  { name: 'Johnson & Johnson', category: 'FORTUNE_500', country: 'USA', industry: 'Healthcare / Pharma', website: 'https://jnj.com', careersUrl: 'https://careers.jnj.com', rank: 11, employees: '130000+' },
  { name: 'Visa', category: 'FORTUNE_500', country: 'USA', industry: 'Financial Services', website: 'https://visa.com', careersUrl: 'https://usa.visa.com/careers.html', rank: 12, employees: '26000+' },
  { name: 'Procter & Gamble', category: 'FORTUNE_500', country: 'USA', industry: 'Consumer Goods', website: 'https://pg.com', careersUrl: 'https://pgcareers.com', rank: 13, employees: '100000+' },
  { name: 'Mastercard', category: 'FORTUNE_500', country: 'USA', industry: 'Financial Services', website: 'https://mastercard.com', careersUrl: 'https://careers.mastercard.com', rank: 14, employees: '30000+' },
  { name: 'Home Depot', category: 'FORTUNE_500', country: 'USA', industry: 'Retail', website: 'https://homedepot.com', careersUrl: 'https://careers.homedepot.com', rank: 15, employees: '470000+' },
  { name: 'Coca-Cola', category: 'FORTUNE_500', country: 'USA', industry: 'Beverages', website: 'https://coca-colacompany.com', careersUrl: 'https://coca-colacompany.com/careers', rank: 16, employees: '80000+' },
  { name: 'PepsiCo', category: 'FORTUNE_500', country: 'USA', industry: 'Beverages / Food', website: 'https://pepsico.com', careersUrl: 'https://pepsico.com/our-stories/careers', rank: 17, employees: '310000+' },
  { name: 'Netflix', category: 'FORTUNE_500', country: 'USA', industry: 'Entertainment / Technology', website: 'https://netflix.com', careersUrl: 'https://jobs.netflix.com', rank: 18, employees: '13000+' },
  { name: 'Adobe', category: 'FORTUNE_500', country: 'USA', industry: 'Software', website: 'https://adobe.com', careersUrl: 'https://adobe.com/careers.html', rank: 19, employees: '30000+' },
  { name: 'Salesforce', category: 'FORTUNE_500', country: 'USA', industry: 'Cloud / CRM', website: 'https://salesforce.com', careersUrl: 'https://salesforce.com/company/careers', rank: 20, employees: '72000+' },
  { name: 'Intel', category: 'FORTUNE_500', country: 'USA', industry: 'Semiconductors', website: 'https://intel.com', careersUrl: 'https://intel.com/content/www/us/en/jobs/jobs-at-intel.html', rank: 21, employees: '120000+' },
  { name: 'Cisco', category: 'FORTUNE_500', country: 'USA', industry: 'Networking / Technology', website: 'https://cisco.com', careersUrl: 'https://jobs.cisco.com', rank: 22, employees: '85000+' },
  { name: 'IBM', category: 'FORTUNE_500', country: 'USA', industry: 'Technology / Consulting', website: 'https://ibm.com', careersUrl: 'https://ibm.com/careers', rank: 23, employees: '280000+' },
  { name: 'Oracle', category: 'FORTUNE_500', country: 'USA', industry: 'Enterprise Software', website: 'https://oracle.com', careersUrl: 'https://oracle.com/careers', rank: 24, employees: '160000+' },
  { name: 'AMD', category: 'FORTUNE_500', country: 'USA', industry: 'Semiconductors', website: 'https://amd.com', careersUrl: 'https://careers.amd.com', rank: 25, employees: '25000+' },
  { name: 'Goldman Sachs', category: 'FORTUNE_500', country: 'USA', industry: 'Financial Services', website: 'https://goldmansachs.com', careersUrl: 'https://goldmansachs.com/careers', rank: 26, employees: '45000+' },
  { name: 'Morgan Stanley', category: 'FORTUNE_500', country: 'USA', industry: 'Financial Services', website: 'https://morganstanley.com', careersUrl: 'https://morganstanley.com/people-opportunities/students-graduates-and-experienced', rank: 27, employees: '80000+' },
  { name: 'Bank of America', category: 'FORTUNE_500', country: 'USA', industry: 'Financial Services', website: 'https://bankofamerica.com', careersUrl: 'https://careers.bankofamerica.com', rank: 28, employees: '210000+' },
  { name: 'American Express', category: 'FORTUNE_500', country: 'USA', industry: 'Financial Services', website: 'https://americanexpress.com', careersUrl: 'https://aexp.eightfold.ai/careers', rank: 29, employees: '70000+' },
  { name: 'PayPal', category: 'FORTUNE_500', country: 'USA', industry: 'Fintech', website: 'https://paypal.com', careersUrl: 'https://careers.paypal.com', rank: 30, employees: '25000+' },
  { name: 'General Electric', category: 'FORTUNE_500', country: 'USA', industry: 'Conglomerate', website: 'https://ge.com', careersUrl: 'https://ge.com/careers', rank: 31, employees: '170000+' },
  { name: 'Boeing', category: 'FORTUNE_500', country: 'USA', industry: 'Aerospace', website: 'https://boeing.com', careersUrl: 'https://boeing.com/careers', rank: 32, employees: '170000+' },
  { name: 'Disney', category: 'FORTUNE_500', country: 'USA', industry: 'Entertainment', website: 'https://thewaltdisneycompany.com', careersUrl: 'https://jobs.disneycareers.com', rank: 33, employees: '220000+' },
  { name: 'Nike', category: 'FORTUNE_500', country: 'USA', industry: 'Apparel / Sportswear', website: 'https://nike.com', careersUrl: 'https://jobs.nike.com', rank: 34, employees: '80000+' },
  { name: "McDonald's", category: 'FORTUNE_500', country: 'USA', industry: 'Food Service', website: 'https://mcdonalds.com', careersUrl: 'https://careers.mcdonalds.com', rank: 35, employees: '150000+' },
  { name: 'Starbucks', category: 'FORTUNE_500', country: 'USA', industry: 'Food & Beverage', website: 'https://starbucks.com', careersUrl: 'https://starbucks.com/careers', rank: 36, employees: '380000+' },
  { name: 'Costco', category: 'FORTUNE_500', country: 'USA', industry: 'Retail', website: 'https://costco.com', careersUrl: 'https://costco.com/jobs.html', rank: 37, employees: '310000+' },
  { name: 'Pfizer', category: 'FORTUNE_500', country: 'USA', industry: 'Pharma', website: 'https://pfizer.com', careersUrl: 'https://pfizer.com/careers', rank: 38, employees: '80000+' },
  { name: 'Eli Lilly', category: 'FORTUNE_500', country: 'USA', industry: 'Pharma', website: 'https://lilly.com', careersUrl: 'https://careers.lilly.com', rank: 39, employees: '40000+' },
  { name: 'Accenture', category: 'FORTUNE_500', country: 'USA', industry: 'Consulting / IT Services', website: 'https://accenture.com', careersUrl: 'https://accenture.com/us-en/careers', rank: 40, employees: '730000+' },
  { name: 'Uber', category: 'FORTUNE_500', country: 'USA', industry: 'Technology / Ridesharing', website: 'https://uber.com', careersUrl: 'https://uber.com/us/en/careers', rank: 41, employees: '30000+' },
  { name: 'Airbnb', category: 'FORTUNE_500', country: 'USA', industry: 'Technology / Hospitality', website: 'https://airbnb.com', careersUrl: 'https://careers.airbnb.com', rank: 42, employees: '6000+' },
  { name: 'Qualcomm', category: 'FORTUNE_500', country: 'USA', industry: 'Semiconductors', website: 'https://qualcomm.com', careersUrl: 'https://qualcomm.com/company/careers', rank: 43, employees: '50000+' },
  { name: 'FedEx', category: 'FORTUNE_500', country: 'USA', industry: 'Logistics', website: 'https://fedex.com', careersUrl: 'https://careers.fedex.com', rank: 44, employees: '500000+' },
  { name: 'ServiceNow', category: 'FORTUNE_500', country: 'USA', industry: 'Cloud / SaaS', website: 'https://servicenow.com', careersUrl: 'https://servicenow.com/careers.html', rank: 45, employees: '22000+' },
  { name: 'Snowflake', category: 'FORTUNE_500', country: 'USA', industry: 'Cloud / Data', website: 'https://snowflake.com', careersUrl: 'https://careers.snowflake.com', rank: 46, employees: '7000+' },
  { name: 'Palantir', category: 'FORTUNE_500', country: 'USA', industry: 'Data Analytics / Defense', website: 'https://palantir.com', careersUrl: 'https://palantir.com/careers', rank: 47, employees: '3500+' },
  { name: 'Workday', category: 'FORTUNE_500', country: 'USA', industry: 'Enterprise SaaS', website: 'https://workday.com', careersUrl: 'https://workday.com/en-us/company/careers.html', rank: 48, employees: '18000+' },
  { name: 'Intuit', category: 'FORTUNE_500', country: 'USA', industry: 'Fintech / SaaS', website: 'https://intuit.com', careersUrl: 'https://intuit.com/careers', rank: 49, employees: '17000+' },
  { name: 'AT&T', category: 'FORTUNE_500', country: 'USA', industry: 'Telecommunications', website: 'https://att.com', careersUrl: 'https://att.jobs', rank: 50, employees: '150000+' },
];

const TOP_MNC: CompanySeed[] = [
  { name: 'Samsung', category: 'TOP_MNC', country: 'South Korea', industry: 'Technology / Electronics', website: 'https://samsung.com', careersUrl: 'https://samsung.com/global/careers', employees: '270000+' },
  { name: 'Toyota', category: 'TOP_MNC', country: 'Japan', industry: 'Automotive', website: 'https://toyota.com', careersUrl: 'https://toyota.com/careers', employees: '370000+' },
  { name: 'Sony', category: 'TOP_MNC', country: 'Japan', industry: 'Technology / Entertainment', website: 'https://sony.com', careersUrl: 'https://sony.com/en/SonyInfo/Careers', employees: '110000+' },
  { name: 'TSMC', category: 'TOP_MNC', country: 'Taiwan', industry: 'Semiconductors', website: 'https://tsmc.com', careersUrl: 'https://tsmc.com/english/careers', employees: '65000+' },
  { name: 'SAP', category: 'TOP_MNC', country: 'Germany', industry: 'Enterprise Software', website: 'https://sap.com', careersUrl: 'https://jobs.sap.com', employees: '105000+' },
  { name: 'Siemens', category: 'TOP_MNC', country: 'Germany', industry: 'Industrial Technology', website: 'https://siemens.com', careersUrl: 'https://siemens.com/careers', employees: '310000+' },
  { name: 'Volkswagen', category: 'TOP_MNC', country: 'Germany', industry: 'Automotive', website: 'https://volkswagen.com', careersUrl: 'https://volkswagen-group.com/en/careers', employees: '670000+' },
  { name: 'BMW', category: 'TOP_MNC', country: 'Germany', industry: 'Automotive', website: 'https://bmw.com', careersUrl: 'https://bmwgroup.jobs', employees: '150000+' },
  { name: 'Mercedes-Benz', category: 'TOP_MNC', country: 'Germany', industry: 'Automotive', website: 'https://mercedes-benz.com', careersUrl: 'https://group.mercedes-benz.com/careers', employees: '170000+' },
  { name: 'Nestlé', category: 'TOP_MNC', country: 'Switzerland', industry: 'Food & Beverage', website: 'https://nestle.com', careersUrl: 'https://nestle.com/jobs', employees: '270000+' },
  { name: 'Roche', category: 'TOP_MNC', country: 'Switzerland', industry: 'Pharma', website: 'https://roche.com', careersUrl: 'https://careers.roche.com', employees: '100000+' },
  { name: 'Novartis', category: 'TOP_MNC', country: 'Switzerland', industry: 'Pharma', website: 'https://novartis.com', careersUrl: 'https://novartis.com/careers', employees: '105000+' },
  { name: 'LVMH', category: 'TOP_MNC', country: 'France', industry: 'Luxury Goods', website: 'https://lvmh.com', careersUrl: 'https://lvmh.com/join-us', employees: '210000+' },
  { name: 'Shell', category: 'TOP_MNC', country: 'UK', industry: 'Energy', website: 'https://shell.com', careersUrl: 'https://shell.com/careers', employees: '90000+' },
  { name: 'Unilever', category: 'TOP_MNC', country: 'UK', industry: 'Consumer Goods', website: 'https://unilever.com', careersUrl: 'https://careers.unilever.com', employees: '130000+' },
  { name: 'HSBC', category: 'TOP_MNC', country: 'UK', industry: 'Financial Services', website: 'https://hsbc.com', careersUrl: 'https://hsbc.com/careers', employees: '220000+' },
  { name: 'AstraZeneca', category: 'TOP_MNC', country: 'UK', industry: 'Pharma', website: 'https://astrazeneca.com', careersUrl: 'https://careers.astrazeneca.com', employees: '90000+' },
  { name: 'Alibaba', category: 'TOP_MNC', country: 'China', industry: 'Technology / E-commerce', website: 'https://alibabagroup.com', careersUrl: 'https://talent.alibaba.com', employees: '220000+' },
  { name: 'Tencent', category: 'TOP_MNC', country: 'China', industry: 'Technology', website: 'https://tencent.com', careersUrl: 'https://careers.tencent.com', employees: '110000+' },
  { name: 'ByteDance', category: 'TOP_MNC', country: 'China', industry: 'Technology / Social Media', website: 'https://bytedance.com', careersUrl: 'https://jobs.bytedance.com', employees: '110000+' },
];

const TOP_INDIA: CompanySeed[] = [
  { name: 'Tata Consultancy Services (TCS)', category: 'TOP_COUNTRY', country: 'India', industry: 'IT Services', website: 'https://tcs.com', careersUrl: 'https://tcs.com/careers', rank: 1, employees: '600000+' },
  { name: 'Infosys', category: 'TOP_COUNTRY', country: 'India', industry: 'IT Services', website: 'https://infosys.com', careersUrl: 'https://infosys.com/careers', rank: 2, employees: '340000+' },
  { name: 'Wipro', category: 'TOP_COUNTRY', country: 'India', industry: 'IT Services', website: 'https://wipro.com', careersUrl: 'https://careers.wipro.com', rank: 3, employees: '250000+' },
  { name: 'HCL Technologies', category: 'TOP_COUNTRY', country: 'India', industry: 'IT Services', website: 'https://hcltech.com', careersUrl: 'https://hcltech.com/careers', rank: 4, employees: '220000+' },
  { name: 'Reliance Industries', category: 'TOP_COUNTRY', country: 'India', industry: 'Conglomerate', website: 'https://ril.com', careersUrl: 'https://careers.ril.com', rank: 5, employees: '340000+' },
  { name: 'HDFC Bank', category: 'TOP_COUNTRY', country: 'India', industry: 'Financial Services', website: 'https://hdfcbank.com', careersUrl: 'https://hdfcbank.com/personal/useful-links/careers', rank: 6, employees: '180000+' },
  { name: 'ICICI Bank', category: 'TOP_COUNTRY', country: 'India', industry: 'Financial Services', website: 'https://icicibank.com', careersUrl: 'https://careers.icicibank.com', rank: 7, employees: '130000+' },
  { name: 'Larsen & Toubro', category: 'TOP_COUNTRY', country: 'India', industry: 'Engineering / Construction', website: 'https://larsentoubro.com', careersUrl: 'https://careers.larsentoubro.com', rank: 8, employees: '350000+' },
  { name: 'Tech Mahindra', category: 'TOP_COUNTRY', country: 'India', industry: 'IT Services', website: 'https://techmahindra.com', careersUrl: 'https://careers.techmahindra.com', rank: 9, employees: '150000+' },
  { name: 'Mahindra Group', category: 'TOP_COUNTRY', country: 'India', industry: 'Automotive / Technology', website: 'https://mahindra.com', careersUrl: 'https://careers.mahindra.com', rank: 10, employees: '260000+' },
  { name: 'Tata Group', category: 'TOP_COUNTRY', country: 'India', industry: 'Conglomerate', website: 'https://tata.com', careersUrl: 'https://tata.com/careers', rank: 11, employees: '900000+' },
  { name: 'Bajaj Finance', category: 'TOP_COUNTRY', country: 'India', industry: 'Financial Services', website: 'https://bajajfinserv.in', careersUrl: 'https://bajajfinserv.in/careers', rank: 12, employees: '50000+' },
  { name: 'Asian Paints', category: 'TOP_COUNTRY', country: 'India', industry: 'Manufacturing', website: 'https://asianpaints.com', careersUrl: 'https://asianpaints.com/more/career-with-us.html', rank: 13, employees: '10000+' },
  { name: 'Sun Pharma', category: 'TOP_COUNTRY', country: 'India', industry: 'Pharma', website: 'https://sunpharma.com', careersUrl: 'https://sunpharma.com/careers', rank: 14, employees: '40000+' },
  { name: 'Hindustan Unilever', category: 'TOP_COUNTRY', country: 'India', industry: 'Consumer Goods', website: 'https://hul.co.in', careersUrl: 'https://careers.unilever.com', rank: 15, employees: '20000+' },
  { name: 'ITC Limited', category: 'TOP_COUNTRY', country: 'India', industry: 'Conglomerate / FMCG', website: 'https://itcportal.com', careersUrl: 'https://itcportal.com/careers/index.aspx', rank: 16, employees: '35000+' },
  { name: 'Maruti Suzuki', category: 'TOP_COUNTRY', country: 'India', industry: 'Automotive', website: 'https://marutisuzuki.com', careersUrl: 'https://marutisuzuki.com/corporate/careers', rank: 17, employees: '35000+' },
  { name: 'State Bank of India', category: 'TOP_COUNTRY', country: 'India', industry: 'Financial Services', website: 'https://sbi.co.in', careersUrl: 'https://sbi.co.in/web/careers', rank: 18, employees: '230000+' },
  { name: 'Razorpay', category: 'TOP_COUNTRY', country: 'India', industry: 'Fintech', website: 'https://razorpay.com', careersUrl: 'https://razorpay.com/jobs', rank: 19, employees: '3000+' },
  { name: 'Zerodha', category: 'TOP_COUNTRY', country: 'India', industry: 'Fintech / Brokerage', website: 'https://zerodha.com', careersUrl: 'https://zerodha.com/careers', rank: 20, employees: '1500+' },
];

const TOP_STARTUPS: CompanySeed[] = [
  { name: 'OpenAI', category: 'TOP_STARTUP', country: 'USA', industry: 'Artificial Intelligence', website: 'https://openai.com', careersUrl: 'https://openai.com/careers', employees: '3000+' },
  { name: 'Anthropic', category: 'TOP_STARTUP', country: 'USA', industry: 'Artificial Intelligence', website: 'https://anthropic.com', careersUrl: 'https://anthropic.com/careers', employees: '1500+' },
  { name: 'Stripe', category: 'TOP_STARTUP', country: 'USA', industry: 'Fintech', website: 'https://stripe.com', careersUrl: 'https://stripe.com/jobs', employees: '8000+' },
  { name: 'SpaceX', category: 'TOP_STARTUP', country: 'USA', industry: 'Aerospace', website: 'https://spacex.com', careersUrl: 'https://spacex.com/careers', employees: '13000+' },
  { name: 'Databricks', category: 'TOP_STARTUP', country: 'USA', industry: 'Data / AI', website: 'https://databricks.com', careersUrl: 'https://databricks.com/company/careers', employees: '7000+' },
  { name: 'Canva', category: 'TOP_STARTUP', country: 'Australia', industry: 'Design / SaaS', website: 'https://canva.com', careersUrl: 'https://canva.com/careers', employees: '4000+' },
  { name: 'Notion', category: 'TOP_STARTUP', country: 'USA', industry: 'Productivity / SaaS', website: 'https://notion.so', careersUrl: 'https://notion.so/careers', employees: '1000+' },
  { name: 'Vercel', category: 'TOP_STARTUP', country: 'USA', industry: 'Developer Tools', website: 'https://vercel.com', careersUrl: 'https://vercel.com/careers', employees: '500+' },
  { name: 'Supabase', category: 'TOP_STARTUP', country: 'USA', industry: 'Developer Tools', website: 'https://supabase.com', careersUrl: 'https://supabase.com/careers', employees: '200+' },
  { name: 'Linear', category: 'TOP_STARTUP', country: 'USA', industry: 'Developer Tools', website: 'https://linear.app', careersUrl: 'https://linear.app/careers', employees: '100+' },
  { name: 'Retool', category: 'TOP_STARTUP', country: 'USA', industry: 'Developer Tools', website: 'https://retool.com', careersUrl: 'https://retool.com/careers', employees: '500+' },
  { name: 'Airtable', category: 'TOP_STARTUP', country: 'USA', industry: 'SaaS / Productivity', website: 'https://airtable.com', careersUrl: 'https://airtable.com/careers', employees: '1000+' },
  { name: 'Miro', category: 'TOP_STARTUP', country: 'USA', industry: 'Collaboration / SaaS', website: 'https://miro.com', careersUrl: 'https://miro.com/careers', employees: '1800+' },
  { name: 'Zapier', category: 'TOP_STARTUP', country: 'USA', industry: 'Automation / SaaS', website: 'https://zapier.com', careersUrl: 'https://zapier.com/jobs', employees: '800+' },
  { name: 'Hugging Face', category: 'TOP_STARTUP', country: 'USA', industry: 'AI / ML', website: 'https://huggingface.co', careersUrl: 'https://huggingface.co/jobs', employees: '300+' },
  { name: 'Mistral AI', category: 'TOP_STARTUP', country: 'France', industry: 'Artificial Intelligence', website: 'https://mistral.ai', careersUrl: 'https://mistral.ai/careers', employees: '100+' },
  { name: 'Perplexity AI', category: 'TOP_STARTUP', country: 'USA', industry: 'AI / Search', website: 'https://perplexity.ai', careersUrl: 'https://perplexity.ai/careers', employees: '200+' },
  { name: 'Scale AI', category: 'TOP_STARTUP', country: 'USA', industry: 'AI / Data Labeling', website: 'https://scale.com', careersUrl: 'https://scale.com/careers', employees: '1000+' },
  { name: 'Anduril', category: 'TOP_STARTUP', country: 'USA', industry: 'Defense Tech', website: 'https://anduril.com', careersUrl: 'https://anduril.com/careers', employees: '3000+' },
  { name: 'Revolut', category: 'TOP_STARTUP', country: 'UK', industry: 'Fintech', website: 'https://revolut.com', careersUrl: 'https://revolut.com/careers', employees: '8000+' },
  { name: 'Wise', category: 'TOP_STARTUP', country: 'UK', industry: 'Fintech', website: 'https://wise.com', careersUrl: 'https://wise.com/jobs', employees: '5000+' },
  { name: 'Klarna', category: 'TOP_STARTUP', country: 'Sweden', industry: 'Fintech', website: 'https://klarna.com', careersUrl: 'https://klarna.com/careers', employees: '4000+' },
  { name: 'Checkout.com', category: 'TOP_STARTUP', country: 'UK', industry: 'Fintech / Payments', website: 'https://checkout.com', careersUrl: 'https://checkout.com/careers', employees: '1500+' },
  { name: 'Nubank', category: 'TOP_STARTUP', country: 'Brazil', industry: 'Fintech', website: 'https://nubank.com.br', careersUrl: 'https://nubank.com.br/en/careers', employees: '8000+' },
  { name: 'Meesho', category: 'TOP_STARTUP', country: 'India', industry: 'E-commerce', website: 'https://meesho.com', careersUrl: 'https://meesho.io/careers', employees: '2500+' },
  { name: 'CRED', category: 'TOP_STARTUP', country: 'India', industry: 'Fintech', website: 'https://cred.club', careersUrl: 'https://careers.cred.club', employees: '1000+' },
  { name: 'PhonePe', category: 'TOP_STARTUP', country: 'India', industry: 'Fintech / Payments', website: 'https://phonepe.com', careersUrl: 'https://phonepe.com/careers.html', employees: '6000+' },
  { name: 'Swiggy', category: 'TOP_STARTUP', country: 'India', industry: 'Food Delivery', website: 'https://swiggy.com', careersUrl: 'https://careers.swiggy.com', employees: '5000+' },
  { name: 'Postman', category: 'TOP_STARTUP', country: 'USA', industry: 'Developer Tools', website: 'https://postman.com', careersUrl: 'https://postman.com/company/careers', employees: '1000+' },
  { name: 'Figma', category: 'TOP_STARTUP', country: 'USA', industry: 'Design / SaaS', website: 'https://figma.com', careersUrl: 'https://figma.com/careers', employees: '1500+' },
];

const TOP_UK: CompanySeed[] = [
  { name: 'BP', category: 'TOP_COUNTRY', country: 'UK', industry: 'Energy', website: 'https://bp.com', careersUrl: 'https://bp.com/en/global/corporate/careers.html', rank: 1, employees: '65000+' },
  { name: 'GSK', category: 'TOP_COUNTRY', country: 'UK', industry: 'Pharma', website: 'https://gsk.com', careersUrl: 'https://gsk.com/en-gb/careers', rank: 2, employees: '70000+' },
  { name: 'Barclays', category: 'TOP_COUNTRY', country: 'UK', industry: 'Financial Services', website: 'https://barclays.co.uk', careersUrl: 'https://search.jobs.barclays', rank: 3, employees: '85000+' },
  { name: 'Rolls-Royce', category: 'TOP_COUNTRY', country: 'UK', industry: 'Aerospace / Engineering', website: 'https://rolls-royce.com', careersUrl: 'https://careers.rolls-royce.com', rank: 4, employees: '42000+' },
  { name: 'BAE Systems', category: 'TOP_COUNTRY', country: 'UK', industry: 'Defense', website: 'https://baesystems.com', careersUrl: 'https://baesystems.com/careers', rank: 5, employees: '90000+' },
  { name: 'Vodafone', category: 'TOP_COUNTRY', country: 'UK', industry: 'Telecommunications', website: 'https://vodafone.com', careersUrl: 'https://careers.vodafone.com', rank: 6, employees: '100000+' },
  { name: 'ARM', category: 'TOP_COUNTRY', country: 'UK', industry: 'Semiconductors', website: 'https://arm.com', careersUrl: 'https://arm.com/careers', rank: 7, employees: '7000+' },
  { name: 'Deliveroo', category: 'TOP_COUNTRY', country: 'UK', industry: 'Food Delivery', website: 'https://deliveroo.co.uk', careersUrl: 'https://careers.deliveroo.co.uk', rank: 8, employees: '3000+' },
  { name: 'Monzo', category: 'TOP_COUNTRY', country: 'UK', industry: 'Fintech', website: 'https://monzo.com', careersUrl: 'https://monzo.com/careers', rank: 9, employees: '3000+' },
  { name: 'Darktrace', category: 'TOP_COUNTRY', country: 'UK', industry: 'Cybersecurity', website: 'https://darktrace.com', careersUrl: 'https://darktrace.com/careers', rank: 10, employees: '2000+' },
];

const TOP_GERMANY: CompanySeed[] = [
  { name: 'Bosch', category: 'TOP_COUNTRY', country: 'Germany', industry: 'Engineering / Technology', website: 'https://bosch.com', careersUrl: 'https://bosch.com/careers', rank: 1, employees: '420000+' },
  { name: 'Bayer', category: 'TOP_COUNTRY', country: 'Germany', industry: 'Pharma / Agriculture', website: 'https://bayer.com', careersUrl: 'https://career.bayer.com', rank: 2, employees: '100000+' },
  { name: 'Deutsche Bank', category: 'TOP_COUNTRY', country: 'Germany', industry: 'Financial Services', website: 'https://db.com', careersUrl: 'https://careers.db.com', rank: 3, employees: '85000+' },
  { name: 'Allianz', category: 'TOP_COUNTRY', country: 'Germany', industry: 'Insurance', website: 'https://allianz.com', careersUrl: 'https://careers.allianz.com', rank: 4, employees: '160000+' },
  { name: 'adidas', category: 'TOP_COUNTRY', country: 'Germany', industry: 'Sportswear', website: 'https://adidas.com', careersUrl: 'https://careers.adidas-group.com', rank: 5, employees: '60000+' },
  { name: 'BASF', category: 'TOP_COUNTRY', country: 'Germany', industry: 'Chemicals', website: 'https://basf.com', careersUrl: 'https://basf.com/global/en/careers.html', rank: 6, employees: '110000+' },
  { name: 'Infineon', category: 'TOP_COUNTRY', country: 'Germany', industry: 'Semiconductors', website: 'https://infineon.com', careersUrl: 'https://infineon.com/cms/en/careers', rank: 7, employees: '55000+' },
  { name: 'Zalando', category: 'TOP_COUNTRY', country: 'Germany', industry: 'E-commerce / Fashion', website: 'https://zalando.com', careersUrl: 'https://jobs.zalando.com', rank: 8, employees: '15000+' },
  { name: 'Celonis', category: 'TOP_COUNTRY', country: 'Germany', industry: 'Process Mining / SaaS', website: 'https://celonis.com', careersUrl: 'https://celonis.com/careers', rank: 9, employees: '3000+' },
  { name: 'DHL / Deutsche Post', category: 'TOP_COUNTRY', country: 'Germany', industry: 'Logistics', website: 'https://dhl.com', careersUrl: 'https://careers.dhl.com', rank: 10, employees: '590000+' },
];

const TOP_CANADA: CompanySeed[] = [
  { name: 'Shopify', category: 'TOP_COUNTRY', country: 'Canada', industry: 'E-commerce / SaaS', website: 'https://shopify.com', careersUrl: 'https://shopify.com/careers', rank: 1, employees: '10000+' },
  { name: 'Royal Bank of Canada', category: 'TOP_COUNTRY', country: 'Canada', industry: 'Financial Services', website: 'https://rbc.com', careersUrl: 'https://jobs.rbc.com', rank: 2, employees: '90000+' },
  { name: 'Thomson Reuters', category: 'TOP_COUNTRY', country: 'Canada', industry: 'Information Services', website: 'https://thomsonreuters.com', careersUrl: 'https://careers.thomsonreuters.com', rank: 3, employees: '26000+' },
  { name: 'Lululemon', category: 'TOP_COUNTRY', country: 'Canada', industry: 'Apparel', website: 'https://lululemon.com', careersUrl: 'https://corporate.lululemon.com/careers', rank: 4, employees: '38000+' },
  { name: 'Constellation Software', category: 'TOP_COUNTRY', country: 'Canada', industry: 'Software', website: 'https://csisoftware.com', careersUrl: 'https://csisoftware.com/careers', rank: 5, employees: '40000+' },
];

const TOP_UAE: CompanySeed[] = [
  { name: 'Emirates Group', category: 'TOP_COUNTRY', country: 'UAE', industry: 'Aviation', website: 'https://emirates.com', careersUrl: 'https://emiratesgroupcareers.com', rank: 1, employees: '100000+' },
  { name: 'Etisalat (e&)', category: 'TOP_COUNTRY', country: 'UAE', industry: 'Telecommunications', website: 'https://eand.com', careersUrl: 'https://eand.com/en/careers.jsp', rank: 2, employees: '40000+' },
  { name: 'DP World', category: 'TOP_COUNTRY', country: 'UAE', industry: 'Logistics / Ports', website: 'https://dpworld.com', careersUrl: 'https://careers.dpworld.com', rank: 3, employees: '50000+' },
  { name: 'Careem', category: 'TOP_COUNTRY', country: 'UAE', industry: 'Technology / Ridesharing', website: 'https://careem.com', careersUrl: 'https://careem.com/en-ae/careers', rank: 4, employees: '4000+' },
  { name: 'Noon', category: 'TOP_COUNTRY', country: 'UAE', industry: 'E-commerce', website: 'https://noon.com', careersUrl: 'https://noon.com/careers', rank: 5, employees: '5000+' },
];

const TOP_JAPAN: CompanySeed[] = [
  { name: 'Honda', category: 'TOP_COUNTRY', country: 'Japan', industry: 'Automotive', website: 'https://honda.com', careersUrl: 'https://honda.com/careers', rank: 1, employees: '200000+' },
  { name: 'Nintendo', category: 'TOP_COUNTRY', country: 'Japan', industry: 'Gaming', website: 'https://nintendo.com', careersUrl: 'https://careers.nintendo.com', rank: 2, employees: '7000+' },
  { name: 'SoftBank', category: 'TOP_COUNTRY', country: 'Japan', industry: 'Technology / Investment', website: 'https://softbank.jp', careersUrl: 'https://recruit.softbank.jp/en', rank: 3, employees: '50000+' },
  { name: 'Hitachi', category: 'TOP_COUNTRY', country: 'Japan', industry: 'Technology / Engineering', website: 'https://hitachi.com', careersUrl: 'https://hitachi.com/recruit', rank: 4, employees: '320000+' },
  { name: 'Panasonic', category: 'TOP_COUNTRY', country: 'Japan', industry: 'Electronics', website: 'https://panasonic.com', careersUrl: 'https://holdings.panasonic/global/corporate/careers.html', rank: 5, employees: '240000+' },
];

const TOP_SINGAPORE: CompanySeed[] = [
  { name: 'DBS Bank', category: 'TOP_COUNTRY', country: 'Singapore', industry: 'Financial Services', website: 'https://dbs.com', careersUrl: 'https://dbs.com/careers', rank: 1, employees: '33000+' },
  { name: 'Grab', category: 'TOP_COUNTRY', country: 'Singapore', industry: 'Technology / Super-App', website: 'https://grab.com', careersUrl: 'https://grab.careers', rank: 2, employees: '10000+' },
  { name: 'Sea Group (Shopee)', category: 'TOP_COUNTRY', country: 'Singapore', industry: 'E-commerce / Gaming', website: 'https://sea.com', careersUrl: 'https://careers.seagroup.com', rank: 3, employees: '60000+' },
  { name: 'Singapore Airlines', category: 'TOP_COUNTRY', country: 'Singapore', industry: 'Aviation', website: 'https://singaporeair.com', careersUrl: 'https://singaporeair.com/en_UK/careers', rank: 4, employees: '25000+' },
];

const TOP_AUSTRALIA: CompanySeed[] = [
  { name: 'Atlassian', category: 'TOP_COUNTRY', country: 'Australia', industry: 'Developer Tools / SaaS', website: 'https://atlassian.com', careersUrl: 'https://atlassian.com/company/careers', rank: 1, employees: '11000+' },
  { name: 'BHP', category: 'TOP_COUNTRY', country: 'Australia', industry: 'Mining', website: 'https://bhp.com', careersUrl: 'https://bhp.com/our-approach/work-with-us', rank: 2, employees: '80000+' },
  { name: 'Commonwealth Bank', category: 'TOP_COUNTRY', country: 'Australia', industry: 'Financial Services', website: 'https://commbank.com.au', careersUrl: 'https://commbank.com.au/about-us/careers.html', rank: 3, employees: '50000+' },
  { name: 'Telstra', category: 'TOP_COUNTRY', country: 'Australia', industry: 'Telecommunications', website: 'https://telstra.com.au', careersUrl: 'https://careers.telstra.com', rank: 4, employees: '28000+' },
];

async function main() {
  console.log('Seeding company database...');

  const allCompanies = [
    ...FORTUNE_500_USA,
    ...TOP_MNC,
    ...TOP_INDIA,
    ...TOP_STARTUPS,
    ...TOP_UK,
    ...TOP_GERMANY,
    ...TOP_CANADA,
    ...TOP_UAE,
    ...TOP_JAPAN,
    ...TOP_SINGAPORE,
    ...TOP_AUSTRALIA,
  ];

  let created = 0;
  let skipped = 0;

  for (const c of allCompanies) {
    try {
      await prisma.company.upsert({
        where: { name_category: { name: c.name, category: c.category } },
        create: {
          name: c.name,
          category: c.category,
          country: c.country,
          industry: c.industry,
          website: c.website,
          careersUrl: c.careersUrl,
          rank: c.rank ?? null,
          employees: c.employees,
        },
        update: {
          country: c.country,
          industry: c.industry,
          website: c.website,
          careersUrl: c.careersUrl,
          rank: c.rank ?? null,
          employees: c.employees,
        },
      });
      created++;
    } catch (e: any) {
      console.warn(`Skipped ${c.name}: ${e.message}`);
      skipped++;
    }
  }

  console.log(`Done! ${created} companies seeded, ${skipped} skipped.`);

  const cats = await prisma.company.groupBy({
    by: ['category'],
    _count: { id: true },
  });
  console.log('\nCompany database breakdown:');
  for (const cat of cats) {
    console.log(`  ${cat.category}: ${cat._count.id}`);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
