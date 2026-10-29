import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { LeadsService } from './leads.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('leads')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('leads')
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

  @Get()
  findAll(@CurrentUser() user: any, @Query() query: any) {
    return this.leadsService.findAll(user.id, query);
  }

  @Get(':id')
  findOne(@CurrentUser() user: any, @Param('id') id: string) {
    return this.leadsService.findOne(user.id, id);
  }

  @Post()
  create(@CurrentUser() user: any, @Body() body: any) {
    return this.leadsService.create(user.id, body);
  }

  @Patch(':id')
  update(@CurrentUser() user: any, @Param('id') id: string, @Body() body: any) {
    return this.leadsService.update(user.id, id, body);
  }

  @Delete(':id')
  delete(@CurrentUser() user: any, @Param('id') id: string) {
    return this.leadsService.delete(user.id, id);
  }

  @Post(':id/audit')
  auditWebsite(@CurrentUser() user: any, @Param('id') id: string) {
    return this.leadsService.auditWebsite(user.id, id);
  }

  @Post(':id/pitch')
  generatePitch(@CurrentUser() user: any, @Param('id') id: string) {
    return this.leadsService.generatePitch(user.id, id);
  }
}
