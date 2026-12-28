import { IsDefined, IsEmail, IsInt, IsObject, IsOptional, IsString, Length, MaxLength, Min } from 'class-validator';

export class SetUpDto {
  @IsString() @MaxLength(40)
  code: string;

  @IsString() @Length(8, 200, { message: 'Choose a passcode of at least 8 letters or numbers.' })
  passcode: string;
}

export class SignInDto {
  @IsString() @Length(1, 200)
  passcode: string;
}

export class ChangePasscodeDto {
  @IsString() @Length(1, 200)
  old: string;

  @IsString() @Length(8, 200, { message: 'Choose a passcode of at least 8 letters or numbers.' })
  passcode: string;
}

export class KeyDto {
  @IsObject()
  response: object;
}

export class SaveDto {
  /** The section's new content. `null` goes back to the original, and what else it may be is checked by the profile package. */
  @IsDefined({ message: 'Nothing to save.' })
  value: unknown;

  @IsInt() @Min(0)
  basedOn: number;
}


export class RestoreDto {
  @IsInt() @Min(0)
  basedOn: number;

  @IsInt() @Min(0)
  version: number;
}

export class MailerDto {
  @IsEmail({}, { message: 'That is not an email address.' }) @MaxLength(200)
  address: string;

  @IsString() @Length(8, 100, { message: 'That is not an app password. It has 16 letters.' })
  secret: string;

  @IsEmail({}, { message: 'That is not an email address.' }) @MaxLength(200)
  to: string;

  @IsOptional() @IsString() @MaxLength(60)
  zone?: string;
}
