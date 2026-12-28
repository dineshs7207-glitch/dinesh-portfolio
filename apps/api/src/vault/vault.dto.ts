import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, IsObject, IsString, IsUUID, Length, Matches, Max, MaxLength, Min, ValidateNested } from 'class-validator';

const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

export class ProofDto {
  @Matches(BASE64) @Length(40, 60)
  proof: string;
}
export class LockDto extends ProofDto {
  @Matches(BASE64) @Length(20, 60)
  salt: string;

  /** Fewer would make a stolen copy of the database easier to guess at. */
  @IsInt() @Min(600_000) @Max(5_000_000)
  rounds: number;

  @Matches(BASE64) @Length(60, 120)
  wrapped: string;
}
export class FaceDto {
  @IsObject()
  response: object;
}
export class NewFaceDto extends FaceDto {
  @Matches(BASE64) @Length(60, 120)
  wrapped: string;
}
export class ItemDto {
  @IsUUID()
  id: string;

  @Matches(BASE64) @MaxLength(20_000)
  sealed: string;
}
export class ItemsDto {
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => ItemDto)
  items: ItemDto[];
}
export class StartOverDto {
  @IsString() @Length(1, 200)
  passcode: string;
}
