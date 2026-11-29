import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { GatewayLogger } from '../observability/gateway-logger.service';

interface VerifiedSearchUser {
  sub: string;
  email: string;
  sid: string;
  level: string;
}

interface VerifiedSearchRequest extends Request {
  user?: VerifiedSearchUser;
}

@Injectable()
export class VerifiedSearchGuard implements CanActivate {
  private readonly accessSecret: string;

  constructor(
    private readonly jwtService: JwtService,
    configService: ConfigService,
    private readonly logger: GatewayLogger,
  ) {
    this.accessSecret = configService.getOrThrow<string>('JWT_ACCESS_SECRET');
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<VerifiedSearchRequest>();
    const [scheme, token] = request.headers.authorization?.split(' ') ?? [];
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      this.logger.warn('verified_search.rejected', 'VerifiedSearchGuard', {
        reason: 'bearer_token_missing',
      });
      throw new UnauthorizedException('A bearer access token is required.');
    }

    let user: VerifiedSearchUser;
    try {
      user = await this.jwtService.verifyAsync<VerifiedSearchUser>(token, {
        secret: this.accessSecret,
        algorithms: ['HS256'],
      });
    } catch {
      this.logger.warn('verified_search.rejected', 'VerifiedSearchGuard', {
        reason: 'token_invalid_or_expired',
      });
      throw new UnauthorizedException('The access token is invalid or expired.');
    }

    if (
      !user ||
      typeof user.sub !== 'string' ||
      typeof user.email !== 'string' ||
      typeof user.sid !== 'string' ||
      typeof user.level !== 'string'
    ) {
      this.logger.warn('verified_search.rejected', 'VerifiedSearchGuard', {
        reason: 'token_claims_invalid',
      });
      throw new UnauthorizedException('The access token is invalid.');
    }
    if (user.level !== 'verified') {
      this.logger.warn('verified_search.rejected', 'VerifiedSearchGuard', {
        reason: 'account_not_verified',
      });
      throw new ForbiddenException(
        'A verified traveller account is required to search.',
      );
    }

    request.user = user;
    this.logger.info('verified_search.accepted', 'VerifiedSearchGuard');
    return true;
  }
}
