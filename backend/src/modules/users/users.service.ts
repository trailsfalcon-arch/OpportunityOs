import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { UserRole, UserStatus } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id, deletedAt: null },
      select: {
        id: true, email: true, role: true, status: true,
        emailVerified: true, lastLoginAt: true, loginCount: true,
        createdAt: true, tenantId: true,
        profile: { select: { firstName: true, lastName: true, avatarUrl: true, headline: true } },
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email: email.toLowerCase(), deletedAt: null } });
  }

  async findAll(params: { page?: number; limit?: number; search?: string; role?: UserRole; status?: UserStatus }) {
    const { page = 1, limit = 20, search, role, status } = params;
    const where: any = { deletedAt: null };
    if (search) where.OR = [{ email: { contains: search, mode: 'insensitive' } }];
    if (role) where.role = role;
    if (status) where.status = status;
    return this.prisma.paginate(this.prisma.user, { where }, { page, limit });
  }

  async updateRole(id: string, role: UserRole) {
    return this.prisma.user.update({ where: { id }, data: { role } });
  }

  async updateStatus(id: string, status: UserStatus) {
    return this.prisma.user.update({ where: { id }, data: { status } });
  }

  async softDelete(id: string) {
    return this.prisma.user.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async getStats() {
    const [total, active, admins, newThisMonth] = await Promise.all([
      this.prisma.user.count({ where: { deletedAt: null } }),
      this.prisma.user.count({ where: { deletedAt: null, status: UserStatus.ACTIVE } }),
      this.prisma.user.count({ where: { deletedAt: null, role: { in: [UserRole.ADMIN, UserRole.SUPER_ADMIN] } } }),
      this.prisma.user.count({
        where: { deletedAt: null, createdAt: { gte: new Date(new Date().setDate(1)) } },
      }),
    ]);
    return { total, active, admins, newThisMonth };
  }
}
