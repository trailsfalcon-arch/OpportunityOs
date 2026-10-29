import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { CrmService } from './crm.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('crm')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('crm')
export class CrmController {
  constructor(private readonly crmService: CrmService) {}

  @Get()
  findAll(@CurrentUser() user: any, @Query() query: any) {
    return this.crmService.findAllContacts(user.id, query);
  }

  @Get(':id')
  findOne(@CurrentUser() user: any, @Param('id') id: string) {
    return this.crmService.findOneContact(user.id, id);
  }

  @Post()
  create(@CurrentUser() user: any, @Body() body: any) {
    return this.crmService.createContact(user.id, body);
  }

  @Patch(':id')
  update(@CurrentUser() user: any, @Param('id') id: string, @Body() body: any) {
    return this.crmService.updateContact(user.id, id, body);
  }

  @Delete(':id')
  delete(@CurrentUser() user: any, @Param('id') id: string) {
    return this.crmService.deleteContact(user.id, id);
  }

  // ─── Tasks ────────────────────────────────────────────────────────────────
  @Get('tasks/list')
  findAllTasks(@CurrentUser() user: any, @Query() query: any) {
    return this.crmService.findAllTasks(user.id, query);
  }

  @Post('tasks')
  createTask(@CurrentUser() user: any, @Body() body: any) {
    return this.crmService.createTask(user.id, body);
  }

  @Patch('tasks/:id')
  updateTask(@CurrentUser() user: any, @Param('id') id: string, @Body() body: any) {
    return this.crmService.updateTask(user.id, id, body);
  }

  @Delete('tasks/:id')
  deleteTask(@CurrentUser() user: any, @Param('id') id: string) {
    return this.crmService.deleteTask(user.id, id);
  }
}
