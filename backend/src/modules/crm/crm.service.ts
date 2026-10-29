import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';

@Injectable()
export class CrmService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Contacts ─────────────────────────────────────────────────────────────
  async findAllContacts(userId: string, params: { q?: string } = {}) {
    const where: any = { userId };
    if (params.q) {
      where.OR = [
        { firstName: { contains: params.q, mode: 'insensitive' } },
        { lastName: { contains: params.q, mode: 'insensitive' } },
        { email: { contains: params.q, mode: 'insensitive' } },
        { company: { contains: params.q, mode: 'insensitive' } },
        { title: { contains: params.q, mode: 'insensitive' } },
      ];
    }
    return this.prisma.crmContact.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      include: {
        lead: true,
        tasks: true,
      },
    });
  }

  async findOneContact(userId: string, id: string) {
    const contact = await this.prisma.crmContact.findFirst({
      where: { id, userId },
      include: {
        lead: true,
        tasks: true,
        contactNotes: true,
      },
    });
    if (!contact) throw new NotFoundException('Contact not found');
    return contact;
  }

  async createContact(userId: string, data: any) {
    return this.prisma.crmContact.create({
      data: {
        userId,
        firstName: data.firstName,
        lastName: data.lastName || null,
        email: data.email || null,
        phone: data.phone || null,
        title: data.title || null,
        company: data.company || null,
        linkedinUrl: data.linkedinUrl || null,
        notes: data.notes || null,
        leadId: data.leadId || null,
        tags: Array.isArray(data.tags) ? data.tags : data.tags ? [data.tags] : [],
      },
    });
  }

  async updateContact(userId: string, id: string, data: any) {
    await this.findOneContact(userId, id);
    return this.prisma.crmContact.update({
      where: { id },
      data,
    });
  }

  async deleteContact(userId: string, id: string) {
    await this.findOneContact(userId, id);
    await this.prisma.crmContact.delete({ where: { id } });
    return { success: true };
  }

  // ─── Tasks ────────────────────────────────────────────────────────────────
  async findAllTasks(userId: string, params: { status?: any } = {}) {
    const where: any = { userId };
    if (params.status) where.status = params.status;
    return this.prisma.task.findMany({
      where,
      orderBy: { dueDate: 'asc' },
      include: {
        contact: true,
        lead: true,
        application: true,
      },
    });
  }

  async createTask(userId: string, data: any) {
    return this.prisma.task.create({
      data: {
        userId,
        title: data.title,
        description: data.description || null,
        priority: data.priority || 'MEDIUM',
        status: data.status || 'TODO',
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        contactId: data.contactId || null,
        leadId: data.leadId || null,
        applicationId: data.applicationId || null,
      },
    });
  }

  async updateTask(userId: string, id: string, data: any) {
    const task = await this.prisma.task.findFirst({ where: { id, userId } });
    if (!task) throw new NotFoundException('Task not found');
    return this.prisma.task.update({
      where: { id },
      data: {
        ...data,
        completedAt: data.status === 'DONE' && !task.completedAt ? new Date() : undefined,
      },
    });
  }

  async deleteTask(userId: string, id: string) {
    const task = await this.prisma.task.findFirst({ where: { id, userId } });
    if (!task) throw new NotFoundException('Task not found');
    await this.prisma.task.delete({ where: { id } });
    return { success: true };
  }
}
