import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JobsService } from './jobs.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('jobs')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('jobs')
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Get() findAll(@CurrentUser() u: any, @Query() q: any) { return this.jobsService.findAll(u.id, q); }
  @Get('applications') getApps(@CurrentUser() u: any, @Query() q: any) { return this.jobsService.getApplications(u.id, q); }
  @Post('applications') createApp(@CurrentUser() u: any, @Body() body: any) { return this.jobsService.createApplication(u.id, body); }
  @Patch('applications/:id') updateApp(@Param('id') id: string, @CurrentUser() u: any, @Body() body: any) { return this.jobsService.updateApplication(id, u.id, body); }
  @Get(':id') findOne(@Param('id') id: string) { return this.jobsService.findOne(id); }
  @Post(':id/scrape-full') scrapeFull(@Param('id') id: string, @CurrentUser() u: any) { return this.jobsService.scrapeFullJob(id, u.id); }
}
