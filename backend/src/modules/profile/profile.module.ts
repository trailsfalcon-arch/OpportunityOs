import { Module } from '@nestjs/common';
import { ProfileController } from './profile.controller';
import { ProfileService } from './profile.service';
import { CareerParserService } from './career-parser.service';
import { AiProvidersModule } from '../ai-providers/ai-providers.module';
import { DatabaseModule } from '../../infrastructure/database/database.module';

@Module({
  imports: [DatabaseModule, AiProvidersModule],
  controllers: [ProfileController],
  providers: [ProfileService, CareerParserService],
  exports: [ProfileService, CareerParserService],
})
export class ProfileModule {}
