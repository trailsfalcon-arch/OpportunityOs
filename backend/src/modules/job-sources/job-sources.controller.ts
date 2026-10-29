import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JobSourcesService } from './job-sources.service';
import { CreateJobSourceDto } from './dto/create-job-source.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('job-sources')
export class JobSourcesController {
  constructor(private readonly service: JobSourcesService) {}

  /** Provider catalog for the UI. */
  @Get('providers')
  providers() {
    return this.service.providers();
  }

  @Get()
  list() {
    return this.service.list();
  }

  @Post()
  create(@Body() dto: CreateJobSourceDto) {
    return this.service.create(dto);
  }

  @Post('sync-all')
  syncAll() {
    return this.service.syncAll();
  }

  @Post(':id/sync')
  sync(@Param('id') id: string) {
    return this.service.sync(id);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
