import { Module } from '@nestjs/common';
import { ResumeController } from './resume.controller';
import { ResumeService } from './resume.service';
import { AtsScoringService } from './ats-scoring.service';
import { ResumeTailoringService } from './resume-tailoring.service';
import { JobDiscoveryService } from './job-discovery.service';
import { CoverLetterService } from './cover-letter.service';
import { ResumeAgent } from '../ai/agents/resume.agent';
import { AiProvidersModule } from '../ai-providers/ai-providers.module';
import { DatabaseModule } from '../../infrastructure/database/database.module';
import { AiModule } from '../ai/ai.module';
import { SettingsModule } from '../settings/settings.module';

@Module({
  imports: [DatabaseModule, AiProvidersModule, AiModule, SettingsModule],
  controllers: [ResumeController],
  providers: [ResumeService, AtsScoringService, ResumeTailoringService, JobDiscoveryService, CoverLetterService, ResumeAgent],
  exports: [ResumeService, AtsScoringService, JobDiscoveryService, CoverLetterService],
})
export class ResumeModule {}
