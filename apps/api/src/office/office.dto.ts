import { IsBoolean, IsIn, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { botNames, type BotName } from './bots';

export class AskDto {
  @IsIn(botNames)
  bot: BotName;

  @IsString() @Length(1, 400)
  text: string;

  @IsOptional() @IsString() @MaxLength(60)
  zone?: string;
}

export class DecideDto {
  @IsBoolean()
  yes: boolean;
}
