import { Module } from '@nestjs/common';
import { FreelanceController } from './freelance.controller';
import { FreelanceService } from './freelance.service';
import { DatabaseModule } from '../../infrastructure/database/database.module';
import { AIGatewayModule } from '../../infrastructure/ai/ai-gateway.module';
import { AiProvidersModule } from '../ai-providers/ai-providers.module';

@Module({
  imports: [DatabaseModule, AIGatewayModule, AiProvidersModule],
  controllers: [FreelanceController],
  providers: [FreelanceService],
  exports: [FreelanceService],
})
export class FreelanceModule {}
