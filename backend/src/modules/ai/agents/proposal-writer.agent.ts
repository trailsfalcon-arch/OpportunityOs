import { Injectable } from '@nestjs/common';
import { AIAgentType } from '@prisma/client';

/**
 * PROPOSAL_WRITER — stub. Holds the system prompt; wire into AgentOrchestrator to activate.
 */
@Injectable()
export class ProposalWriterAgent {
  readonly type = AIAgentType.PROPOSAL_WRITER;
  readonly systemPrompt = `You write winning freelance proposals. Given a project brief and the freelancer profile, draft a concise, client-focused proposal that leads with outcomes and proof.`;
}
