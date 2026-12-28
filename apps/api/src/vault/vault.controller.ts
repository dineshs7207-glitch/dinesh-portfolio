import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Req, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { AuthenticationResponseJSON } from '@simplewebauthn/server';
import type { Request } from 'express';
import { callerOf } from '../admin/admin.controller';
import { AdminGuard, tokenOf } from '../admin/admin.guard';
import { FaceDto, ItemsDto, LockDto, NewFaceDto, ProofDto, StartOverDto } from './vault.dto';
import { VaultService } from './vault.service';

@ApiTags('vault')
@Controller('admin/vault')
@UseGuards(AdminGuard)
export class VaultController {
  constructor(private readonly vault: VaultService) {}

  @Get()
  state() {
    return this.vault.state();
  }

  @Post() @HttpCode(200)
  async create(@Body() lock: LockDto, @Req() request: Request) {
    await this.vault.create(lock, tokenOf(request)!);
    return this.vault.state();
  }

  @Post('open') @HttpCode(200)
  open(@Body() { proof }: ProofDto, @Req() request: Request) {
    return this.vault.withPasscode(proof, tokenOf(request)!, callerOf(request));
  }

  @Post('close') @HttpCode(200)
  close(@Req() request: Request) {
    this.vault.close(tokenOf(request)!);
    return { ok: true };
  }

  @Post('face/options') @HttpCode(200)
  options() {
    return this.vault.faceOptions(true);
  }
  @Post('face') @HttpCode(200)
  face(@Body() { response }: FaceDto, @Req() request: Request) {
    return this.vault.withFace(response as AuthenticationResponseJSON, tokenOf(request)!, callerOf(request));
  }
  @Post('faces/options') @HttpCode(200)
  newOptions() {
    return this.vault.faceOptions(false);
  }
  @Post('faces') @HttpCode(200)
  async addFace(@Body() { response, wrapped }: NewFaceDto, @Req() request: Request) {
    await this.vault.addFace(response as AuthenticationResponseJSON, wrapped, tokenOf(request)!);
    return this.vault.state();
  }

  @Put('passcode')
  async changePasscode(@Body() lock: LockDto, @Req() request: Request) {
    await this.vault.changePasscode(lock, tokenOf(request)!);
    return this.vault.state();
  }

  @Put('items')
  async save(@Body() { items }: ItemsDto, @Req() request: Request) {
    await this.vault.save(items, tokenOf(request)!);
    return { ok: true };
  }
  @Delete('items/:id')
  async remove(@Param('id') id: string, @Req() request: Request) {
    await this.vault.remove(id, tokenOf(request)!);
    return { ok: true };
  }

  @Post('start-over') @HttpCode(200)
  async startOver(@Body() { passcode }: StartOverDto, @Req() request: Request) {
    await this.vault.startOver(passcode, callerOf(request));
    return this.vault.state();
  }
}
