import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('admin')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('config') getConfig() { return this.adminService.getSystemConfig(); }
  @Post('config') setConfig(@Body() b: { key: string; value: any; category?: string }) {
    return this.adminService.setSystemConfig(b.key, b.value, false, b.category);
  }
  @Get('audit-logs') getAuditLogs(@Query() q: any) { return this.adminService.getAuditLogs(q); }
  @Get('feature-flags') getFlags() { return this.adminService.getFeatureFlags(); }
  @Patch('feature-flags/:key') toggleFlag(@Param('key') key: string, @Body('isEnabled') val: boolean) {
    return this.adminService.toggleFeatureFlag(key, val);
  }
  @Get('prompt-templates') getPrompts() { return this.adminService.getPromptTemplates(); }
}
