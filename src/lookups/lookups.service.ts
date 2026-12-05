import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCropDto } from './dto/create-crop.dto';

@Injectable()
export class LookupsService {
  constructor(private prisma: PrismaService) {}

  getCrops() {
    return this.prisma.crops.findMany({
      orderBy: { crop_name: 'asc' },
    });
  }

  async createCrop(dto: CreateCropDto) {
    const normalizedName = dto.crop_name.trim();

    if (!normalizedName) {
      throw new BadRequestException('crop_name cannot be empty');
    }

    const existing = await this.prisma.crops.findFirst({
      where: {
        crop_name: {
          equals: normalizedName,
          mode: 'insensitive',
        },
      },
    });

    if (existing) {
      return existing;
    }

    let unitId = dto.default_unit_id;

    if (unitId !== undefined) {
      const unit = await this.prisma.units.findUnique({
        where: { unit_id: unitId },
      });

      if (!unit) {
        throw new BadRequestException('Invalid default_unit_id');
      }
    } else {
      const fallbackUnit = await this.prisma.units.findFirst({
        orderBy: { unit_id: 'asc' },
      });

      if (!fallbackUnit) {
        throw new BadRequestException('No units configured');
      }

      unitId = fallbackUnit.unit_id;
    }

    return this.prisma.crops.create({
      data: {
        crop_name: normalizedName,
        default_unit_id: unitId,
      },
    });
  }

  getUnits() {
    return this.prisma.units.findMany({
      orderBy: { unit_id: 'asc' },
    });
  }

  getRoles() {
    return this.prisma.roles.findMany({
      orderBy: { role_id: 'asc' },
    });
  }

  getHarvestStatuses() {
    return this.prisma.harvest_statuses.findMany({
      orderBy: { harvest_status_id: 'asc' },
    });
  }

  getPreOrderStatuses() {
    return this.prisma.pre_order_statuses.findMany({
      orderBy: { pre_order_status_id: 'asc' },
    });
  }

  getPaymentMethods() {
    return this.prisma.payment_methods.findMany({
      orderBy: { payment_method_id: 'asc' },
    });
  }

  getPaymentStatuses() {
    return this.prisma.payment_statuses.findMany({
      orderBy: { payment_status_id: 'asc' },
    });
  }
}