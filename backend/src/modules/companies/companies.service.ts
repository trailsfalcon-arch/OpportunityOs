import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';

@Injectable()
export class CompaniesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(params: {
    category?: string;
    country?: string;
    industry?: string;
    q?: string;
    page?: number;
    limit?: number;
  } = {}) {
    const { category, country, industry, q, page = 1, limit = 50 } = params;
    const where: any = { isActive: true };
    if (category) where.category = category;
    if (country) where.country = { equals: country, mode: 'insensitive' };
    if (industry) where.industry = { contains: industry, mode: 'insensitive' };
    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { industry: { contains: q, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.company.findMany({
        where,
        orderBy: [{ rank: 'asc' }, { name: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.company.count({ where }),
    ]);

    return { data, meta: { total, page, limit } };
  }

  async categories() {
    const rows = await this.prisma.company.groupBy({
      by: ['category'],
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
    });
    return rows.map((r) => ({ category: r.category, count: r._count.id }));
  }

  async countries() {
    const rows = await this.prisma.company.groupBy({
      by: ['country'],
      _count: { id: true },
      where: { country: { not: null } },
      orderBy: { _count: { id: 'desc' } },
    });
    return rows.map((r) => ({ country: r.country, count: r._count.id }));
  }

  async stats() {
    const total = await this.prisma.company.count({ where: { isActive: true } });
    const cats = await this.categories();
    return { total, categories: cats };
  }
}
