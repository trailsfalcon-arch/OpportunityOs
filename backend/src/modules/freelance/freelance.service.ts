import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { AiGatewayService } from '../../infrastructure/ai/ai-gateway.service';
import { AiProvidersService } from '../ai-providers/ai-providers.service';

@Injectable()
export class FreelanceService {
  private readonly logger = new Logger(FreelanceService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiGatewayService,
    private readonly providers: AiProvidersService,
  ) {}

  async findAll(userId: string, params: { status?: any; q?: string } = {}) {
    const where: any = { userId };
    if (params.status && params.status !== 'ALL') {
      where.status = params.status;
    }
    if (params.q) {
      where.OR = [
        { title: { contains: params.q, mode: 'insensitive' } },
        { client: { contains: params.q, mode: 'insensitive' } },
        { proposalText: { contains: params.q, mode: 'insensitive' } },
      ];
    }
    return this.prisma.freelanceProposal.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      include: {
        opportunity: true,
        tasks: true,
      },
    });
  }

  async findOne(userId: string, id: string) {
    const proposal = await this.prisma.freelanceProposal.findFirst({
      where: { id, userId },
      include: {
        opportunity: true,
        tasks: true,
        notes: true,
      },
    });
    if (!proposal) throw new NotFoundException('Proposal not found');
    return proposal;
  }

  async create(userId: string, data: any) {
    return this.prisma.freelanceProposal.create({
      data: {
        userId,
        title: data.title,
        client: data.client || null,
        proposedRate: data.proposedRate ? Number(data.proposedRate) : 8500,
        currency: data.currency || 'USD',
        proposalText: data.proposalText || null,
        coverLetter: data.coverLetter || null,
        status: data.status || 'DISCOVERED',
        matchScore: data.matchScore ?? 90,
      },
    });
  }

  async update(userId: string, id: string, data: any) {
    await this.findOne(userId, id);
    return this.prisma.freelanceProposal.update({
      where: { id },
      data,
    });
  }

  async delete(userId: string, id: string) {
    await this.findOne(userId, id);
    await this.prisma.freelanceProposal.delete({ where: { id } });
    return { success: true };
  }

  async generateProposalWithAI(
    userId: string,
    dto: { title: string; client?: string; brief: string; proposedRate?: number },
  ) {
    if (!dto.brief || dto.brief.trim().length < 10) {
      throw new BadRequestException('Please provide a project brief or requirements.');
    }

    const [baseResume, profile, provider] = await Promise.all([
      this.prisma.resume.findFirst({ where: { userId, isDefault: true } }),
      this.prisma.userProfile.findUnique({ where: { userId } }),
      this.providers.resolve(userId),
    ]);

    const candidateContext = baseResume?.rawText
      ? `Candidate Background:\n${baseResume.rawText.slice(0, 3000)}`
      : `Candidate Profile: 15+ years experience in B2B product building, travel tech, digital marketing, AI automation systems.`;

    const systemPrompt = `You are a world-class technology consultant and freelance proposal writer. Write a compelling, winning consulting proposal based on the client brief and the candidate's executive background.

Structure the proposal clearly:
1. Executive Summary & Problem Understanding
2. Proposed Solution Architecture (automation, integrations, workflows, portals)
3. Phased Deliverables & Milestones (Phase 1: Discovery & Architecture, Phase 2: Implementation, Phase 3: Testing & Deployment)
4. Commercials & Timeline
5. Why Us & Next Steps

Maintain a confident, outcome-driven, enterprise-grade tone.`;

    try {
      const completion = await this.ai.complete(
        [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: `Project Title: ${dto.title}\nClient: ${dto.client || 'Prospective Client'}\nRate / Budget: $${dto.proposedRate || 8500}\nClient Requirements:\n${dto.brief}\n\n${candidateContext}`,
          },
        ],
        {
          model: provider?.model,
          apiKey: provider?.apiKey,
          baseUrl: provider?.baseUrl,
          temperature: 0.6,
        },
      );

      const proposal = await this.create(userId, {
        title: dto.title,
        client: dto.client || 'Prospective Client',
        proposedRate: dto.proposedRate || 8500,
        proposalText: completion.content,
        status: 'PROPOSAL_DRAFTED',
        matchScore: 95,
      });

      return proposal;
    } catch (e: any) {
      this.logger.error(`AI proposal generation failed: ${e.message}`);
      throw new BadRequestException(`AI proposal generation failed: ${e.message}`);
    }
  }
}
