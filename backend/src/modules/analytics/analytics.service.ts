import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboardStats(userId: string) {
    const [
      applications, interviews, leads, freelanceProposals, aiSessions, tasks
    ] = await Promise.all([
      this.prisma.application.count({ where: { userId } }),
      this.prisma.interview.count({ where: { application: { userId } } }),
      this.prisma.lead.count({ where: { userId } }),
      this.prisma.freelanceProposal.count({ where: { userId } }),
      this.prisma.aISession.count({ where: { userId } }),
      this.prisma.task.count({ where: { userId, status: 'TODO' } }),
    ]);

    const appsByStatus = await this.prisma.application.groupBy({
      by: ['status'], where: { userId }, _count: { status: true },
    });

    const leadsByStatus = await this.prisma.lead.groupBy({
      by: ['status'], where: { userId }, _count: { status: true },
    });

    const recentActivity = await this.prisma.activity.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    return {
      overview: { applications, interviews, leads, freelanceProposals, aiSessions, pendingTasks: tasks },
      applicationsByStatus: Object.fromEntries(appsByStatus.map(a => [a.status, a._count.status])),
      leadsByStatus: Object.fromEntries(leadsByStatus.map(l => [l.status, l._count.status])),
      recentActivity,
    };
  }

  async getAdminStats() {
    const [totalUsers, activeUsers, totalJobs, totalLeads, totalAiSessions] = await Promise.all([
      this.prisma.user.count({ where: { deletedAt: null } }),
      this.prisma.user.count({ where: { deletedAt: null, status: 'ACTIVE' } }),
      this.prisma.job.count({ where: { isActive: true } }),
      this.prisma.lead.count(),
      this.prisma.aISession.count(),
    ]);

    const aiUsageByAgent = await this.prisma.aISession.groupBy({
      by: ['agentType'], _count: { agentType: true }, _sum: { tokenUsed: true, costUsd: true },
    });

    return { totalUsers, activeUsers, totalJobs, totalLeads, totalAiSessions, aiUsageByAgent };
  }

  async findAll(userId: string) {
    return this.getDashboardStats(userId);
  }
}
