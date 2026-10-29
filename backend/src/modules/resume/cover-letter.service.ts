import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { AiGatewayService } from '../../infrastructure/ai/ai-gateway.service';
import { CoverLetterAgent } from '../ai/agents/cover-letter.agent';
import { AiProvidersService } from '../ai-providers/ai-providers.service';
import { AIAgentType, Prisma } from '@prisma/client';

export interface GenerateCoverLetterDto {
  resumeText: string;
  jobDescription: string;
  jobTitle?: string;
  company?: string;
}

@Injectable()
export class CoverLetterService {
  private readonly logger = new Logger(CoverLetterService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiGatewayService,
    private readonly agent: CoverLetterAgent,
    private readonly providers: AiProvidersService,
  ) {}

  async generate(userId: string, dto: GenerateCoverLetterDto): Promise<{ coverLetter: string, tokenUsage: number }> {
    const provider = await this.providers.resolve(userId);
    if (!provider) {
      throw new ServiceUnavailableException('No AI provider configured. Add one under Profile → AI providers.');
    }

    const systemPrompt = this.agent.systemPrompt;

    const userPrompt = [
      dto.jobTitle ? `TARGET ROLE: ${dto.jobTitle}` : '',
      dto.company ? `COMPANY: ${dto.company}` : '',
      `\n\n=== JOB DESCRIPTION ===\n${dto.jobDescription}`,
      `\n\n=== CANDIDATE RESUME ===\n${dto.resumeText}`,
    ].filter(Boolean).join('\n');

    let content = '';
    let tokenUsage = 0;

    try {
      const res = await this.ai.complete(
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        {
          temperature: 0.7,
          maxTokens: 1500,
          model: provider.model,
          apiKey: provider.apiKey,
          baseUrl: provider.baseUrl,
        }
      );
      content = res.content;
      tokenUsage = res.usage.totalTokens;
    } catch (e: any) {
      this.logger.error(`Cover Letter generation failed: ${e.message}`);
      throw new ServiceUnavailableException(`AI provider call failed: ${e.message}`);
    }

    // Persist session
    try {
      await this.prisma.aISession.create({
        data: {
          userId,
          agentType: AIAgentType.COVER_LETTER_WRITER,
          title: dto.jobTitle ? `Cover Letter: ${dto.jobTitle}` : 'Cover Letter Generation',
          messages: [
            { role: 'user', content: `Generate cover letter for ${dto.company || dto.jobTitle || 'a job'}` },
            { role: 'assistant', content: `Generated ${content.split(' ').length} words.` },
          ] as Prisma.InputJsonValue,
          context: {
            jobTitle: dto.jobTitle ?? null,
            company: dto.company ?? null,
          } as Prisma.InputJsonValue,
          model: provider.model,
          tokenUsed: tokenUsage,
        },
      });
    } catch (e: any) {
      this.logger.warn(`Could not persist cover letter session: ${e.message}`);
    }

    return { coverLetter: content.trim(), tokenUsage };
  }
}
