import { Controller, Get, Patch, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('notifications')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get() findAll(@CurrentUser() u: any) { return this.notificationsService.findAll(u.id); }
  @Patch(':id/read') markRead(@Param('id') id: string, @CurrentUser() u: any) { return this.notificationsService.markRead(id, u.id); }
  @Patch('read-all') markAllRead(@CurrentUser() u: any) { return this.notificationsService.markAllRead(u.id); }
}
