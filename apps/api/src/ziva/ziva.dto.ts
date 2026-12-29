import { IsBoolean, IsIn, IsNumber, IsOptional, IsString, Length, Max, MaxLength, Min } from 'class-validator';
import { browsers, type Who } from '../computers/browser.service';
import { botNames, type BotName } from '../office/bots';
import { languages, pages, type Language, type Page } from './understand';

export class WakeDto {
  @IsOptional() @IsString() @MaxLength(60)
  zone?: string;
}

export class SayDto extends WakeDto {
  @IsString() @Length(1, 1000)
  text: string;

  /** The page the owner is looking at. */
  @IsOptional() @IsIn(pages)
  page?: Page;

  /** The computer in view, if there is one. Short words like "scroll down" are meant for it. */
  @IsOptional() @IsIn(['laptop', 'browser'])
  screen?: 'laptop' | 'browser';

  /** Whose browser that is. */
  @IsOptional() @IsIn(browsers)
  who?: Who;

  /** The bot the owner is talking with. */
  @IsOptional() @IsIn(botNames)
  to?: BotName;

  /** The whole team is in the meeting room. */
  @IsOptional() @IsBoolean()
  meeting?: boolean;
}

export class SpeakDto {
  @IsString() @Length(1, 400)
  text: string;

  @IsIn(languages)
  language: Language;

  /** Slower for the bots, because their voice is played higher and so also faster. */
  @IsOptional() @IsNumber() @Min(0.5) @Max(1.5)
  speed?: number;
}

export class ChangeDto {
  @IsOptional() @IsIn(languages)
  language?: Language;
}
