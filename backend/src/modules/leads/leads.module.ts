import { Module } from '@nestjs/common';
import { LeadsController } from './leads.controller';
import { LeadsService } from './leads.service';
import { DatabaseModule } from '../../infrastructure/database/database.module';
import { AIGatewayModule } from '../../infrastructure/ai/ai-gateway.module';
import { AiProvidersModule } from '../ai-providers/ai-providers.module';
import { SettingsModule } from '../settings/settings.module';

@Module({
  imports: [DatabaseModule, AIGatewayModule, AiProvidersModule, SettingsModule],
  controllers: [LeadsController],
  providers: [LeadsService],
  exports: [LeadsService],
})
export class LeadsModule {}
