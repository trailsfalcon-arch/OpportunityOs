import { PrismaClient, UserRole, UserStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function run() {
  const hash = await bcrypt.hash('Password123!', 12);

  let users = await prisma.user.findMany();
  console.log('Existing users before reset:', users.map(u => ({ id: u.id, email: u.email, role: u.role, status: u.status })));

  if (users.length === 0) {
    await prisma.user.create({
      data: {
        email: 'admin@opportunityos.com',
        passwordHash: hash,
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
        emailVerified: new Date(),
      },
    });
    await prisma.user.create({
      data: {
        email: 'demo@opportunityos.com',
        passwordHash: hash,
        role: UserRole.USER,
        status: UserStatus.ACTIVE,
        emailVerified: new Date(),
      },
    });
    console.log('Created admin@opportunityos.com and demo@opportunityos.com with Password123!');
  } else {
    for (const u of users) {
      await prisma.user.update({
        where: { id: u.id },
        data: {
          passwordHash: hash,
          failedLoginCount: 0,
          lockedUntil: null,
          status: UserStatus.ACTIVE,
          emailVerified: new Date(),
        },
      });
      console.log(`Reset user "${u.email}" password to "Password123!"`);
    }

    const hasDemo = users.some(u => u.email === 'demo@opportunityos.com');
    if (!hasDemo) {
      await prisma.user.create({
        data: {
          email: 'demo@opportunityos.com',
          passwordHash: hash,
          role: UserRole.USER,
          status: UserStatus.ACTIVE,
          emailVerified: new Date(),
        }
      });
      console.log('Created demo@opportunityos.com user with Password123!');
    }
  }
}

run()
  .catch((e) => {
    console.error('Error resetting passwords:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
