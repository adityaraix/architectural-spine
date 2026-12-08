import { Injectable, UnauthorizedException, BadRequestException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../infrastructure/prisma/prisma.service';
import { EmailService } from '../common/services/email.service';
import { comparePassword, hashPassword } from '../common/utils/password.util';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { RecordStatus } from '@prisma/client';
import * as crypto from 'crypto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly emailService: EmailService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        password: true,
        platformRole: true,
        status: true,
        emailVerified: true,
        memberships: {
          where: { status: RecordStatus.ACTIVE },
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

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.status !== RecordStatus.ACTIVE) {
      throw new UnauthorizedException('Account is suspended');
    }

    if (!user.emailVerified) {
      throw new UnauthorizedException('Please verify your email address before logging in');
    }

    const isValid = await comparePassword(dto.password, user.password);
    if (!isValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Update last login
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // Generate tokens
    const payload = {
      sub: user.id,
      email: user.email,
      platformRole: user.platformRole,
      memberId: user.memberships[0]?.id,
      companyId: user.memberships[0]?.companyId,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.configService.get('JWT_SECRET'),
      expiresIn: this.configService.get('JWT_ACCESS_EXPIRES_IN'),
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.configService.get('JWT_REFRESH_SECRET'),
      expiresIn: this.configService.get('JWT_REFRESH_EXPIRES_IN'),
    });

    // Store refresh token
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 3); // 3 days

    await this.prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt,
      },
    });

    // Clean up expired refresh tokens
    await this.cleanupExpiredTokens(user.id);

    const response = {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.memberships[0]?.role || 'EMPLOYEE',
        company: user.memberships[0]?.company,
        companyId: user.memberships[0]?.companyId,
      },
    };

    return response;
  }

  async refresh(dto: RefreshTokenDto) {
    const storedToken = await this.prisma.refreshToken.findUnique({
      where: { token: dto.refreshToken },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            platformRole: true,
            status: true,
            emailVerified: true,
            memberships: {
              where: { status: RecordStatus.ACTIVE },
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
        },
      },
    });

    if (!storedToken || storedToken.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (storedToken.user.status !== RecordStatus.ACTIVE) {
      throw new UnauthorizedException('Account is suspended');
    }

    // Generate new access token
    const payload = {
      sub: storedToken.user.id,
      email: storedToken.user.email,
      platformRole: storedToken.user.platformRole,
      memberId: storedToken.user.memberships[0]?.id,
      companyId: storedToken.user.memberships[0]?.companyId,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.configService.get('JWT_SECRET'),
      expiresIn: this.configService.get('JWT_ACCESS_EXPIRES_IN'),
    });

    return {
      accessToken,
      user: {
        id: storedToken.user.id,
        email: storedToken.user.email,
        role: storedToken.user.memberships[0]?.role || 'EMPLOYEE',
        company: storedToken.user.memberships[0]?.company,
      },
    };
  }

  async logout(userId: string, refreshToken?: string) {
    if (refreshToken) {
      // Remove specific refresh token
      await this.prisma.refreshToken.deleteMany({
        where: {
          userId,
          token: refreshToken,
        },
      });
    } else {
      // Remove all refresh tokens for user (logout from all devices)
      await this.prisma.refreshToken.deleteMany({
        where: { userId },
      });
    }

    return { message: 'Logged out successfully' };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        platformRole: true,
        emailVerified: true,
        lastLoginAt: true,
        createdAt: true,
        memberships: {
          where: { status: RecordStatus.ACTIVE },
          select: {
            id: true,
            role: true,
            status: true,
            company: {
              select: {
                id: true,
                name: true,
                emailDomain: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return user;
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user) {
      // Don't reveal if email exists or not
      return { message: 'If the email exists, a password reset link has been sent' };
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 1); // 1 hour expiry

    // Store reset token
    await this.prisma.passwordReset.create({
      data: {
        email: dto.email,
        token: resetToken,
        expiresAt,
      },
    });

    // Send reset email
    await this.emailService.sendPasswordReset(dto.email, resetToken);

    return { message: 'If the email exists, a password reset link has been sent' };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const resetRecord = await this.prisma.passwordReset.findUnique({
      where: { token: dto.token },
    });

    if (!resetRecord || resetRecord.used || resetRecord.expiresAt < new Date()) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const user = await this.prisma.user.findUnique({
      where: { email: resetRecord.email },
    });

    if (!user) {
      throw new BadRequestException('User not found');
    }

    // Update password
    const hashedPassword = await hashPassword(dto.newPassword);
    
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: { password: hashedPassword },
      }),
      this.prisma.passwordReset.update({
        where: { token: dto.token },
        data: { used: true },
      }),
      // Invalidate all refresh tokens
      this.prisma.refreshToken.deleteMany({
        where: { userId: user.id },
      }),
    ]);

    return { message: 'Password reset successfully' };
  }

  async verifyEmail(dto: VerifyEmailDto) {
    const verification = await this.prisma.emailVerification.findUnique({
      where: { token: dto.token },
    });

    if (!verification || verification.expiresAt < new Date()) {
      throw new BadRequestException('Invalid or expired verification token');
    }

    const user = await this.prisma.user.findUnique({
      where: { email: verification.email },
      include: {
        memberships: {
          where: { status: RecordStatus.ACTIVE },
          include: {
            company: true,
          },
        },
      },
    });

    if (!user) {
      throw new BadRequestException('User not found');
    }

    // Mark email as verified
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: { emailVerified: true },
      }),
      this.prisma.emailVerification.delete({
        where: { token: dto.token },
      }),
    ]);

    // Send welcome email
    const companyName = user.memberships[0]?.company?.name || 'GatiGrid';
    await this.emailService.sendWelcomeEmail(user.email, companyName);

    return { message: 'Email verified successfully' };
  }

  async resendVerification(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        memberships: {
          where: { status: RecordStatus.ACTIVE },
          include: {
            company: true,
          },
        },
      },
    });

    if (!user) {
      return { message: 'If the email exists, a verification link has been sent' };
    }

    if (user.emailVerified) {
      throw new BadRequestException('Email is already verified');
    }

    // Generate new verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24); // 24 hours expiry

    // Delete existing verification tokens for this email
    await this.prisma.emailVerification.deleteMany({
      where: { email },
    });

    // Create new verification token
    await this.prisma.emailVerification.create({
      data: {
        email,
        token: verificationToken,
        expiresAt,
      },
    });

    // Send verification email
    const companyName = user.memberships[0]?.company?.name;
    await this.emailService.sendEmailVerification(email, verificationToken, companyName);

    return { message: 'Verification email sent' };
  }

  private async cleanupExpiredTokens(userId: string) {
    await this.prisma.refreshToken.deleteMany({
      where: {
        userId,
        expiresAt: { lt: new Date() },
      },
    });
  }

  // Helper method for company registration
  async createUserWithEmailVerification(email: string, password: string, companyName?: string) {
    // Check if user already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('User already exists');
    }

    // Validate email domain (company-based only)
    await this.validateCompanyEmailDomain(email);

    // Create user (unverified in production, verified in development)
    const hashedPassword = await hashPassword(password);
    const isDevMode = process.env.NODE_ENV === 'development';
    
    const user = await this.prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        emailVerified: isDevMode, // Auto-verify in development
      },
    });

    if (!isDevMode) {
      // Generate verification token only in production
      const verificationToken = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24); // 24 hours expiry

      await this.prisma.emailVerification.create({
        data: {
          email,
          token: verificationToken,
          expiresAt,
        },
      });

      // Send verification email
      try {
        await this.emailService.sendEmailVerification(email, verificationToken, companyName);
      } catch (error) {
        // Log error but don't fail registration
        console.error('Email sending failed:', error.message);
        throw new BadRequestException('Failed to send verification email. Please try again.');
      }
    }

    return user;
  }

  async updateProfile(userId: string, updateData: { firstName?: string; lastName?: string }) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(updateData.firstName !== undefined && { firstName: updateData.firstName }),
        ...(updateData.lastName !== undefined && { lastName: updateData.lastName }),
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        platformRole: true,
        emailVerified: true,
        lastLoginAt: true,
        createdAt: true,
        memberships: {
          where: { status: RecordStatus.ACTIVE },
          select: {
            id: true,
            role: true,
            status: true,
            company: {
              select: {
                id: true,
                name: true,
                emailDomain: true,
              },
            },
          },
        },
      },
    });

    return updatedUser;
  }

  async promoteToAdmin(userId: string) {
    // Find the user's company membership
    const membership = await this.prisma.companyMember.findFirst({
      where: {
        userId,
        status: RecordStatus.ACTIVE,
      },
      include: {
        user: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        company: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!membership) {
      throw new BadRequestException('No active company membership found');
    }

    // Update role to ADMIN
    const updated = await this.prisma.companyMember.update({
      where: { id: membership.id },
      data: { role: 'ADMIN' },
      include: {
        user: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        company: {
          select: {
            name: true,
          },
        },
      },
    });

    return {
      userId: updated.userId,
      memberId: updated.id,
      email: updated.user.email,
      name: `${updated.user.firstName} ${updated.user.lastName}`,
      company: updated.company.name,
      oldRole: membership.role,
      newRole: updated.role,
    };
  }

  private async validateCompanyEmailDomain(email: string) {
    const domain = email.split('@')[1];
    
    // List of personal email domains to reject
    const personalDomains = [
      'gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 
      'aol.com', 'icloud.com', 'protonmail.com', 'yandex.com',
      'mail.com', 'zoho.com', 'tutanota.com'
    ];

    if (personalDomains.includes(domain.toLowerCase())) {
      throw new BadRequestException(
        'Personal email addresses are not allowed. Please use your company email address.'
      );
    }

    // Additional validation: domain should have at least one dot and valid format
    if (!domain.includes('.') || domain.length < 4) {
      throw new BadRequestException('Please provide a valid company email address');
    }
  }
}