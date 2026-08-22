import { Transform } from "class-transformer";
import { IsIn, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

const trim = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() : value;

export class CreateEditionDto {
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  title!: string;

  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  instrument!: string;

  @Transform(trim)
  @IsIn(["free", "premium", "mixed"])
  accessTier!: string;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(64)
  sourceEditionId?: string;
}