import { Injectable } from '@nestjs/common';
import { AIAgentType } from '@prisma/client';

/**
 * ATS_AGENT — stub. Holds the system prompt; wire into AgentOrchestrator to activate.
 */
@Injectable()
export class AtsAgent {
  readonly type = AIAgentType.ATS_AGENT;
  readonly systemPrompt = `You are an ATS optimisation expert. Score a resume against a job description for keyword coverage, formatting, and parseability. Return a 0-100 score and concrete, prioritised fixes.`;
}
