import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsInt, IsNumber, IsObject, IsOptional, IsString, IsUUID, Length, Matches, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { browsers, type Who } from './browser.service';
import { acts, type Act, type Result } from './laptop.service';

export class PairDto {
  @IsString() @MaxLength(20)
  code: string;

  @IsString() @MaxLength(60)
  name: string;
}
class DoneDto {
  @IsUUID()
  id: string;

  @IsObject()
  result: Result;
}
export class NextDto {
  @IsArray() @ArrayMaxSize(100) @ValidateNested({ each: true }) @Type(() => DoneDto)
  results: DoneDto[];
}
export class PasscodeDto {
  @IsString() @Length(1, 200)
  passcode: string;
}
export class ActDto implements Act {
  @IsIn(acts)
  act: Act['act'];

  @IsOptional() @IsString() @MaxLength(2000)
  text?: string;

  @IsOptional() @Matches(/^((ctrl|alt|shift)\+){0,3}[a-z0-9]{1,10}$|^win\+d$/)
  key?: string;

  @IsOptional() @IsNumber() @Min(0) @Max(1)
  x?: number;

  @IsOptional() @IsNumber() @Min(0) @Max(1)
  y?: number;

  @IsOptional() @IsInt() @Min(1) @Max(200)
  n?: number;

  @IsOptional() @IsInt() @Min(-60) @Max(60)
  amount?: number;
}
export class BrowserDto {
  @IsIn(browsers)
  who: Who;
}
export class BrowseDto extends ActDto {
  @IsIn(browsers)
  who: Who;

  @IsOptional() @IsString() @MaxLength(60)
  zone?: string;
}
