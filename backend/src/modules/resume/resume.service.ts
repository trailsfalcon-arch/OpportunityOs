import { BadRequestException, Injectable } from '@nestjs/common';
import { AIAgentType, Prisma } from '@prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { AtsScoringService } from './ats-scoring.service';
import * as mammoth from 'mammoth';

@Injectable()
export class ResumeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ats: AtsScoringService,
  ) {}

  async parseAndSaveFile(userId: string, file: Express.Multer.File, saveAsBase = true) {
    let rawText = '';
    const filename = file.originalname || 'uploaded_resume';
    const mime = file.mimetype || '';

    if (mime.includes('pdf') || filename.toLowerCase().endsWith('.pdf')) {
      const pdfParse = require('pdf-parse');
      const parsed = await pdfParse(file.buffer);
      rawText = parsed.text || '';
    } else if (
      mime.includes('word') ||
      mime.includes('officedocument') ||
      filename.toLowerCase().endsWith('.docx')
    ) {
      const parsed = await mammoth.extractRawText({ buffer: file.buffer });
      rawText = parsed.value || '';
    } else {
      rawText = file.buffer.toString('utf-8');
    }

    rawText = rawText
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    if (!rawText || rawText.length < 20) {
      throw new BadRequestException('Could not extract readable text from the uploaded file.');
    }

    if (saveAsBase) {
      await this.saveBase(userId, rawText);
    }

    const wordCount = rawText.split(/\s+/).filter(Boolean).length;
    return {
      rawText,
      wordCount,
      fileName: filename,
      savedAsBase: saveAsBase,
    };
  }

  async findAll(userId: string) {
    return this.prisma.resume.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        name: true,
        atsScore: true,
        isAtsOptimized: true,
        targetRole: true,
        targetCompany: true,
        version: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async findOne(userId: string, id: string) {
    return this.prisma.resume.findFirstOrThrow({ where: { id, userId } });
  }

  async getBase(userId: string) {
    const r = await this.prisma.resume.findFirst({
      where: { userId, isDefault: true },
      orderBy: { updatedAt: 'desc' },
    });
    return r ? { id: r.id, name: r.name, rawText: r.rawText, updatedAt: r.updatedAt } : null;
  }

  async saveBase(userId: string, rawText: string) {
    const content = { text: rawText } as Prisma.InputJsonValue;
    const existing = await this.prisma.resume.findFirst({ where: { userId, isDefault: true } });
    const row = existing
      ? await this.prisma.resume.update({
          where: { id: existing.id },
          data: { rawText, content, name: existing.name || 'Base resume' },
        })
      : await (async () => {
          await this.prisma.resume.updateMany({ where: { userId }, data: { isDefault: false } });
          return this.prisma.resume.create({
            data: { userId, name: 'Base resume', rawText, content, isDefault: true },
          });
        })();
    return { id: row.id, name: row.name, rawText: row.rawText, updatedAt: row.updatedAt };
  }

  async jobMatches(userId: string) {
    const base = await this.prisma.resume.findFirst({ where: { userId, isDefault: true } });
    if (!base?.rawText) {
      throw new BadRequestException('Save your base resume first (Profile → Base resume).');
    }

    const profile = await this.prisma.userProfile.findUnique({
      where: { userId },
      include: { skills: true },
    });

    const userSkills = (profile?.skills || []).map((s) => s.name.toLowerCase());
    const suggestedRoles = (profile?.suggestedRoles || []).map((r) => r.toLowerCase());

    const jobs = await this.prisma.job.findMany({
      where: { isActive: true },
      orderBy: { postedAt: 'desc' },
      take: 100,
    });

    const targetRoles = ((profile as any)?.targetRoles as any[]) || [];

    return jobs
      .map((j) => {
        const jobDescription = [
          j.description?.trim() || `${j.title} at ${j.company}.`,
          j.skills?.length ? `Required skills: ${j.skills.join(', ')}.` : '',
        ]
          .filter(Boolean)
          .join('\n');

        const atsResult = this.ats.score(base.rawText as string, jobDescription);
        const titleLower = j.title.toLowerCase();
        const textLower = (j.title + ' ' + (j.description || '')).toLowerCase();

        // Check if job matches any target roles directly
        const matchedTargetRole = targetRoles.find((tr: any) => {
          const roleTerms = tr.title.toLowerCase().split(/[\s/-]+/).filter((w: string) => w.length > 3);
          return roleTerms.some((term: string) => titleLower.includes(term));
        });

        // 1. Experience Fit (30% weight)
        const hasTravel = /travel|tourism|hospitality|hotel|dmc|booking|ota|resort|destination/i.test(textLower);
        const hasSales = /sales|business development|bdm|partnership|account|revenue|b2b/i.test(textLower);
        const hasMarketing = /marketing|seo|google ads|growth|lead|funnel|campaign|cro/i.test(textLower);
        const hasAutomationProduct = /product|automation|n8n|make|workflow|ai|solutions|consultant|portal|crm/i.test(textLower);

        const domainMatches = [hasTravel, hasSales, hasMarketing, hasAutomationProduct].filter(Boolean).length;
        const jobSkillsLower = (j.skills || []).map((s) => s.toLowerCase());
        const skillOverlap = jobSkillsLower.length
          ? jobSkillsLower.filter((s) => userSkills.some((us) => us.includes(s) || s.includes(us))).length / jobSkillsLower.length
          : 0.5;

        let experienceFit = Math.round(
          atsResult.keywordScore * 0.4 +
          skillOverlap * 35 +
          domainMatches * 8 +
          (matchedTargetRole ? 15 : 0)
        );
        experienceFit = Math.min(99, Math.max(35, experienceFit));

        // 2. Ease of Landing (20% weight)
        let easeOfLanding = 70;
        if (matchedTargetRole) {
          easeOfLanding = matchedTargetRole.breakdown?.easeOfLanding || 85;
        } else {
          if (hasTravel && hasSales) easeOfLanding += 15;
          if (j.workMode === 'REMOTE') easeOfLanding += 5;
          if (j.experienceLevel === 'ENTRY' || j.experienceLevel === 'MID') easeOfLanding += 5;
        }
        easeOfLanding = Math.min(98, Math.max(30, easeOfLanding));

        // 3. Income Potential (20% weight)
        let incomePotential = 75;
        if (matchedTargetRole) {
          incomePotential = matchedTargetRole.breakdown?.incomePotential || 88;
        } else {
          if (j.salaryMax && j.salaryMax > 100000) incomePotential = 95;
          else if (j.salaryMin && j.salaryMin > 70000) incomePotential = 88;
          else if (/ai|consultant|engineer|director|head|manager/i.test(titleLower)) incomePotential = 88;
        }
        incomePotential = Math.min(99, Math.max(40, incomePotential));

        // 4. Future Growth (20% weight)
        let futureGrowth = 75;
        if (/ai|automation|saas|agent|cloud|machine learning|fde/i.test(textLower)) futureGrowth = 96;
        else if (/product|growth|solutions|digital|tech/i.test(textLower)) futureGrowth = 88;
        else if (matchedTargetRole) futureGrowth = matchedTargetRole.breakdown?.futureGrowth || 85;
        futureGrowth = Math.min(99, Math.max(40, futureGrowth));

        // 5. Uniqueness Advantage (10% weight)
        let uniquenessAdvantage = 70;
        if ((hasSales || hasTravel) && (hasAutomationProduct || /ai|saas|tech/i.test(textLower))) {
          uniquenessAdvantage = 95; // Rare business + tech combo
        } else if (matchedTargetRole) {
          uniquenessAdvantage = matchedTargetRole.breakdown?.uniquenessAdvantage || 85;
        }
        uniquenessAdvantage = Math.min(99, Math.max(40, uniquenessAdvantage));

        // Multi-parameter Weighted Total Fit Score (100% scale)
        const fitScore = Math.round(
          experienceFit * 0.30 +
          easeOfLanding * 0.20 +
          incomePotential * 0.20 +
          futureGrowth * 0.20 +
          uniquenessAdvantage * 0.10
        );

        return {
          jobId: j.id,
          title: j.title,
          company: j.company,
          companyCategory: j.companyCategory,
          country: j.country,
          location: j.location,
          workMode: j.workMode,
          employmentType: j.employmentType,
          applyUrl: j.applyUrl,
          description: j.description?.slice(0, 500),
          atsScore: atsResult.overallScore,
          relevanceScore: fitScore,
          fitScore,
          landingScore: easeOfLanding,
          targetRoleMatch: matchedTargetRole ? matchedTargetRole.title : null,
          targetTier: matchedTargetRole ? matchedTargetRole.tierName : null,
          topRank: matchedTargetRole?.topRank || null,
          breakdown: {
            experienceFit,
            easeOfLanding,
            incomePotential,
            futureGrowth,
            uniquenessAdvantage,
          },
          keywordScore: atsResult.keywordScore,
          matched: atsResult.matchedKeywords,
          missing: atsResult.missingKeywords,
          band: fitScore >= 80 ? 'high' : fitScore >= 60 ? 'medium' : 'low',
        };
      })
      .sort((a, b) => b.relevanceScore - a.relevanceScore);
  }

  async recentRuns(userId: string) {
    return this.prisma.aISession.findMany({
      where: { userId, agentType: AIAgentType.RESUME_AGENT },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: { id: true, title: true, context: true, createdAt: true },
    });
  }
}
