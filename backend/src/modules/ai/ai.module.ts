import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { AgentOrchestrator } from './agents/agent-orchestrator';
import { ResumeAgent } from './agents/resume.agent';
import { AtsAgent } from './agents/ats.agent';
import { JobMatchingAgent } from './agents/job-matching.agent';
import { ProposalWriterAgent } from './agents/proposal-writer.agent';
import { CoverLetterAgent } from './agents/cover-letter.agent';
import { CompanyResearchAgent } from './agents/company-research.agent';
import { WebsiteAuditAgent } from './agents/website-audit.agent';
import { OutreachDraftingAgent } from './agents/outreach-drafting.agent';
import { CareerCoachAgent } from './agents/career-coach.agent';
import { JobSourcingAgent } from './agents/job-sourcing.agent';
import { AiMemoryService } from './memory/ai-memory.service';
import { DatabaseModule } from '../../infrastructure/database/database.module';
import { AIGatewayModule } from '../../infrastructure/ai/ai-gateway.module';
import { AiProvidersModule } from '../ai-providers/ai-providers.module';

@Module({
  imports: [DatabaseModule, AIGatewayModule, AiProvidersModule],
  controllers: [AiController],
  providers: [
    AiService,
    AgentOrchestrator,
    ResumeAgent,
    AtsAgent,
    JobMatchingAgent,
    ProposalWriterAgent,
    CoverLetterAgent,
    CompanyResearchAgent,
    WebsiteAuditAgent,
    OutreachDraftingAgent,
    CareerCoachAgent,
    JobSourcingAgent,
    AiMemoryService,
  ],
  exports: [AiService, AgentOrchestrator, JobSourcingAgent, CoverLetterAgent],
})
export class AiModule {}
