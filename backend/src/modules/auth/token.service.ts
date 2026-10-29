import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { addSeconds, parseISO } from 'date-fns';

import { PrismaService } from '../../infrastructure/database/prisma.service';
import type { AuthTokens, JwtPayload } from './auth.types';

@Injectable()
export class TokenService {
  private readonly logger = new Logger(TokenService.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async generateTokens(
    user: { id: string; email: string; role: string },
    ipAddress?: string,
    userAgent?: string,
  ): Promise<AuthTokens> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload);

    // Refresh token with token family (for rotation)
    const family = uuidv4();
    const rawRefreshToken = uuidv4();
    const refreshTokenHash = await bcrypt.hash(rawRefreshToken, 10);

    const refreshExpiresIn = this.config.get<string>('jwt.refreshExpiresIn', '7d');
    const refreshExpiresInSeconds = this.parseDuration(refreshExpiresIn);

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: refreshTokenHash,
        family,
        expiresAt: new Date(Date.now() + refreshExpiresInSeconds * 1000),
        ipAddress,
        userAgent,
      },
    });

    const accessExpiresIn = this.config.get<string>('jwt.expiresIn', '15m');

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      expiresIn: this.parseDuration(accessExpiresIn),
      tokenType: 'Bearer',
    };
  }

  async refreshTokens(
    userId: string,
    rawRefreshToken: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<AuthTokens> {
    // Find all non-revoked tokens for user that haven't expired
    const tokens = await this.prisma.refreshToken.findMany({
      where: {
        userId,
        isRevoked: false,
        expiresAt: { gt: new Date() },
      },
      include: { user: true },
    });

    let validToken: (typeof tokens)[number] | null = null;
    for (const token of tokens) {
      const isMatch = await bcrypt.compare(rawRefreshToken, token.tokenHash);
      if (isMatch) {
        validToken = token;
        break;
      }
    }

    if (!validToken) {
      // Token reuse detected — revoke entire family
      await this.revokeTokenFamily(userId, rawRefreshToken);
      throw new UnauthorizedException('Refresh token is invalid or expired');
    }

    // Rotate: revoke old token, issue new one
    await this.prisma.refreshToken.update({
      where: { id: validToken.id },
      data: { isRevoked: true },
    });

    return this.generateTokens(validToken.user, ipAddress, userAgent);
  }

  async revokeRefreshToken(rawRefreshToken: string): Promise<void> {
    const tokens = await this.prisma.refreshToken.findMany({
      where: { isRevoked: false },
    });

    for (const token of tokens) {
      const isMatch = await bcrypt.compare(rawRefreshToken, token.tokenHash);
      if (isMatch) {
        await this.prisma.refreshToken.update({
          where: { id: token.id },
          data: { isRevoked: true },
        });
        return;
      }
    }
  }

  async revokeAllUserTokens(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, isRevoked: false },
      data: { isRevoked: true },
    });
  }

  async verifyAccessToken(token: string): Promise<JwtPayload> {
    try {
      return this.jwtService.verify<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException('Invalid access token');
    }
  }

  async verifyRefreshToken(token: string): Promise<JwtPayload> {
    try {
      return this.jwtService.verify<JwtPayload>(token, {
        secret: this.config.get<string>('jwt.refreshSecret'),
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  private async revokeTokenFamily(userId: string, rawToken: string): Promise<void> {
    // Revoke all tokens for the user as a security measure
    await this.revokeAllUserTokens(userId);
    this.logger.warn(`Token reuse detected for user ${userId}. All tokens revoked.`);
  }

  private parseDuration(duration: string): number {
    const unit = duration.slice(-1);
    const value = parseInt(duration.slice(0, -1));

    switch (unit) {
      case 's': return value;
      case 'm': return value * 60;
      case 'h': return value * 3600;
      case 'd': return value * 86400;
      default: return 900; // 15 minutes default
    }
  }
}
