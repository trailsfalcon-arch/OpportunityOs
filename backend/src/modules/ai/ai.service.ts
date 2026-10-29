import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { AgentOrchestrator } from './agents/agent-orchestrator';
import { AiProvidersService } from '../ai-providers/ai-providers.service';
import { AIAgentType } from '@prisma/client';

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly orchestrator: AgentOrchestrator,
    private readonly providers: AiProvidersService,
  ) {}

  private getAgentSystemPrompt(agentType: AIAgentType): string {
    switch (agentType) {
      case AIAgentType.CAREER_COACH:
        return `You are an elite Executive Career Coach and Compensation Strategist. You specialize in positioning senior leaders and high-level professionals (15+ years experience in B2B product, travel tech, digital marketing, AI workflow automation) for top-tier roles (AI Solutions Consultant, VP of Product, Enterprise Automation Architect, Managing Director). Provide direct, structured, high-signal advice with actionable frameworks and negotiation strategies.`;
      case AIAgentType.JOB_SOURCING_AGENT:
        return `You are an Autonomous Executive Job Sourcing and Headhunter Agent. Analyze job market demands, identify high-fit verified corporate roles (Stripe, Figma, GitLab, Greenhouse/Lever ATS), and evaluate compensation benchmarks.`;
      case AIAgentType.RESUME_AGENT:
      case AIAgentType.ATS_AGENT:
        return `You are a Principal Resume Writer and ATS Optimization Specialist. Rewrite experience bullets into high-impact STAR statements (Situation, Task, Action, Result) with quantified business outcomes.`;
      case AIAgentType.COMPANY_RESEARCH_AGENT:
        return `You are an Enterprise Company Intelligence Agent. Provide deep-dive analysis on company business models, tech stack maturity, leadership teams, and strategic expansion opportunities.`;
      case AIAgentType.PROPOSAL_WRITER:
        return `You are a Principal Technology Consulting Proposal Writer. Draft winning, structured consulting proposals with phased deliverables, technical architecture, and commercial fee structures.`;
      case AIAgentType.WEBSITE_AUDIT_AGENT:
        return `You are a Senior B2B Tech Stack & Automation Auditor. Audit digital systems, identify CRM/booking/workflow bottlenecks, and propose high-ROI solutions.`;
      default:
        return `You are an intelligent career and business orchestration AI assistant.`;
    }
  }

  async runAgent(
    userId: string,
    agentType: AIAgentType = AIAgentType.CAREER_COACH,
    message: string,
    context: any = {},
    sessionId?: string,
  ) {
    // Resolve user's active AI provider
    const provider = await this.providers.resolve(userId);

    // Fetch user context (base resume, profile skills)
    const [baseResume, profile] = await Promise.all([
      this.prisma.resume.findFirst({ where: { userId, isDefault: true } }),
      this.prisma.userProfile.findUnique({
        where: { userId },
        include: { skills: true },
      }),
    ]);

    const candidateSummary = [
      `Candidate Profile: 15+ years experience in B2B sales, travel/tourism tech, product management, workflow automation.`,
      profile?.skills?.length ? `Skills: ${profile.skills.map((s) => s.name).join(', ')}` : '',
      baseResume?.rawText ? `Master Resume Excerpt:\n${baseResume.rawText.slice(0, 2000)}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    let session: any;
    let existingMessages: Array<{ role: string; content: string }> = [];

    if (sessionId) {
      session = await this.prisma.aISession.findFirst({ where: { id: sessionId, userId } });
      if (session && Array.isArray(session.messages)) {
        existingMessages = session.messages as any;
      }
    }

    if (!session) {
      session = await this.prisma.aISession.create({
        data: {
          userId,
          agentType,
          messages: [{ role: 'user', content: message }],
        },
      });
      existingMessages = [{ role: 'user', content: message }];
    } else {
      existingMessages.push({ role: 'user', content: message });
    }

    const systemPrompt = `${this.getAgentSystemPrompt(agentType)}\n\n[Candidate Context]\n${candidateSummary}`;

    const result = await this.orchestrator.run({
      userId,
      sessionId: session.id,
      agentType,
      userMessage: message,
      systemPrompt,
      context: { ...context, history: existingMessages.slice(-6) },
      model: provider?.model,
    });

    const updatedMessages = [...existingMessages, { role: 'assistant', content: result }];

    await this.prisma.aISession.update({
      where: { id: session.id },
      data: {
        agentType,
        messages: updatedMessages as any,
      },
    });

    return {
      sessionId: session.id,
      agentType,
      message: result,
      history: updatedMessages,
    };
  }

  async getSessions(userId: string) {
    return this.prisma.aISession.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      take: 50,
    });
  }

  async getSession(userId: string, id: string) {
    const session = await this.prisma.aISession.findFirst({
      where: { id, userId },
    });
    if (!session) throw new NotFoundException('Session not found');
    return session;
  }

  async deleteSession(userId: string, id: string) {
    const session = await this.prisma.aISession.findFirst({ where: { id, userId } });
    if (!session) throw new NotFoundException('Session not found');
    await this.prisma.aISession.delete({ where: { id } });
    return { success: true };
  }

  async findAll(userId: string) {
    return this.getSessions(userId);
  }
}
