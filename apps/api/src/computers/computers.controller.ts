import { BadRequestException, Body, Controller, Delete, Get, Headers, HttpCode, Param, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { AuthenticationResponseJSON } from '@simplewebauthn/server';
import type { Request, Response } from 'express';
import { callerOf } from '../admin/admin.controller';
import { KeyDto } from '../admin/admin.dto';
import { AdminGuard, tokenOf } from '../admin/admin.guard';
import { ActDto, NextDto, PairDto, PasscodeDto } from './computers.dto';
import { LaptopService } from './laptop.service';

/** For the owner: which laptops there are, the screen, and doing things there by hand. */
@ApiTags('computers')
@Controller('admin/computers')
@UseGuards(AdminGuard)
export class ComputersController {
  constructor(private readonly laptop: LaptopService) {}

  @Get()
  state(@Req() request: Request) {
    return this.laptop.state(tokenOf(request)!);
  }
  @Post('code') @HttpCode(200)
  code() {
    return this.laptop.newCode();
  }
  @Delete('laptops/:id')
  async remove(@Param('id') id: string, @Req() request: Request) {
    await this.laptop.remove(id);
    return this.state(request);
  }

  @Post('open') @HttpCode(200)
  async open(@Body() { passcode }: PasscodeDto, @Req() request: Request) {
    await this.laptop.openWithPasscode(passcode, tokenOf(request)!, callerOf(request));
    return this.state(request);
  }
  @Post('open/passkey') @HttpCode(200)
  async openWithKey(@Body() { response }: KeyDto, @Req() request: Request) {
    await this.laptop.openWithKey(response as AuthenticationResponseJSON, tokenOf(request)!, callerOf(request));
    return this.state(request);
  }
  @Post('close') @HttpCode(200)
  close(@Req() request: Request) {
    this.laptop.close(tokenOf(request)!);
    return this.state(request);
  }

  @Get('screen')
  async screen(@Query('after') after: string, @Req() request: Request, @Res() res: Response) {
    const seen = await this.laptop.picture(Number(after) || 0, tokenOf(request)!);
    if (!seen) return void res.status(204).end();
    res.setHeader('x-picture', seen.count);
    res.type('image/jpeg').send(seen.picture);
  }
  /** By hand, so there is nothing to ask. */
  @Post('do') @HttpCode(200)
  do(@Body() act: ActDto, @Req() request: Request) {
    return this.laptop.do({ ...act, sure: true }, tokenOf(request)!);
  }
}

const bearer = (header?: string) => /^Bearer ([\w-]{20,100})$/.exec(header ?? '')?.[1];

/** For the app on the laptop (apps/laptop). */
@ApiTags('computers')
@Controller('laptop')
export class LaptopController {
  constructor(private readonly laptop: LaptopService) {}

  @Post('pair') @HttpCode(200)
  pair(@Body() { code, name }: PairDto) {
    return this.laptop.pair(code, name);
  }
  @Post('next') @HttpCode(200)
  next(@Body() { results }: NextDto, @Headers('authorization') key?: string) {
    return this.laptop.next(bearer(key), results);
  }
  @Post('screen') @HttpCode(200)
  screen(@Body() picture: unknown, @Headers('authorization') key?: string) {
    if (!Buffer.isBuffer(picture) || picture[0] !== 0xff || picture[1] !== 0xd8) throw new BadRequestException('That is not a picture.');
    return this.laptop.screen(bearer(key), picture);
  }
  @Post('bye') @HttpCode(200)
  async bye(@Headers('authorization') key?: string) {
    await this.laptop.bye(bearer(key));
    return { ok: true };
  }
}
