import { Module } from '@nestjs/common';
import { JobSourcesController } from './job-sources.controller';
import { JobSourcesService } from './job-sources.service';
import { CryptoService } from '../../common/crypto/crypto.service';
import { DatabaseModule } from '../../infrastructure/database/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [JobSourcesController],
  providers: [JobSourcesService, CryptoService],
  exports: [JobSourcesService],
})
export class JobSourcesModule {}
