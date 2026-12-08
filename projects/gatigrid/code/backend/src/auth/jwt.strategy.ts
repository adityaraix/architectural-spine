import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../infrastructure/prisma/prisma.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
      ignoreExpiration: false,
    });
  }

  async validate(payload: any) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        platformRole: true,
        status: true,
        emailVerified: true,
        memberships: {
          where: { status: 'ACTIVE' },
          select: {
            id: true,
            role: true,
            companyId: true,
            company: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    if (!user || user.status !== 'ACTIVE' || !user.emailVerified) {
      throw new UnauthorizedException('Invalid user');
    }

    // Get the primary company membership (first active one)
    const primaryMembership = user.memberships[0];
    if (!primaryMembership) {
      throw new UnauthorizedException('No active company membership');
    }

    const result = {
      sub: user.id,
      userId: user.id,
      email: user.email,
      platformRole: user.platformRole,
      memberId: primaryMembership.id,
      companyId: primaryMembership.companyId,
      role: primaryMembership.role,
      company: primaryMembership.company,
    };

    return result;
  }
}
