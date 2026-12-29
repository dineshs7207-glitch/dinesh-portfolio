import { IsIn, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { browsers, type Who } from '../computers/browser.service';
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
}

export class SpeakDto {
  @IsString() @Length(1, 400)
  text: string;

  @IsIn(languages)
  language: Language;
}

export class ChangeDto {
  @IsOptional() @IsIn(languages)
  language?: Language;
}
