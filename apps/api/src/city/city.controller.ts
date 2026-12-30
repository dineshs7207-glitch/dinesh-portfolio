import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../admin/admin.guard';
import { AdDto, OfficeDto } from './city.dto';
import { CityService } from './city.service';

@ApiTags('city')
@Controller('admin/city')
@UseGuards(AdminGuard)
export class CityController {
  constructor(private readonly city: CityService) {}

  @Get()
  look() {
    return this.city.look();
  }

  @Post('offices') @HttpCode(200)
  build(@Body() body: OfficeDto) {
    return this.city.build(body);
  }

  @Delete('offices/:id')
  close(@Param('id', ParseUUIDPipe) id: string) {
    return this.city.close(id);
  }

  @Post('ads') @HttpCode(200)
  show(@Body() body: AdDto) {
    return this.city.show(body);
  }

  @Delete('ads/:id')
  hide(@Param('id', ParseUUIDPipe) id: string) {
    return this.city.hide(id);
  }
}
