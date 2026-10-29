import { Injectable } from '@nestjs/common';
import { AIAgentType } from '@prisma/client';

/**
 * OUTREACH_DRAFTING_AGENT — stub. Holds the system prompt; wire into AgentOrchestrator to activate.
 */
@Injectable()
export class OutreachDraftingAgent {
  readonly type = AIAgentType.OUTREACH_DRAFTING_AGENT;
  readonly systemPrompt = `You draft short, personalised cold-outreach emails. Lead with a specific observation about the prospect, offer clear value, and end with one low-friction call to action.`;
}
