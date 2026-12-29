import { IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

export const KINDS = ['page', 'project', 'see', 'call', 'chat', 'resume', 'email', 'booking', 'linkedin', 'x', 'github', 'youtube', 'instagram', 'video'] as const;
export type Kind = (typeof KINDS)[number];

export class StartDto {
  @IsOptional() @IsString() @MaxLength(500)
  from?: string;

  /** From a link the owner made for one person or company: /?to=acme */
  @IsOptional() @IsString() @MaxLength(60)
  to?: string;
}

export class BeatDto {
  @IsUUID()
  id: string;

  @IsOptional() @IsIn(KINDS)
  kind?: Kind;

  @IsOptional() @Matches(/^[a-z0-9/-]{1,60}$/)
  name?: string;
}
