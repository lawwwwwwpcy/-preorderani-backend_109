import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateCropDto {
  @ApiProperty({ example: 'Ampalaya' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  crop_name: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  default_unit_id?: number;
}