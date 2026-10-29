import { Module } from '@nestjs/common';
import { AiProvidersController } from './ai-providers.controller';
import { AiProvidersService } from './ai-providers.service';
import { CryptoService } from '../../common/crypto/crypto.service';
import { DatabaseModule } from '../../infrastructure/database/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [AiProvidersController],
  providers: [AiProvidersService, CryptoService],
  exports: [AiProvidersService],
})
export class AiProvidersModule {}
