import { Controller, Post, Get, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AiService } from './ai.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AIAgentType } from '@prisma/client';

@ApiTags('ai')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('run')
  run(
    @CurrentUser() u: any,
    @Body() body: { agentType?: AIAgentType; message: string; context?: any; sessionId?: string },
  ) {
    return this.aiService.runAgent(
      u.id,
      body.agentType || AIAgentType.CAREER_COACH,
      body.message,
      body.context,
      body.sessionId,
    );
  }

  @Post('chat')
  chat(
    @CurrentUser() u: any,
    @Body() body: { agentType?: AIAgentType; message: string; context?: any; sessionId?: string },
  ) {
    return this.aiService.runAgent(
      u.id,
      body.agentType || AIAgentType.CAREER_COACH,
      body.message,
      body.context,
      body.sessionId,
    );
  }

  @Get('sessions')
  getSessions(@CurrentUser() u: any) {
    return this.aiService.getSessions(u.id);
  }

  @Get('sessions/:id')
  getSession(@CurrentUser() u: any, @Param('id') id: string) {
    return this.aiService.getSession(u.id, id);
  }

  @Delete('sessions/:id')
  deleteSession(@CurrentUser() u: any, @Param('id') id: string) {
    return this.aiService.deleteSession(u.id, id);
  }
}
