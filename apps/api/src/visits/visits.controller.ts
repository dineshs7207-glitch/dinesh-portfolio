import { Body, Controller, Headers, HttpCode, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BeatDto, StartDto } from './visits.dto';
import { VisitsService } from './visits.service';

@ApiTags('visits')
@Controller('visits')
export class VisitsController {
  constructor(private readonly visits: VisitsService) {}

  @Post() @HttpCode(200)
  start(@Body() body: StartDto, @Headers('x-visitor') visitor = 'direct', @Headers('user-agent') agent = '') {
    return this.visits.start(body, visitor, agent);
  }

  @Post('beat') @HttpCode(204)
  beat(@Body() body: BeatDto, @Headers('x-visitor') visitor = 'direct') {
    return this.visits.beat(body, visitor);
  }
}
