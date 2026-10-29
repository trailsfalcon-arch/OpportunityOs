import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { FreelanceService } from './freelance.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('freelance')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('freelance')
export class FreelanceController {
  constructor(private readonly freelanceService: FreelanceService) {}

  @Get()
  findAll(@CurrentUser() user: any, @Query() query: any) {
    return this.freelanceService.findAll(user.id, query);
  }

  @Get(':id')
  findOne(@CurrentUser() user: any, @Param('id') id: string) {
    return this.freelanceService.findOne(user.id, id);
  }

  @Post()
  create(@CurrentUser() user: any, @Body() body: any) {
    return this.freelanceService.create(user.id, body);
  }

  @Post('generate')
  generateWithAI(@CurrentUser() user: any, @Body() body: any) {
    return this.freelanceService.generateProposalWithAI(user.id, body);
  }

  @Patch(':id')
  update(@CurrentUser() user: any, @Param('id') id: string, @Body() body: any) {
    return this.freelanceService.update(user.id, id, body);
  }

  @Delete(':id')
  delete(@CurrentUser() user: any, @Param('id') id: string) {
    return this.freelanceService.delete(user.id, id);
  }
}
