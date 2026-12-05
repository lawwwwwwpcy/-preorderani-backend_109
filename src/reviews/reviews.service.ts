import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';

@Injectable()
export class ReviewsService {
  constructor(private prisma: PrismaService) {}

  private readonly reviewInclude = {
    consumer: {
      select: {
        user_id: true,
        user_name: true,
      },
    },
    harvest: {
      select: {
        harvest_id: true,
        crop: true,
      },
    },
  };

  async create(consumerId: number, dto: CreateReviewDto) {
    const preOrder = await this.prisma.pre_orders.findUnique({
      where: { pre_order_id: dto.pre_order_id },
      include: {
        pre_order_status: true,
        harvest: true,
        review: true,
      },
    });

    if (!preOrder) {
      throw new BadRequestException('Invalid pre_order_id');
    }

    if (preOrder.consumer_id !== consumerId) {
      throw new ForbiddenException(
        'You can only review your own completed pre-orders',
      );
    }

    if (
      preOrder.pre_order_status.pre_order_status_name.toUpperCase() !==
      'COMPLETED'
    ) {
      throw new BadRequestException(
        'You can only submit a review after the pre-order is completed',
      );
    }

    if (preOrder.review) {
      throw new ConflictException(
        `Pre-order #${dto.pre_order_id} has already been reviewed`,
      );
    }

    return this.prisma.reviews.create({
      data: {
        pre_order_id: dto.pre_order_id,
        consumer_id: consumerId,
        farmer_id: preOrder.harvest.farmer_id,
        harvest_id: preOrder.harvest_id,
        rating: dto.rating,
        comment: dto.comment?.trim(),
      },
      include: this.reviewInclude,
    });
  }

  async findByFarmer(farmerId: number) {
    const reviews = await this.prisma.reviews.findMany({
      where: { farmer_id: farmerId },
      include: this.reviewInclude,
      orderBy: { created_at: 'desc' },
    });

    const totalReviews = reviews.length;
    const averageRating =
      totalReviews > 0
        ? Number(
            (
              reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
            ).toFixed(2),
          )
        : 0;

    return {
      farmer_id: farmerId,
      average_rating: averageRating,
      total_reviews: totalReviews,
      reviews,
    };
  }

  async findByHarvest(harvestId: number) {
    return this.prisma.reviews.findMany({
      where: { harvest_id: harvestId },
      include: this.reviewInclude,
      orderBy: { created_at: 'desc' },
    });
  }
}