import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Query, Req, Res, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Section } from '@portfolio/profile';
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from '@simplewebauthn/server';
import type { Request, Response } from 'express';
import { AppConfig } from '../config';
import { ContentService } from '../content/content.service';
import { VisitsService } from '../visits/visits.service';
import { ChangePasscodeDto, KeyDto, MailerDto, RestoreDto, SaveDto, SetUpDto, SignInDto } from './admin.dto';
import { AlertService } from './alert.service';
import { AdminGuard, COOKIE, tokenOf } from './admin.guard';
import { AdminService, type Caller } from './admin.service';

export const callerOf = (request: Request): Caller => ({ address: String(request.headers['x-visitor'] ?? 'direct'), agent: String(request.headers['user-agent'] ?? '') });

export const isZone = (zone: string) => {
  try {
    return /^[A-Za-z]+(\/[\w+-]+)*$/.test(zone) && !!new Intl.DateTimeFormat('en', { timeZone: zone });
  } catch {
    return false;
  }
};

/** Signing in. Everything here is open to anybody, so every try is counted. */
@ApiTags('admin')
@Controller('admin')
export class SignInController {
  constructor(
    private readonly admin: AdminService,
    private readonly config: AppConfig,
  ) {}

  @Get('state')
  state(@Req() request: Request) {
    return this.admin.state(tokenOf(request));
  }

  @Post('setup') @HttpCode(200)
  async setUp(@Body() { code, passcode }: SetUpDto, @Req() request: Request, @Res({ passthrough: true }) res: Response) {
    return this.letIn(res, await this.admin.setUp(code, passcode, callerOf(request)));
  }

  @Post('sign-in') @HttpCode(200)
  async signIn(@Body() { passcode }: SignInDto, @Req() request: Request, @Res({ passthrough: true }) res: Response) {
    return this.letIn(res, await this.admin.signIn(passcode, callerOf(request)));
  }

  @Post('passkey/options') @HttpCode(200)
  options() {
    return this.admin.signInOptions();
  }

  @Post('passkey') @HttpCode(200)
  async passkey(@Body() { response }: KeyDto, @Req() request: Request, @Res({ passthrough: true }) res: Response) {
    return this.letIn(res, await this.admin.signInWithKey(response as AuthenticationResponseJSON, callerOf(request)));
  }

  @Post('sign-out') @HttpCode(200)
  async signOut(@Req() request: Request, @Res({ passthrough: true }) res: Response) {
    await this.admin.signOut(tokenOf(request));
    res.clearCookie(COOKIE, { path: '/' });
    return { ok: true };
  }

  private letIn(res: Response, { token, seconds }: { token: string; seconds: number }) {
    res.cookie(COOKIE, token, { httpOnly: true, secure: this.config.siteUrl.protocol === 'https:', sameSite: 'strict', path: '/', maxAge: seconds * 1000 });
    return { ok: true };
  }
}

@ApiTags('admin')
@Controller('admin')
@UseGuards(AdminGuard)
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly content: ContentService,
    private readonly visits: VisitsService,
    private readonly alerts: AlertService,
  ) {}

  @Put('mailer')
  async connect(@Body() { address, secret, to, zone }: MailerDto, @Req() request: Request) {
    await this.alerts.connect(address, secret, to, zone && isZone(zone) ? zone : 'UTC');
    return this.admin.security(tokenOf(request)!);
  }
  @Delete('mailer')
  async disconnect(@Req() request: Request) {
    await this.alerts.disconnect();
    return this.admin.security(tokenOf(request)!);
  }

  @Get('content')
  async read() {
    return { ...this.content.current(), versions: await this.content.versions() };
  }

  @Put('content/:section')
  async save(@Param('section') section: string, @Body() { value, basedOn }: SaveDto) {
    await this.content.saveSection(section as Section, value, basedOn);
    return this.read();
  }

  @Delete('content/:section')
  async reset(@Param('section') section: string, @Query('basedOn') basedOn: string) {
    await this.content.saveSection(section as Section, null, Number(basedOn));
    return this.read();
  }

  @Post('content/restore') @HttpCode(200)
  async restore(@Body() { version, basedOn }: RestoreDto) {
    await this.content.restore(version, basedOn);
    return this.read();
  }

  @Post('media') @HttpCode(200)
  addPicture(@Req() request: Request) {
    return this.content.addPicture(request.body);
  }

  @Get('visits')
  look(@Query('days') days?: string, @Query('zone') zone?: string) {
    return this.visits.report(Math.min(90, Math.max(1, Math.trunc(Number(days)) || 14)), zone && isZone(zone) ? zone : undefined);
  }

  @Get('visits/:id')
  one(@Param('id') id: string) {
    return this.visits.story(id);
  }

  @Get('security')
  security(@Req() request: Request) {
    return this.admin.security(tokenOf(request)!);
  }

  @Post('passcode') @HttpCode(200)
  async changePasscode(@Body() { old, passcode }: ChangePasscodeDto, @Req() request: Request) {
    await this.admin.changePasscode(tokenOf(request)!, old, passcode, callerOf(request));
    return this.security(request);
  }

  @Post('sign-out-others') @HttpCode(200)
  async signOutOthers(@Req() request: Request) {
    await this.admin.signOutOthers(tokenOf(request)!);
    return this.security(request);
  }

  @Post('passkeys/options') @HttpCode(200)
  newKeyOptions() {
    return this.admin.newKeyOptions();
  }

  @Post('passkeys') @HttpCode(200)
  async addKey(@Body() { response }: KeyDto, @Req() request: Request) {
    await this.admin.addKey(response as RegistrationResponseJSON, callerOf(request));
    return this.security(request);
  }

  @Delete('passkeys/:id')
  async removeKey(@Param('id') id: string, @Req() request: Request) {
    await this.admin.removeKey(id);
    return this.security(request);
  }
}
