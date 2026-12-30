import { IsIn, IsInt, IsString, IsUUID, Length, Matches, Max, Min } from 'class-validator';

export const quarters = ['newyork', 'hyderabad', 'london', 'amsterdam', 'sanfrancisco', 'india', 'berlin', 'barcelona', 'toronto', 'tokyo', 'singapore', 'hongkong', 'sydney', 'dubai', 'shanghai', 'seoul', 'shenzhen', 'wonders'] as const;
export const kinds = ['YouTube', 'Instagram', 'LinkedIn', 'X', 'Business', 'Studio'] as const;
const CLEAN = /^[^<>\p{Cc}]*\S[^<>\p{Cc}]*$/u;

export class OfficeDto {
  /** Made once by the page, so that trying again can't open two. */
  @IsUUID()
  id: string;

  @IsString() @Length(1, 40, { message: 'Give it a name of up to 40 letters.' }) @Matches(CLEAN, { message: 'Give it a name.' })
  name: string;

  @IsIn(kinds)
  kind: (typeof kinds)[number];

  @IsIn(quarters)
  quarter: (typeof quarters)[number];

  /** Which free lot of the quarter. The page knows how many there are. */
  @IsInt() @Min(0) @Max(400)
  slot: number;
}

export class AdDto {
  @IsUUID()
  id: string;

  @IsString() @Length(1, 24, { message: 'Up to 24 letters fit on a screen.' }) @Matches(CLEAN, { message: 'What should it say?' })
  title: string;

  @IsString() @Length(1, 44, { message: 'The second line has room for 44 letters.' }) @Matches(CLEAN, { message: 'Write a second line too.' })
  line: string;

  @Matches(/^#[0-9a-f]{6}$/i)
  tone: string;
}
