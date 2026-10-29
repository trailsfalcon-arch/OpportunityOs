import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { SettingsService } from './settings.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@UseGuards(JwtAuthGuard)
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get('integrations')
  getIntegrations(@CurrentUser() user: any) {
    return this.settingsService.getIntegrationStatus(user.id);
  }

  @Post('integrations')
  updateIntegrations(@CurrentUser() user: any, @Body() body: Record<string, string>) {
    return this.settingsService.updateIntegrations(user.id, body);
  }
}
