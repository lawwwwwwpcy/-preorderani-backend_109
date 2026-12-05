import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'Maria Clara' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  user_name?: string;

  @ApiPropertyOptional({ example: '09171234567' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  user_phone?: string;

  @ApiPropertyOptional({ example: 'Polomolok, South Cotabato' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  user_location?: string;

  @ApiPropertyOptional({ example: '8 years in organic vegetable farming' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  farming_experience?: string;

  @ApiPropertyOptional({
    example: 'Family-run highland farm specializing in chemical-free produce.',
  })
  @IsOptional()
  @IsString()
  about_farm?: string;
}