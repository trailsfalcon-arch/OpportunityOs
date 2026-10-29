import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async findOne(userId: string) {
    let profile = await this.prisma.userProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      profile = await this.prisma.userProfile.create({
        data: {
          userId,
          firstName: user?.email.split('@')[0] || 'User',
          lastName: '',
        },
      });
    }

    return profile;
  }

  async findOneFull(userId: string) {
    const profile = await this.findOne(userId);
    const [skills, experiences, education, languages] = await Promise.all([
      this.prisma.userSkill.findMany({ where: { profileId: profile.id }, orderBy: { proficiency: 'desc' } }),
      this.prisma.workExperience.findMany({ where: { profileId: profile.id }, orderBy: { startDate: 'desc' } }),
      this.prisma.education.findMany({ where: { profileId: profile.id }, orderBy: { startDate: 'desc' } }),
      this.prisma.userLanguage.findMany({ where: { profileId: profile.id } }),
    ]);
    return { ...profile, skills, experiences, education, languages };
  }

  async update(userId: string, data: any) {
    await this.findOne(userId);
    return this.prisma.userProfile.update({
      where: { userId },
      data,
    });
  }
}
