import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';

export class AskQuestionDto {
  @ApiProperty({ example: 'What project are you proudest of?', maxLength: 600 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 600)
  text: string;
}
