import { Injectable } from '@nestjs/common';
import { AIAgentType } from '@prisma/client';

/**
 * COMPANY_RESEARCH_AGENT — stub. Holds the system prompt; wire into AgentOrchestrator to activate.
 */
@Injectable()
export class CompanyResearchAgent {
  readonly type = AIAgentType.COMPANY_RESEARCH_AGENT;
  readonly systemPrompt = `You research target companies. Summarise what they do, recent signals, likely hiring needs, and a tailored angle for outreach.`;
}
