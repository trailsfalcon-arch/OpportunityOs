import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AIAgentType, Prisma } from '@prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { AiGatewayService } from '../../infrastructure/ai/ai-gateway.service';
import { AtsScoringService, AtsResult } from './ats-scoring.service';
import { ResumeAgent } from '../ai/agents/resume.agent';
import { AiProvidersService } from '../ai-providers/ai-providers.service';

export interface TailorResult {
  before: AtsResult;
  after: AtsResult;
  improvement: number;
  tailoredResume: string;
  changes: string[];
  addedKeywords: string[];
  tokenUsage: number;
  sessionId: string | null;
  resumeId: string | null;
}

@Injectable()
export class ResumeTailoringService {
  private readonly logger = new Logger(ResumeTailoringService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly ai: AiGatewayService,
    private readonly ats: AtsScoringService,
    private readonly resumeAgent: ResumeAgent,
    private readonly providers: AiProvidersService,
  ) {}

  /** AI availability for this user: a saved provider, or the env fallback. */
  async status(userId: string) {
    return this.providers.status(userId);
  }

  async tailor(
    userId: string,
    input: {
      resumeText: string;
      jobDescription: string;
      jobTitle?: string;
      company?: string;
      save?: boolean;
    },
  ): Promise<TailorResult> {
    const provider = await this.providers.resolve(userId);
    if (!provider) {
      throw new ServiceUnavailableException(
        'No AI provider configured. Add one under Profile → AI providers (NVIDIA, Groq, Ollama, …), or set OPENAI_API_KEY in backend/.env. ATS scoring works without a key.',
      );
    }

    const before = this.ats.score(input.resumeText, input.jobDescription);

    const system =
      this.resumeAgent.systemPrompt +
      '\n\nReturn ONLY a JSON object with exactly these keys: ' +
      '"tailoredResume" (string, the full rewritten resume in clean markdown), ' +
      '"changes" (array of short strings describing what you changed and why), ' +
      '"addedKeywords" (array of job-relevant keywords you incorporated). ' +
      'Never fabricate employers, titles, dates, or skills the candidate does not already have. ' +
      'Only surface and rephrase what is truthfully supported by the original resume.';

    const user = [
      input.jobTitle ? `TARGET ROLE: ${input.jobTitle}` : '',
      input.company ? `COMPANY: ${input.company}` : '',
      `\nMISSING KEYWORDS TO TARGET (only if truthful): ${before.missingKeywords.join(', ') || 'none'}`,
      `\n\n=== JOB DESCRIPTION ===\n${input.jobDescription}`,
      `\n\n=== CURRENT RESUME ===\n${input.resumeText}`,
    ]
      .filter(Boolean)
      .join('\n');

    let content = '';
    let tokenUsage = 0;
    try {
      const res = await this.ai.complete(
        [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        {
          responseFormat: 'json',
          temperature: 0.3,
          maxTokens: 3500,
          model: provider.model,
          apiKey: provider.apiKey,
          baseUrl: provider.baseUrl,
        },
      );
      content = res.content;
      tokenUsage = res.usage.totalTokens;
    } catch (e: any) {
      this.logger.error(`AI tailoring failed: ${e.message}`);
      throw new ServiceUnavailableException(
        `AI provider call failed: ${e.message}. Check your API key / AI_BASE_URL.`,
      );
    }

    const parsed = this.parse(content);
    const after = this.ats.score(parsed.tailoredResume, input.jobDescription);
    const improvement = after.overallScore - before.overallScore;

    // Persist the run for history / analytics.
    let sessionId: string | null = null;
    try {
      const session = await this.prisma.aISession.create({
        data: {
          userId,
          agentType: AIAgentType.RESUME_AGENT,
          title: input.jobTitle ? `Tailored for ${input.jobTitle}` : 'Resume tailoring',
          messages: [
            { role: 'user', content: `Tailor resume for: ${input.jobTitle ?? 'a role'}` },
            { role: 'assistant', content: `${parsed.changes.length} changes; ATS ${before.overallScore} → ${after.overallScore}` },
          ] as Prisma.InputJsonValue,
          context: {
            jobTitle: input.jobTitle ?? null,
            company: input.company ?? null,
            beforeScore: before.overallScore,
            afterScore: after.overallScore,
            addedKeywords: parsed.addedKeywords,
          } as Prisma.InputJsonValue,
          model: provider.model,
          tokenUsed: tokenUsage,
        },
      });
      sessionId = session.id;
    } catch (e: any) {
      this.logger.warn(`Could not persist tailoring session: ${e.message}`);
    }

    // Optionally save the tailored resume as a versioned Resume row.
    let resumeId: string | null = null;
    if (input.save) {
      try {
        const resume = await this.prisma.resume.create({
          data: {
            userId,
            name: input.jobTitle ? `Tailored — ${input.jobTitle}` : 'Tailored resume',
            content: { markdown: parsed.tailoredResume } as Prisma.InputJsonValue,
            rawText: parsed.tailoredResume,
            isAtsOptimized: true,
            atsScore: after.overallScore,
            targetRole: input.jobTitle ?? null,
            targetCompany: input.company ?? null,
            metadata: { changes: parsed.changes, addedKeywords: parsed.addedKeywords } as Prisma.InputJsonValue,
          },
        });
        resumeId = resume.id;
      } catch (e: any) {
        this.logger.warn(`Could not save tailored resume: ${e.message}`);
      }
    }

    return {
      before,
      after,
      improvement,
      tailoredResume: parsed.tailoredResume,
      changes: parsed.changes,
      addedKeywords: parsed.addedKeywords,
      tokenUsage,
      sessionId,
      resumeId,
    };
  }

  /** Robustly parse the model's JSON, tolerating markdown fences or stray prose. */
  private parse(content: string): { tailoredResume: string; changes: string[]; addedKeywords: string[] } {
    const fallback = { tailoredResume: content.trim(), changes: [], addedKeywords: [] as string[] };
    if (!content) return fallback;
    let text = content.trim();
    const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fence) text = fence[1].trim();
    else {
      const first = text.indexOf('{');
      const last = text.lastIndexOf('}');
      if (first !== -1 && last > first) text = text.slice(first, last + 1);
    }
    try {
      const obj = JSON.parse(text);
      return {
        tailoredResume: typeof obj.tailoredResume === 'string' ? obj.tailoredResume : fallback.tailoredResume,
        changes: Array.isArray(obj.changes) ? obj.changes.map(String) : [],
        addedKeywords: Array.isArray(obj.addedKeywords) ? obj.addedKeywords.map(String) : [],
      };
    } catch {
      return fallback;
    }
  }
}
