import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { addMinutes, addDays } from 'date-fns';

import { PrismaService } from '../../infrastructure/database/prisma.service';
import { TokenService } from './token.service';
import { UsersService } from '../users/users.service';
import {
  RegisterDto,
  LoginDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  ChangePasswordDto,
} from './dto';
import type { AuthTokens, OAuthProfile, JwtPayload } from './auth.types';
import { Prisma, UserRole, UserStatus } from '@prisma/client';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly BCRYPT_ROUNDS = 12;
  private readonly MAX_FAILED_ATTEMPTS = 5;
  private readonly LOCKOUT_MINUTES = 15;

  constructor(
    private readonly prisma: PrismaService,
    private readonly tokenService: TokenService,
    private readonly usersService: UsersService,
    private readonly config: ConfigService,
    private readonly events: EventEmitter2,
  ) {}

  // ─── Registration ─────────────────────────────────────────────────────────────

  async register(dto: RegisterDto): Promise<AuthTokens> {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, this.BCRYPT_ROUNDS);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        passwordHash,
        role: UserRole.USER,
        status: UserStatus.PENDING_VERIFICATION,
        profile: {
          create: {
            firstName: dto.firstName,
            lastName: dto.lastName,
          },
        },
      },
      include: { profile: true },
    });

    // Create email verification token
    await this.createEmailVerification(user.id);

    this.events.emit('user.registered', { userId: user.id, email: user.email });
    this.logger.log(`New user registered: ${user.email}`);

    const tokens = await this.tokenService.generateTokens(user);
    return tokens;
  }

  // ─── Local Login ──────────────────────────────────────────────────────────────

  async validateLocalUser(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase(), deletedAt: null },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Check lockout
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const minutes = Math.ceil(
        (user.lockedUntil.getTime() - Date.now()) / 60000,
      );
      throw new UnauthorizedException(
        `Account locked. Try again in ${minutes} minutes.`,
      );
    }

    if (!user.passwordHash) {
      throw new UnauthorizedException(
        'Please sign in with your social account',
      );
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);

    if (!isValid) {
      await this.handleFailedLogin(user);
      throw new UnauthorizedException('Invalid email or password');
    }

    // Reset failed attempts on success
    await this.prisma.user.update({
      where: { id: user.id },
      data: { failedLoginCount: 0, lockedUntil: null },
    });

    return user;
  }

  async login(user: any, ipAddress?: string, userAgent?: string): Promise<AuthTokens> {
    if (user.status === UserStatus.SUSPENDED) {
      throw new UnauthorizedException('Your account has been suspended');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date(), loginCount: { increment: 1 } },
    });

    this.events.emit('user.loggedIn', {
      userId: user.id,
      ipAddress,
      userAgent,
    });

    return this.tokenService.generateTokens(user, ipAddress, userAgent);
  }

  // ─── OAuth ────────────────────────────────────────────────────────────────────

  async handleOAuthLogin(profile: OAuthProfile): Promise<AuthTokens> {
    const { provider, providerId, email, firstName, lastName, avatarUrl } =
      profile;

    // Check for existing OAuth account
    const existingOAuth = await this.prisma.oAuthAccount.findUnique({
      where: { provider_providerId: { provider, providerId } },
      include: { user: true },
    });

    if (existingOAuth) {
      return this.login(existingOAuth.user);
    }

    // Check for existing user by email
    let user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (user) {
      // Link OAuth to existing account
      await this.prisma.oAuthAccount.create({
        data: { userId: user.id, provider, providerId, profile: profile.raw as Prisma.InputJsonValue },
      });
    } else {
      // Create new user
      user = await this.prisma.user.create({
        data: {
          email: email.toLowerCase(),
          emailVerified: new Date(),
          status: UserStatus.ACTIVE,
          role: UserRole.USER,
          oauthAccounts: {
            create: { provider, providerId, profile: profile.raw as Prisma.InputJsonValue },
          },
          profile: {
            create: {
              firstName,
              lastName: lastName ?? '',
              avatarUrl,
            },
          },
        },
      });
    }

    this.events.emit('user.oauthLogin', { userId: user.id, provider });
    return this.login(user);
  }

  // ─── Token Refresh ────────────────────────────────────────────────────────────

  async refreshTokens(
    userId: string,
    refreshToken: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<AuthTokens> {
    return this.tokenService.refreshTokens(
      userId,
      refreshToken,
      ipAddress,
      userAgent,
    );
  }

  // ─── Logout ───────────────────────────────────────────────────────────────────

  async logout(userId: string, refreshToken: string): Promise<void> {
    await this.tokenService.revokeRefreshToken(refreshToken);
    this.events.emit('user.loggedOut', { userId });
  }

  async logoutAll(userId: string): Promise<void> {
    await this.tokenService.revokeAllUserTokens(userId);
    this.events.emit('user.loggedOutAll', { userId });
  }

  // ─── Email Verification ───────────────────────────────────────────────────────

  async verifyEmail(token: string): Promise<void> {
    const record = await this.prisma.emailVerification.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!record || record.expiresAt < new Date()) {
      throw new BadRequestException('Invalid or expired verification token');
    }

    if (record.usedAt) {
      throw new BadRequestException('Token already used');
    }

    await this.prisma.$transaction([
      this.prisma.emailVerification.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.user.update({
        where: { id: record.userId },
        data: {
          emailVerified: new Date(),
          status: UserStatus.ACTIVE,
        },
      }),
    ]);

    this.events.emit('user.emailVerified', { userId: record.userId });
  }

  async resendVerification(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) return; // Don't reveal if email exists
    if (user.emailVerified) return;

    await this.createEmailVerification(user.id);
    this.events.emit('user.verificationResent', { userId: user.id, email });
  }

  // ─── Password Reset ───────────────────────────────────────────────────────────

  async forgotPassword(dto: ForgotPasswordDto): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (!user) return; // Don't reveal if email exists

    const token = uuidv4();
    const tokenHash = await bcrypt.hash(token, 10);

    await this.prisma.passwordReset.create({
      data: {
        userId: user.id,
        token: tokenHash,
        expiresAt: addMinutes(new Date(), 30),
      },
    });

    this.events.emit('user.passwordResetRequested', {
      userId: user.id,
      email: user.email,
      token,
    });
  }

  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    // Find all valid reset records and check against the provided token
    const records = await this.prisma.passwordReset.findMany({
      where: {
        expiresAt: { gt: new Date() },
        usedAt: null,
      },
    });

    let validRecord: (typeof records)[number] | null = null;
    for (const record of records) {
      const isMatch = await bcrypt.compare(dto.token, record.token);
      if (isMatch) {
        validRecord = record;
        break;
      }
    }

    if (!validRecord) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const passwordHash = await bcrypt.hash(dto.password, this.BCRYPT_ROUNDS);

    await this.prisma.$transaction([
      this.prisma.passwordReset.update({
        where: { id: validRecord.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.user.update({
        where: { id: validRecord.userId },
        data: { passwordHash },
      }),
    ]);

    // Revoke all existing refresh tokens
    await this.tokenService.revokeAllUserTokens(validRecord.userId);
    this.events.emit('user.passwordReset', { userId: validRecord.userId });
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<void> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
    });

    if (!user.passwordHash) {
      throw new BadRequestException('No password set for this account');
    }

    const isValid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!isValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, this.BCRYPT_ROUNDS);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    await this.tokenService.revokeAllUserTokens(userId);
    this.events.emit('user.passwordChanged', { userId });
  }

  // ─── Private Helpers ──────────────────────────────────────────────────────────

  private async handleFailedLogin(user: any): Promise<void> {
    const failedCount = user.failedLoginCount + 1;
    const shouldLock = failedCount >= this.MAX_FAILED_ATTEMPTS;

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginCount: failedCount,
        lockedUntil: shouldLock
          ? addMinutes(new Date(), this.LOCKOUT_MINUTES)
          : null,
      },
    });
  }

  private async createEmailVerification(userId: string): Promise<void> {
    const token = uuidv4();

    await this.prisma.emailVerification.create({
      data: {
        userId,
        token,
        expiresAt: addDays(new Date(), 1),
      },
    });

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    this.events.emit('user.verificationCreated', {
      userId,
      email: user?.email,
      token,
    });
  }
}
