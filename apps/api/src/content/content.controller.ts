import { Controller, Get, NotFoundException, Param, ParseUUIDPipe, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { ContentService } from './content.service';

@ApiTags('content')
@Controller()
export class ContentController {
  constructor(private readonly content: ContentService) {}

  @Get('content')
  current() {
    return { content: this.content.forVisitors() };
  }

  @Get('media/:id')
  async picture(@Param('id', ParseUUIDPipe) id: string, @Res() res: Response) {
    const picture = await this.content.picture(id);
    if (!picture) throw new NotFoundException('No such picture');
    res.set({ 'Content-Type': picture.type, 'Cache-Control': 'public, max-age=31536000, immutable' }).send(picture.bytes);
  }
}
