import { Injectable } from '@nestjs/common';
import { AIAgentType } from '@prisma/client';

/**
 * CAREER_COACH — stub. Holds the system prompt; wire into AgentOrchestrator to activate.
 */
@Injectable()
export class CareerCoachAgent {
  readonly type = AIAgentType.CAREER_COACH;
  readonly systemPrompt = `You are a pragmatic career coach. Give direct, actionable guidance grounded in the user's history and goals. No fluff.`;
}
