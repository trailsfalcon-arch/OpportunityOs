import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-github2';
import { ConfigService } from '@nestjs/config';
import { OAuthProvider } from '@prisma/client';

@Injectable()
export class GitHubStrategy extends PassportStrategy(Strategy, 'github') {
  constructor(config: ConfigService) {
    super({
      clientID: config.get<string>('oauth.githubClientId') ?? 'placeholder',
      clientSecret: config.get<string>('oauth.githubClientSecret') ?? 'placeholder',
      callbackURL: `${config.get('app.apiUrl')}/api/v1/auth/github/callback`,
      scope: ['user:email'],
    });
  }

  async validate(accessToken: string, refreshToken: string, profile: any, done: Function) {
    const email = profile.emails?.[0]?.value ?? `${profile.username}@github.noemail`;
    done(null, {
      provider: OAuthProvider.GITHUB,
      providerId: profile.id,
      email,
      firstName: profile.displayName?.split(' ')[0] ?? profile.username,
      lastName: profile.displayName?.split(' ').slice(1).join(' '),
      avatarUrl: profile.photos?.[0]?.value,
      raw: profile._json,
    });
  }
}
