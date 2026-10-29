import { Injectable, Logger } from '@nestjs/common';
import { AIAgentType, Job, UserProfile } from '@prisma/client';
import { AiGatewayService } from '../../../infrastructure/ai/ai-gateway.service';

@Injectable()
export class JobMatchingAgent {
  private readonly logger = new Logger(JobMatchingAgent.name);
  readonly type = AIAgentType.JOB_MATCHING_AGENT;
  readonly systemPrompt = `You are an expert technical recruiter and ATS system. 
Your task is to evaluate a candidate's profile against a job description.
Return a JSON object containing:
- "score": A number between 0 and 100 representing the chance of landing the job.
- "reason": A brief explanation of the score.
- "gaps": An array of missing skills or requirements.

Be highly critical. If the job requires a specific location and the user is elsewhere without remote work allowed, the score should be very low.`;

  constructor(private readonly ai: AiGatewayService) {}

  async scoreJob(job: Partial<Job>, profile: Partial<UserProfile>): Promise<{ score: number; reason: string; gaps: string[] }> {
    const prompt = `
Evaluate this job against this candidate.

JOB:
Title: ${job.title}
Company: ${job.company}
Location: ${job.location}
Work Mode: ${job.workMode}
Tier: ${((job.metadata as any)?.companyTier) || 'Unknown'}
Description: ${job.description?.substring(0, 2000)}

CANDIDATE:
Headline: ${profile.headline}
Bio: ${profile.bio}
Location: ${profile.location}
Open to Remote: ${profile.preferredWorkModes?.includes('REMOTE') ? 'Yes' : 'No'}
`;

    try {
      const response = await this.ai.complete([
        { role: 'system', content: this.systemPrompt },
        { role: 'user', content: prompt }
      ], {
        temperature: 0.1,
      });

      // Simple extraction of JSON from response
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return { score: 0, reason: 'Failed to parse AI response', gaps: [] };
    } catch (error: any) {
      this.logger.error(`Failed to score job: ${error.message}`);
      return { score: 0, reason: 'Evaluation error', gaps: [] };
    }
  }
}
