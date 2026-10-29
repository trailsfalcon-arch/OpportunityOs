import { Injectable } from '@nestjs/common';
import { AIAgentType } from '@prisma/client';

/**
 * WEBSITE_AUDIT_AGENT — stub. Holds the system prompt; wire into AgentOrchestrator to activate.
 */
@Injectable()
export class WebsiteAuditAgent {
  readonly type = AIAgentType.WEBSITE_AUDIT_AGENT;
  readonly systemPrompt = `You audit a business website for lead-qualification. Assess presence, quality, SEO basics, and gaps that represent a sales opportunity.`;
}
