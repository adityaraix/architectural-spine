import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter;

  constructor(private readonly configService: ConfigService) {
    const smtpConfig = {
      host: this.configService.get('SMTP_HOST'),
      port: parseInt(this.configService.get('SMTP_PORT', '587')),
      secure: false, // true for 465, false for other ports
      auth: {
        user: this.configService.get('SMTP_USER'),
        pass: this.configService.get('SMTP_PASS'),
      },
      tls: {
        rejectUnauthorized: false, // Allow self-signed certificates
      },
    };

    this.logger.log(`Configuring SMTP with host: ${smtpConfig.host}, port: ${smtpConfig.port}, user: ${smtpConfig.auth.user}`);
    
    this.transporter = nodemailer.createTransport(smtpConfig);
  }

  async sendEmailVerification(email: string, token: string, companyName?: string) {
    // Skip email sending entirely in development mode
    if (process.env.NODE_ENV === 'development') {
      this.logger.log(`[DEV MODE] Email verification skipped for: ${email}`);
      this.logger.log(`[DEV MODE] Verification token would be: ${token}`);
      return { messageId: 'dev-mode-skip' };
    }

    const frontendUrl = this.configService.get('FRONTEND_URL');
    const verificationUrl = `${frontendUrl}/auth/verify-email?token=${token}`;

    const subject = companyName 
      ? `Welcome to ${companyName} - Verify Your Email`
      : 'GatiGrid - Verify Your Email Address';

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Email Verification</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background-color: #f5f5f5; }
            .container { max-width: 600px; margin: 0 auto; background-color: white; }
            .header { background: linear-gradient(135deg, #00b4a6 0%, #6366f1 100%); padding: 40px 20px; text-align: center; }
            .header h1 { color: white; margin: 0; font-size: 28px; font-weight: 600; }
            .content { padding: 40px 30px; }
            .content h2 { color: #1f2937; margin-bottom: 20px; font-size: 24px; }
            .content p { color: #6b7280; line-height: 1.6; margin-bottom: 20px; }
            .button { display: inline-block; background: linear-gradient(135deg, #00b4a6 0%, #6366f1 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 20px 0; }
            .footer { background-color: #f9fafb; padding: 20px; text-align: center; color: #9ca3af; font-size: 14px; }
            .security-note { background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🚀 GatiGrid HRMS</h1>
            </div>
            <div class="content">
              <h2>Welcome to ${companyName || 'GatiGrid'}!</h2>
              <p>Thank you for joining our platform. To complete your registration and secure your account, please verify your email address.</p>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${verificationUrl}" class="button">Verify Email Address</a>
              </div>
              
              <div class="security-note">
                <strong>🔒 Security Note:</strong> This verification link will expire in 24 hours for your security.
              </div>
              
              <p>If the button doesn't work, copy and paste this link into your browser:</p>
              <p style="word-break: break-all; color: #6366f1;">${verificationUrl}</p>
              
              <p>If you didn't create an account, please ignore this email.</p>
            </div>
            <div class="footer">
              <p>© 2026 GatiGrid HRMS. Built for enterprise excellence.</p>
              <p>This is an automated message, please do not reply to this email.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    await this.sendEmail(email, subject, html);
  }

  async sendPasswordReset(email: string, token: string) {
    // Skip email sending entirely in development mode
    if (process.env.NODE_ENV === 'development') {
      this.logger.log(`[DEV MODE] Password reset email skipped for: ${email}`);
      this.logger.log(`[DEV MODE] Reset token would be: ${token}`);
      return { messageId: 'dev-mode-skip' };
    }

    const frontendUrl = this.configService.get('FRONTEND_URL');
    const resetUrl = `${frontendUrl}/auth/reset-password?token=${token}`;

    const subject = 'GatiGrid - Password Reset Request';

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Password Reset</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background-color: #f5f5f5; }
            .container { max-width: 600px; margin: 0 auto; background-color: white; }
            .header { background: linear-gradient(135deg, #ef4444 0%, #f97316 100%); padding: 40px 20px; text-align: center; }
            .header h1 { color: white; margin: 0; font-size: 28px; font-weight: 600; }
            .content { padding: 40px 30px; }
            .content h2 { color: #1f2937; margin-bottom: 20px; font-size: 24px; }
            .content p { color: #6b7280; line-height: 1.6; margin-bottom: 20px; }
            .button { display: inline-block; background: linear-gradient(135deg, #ef4444 0%, #f97316 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 20px 0; }
            .footer { background-color: #f9fafb; padding: 20px; text-align: center; color: #9ca3af; font-size: 14px; }
            .security-note { background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 15px; margin: 20px 0; border-radius: 4px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🔐 Password Reset</h1>
            </div>
            <div class="content">
              <h2>Reset Your Password</h2>
              <p>We received a request to reset your password for your GatiGrid account.</p>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${resetUrl}" class="button">Reset Password</a>
              </div>
              
              <div class="security-note">
                <strong>⚠️ Security Alert:</strong> This reset link will expire in 1 hour. If you didn't request this reset, please ignore this email and your password will remain unchanged.
              </div>
              
              <p>If the button doesn't work, copy and paste this link into your browser:</p>
              <p style="word-break: break-all; color: #ef4444;">${resetUrl}</p>
            </div>
            <div class="footer">
              <p>© 2026 GatiGrid HRMS. Built for enterprise excellence.</p>
              <p>This is an automated message, please do not reply to this email.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    await this.sendEmail(email, subject, html);
  }

  async sendInvitationEmail(email: string, firstName: string, lastName: string, companyName: string, acceptUrl: string, tempPassword: string, role: string) {
    // Skip email sending entirely in development mode
    if (process.env.NODE_ENV === 'development') {
      this.logger.log(`[DEV MODE] Invitation email skipped for: ${firstName} ${lastName} (${email})`);
      this.logger.log(`[DEV MODE] Accept URL would be: ${acceptUrl}`);
      this.logger.log(`[DEV MODE] Temporary password would be: ${tempPassword}`);
      return { messageId: 'dev-mode-skip' };
    }

    const subject = `You're Invited to Join ${companyName} on GatiGrid`;

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Invitation to Join ${companyName}</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background-color: #f5f5f5; }
            .container { max-width: 600px; margin: 0 auto; background-color: white; }
            .header { background: linear-gradient(135deg, #8b5cf6 0%, #06b6d4 100%); padding: 40px 20px; text-align: center; }
            .header h1 { color: white; margin: 0; font-size: 28px; font-weight: 600; }
            .content { padding: 40px 30px; }
            .content h2 { color: #1f2937; margin-bottom: 20px; font-size: 24px; }
            .content p { color: #6b7280; line-height: 1.6; margin-bottom: 20px; }
            .button { display: inline-block; background: linear-gradient(135deg, #8b5cf6 0%, #06b6d4 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 20px 0; }
            .footer { background-color: #f9fafb; padding: 20px; text-align: center; color: #9ca3af; font-size: 14px; }
            .credentials-box { background-color: #f0f9ff; border-left: 4px solid #06b6d4; padding: 20px; margin: 20px 0; border-radius: 4px; }
            .role-badge { display: inline-block; background-color: #ddd6fe; color: #7c3aed; padding: 4px 12px; border-radius: 20px; font-size: 14px; font-weight: 600; margin: 10px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎉 You're Invited!</h1>
            </div>
            <div class="content">
              <h2>Hi ${firstName}! Join ${companyName} on GatiGrid</h2>
              <p>Great news! You've been invited to join <strong>${companyName}</strong> as a <span class="role-badge">${role}</span> on our GatiGrid HRMS platform.</p>
              
              <p>GatiGrid will help you manage your work life more efficiently with features like:</p>
              <ul style="color: #6b7280; line-height: 1.8;">
                <li>📅 Attendance tracking and time management</li>
                <li>🏖️ Leave applications and approvals</li>
                <li>📋 Project collaboration and management</li>
                <li>🎯 Performance tracking and goals</li>
                <li>💬 Team communication and support</li>
              </ul>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${acceptUrl}" class="button">Accept Invitation & Create Account</a>
              </div>
              
              <div class="credentials-box">
                <h3 style="color: #0369a1; margin-top: 0;">📧 Your Login Details</h3>
                <p><strong>Email:</strong> ${email}</p>
                <p><strong>Temporary Password:</strong> <code style="background-color: #e0f2fe; padding: 2px 6px; border-radius: 4px; font-family: monospace;">${tempPassword}</code></p>
                <p style="font-size: 14px; color: #7c2d12;"><strong>⚠️ Important:</strong> Please change your password after your first login for security.</p>
              </div>
              
              <p>If the button doesn't work, copy and paste this link into your browser:</p>
              <p style="word-break: break-all; color: #8b5cf6;">${acceptUrl}</p>
              
              <p style="font-size: 14px; color: #9ca3af;">This invitation will expire in 7 days. If you have any questions, please contact your HR team.</p>
            </div>
            <div class="footer">
              <p>© 2026 GatiGrid HRMS. Built for enterprise excellence.</p>
              <p>This is an automated message, please do not reply to this email.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    await this.sendEmail(email, subject, html);
  }

  async sendWelcomeEmail(email: string, companyName: string) {
    // Skip email sending entirely in development mode
    if (process.env.NODE_ENV === 'development') {
      this.logger.log(`[DEV MODE] Welcome email skipped for: ${email}`);
      return { messageId: 'dev-mode-skip' };
    }

    const subject = `Welcome to ${companyName} - Your Account is Ready!`;

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Welcome to ${companyName}</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background-color: #f5f5f5; }
            .container { max-width: 600px; margin: 0 auto; background-color: white; }
            .header { background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 40px 20px; text-align: center; }
            .header h1 { color: white; margin: 0; font-size: 28px; font-weight: 600; }
            .content { padding: 40px 30px; }
            .content h2 { color: #1f2937; margin-bottom: 20px; font-size: 24px; }
            .content p { color: #6b7280; line-height: 1.6; margin-bottom: 20px; }
            .feature-list { background-color: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0; }
            .feature-list ul { margin: 0; padding-left: 20px; }
            .feature-list li { color: #166534; margin-bottom: 8px; }
            .footer { background-color: #f9fafb; padding: 20px; text-align: center; color: #9ca3af; font-size: 14px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎉 Welcome to ${companyName}!</h1>
            </div>
            <div class="content">
              <h2>Your Account is Now Active</h2>
              <p>Congratulations! Your email has been verified and your account is now fully activated.</p>
              
              <div class="feature-list">
                <h3 style="color: #166534; margin-top: 0;">What you can do now:</h3>
                <ul>
                  <li>Track your daily attendance with check-in/check-out</li>
                  <li>Apply for leaves and track approval status</li>
                  <li>View company holidays and team calendar</li>
                  <li>Participate in assigned projects</li>
                  <li>Submit support tickets for any assistance</li>
                  <li>Access your personalized dashboard</li>
                </ul>
              </div>
              
              <p>Ready to get started? Log in to your account and explore all the features available to you.</p>
              
              <p><strong>Need help?</strong> Our support team is here to assist you. Simply create a ticket through the platform.</p>
            </div>
            <div class="footer">
              <p>© 2026 GatiGrid HRMS. Built for enterprise excellence.</p>
              <p>This is an automated message, please do not reply to this email.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    await this.sendEmail(email, subject, html);
  }

  private async sendEmail(to: string, subject: string, html: string) {
    try {
      const info = await this.transporter.sendMail({
        from: this.configService.get('SMTP_FROM'),
        to,
        subject,
        html,
      });

      this.logger.log(`Email sent successfully to ${to}: ${info.messageId}`);
      return info;
    } catch (error) {
      this.logger.error(`Failed to send email to ${to}:`, error.message);
      
      // In development, we can continue without email
      if (process.env.NODE_ENV !== 'production') {
        this.logger.warn(`Email sending failed in development mode. Continuing without email.`);
        this.logger.warn(`Email would have been sent to: ${to}`);
        this.logger.warn(`Subject: ${subject}`);
        return { messageId: 'dev-mode-skip' };
      }
      
      throw error;
    }
  }
}