import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: string) { return {}; }

  async getSystemConfig() {
    return this.prisma.systemConfig.findMany({ orderBy: { category: 'asc' } });
  }

  async setSystemConfig(key: string, value: any, isSecret = false, category = 'general') {
    return this.prisma.systemConfig.upsert({
      where: { key }, create: { key, value, isSecret, category }, update: { value },
    });
  }

  async getAuditLogs(params: any) {
    const { page = 1, limit = 50, userId, action, resource } = params;
    const where: any = {};
    if (userId) where.userId = userId;
    if (action) where.action = action;
    if (resource) where.resource = resource;
    return this.prisma.paginate(this.prisma.auditLog, { where, orderBy: { createdAt: 'desc' } }, { page, limit });
  }

  async getFeatureFlags() {
    return this.prisma.featureFlag.findMany({ orderBy: { key: 'asc' } });
  }

  async toggleFeatureFlag(key: string, isEnabled: boolean) {
    return this.prisma.featureFlag.upsert({
      where: { key }, create: { key, name: key, isEnabled }, update: { isEnabled },
    });
  }

  async getPromptTemplates() {
    return this.prisma.promptTemplate.findMany({ where: { isActive: true }, orderBy: { agentType: 'asc' } });
  }
}
