import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { AiProvidersService } from './ai-providers.service';
import { CreateAiProviderDto } from './dto/create-ai-provider.dto';
import { UpdateAiProviderDto } from './dto/update-ai-provider.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@UseGuards(JwtAuthGuard)
@Controller('ai-providers')
export class AiProvidersController {
  constructor(private readonly service: AiProvidersService) {}

  /** Catalog of provider presets for the UI (NVIDIA, Ollama, Groq, …). */
  @Get('presets')
  presets() {
    return this.service.presets();
  }

  /** Which provider is currently effective for this user (default or env fallback). */
  @Get('status')
  status(@CurrentUser() user: any) {
    return this.service.status(user.id);
  }

  @Get()
  list(@CurrentUser() user: any) {
    return this.service.list(user.id);
  }

  @Post()
  create(@CurrentUser() user: any, @Body() dto: CreateAiProviderDto) {
    return this.service.create(user.id, dto);
  }

  @Patch(':id')
  update(@CurrentUser() user: any, @Param('id') id: string, @Body() dto: UpdateAiProviderDto) {
    return this.service.update(user.id, id, dto);
  }

  @Post(':id/default')
  setDefault(@CurrentUser() user: any, @Param('id') id: string) {
    return this.service.setDefault(user.id, id);
  }

  @Post(':id/test')
  test(@CurrentUser() user: any, @Param('id') id: string) {
    return this.service.test(user.id, id);
  }

  @Delete(':id')
  remove(@CurrentUser() user: any, @Param('id') id: string) {
    return this.service.remove(user.id, id);
  }
}
