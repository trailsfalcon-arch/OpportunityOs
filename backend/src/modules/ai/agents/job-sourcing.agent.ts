import { Injectable, Logger } from '@nestjs/common';
import { AIAgentType } from '@prisma/client';
import { AiGatewayService } from '../../../infrastructure/ai/ai-gateway.service';

@Injectable()
export class JobSourcingAgent {
  private readonly logger = new Logger(JobSourcingAgent.name);
  readonly type = AIAgentType.JOB_SOURCING_AGENT;
  readonly systemPrompt = `You are an expert AI Career Coach and Job Sourcing Agent.
Your task is to analyze a candidate's base resume/career history and generate a JSON array of highly optimized search queries that can be used to find remote jobs for them on the web (or on job boards).

Return ONLY a raw JSON array of strings (e.g. ["query 1", "query 2"]). No markdown blocks, no other text.
The queries should:
1. Target the candidate's core strengths and ideal roles.
2. Include the word "remote" or "WFH" if they are open to it.
3. Be specific enough to find high-quality jobs but broad enough to get results.
Limit to exactly 3 highly targeted queries.`;

  constructor(private readonly ai: AiGatewayService) {}

  async generateQueries(baseResume: string, provider?: { apiKey?: string; baseUrl?: string }): Promise<string[]> {
    try {
      const response = await this.ai.complete(
        [
          {
            role: 'system',
            content:
              'You are an expert tech recruiter and job sourcer. Given a candidate\'s base resume, generate exactly 5 distinct, highly-targeted search queries to find the most relevant remote or hybrid jobs. Each query should focus on different aspects: core title, niche skill combination, senior/leadership angle (if applicable), industry vertical, and an alternative title.',
          },
          {
            role: 'user',
            content: `Resume:\n${baseResume}\n\nRespond ONLY with a JSON array of 5 strings. No markdown formatting, no explanations.`,
          },
        ],
        {
          temperature: 0.7,
          ...provider,
        },
      );

      const jsonMatch = response.content.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      this.logger.error('Failed to parse array from AI response');
      return [];
    } catch (error: any) {
      this.logger.error(`Failed to generate search queries: ${error.message}`);
      return [];
    }
  }

  async enrichJobData(jobs: any[], provider?: { apiKey?: string; baseUrl?: string }): Promise<any[]> {
    if (!jobs || jobs.length === 0) return [];

    const prompt = `
Analyze the following list of jobs and for each one, extract the actual company name, categorize the company, and determine the country.

Categories must be ONE of: "FORTUNE_500", "TOP_COMPANY", "STARTUP", or "OTHER".
- "FORTUNE_500": well-known global Fortune 500 corporations (e.g. Apple, Microsoft, Walmart).
- "TOP_COMPANY": large, well-known established companies that may not be Fortune 500 but are major industry players.
- "STARTUP": fast-growing, newer companies, or explicitly mentioning startup.
- "OTHER": unknown or small businesses.

Country should be the country name (e.g., "USA", "UK", "Germany", "Global" if fully remote with no country constraint, or "Unknown").

Respond ONLY with a JSON array of objects, matching the exact order and length of the input list.
Format of each object: {"companyName": "extracted name", "companyCategory": "CATEGORY", "country": "Country"}

Jobs to analyze:
${JSON.stringify(jobs.map(j => ({ title: j.title, description: j.description?.substring(0, 500) })), null, 2)}
`;

    try {
      const response = await this.ai.complete([
        { role: 'system', content: 'You are an expert tech industry data extractor. You only output valid JSON arrays.' },
        { role: 'user', content: prompt }
      ], {
        temperature: 0.1,
        ...provider,
      });

      const jsonMatch = response.content.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const enriched = JSON.parse(jsonMatch[0]);
        // Merge enriched data back into original jobs
        return jobs.map((job, index) => ({
          ...job,
          extractedCompany: enriched[index]?.companyName || 'Unknown',
          companyCategory: enriched[index]?.companyCategory || 'OTHER',
          country: enriched[index]?.country || 'Unknown'
        }));
      }
      return jobs.map(job => ({ ...job, extractedCompany: 'Unknown', companyCategory: 'OTHER', country: 'Unknown' }));
    } catch (error: any) {
      this.logger.error(`Failed to enrich job data: ${error.message}`);
      return jobs.map(job => ({ ...job, extractedCompany: 'Unknown', companyCategory: 'OTHER', country: 'Unknown' }));
    }
  }
}
