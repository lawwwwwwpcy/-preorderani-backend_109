import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  private readonly profileSelect = {
    user_id: true,
    role_id: true,
    user_name: true,
    user_email: true,
    user_phone: true,
    user_location: true,
    farming_experience: true,
    about_farm: true,
    profile_picture: true,
    created_at: true,
    role: true,
  };

  async getMyProfile(userId: number) {
    const user = await this.prisma.users.findUnique({
      where: { user_id: userId },
      select: this.profileSelect,
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async updateMyProfile(userId: number, dto: UpdateProfileDto) {
    await this.getMyProfile(userId);

    return this.prisma.users.update({
      where: { user_id: userId },
      data: {
        ...(dto.user_name !== undefined && {
          user_name: dto.user_name.trim(),
        }),
        ...(dto.user_phone !== undefined && {
          user_phone: dto.user_phone.trim(),
        }),
        ...(dto.user_location !== undefined && {
          user_location: dto.user_location.trim(),
        }),
        ...(dto.farming_experience !== undefined && {
          farming_experience: dto.farming_experience.trim(),
        }),
        ...(dto.about_farm !== undefined && {
          about_farm: dto.about_farm.trim(),
        }),
        ...(dto.profile_picture !== undefined && {
          profile_picture: dto.profile_picture.trim() || null,
        }),
      },
      select: this.profileSelect,
    });
  }

  async getPublicProfile(userId: number) {
    const user = await this.prisma.users.findUnique({
      where: { user_id: userId },
      select: {
        user_id: true,
        user_name: true,
        user_location: true,
        user_phone: true,
        farming_experience: true,
        about_farm: true,
        profile_picture: true,
        created_at: true,
        role: true,
      },
    });

    if (!user) {
      throw new NotFoundException(`User #${userId} not found`);
    }

    return user;
  }
}