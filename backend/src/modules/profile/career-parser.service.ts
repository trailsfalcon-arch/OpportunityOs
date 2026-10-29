import { BadRequestException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { AiGatewayService } from '../../infrastructure/ai/ai-gateway.service';
import { AiProvidersService } from '../ai-providers/ai-providers.service';

export interface ParsedCareer {
  headline: string;
  bio: string;
  suggestedRoles: string[];
  skills: Array<{ name: string; category: string; proficiency: number }>;
  preferredWorkModes: string[];
  preferredEmploymentTypes: string[];
}

@Injectable()
export class CareerParserService {
  private readonly logger = new Logger(CareerParserService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiGatewayService,
    private readonly providers: AiProvidersService,
  ) {}

  async parseAndFillProfile(userId: string): Promise<ParsedCareer> {
    const resume = await this.prisma.resume.findFirst({
      where: { userId, isDefault: true },
    });

    if (!resume?.rawText || resume.rawText.trim().length < 50) {
      throw new BadRequestException('Save your base resume / career history first (at least 50 characters).');
    }

    const provider = await this.providers.resolve(userId);
    if (!provider) {
      throw new ServiceUnavailableException('No AI provider configured. Add one under Profile → AI providers.');
    }

    const systemPrompt = `You are an expert career analyst. Given a candidate's career history or resume text, extract structured data. Return ONLY valid JSON with this exact schema:
{
  "headline": "A professional headline (under 80 chars) summarizing who they are",
  "bio": "A 2-3 sentence professional bio highlighting strengths",
  "suggestedRoles": ["Role 1", "Role 2", ...up to 8 roles they could realistically pursue],
  "skills": [
    {"name": "Skill Name", "category": "Tech|Marketing|Business|Design|Soft|Data|Finance|Operations", "proficiency": 1-5}
  ],
  "preferredWorkModes": ["REMOTE", "HYBRID", "ON_SITE"],
  "preferredEmploymentTypes": ["FULL_TIME", "PART_TIME", "CONTRACT", "FREELANCE"]
}

Rules:
- Extract ALL skills mentioned, including tools, frameworks, soft skills. Aim for 15-30 skills.
- Proficiency: 5=expert (10+ years or clearly mastered), 4=advanced, 3=intermediate, 2=basic, 1=mentioned once.
- suggestedRoles should be specific job titles they could apply for TODAY based on their experience. Include both exact-match roles and stretch roles.
- For work modes and employment types, infer from the career history what they'd be suited for. Default to all modes if unclear.
- The headline should be compelling for a recruiter scanning LinkedIn.`;

    let parsed: ParsedCareer;
    try {
      const res = await this.ai.complete(
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Career History:\n\n${resume.rawText}` },
        ],
        {
          temperature: 0.3,
          maxTokens: 2000,
          model: provider.model,
          apiKey: provider.apiKey,
          baseUrl: provider.baseUrl,
        },
      );

      const jsonMatch = res.content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON in response');
      parsed = JSON.parse(jsonMatch[0]);
    } catch (e: any) {
      this.logger.error(`Career parsing failed: ${e.message}`);
      throw new ServiceUnavailableException(`AI career analysis failed: ${e.message}`);
    }

    const profile = await this.prisma.userProfile.findUnique({ where: { userId } });
    if (!profile) {
      throw new BadRequestException('Profile not found. Visit the profile page first.');
    }

    await this.prisma.userSkill.deleteMany({ where: { profileId: profile.id } });

    if (parsed.skills?.length) {
      const seen = new Set<string>();
      const skillData = parsed.skills
        .filter((s) => {
          const key = s.name.toLowerCase();
          if (seen.has(key)) return false;
          seen.add(key);
          return s.name && s.name.length <= 100;
        })
        .map((s) => ({
          profileId: profile.id,
          name: s.name,
          category: s.category || 'Tech',
          proficiency: Math.min(5, Math.max(1, s.proficiency || 3)),
        }));
      if (skillData.length) {
        await this.prisma.userSkill.createMany({ data: skillData });
      }
    }

    const validWorkModes = ['REMOTE', 'HYBRID', 'ON_SITE'];
    const validEmployment = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'FREELANCE'];

    await this.prisma.userProfile.update({
      where: { userId },
      data: {
        headline: parsed.headline?.slice(0, 200) || profile.headline,
        bio: parsed.bio?.slice(0, 1000) || profile.bio,
        suggestedRoles: parsed.suggestedRoles?.slice(0, 10) || [],
        preferredWorkModes: (parsed.preferredWorkModes || []).filter((m) => validWorkModes.includes(m)) as any,
        preferredEmploymentTypes: (parsed.preferredEmploymentTypes || []).filter((t) => validEmployment.includes(t)) as any,
      },
    });

    return parsed;
  }
}
