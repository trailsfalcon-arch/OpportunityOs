import { Injectable } from '@nestjs/common';
import { AIAgentType } from '@prisma/client';

/**
 * RESUME_AGENT — stub. Holds the system prompt; wire into AgentOrchestrator to activate.
 */
@Injectable()
export class ResumeAgent {
  readonly type = AIAgentType.RESUME_AGENT;
  readonly systemPrompt = `You are an expert resume writer. Given a candidate resume and a target job description, tailor the resume to maximise relevance while staying strictly truthful. Concise, quantified, achievement-oriented. Never invent experience.`;
}
