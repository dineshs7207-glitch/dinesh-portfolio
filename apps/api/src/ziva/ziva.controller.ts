import { Body, Controller, Delete, Get, Header, HttpCode, Logger, Param, Post, Put, Req, Res, StreamableFile, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { callerOf } from '../admin/admin.controller';
import { AdminGuard, tokenOf } from '../admin/admin.guard';
import { ChangeDto, SayDto, SpeakDto, WakeDto } from './ziva.dto';
import { TeamService } from '../team/team.service';
import { ZivaService, type Step } from './ziva.service';

/** The owner's assistant. Nobody else can reach her. */
@ApiTags('ziva')
@Controller('admin/ziva')
@UseGuards(AdminGuard)
export class ZivaController {
  private readonly logger = new Logger(ZivaController.name);
  constructor(
    private readonly ziva: ZivaService,
    private readonly team: TeamService,
  ) {}

  @Get()
  state() {
    return this.ziva.state();
  }

  @Put()
  change(@Body() change: ChangeDto) {
    return this.ziva.change(change);
  }

  @Delete('messages')
  clear() {
    return this.ziva.clear();
  }

  @Delete('notes/:id')
  dropNote(@Param('id') id: string) {
    return this.ziva.dropNote(id);
  }

  @Post('wake') @HttpCode(200)
  wake(@Body() { zone }: WakeDto, @Res() res: Response) {
    return this.stream(res, () => this.ziva.wake(zone));
  }

  @Post('say') @HttpCode(200)
  say(@Body() { text, ...around }: SayDto, @Req() request: Request, @Res() res: Response) {
    return this.stream(res, (signal) => this.ziva.answer(text, { ...around, signal, session: tokenOf(request)!, address: callerOf(request).address }));
  }

  /** What the bots are working on. */
  @Get('jobs')
  jobs() {
    return this.team.jobs();
  }
  @Post('report') @HttpCode(200)
  report(@Res() res: Response) {
    return this.stream(res, () => this.ziva.report());
  }

  @Post('speak') @HttpCode(200) @Header('content-type', 'audio/wav')
  async speak(@Body() { text, language, speed }: SpeakDto) {
    return new StreamableFile(await this.ziva.sound(text, language, speed), { type: 'audio/wav' });
  }

  /** One step per line, as soon as she takes it. */
  private async stream(res: Response, steps: (signal: AbortSignal) => AsyncIterable<Step>) {
    const gone = new AbortController();
    res.on('close', () => gone.abort());
    res.setHeader('content-type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('cache-control', 'no-store, no-transform');
    res.flushHeaders();
    try {
      for await (const step of steps(gone.signal)) {
        if (gone.signal.aborted) break;
        res.write(`${JSON.stringify(step)}\n`);
      }
    } catch (error) {
      this.logger.error(`Ziva failed: ${(error as Error).message}`);
      if (!res.destroyed) res.write(`${JSON.stringify({ failed: true })}\n`);
    }
    res.end();
  }
}
