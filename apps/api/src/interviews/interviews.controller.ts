import { Body, Controller, Get, Headers, Logger, Param, ParseUUIDPipe, Post, Res } from '@nestjs/common';
import { ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { AskQuestionDto } from './interviews.dto';
import { InterviewsService } from './interviews.service';

@ApiTags('interviews')
@Controller('interviews')
export class InterviewsController {
  private readonly logger = new Logger(InterviewsController.name);

  constructor(private readonly interviews: InterviewsService) {}

  @Post()
  @ApiOperation({ summary: 'Start an interview' })
  async create(@Headers('x-visitor') visitor = 'direct') {
    return { id: await this.interviews.create(visitor) };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Read the conversation so far' })
  async history(@Param('id', ParseUUIDPipe) id: string) {
    return { id, messages: await this.interviews.history(id) };
  }

  @Post(':id/questions')
  @ApiOperation({ summary: 'Ask a question; the answer streams back as one JSON event per line' })
  @ApiProduces('application/x-ndjson')
  async ask(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AskQuestionDto,
    @Res() res: Response,
    @Headers('x-visitor') visitor = 'direct',
  ) {
    await this.interviews.accept(id, body.text, visitor);

    const abort = new AbortController();
    res.on('close', () => abort.abort());
    res.status(200).set({
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store, no-transform',
      'X-Accel-Buffering': 'no',
    });
    res.flushHeaders();
    try {
      for await (const event of this.interviews.answer(id, body.text, abort.signal, body)) {
        if (abort.signal.aborted) break;
        res.write(`${JSON.stringify(event)}\n`);
      }
    } catch (error) {
      this.logger.error(error);
      if (!abort.signal.aborted) {
        res.write(`${JSON.stringify({ type: 'error', message: 'Something went wrong. Please ask me again.' })}\n`);
      }
    }
    res.end();
  }
}
