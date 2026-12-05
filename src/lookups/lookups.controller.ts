import { Body, Controller, Get, Post } from '@nestjs/common';
import { LookupsService } from './lookups.service';
import { CreateCropDto } from './dto/create-crop.dto';

@Controller('lookups') // or whatever route prefix your controller already uses
export class LookupsController {
  constructor(private readonly lookupsService: LookupsService) {}

  @Get('crops')
  getCrops() {
    return this.lookupsService.getCrops();
  }

  @Post('crops')
  createCrop(@Body() dto: CreateCropDto) {
    return this.lookupsService.createCrop(dto);
  }

  // ...keep your existing @Get() routes below
}