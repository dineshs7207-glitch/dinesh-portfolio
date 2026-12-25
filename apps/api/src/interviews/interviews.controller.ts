import { Body, Controller, Get, Headers, Logger, NotFoundException, Param, ParseUUIDPipe, Post, Res } from '@nestjs/common';
import { ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { SpeechService } from '../ai/speech.service';
import { AskQuestionDto } from './interviews.dto';
import { InterviewsService } from './interviews.service';

@ApiTags('interviews')
@Controller('interviews')
export class InterviewsController {
  private readonly logger = new Logger(InterviewsController.name);

  constructor(
    private readonly interviews: InterviewsService,
    private readonly speech: SpeechService,
  ) {}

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

  @Get('speech/thinking')
  @ApiOperation({ summary: 'What he can say while an answer is on its way' })
  whileThinking() {
    return this.interviews.whileThinking();
  }

  @Get('speech/line/:key')
  @ApiOperation({ summary: 'Hear a line that was written for him in advance, by its key with a dot for the #' })
  @ApiProduces('audio/wav')
  async line(@Param('key') key: string, @Res() res: Response) {
    const sound = await this.speech.known(key.replace('.', '#'));
    if (!sound) return void res.status(204).end(); // it is shown to read instead
    res.set({ 'Content-Type': 'audio/wav', 'Cache-Control': 'public, max-age=86400' }).send(sound);
  }

  @Get('speech/:line')
  @ApiOperation({ summary: 'Hear one sentence of an answer that has just been given' })
  @ApiProduces('audio/wav')
  async hear(@Param('line', ParseUUIDPipe) line: string, @Res() res: Response) {
    const sound = await this.speech.hear(line);
    if (!sound) throw new NotFoundException('Nothing to hear');
    res.set({ 'Content-Type': 'audio/wav', 'Cache-Control': 'no-store' }).send(sound);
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
