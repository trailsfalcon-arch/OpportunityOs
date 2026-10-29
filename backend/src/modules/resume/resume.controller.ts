import { Body, Controller, Get, Param, Post, Put, UploadedFile, UseGuards, UseInterceptors, BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ResumeService } from './resume.service';
import { AtsScoringService } from './ats-scoring.service';
import { ResumeTailoringService } from './resume-tailoring.service';
import { JobDiscoveryService } from './job-discovery.service';
import { CoverLetterService } from './cover-letter.service';
import { AtsScoreDto } from './dto/ats-score.dto';
import { TailorResumeDto } from './dto/tailor-resume.dto';
import { GenerateCoverLetterDto } from './dto/generate-cover-letter.dto';
import { SaveBaseResumeDto } from './dto/save-base-resume.dto';
import { DiscoverJobsDto } from './dto/discover-jobs.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@UseGuards(JwtAuthGuard)
@Controller('resume')
export class ResumeController {
  constructor(
    private readonly resumeService: ResumeService,
    private readonly ats: AtsScoringService,
    private readonly tailoring: ResumeTailoringService,
    private readonly jobDiscovery: JobDiscoveryService,
    private readonly coverLetterService: CoverLetterService,
  ) {}

  /** Saved resumes for the current user. */
  @Get()
  findAll(@CurrentUser() user: any) {
    return this.resumeService.findAll(user.id);
  }

  /** Whether AI tailoring is available for this user (a provider is configured). */
  @Get('status')
  status(@CurrentUser() user: any) {
    return this.tailoring.status(user.id);
  }

  /** Past tailoring runs. */
  @Get('runs')
  runs(@CurrentUser() user: any) {
    return this.resumeService.recentRuns(user.id);
  }

  /** The user's saved base resume (or null). */
  @Get('base')
  getBase(@CurrentUser() user: any) {
    return this.resumeService.getBase(user.id);
  }

  /** Create/update the base resume. */
  @Put('base')
  saveBase(@CurrentUser() user: any, @Body() dto: SaveBaseResumeDto) {
    return this.resumeService.saveBase(user.id, dto.rawText);
  }

  /** Rank active jobs by fit against the base resume ("most likely to land"). */
  @Get('job-matches')
  jobMatches(@CurrentUser() user: any) {
    return this.resumeService.jobMatches(user.id);
  }

  /** Upload and parse PDF/DOCX resume file */
  @Post('upload')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  async uploadResume(
    @CurrentUser() user: any,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('No file uploaded');
    return this.resumeService.parseAndSaveFile(user.id, file);
  }

  /** Deterministic ATS score — no AI key required. */
  @Post('ats-score')
  score(@Body() dto: AtsScoreDto) {
    return this.ats.score(dto.resumeText, dto.jobDescription);
  }

  /** AI-tailored resume + before/after ATS scores. Requires an API key. */
  @Post('tailor')
  tailor(@CurrentUser() user: any, @Body() dto: TailorResumeDto) {
    return this.tailoring.tailor(user.id, dto);
  }

  @Post('discover-jobs')
  discoverJobs(@CurrentUser() user: any, @Body() dto?: DiscoverJobsDto) {
    return this.jobDiscovery.discoverJobsForUser(user.id, dto?.query);
  }

  @Post('cover-letter')
  generateCoverLetter(@CurrentUser() user: any, @Body() dto: GenerateCoverLetterDto) {
    return this.coverLetterService.generate(user.id, dto);
  }

  /** A single saved resume. Declared last so it doesn't shadow /status or /runs. */
  @Get(':id')
  findOne(@CurrentUser() user: any, @Param('id') id: string) {
    return this.resumeService.findOne(user.id, id);
  }
}
