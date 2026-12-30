import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsEmail, IsIn, IsInt, IsISO8601, IsOptional, IsString, IsUUID, Length, Matches, Max, MaxLength, Min } from 'class-validator';

export class BookDto {
  /** Made once by the form, so that trying again after a lost connection can't book twice. */
  @IsUUID()
  id: string;

  @IsISO8601()
  start: string;

  /** It goes into the subject of an email, so it can't be a link. */
  @IsString() @Length(1, 80, { message: 'Please write your name.' }) @Matches(/^[^<>:/\\@\r\n]*\S[^<>:/\\@\r\n]*$/, { message: 'Please write only your name.' })
  name: string;

  @IsEmail({}, { message: 'That is not an email address.' }) @MaxLength(200)
  email: string;

  @IsOptional() @IsString() @MaxLength(1000)
  note?: string;
}

export class BookingDto {
  /** Left out when only the hours change. */
  @IsOptional() @IsString() @MaxLength(400)
  script?: string;

  @IsArray() @ArrayMinSize(1, { message: 'Choose at least one day.' }) @ArrayMaxSize(7) @ArrayUnique() @IsInt({ each: true }) @Min(0, { each: true }) @Max(6, { each: true })
  days: number[];

  @IsInt() @Min(0) @Max(1440)
  opens: number;

  @IsInt() @Min(0) @Max(1440)
  closes: number;

  @IsIn([15, 30, 45, 60])
  minutes: number;

  @IsString() @MaxLength(60)
  zone: string;
}
