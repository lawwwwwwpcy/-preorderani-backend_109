import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { ActiveUser } from '../harvests/harvests.service';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';

@ApiTags('Reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(private reviewsService: ReviewsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CONSUMER')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit a review for a completed pre-order' })
  create(@Req() req: { user: ActiveUser }, @Body() dto: CreateReviewDto) {
    return this.reviewsService.create(req.user.user_id, dto);
  }

  @Get('farmer/:farmerId')
  @ApiOperation({ summary: 'Get all reviews and average rating for a farmer' })
  findByFarmer(@Param('farmerId', ParseIntPipe) farmerId: number) {
    return this.reviewsService.findByFarmer(farmerId);
  }

  @Get('harvest/:harvestId')
  @ApiOperation({ summary: 'Get all reviews for a specific harvest' })
  findByHarvest(@Param('harvestId', ParseIntPipe) harvestId: number) {
    return this.reviewsService.findByHarvest(harvestId);
  }
}