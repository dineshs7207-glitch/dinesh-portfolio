import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { projects } from '@portfolio/profile';
import { IsBoolean, IsIn, IsOptional, IsString, Length } from 'class-validator';

export class AskQuestionDto {
  @ApiProperty({ example: 'What project are you proudest of?', maxLength: 600 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 600)
  text: string;

  @ApiProperty({ required: false, description: 'True on a call, where every answer must be a filmed one.' })
  @IsOptional()
  @IsBoolean()
  spoken?: boolean;

  @ApiProperty({ required: false, description: 'The project the visitor has open, so that "explain this" makes sense.' })
  @IsOptional()
  @IsIn(projects.map(({ id }) => id))
  viewing?: string;
}
