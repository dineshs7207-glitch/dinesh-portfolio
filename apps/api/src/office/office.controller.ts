import { Body, Controller, Get, HttpCode, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { isZone } from '../admin/admin.controller';
import { AdminGuard, tokenOf } from '../admin/admin.guard';
import { AskDto, DecideDto } from './office.dto';
import { OfficeService } from './office.service';
import { WeatherService } from './weather.service';

const zoneOf = (zone?: string) => (zone && isZone(zone) ? zone : undefined);
const degrees = (value?: string) => (value ? Number(value) : undefined);

@ApiTags('office')
@Controller('admin/office')
@UseGuards(AdminGuard)
export class OfficeController {
  constructor(
    private readonly office: OfficeService,
    private readonly weather: WeatherService,
  ) {}

  @Get()
  look(@Query('zone') zone?: string) {
    return this.office.look(zoneOf(zone));
  }

  @Get('weather')
  async sky(@Req() request: Request, @Query('lat') lat?: string, @Query('lon') lon?: string) {
    return { weather: (await this.weather.at(degrees(lat), degrees(lon), String(request.headers['x-visitor'] ?? 'direct'))) ?? null };
  }

  @Post('ask') @HttpCode(200)
  async ask(@Body() { bot, text, zone }: AskDto) {
    const { say, asked } = await this.office.ask(bot, text.trim(), zoneOf(zone));
    return { say, asked };
  }

  @Post('needs/:id') @HttpCode(200)
  async decide(@Param('id') id: string, @Body() { yes }: DecideDto, @Req() request: Request, @Query('zone') zone?: string) {
    await this.office.decide(id, yes, tokenOf(request)!);
    return this.office.look(zoneOf(zone));
  }
}
