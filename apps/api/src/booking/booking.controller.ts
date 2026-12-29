import { BadRequestException, Body, Controller, Delete, Get, Headers, HttpCode, Post, Put, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { isZone } from '../admin/admin.controller';
import { AdminGuard } from '../admin/admin.guard';
import { BookDto, BookingDto } from './booking.dto';
import { BookingService } from './booking.service';

@ApiTags('booking')
@Controller('booking')
export class BookingController {
  constructor(private readonly booking: BookingService) {}

  @Get()
  times() {
    return this.booking.times();
  }

  @Post() @HttpCode(200)
  book(@Body() body: BookDto, @Headers('x-visitor') visitor = 'direct') {
    return this.booking.book(body, visitor);
  }
}

@ApiTags('admin')
@Controller('admin/booking')
@UseGuards(AdminGuard)
export class BookingSettingsController {
  constructor(private readonly booking: BookingService) {}

  @Get()
  settings() {
    return this.booking.settings();
  }

  @Put()
  save(@Body() body: BookingDto) {
    if (!isZone(body.zone)) throw new BadRequestException('That is not a time zone.');
    return this.booking.save(body);
  }

  @Delete()
  disconnect() {
    return this.booking.disconnect();
  }
}
