import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: string) {
    return this.prisma.notification.findMany({
      where: { userId }, orderBy: { createdAt: 'desc' }, take: 50,
    });
  }

  async markRead(id: string, userId: string) {
    return this.prisma.notification.update({ where: { id, userId }, data: { readAt: new Date() } });
  }

  async markAllRead(userId: string) {
    return this.prisma.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
  }

  async create(userId: string, type: string, title: string, body?: string, data?: any) {
    return this.prisma.notification.create({ data: { userId, type, title, body, data } });
  }
}
