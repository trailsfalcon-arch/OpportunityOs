import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';
import { APP_GUARD } from '@nestjs/core';
import { CacheModule } from '@nestjs/cache-manager';

// ─── Infrastructure Modules ───────────────────────────────────────────────────
import { DatabaseModule } from './infrastructure/database/database.module';
import { SearchModule } from './infrastructure/search/search.module';
import { AIGatewayModule } from './infrastructure/ai/ai-gateway.module';
import { StorageModule } from './infrastructure/storage/storage.module';

// ─── Feature Modules ──────────────────────────────────────────────────────────
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ProfileModule } from './modules/profile/profile.module';
import { ResumeModule } from './modules/resume/resume.module';
import { JobsModule } from './modules/jobs/jobs.module';
import { FreelanceModule } from './modules/freelance/freelance.module';
import { LeadsModule } from './modules/leads/leads.module';
import { CrmModule } from './modules/crm/crm.module';
import { AiModule } from './modules/ai/ai.module';
import { AiProvidersModule } from './modules/ai-providers/ai-providers.module';
import { JobSourcesModule } from './modules/job-sources/job-sources.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { AdminModule } from './modules/admin/admin.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { SettingsModule } from './modules/settings/settings.module';
import { CompaniesModule } from './modules/companies/companies.module';

// ─── Common ───────────────────────────────────────────────────────────────────
import { HealthModule } from './common/health/health.module';
import { LoggerMiddleware } from './common/middlewares/logger.middleware';
import { TenantMiddleware } from './common/middlewares/tenant.middleware';
import appConfig from './config/app.config';
import databaseConfig from './config/database.config';
import redisConfig from './config/redis.config';
import jwtConfig from './config/jwt.config';
import aiConfig from './config/ai.config';
import storageConfig from './config/storage.config';

@Module({
  imports: [
    // ─── Config ────────────────────────────────────────────────────────────────
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
      load: [appConfig, databaseConfig, redisConfig, jwtConfig, aiConfig, storageConfig],
      expandVariables: true,
    }),

    // ─── Rate Limiting ─────────────────────────────────────────────────────────
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        throttlers: [
          {
            name: 'short',
            ttl: 1000,
            limit: 10,
          },
          {
            name: 'medium',
            ttl: config.get<number>('app.rateLimitTtl', 60) * 1000,
            limit: config.get<number>('app.rateLimitMax', 100),
          },
        ],
      }),
    }),

    // ─── Cache (in-memory — no Redis needed for local/no-Docker) ────────────────
    CacheModule.register({
      isGlobal: true,
      ttl: 60 * 1000, // 60 seconds default
    }),

    // ─── Events & Scheduling ───────────────────────────────────────────────────
    EventEmitterModule.forRoot({ wildcard: true, delimiter: '.' }),
    ScheduleModule.forRoot(),

    // ─── Infrastructure ────────────────────────────────────────────────────────
    // QueueModule (BullMQ/Redis) intentionally omitted for the no-Docker local
    // setup — no queue processors exist yet. Re-add when background jobs land.
    DatabaseModule,
    SearchModule,
    AIGatewayModule,
    StorageModule,

    // ─── Feature Modules ───────────────────────────────────────────────────────
    AuthModule,
    UsersModule,
    ProfileModule,
    ResumeModule,
    JobsModule,
    FreelanceModule,
    LeadsModule,
    CrmModule,
    AiModule,
    AiProvidersModule,
    JobSourcesModule,
    AnalyticsModule,
    AdminModule,
    NotificationsModule,
    SettingsModule,
    CompaniesModule,
    HealthModule,
  ],
  providers: [
    // Global rate limit guard
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(LoggerMiddleware, TenantMiddleware)
      .forRoutes('*');
  }
}
