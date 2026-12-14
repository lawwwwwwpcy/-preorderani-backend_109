import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { createHash, randomBytes } from 'crypto';
import { ConfigService } from '@nestjs/config';
import { MailService } from '../mail/mail.service';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { Logger } from '@nestjs/common';
import { GoogleUser } from './strategies/google.strategy';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private mail: MailService,
    private config: ConfigService,
  ) {}

  private readonly logger = new Logger(AuthService.name);
  private static readonly RESET_MINUTES = 30;

  private hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  /**
   * Emails a one-time reset link. Always answers the same way, so nobody can
   * use this endpoint to find out which emails are registered.
   */
  async requestPasswordReset(dto: ForgotPasswordDto) {
    const generic = {
      message:
        'If that email is registered, a password reset link has been sent.',
    };

    const user = await this.prisma.users.findUnique({
      where: { user_email: dto.user_email.toLowerCase().trim() },
    });
    if (!user) return generic;

    const token = randomBytes(32).toString('hex');
    await this.prisma.users.update({
      where: { user_id: user.user_id },
      data: {
        reset_token_hash: this.hashToken(token),
        reset_token_expires: new Date(
          Date.now() + AuthService.RESET_MINUTES * 60_000,
        ),
      },
    });

    const frontend = (
      this.config.get<string>('FRONTEND_URL') || 'http://localhost:3001'
    )
      .split(',')[0]
      .trim()
      .replace(/\/$/, '');
    const link = `${frontend}/reset-password?token=${token}`;

    const name = user.user_name.replace(/[<>&"]/g, '');
    const html = `<div style="font-family:Arial,sans-serif;max-width:480px">
<h2>Reset your PreOrderAni password</h2>
<p>Hi ${name},</p>
<p>We received a request to reset your password. This link works once and expires in ${AuthService.RESET_MINUTES} minutes.</p>
<p><a href="${link}" style="background:#2f6b3b;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">Reset password</a></p>
<p style="font-size:12px;color:#666">If the button doesn't work, copy this link into your browser:<br>${link}</p>
<p style="font-size:12px;color:#666">If you didn't ask for this, you can ignore this email. Your password won't change.</p></div>`;
    const text = `Reset your PreOrderAni password (valid ${AuthService.RESET_MINUTES} minutes, one use):\n${link}\n\nIf you didn't ask for this, ignore this email.`;

    // Not awaited: the response time must not reveal whether the email exists.
    this.mail
      .send(user.user_email, 'Reset your PreOrderAni password', html, text)
      .catch((err: unknown) =>
        this.logger.error(
          `Could not send the reset email: ${err instanceof Error ? err.message : String(err)}`,
        ),
      );

    return generic;
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.prisma.users.findFirst({
      where: {
        reset_token_hash: this.hashToken(dto.token),
        reset_token_expires: { gt: new Date() },
      },
    });
    if (!user) {
      throw new BadRequestException('This reset link is invalid or has expired.');
    }

    await this.prisma.users.update({
      where: { user_id: user.user_id },
      data: {
        user_password: await bcrypt.hash(dto.new_password, 10),
        // The link works only once.
        reset_token_hash: null,
        reset_token_expires: null,
      },
    });
    return { message: 'Your password has been reset. You can now log in.' };
  }

  async register(dto: RegisterDto) {
    const existingUser = await this.prisma.users.findUnique({
      where: { user_email: dto.user_email.toLowerCase().trim() },
    });

    if (existingUser) {
      throw new ConflictException('Email is already registered');
    }

    const role = await this.prisma.roles.findUnique({
      where: { role_id: dto.role_id },
    });

    if (!role) {
      throw new BadRequestException('Invalid role_id');
    }

    const hashedPassword = await bcrypt.hash(dto.user_password, 10);

    const user = await this.prisma.users.create({
      data: {
        role_id: dto.role_id,
        user_name: dto.user_name.trim(),
        user_email: dto.user_email.toLowerCase().trim(),
        user_password: hashedPassword,
        user_phone: dto.user_phone?.trim(),
        user_location: dto.user_location?.trim(),
      },
      include: { role: true },
    });

    return this.buildAuthResponse(user);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.users.findUnique({
      where: { user_email: dto.user_email.toLowerCase().trim() },
      include: { role: true },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.user_password,
      user.user_password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.buildAuthResponse(user);
  }

  /**
   * Called after Google confirms the user's identity.
   * 1) known google_id -> log in; 2) known email -> link Google to that account;
   * 3) otherwise create a new user. Never creates duplicates.
   */
  async loginWithGoogle(google: GoogleUser, requestedRole: string) {
    let user = await this.prisma.users.findUnique({
      where: { google_id: google.googleId },
      include: { role: true },
    });

    if (!user) {
      const byEmail = await this.prisma.users.findUnique({
        where: { user_email: google.email },
        include: { role: true },
      });

      if (byEmail) {
        user = await this.prisma.users.update({
          where: { user_id: byEmail.user_id },
          data: {
            google_id: google.googleId,
            ...(!byEmail.profile_picture && google.picture
              ? { profile_picture: google.picture }
              : {}),
          },
          include: { role: true },
        });
      } else {
        const roleName = requestedRole === 'farmer' ? 'FARMER' : 'CONSUMER';
        const role = await this.prisma.roles.findUnique({
          where: { role_name: roleName },
        });
        if (!role) {
          throw new BadRequestException(
            'Roles are not set up. Run the database seed first.',
          );
        }
        user = await this.prisma.users.create({
          data: {
            role_id: role.role_id,
            user_name: google.name.slice(0, 150),
            user_email: google.email,
            // Google users have no password; store an unguessable one.
            user_password: await bcrypt.hash(
              randomBytes(32).toString('hex'),
              10,
            ),
            google_id: google.googleId,
            profile_picture: google.picture,
          },
          include: { role: true },
        });
      }
    }

    return this.buildAuthResponse(user);
  }

  private buildAuthResponse(user: {
    user_id: number;
    user_name: string;
    user_email: string;
    role_id: number;
    profile_picture?: string | null;
    role: { role_name: string };
  }) {
    const payload = {
      sub: user.user_id,
      email: user.user_email,
      role: user.role.role_name,
    };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        user_id: user.user_id,
        user_name: user.user_name,
        user_email: user.user_email,
        role_id: user.role_id,
        role: user.role.role_name,
        profile_picture: user.profile_picture ?? null,
      },
    };
  }
}