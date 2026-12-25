import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { viewable } from '@portfolio/profile';
import { IsArray, ArrayMaxSize, IsBoolean, IsIn, IsOptional, IsString, Length, MaxLength } from 'class-validator';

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

  @ApiProperty({ required: false, description: 'What the visitor has open (a project, a job, a skill area), so that "explain this" makes sense.' })
  @IsOptional()
  @IsIn(viewable)
  viewing?: string;

  @ApiProperty({ required: false, description: 'Keys of the lines he said while showing the visitor around, so that he does not say it again.' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(60)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  heard?: string[];

  @ApiProperty({ required: false, description: 'Key of the last thing he said, when that was a line from showing the visitor around. A "yes" is the answer to it.' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  last?: string;
}
