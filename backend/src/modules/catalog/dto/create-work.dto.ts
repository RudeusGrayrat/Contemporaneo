import { Transform, Type } from "class-transformer";
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";

const trim = ({ value }: { value: unknown }) => typeof value === "string" ? value.trim() : value;

export class CreateWorkDto {
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  title!: string;

  @Transform(trim)
  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  summary!: string;

  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  composer!: string;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(120)
  arranger?: string;

  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  instrument!: string;

  @Transform(trim)
  @IsIn(["beginner", "intermediate", "advanced", "virtuoso"])
  level!: string;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(20)
  @Max(400)
  tempo?: number;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(24)
  musicalKey?: string;

  @Transform(trim)
  @IsOptional()
  @Matches(/^\d{1,2}\/\d{1,2}$/)
  timeSignature?: string;

  @Transform(trim)
  @IsIn(["free", "premium", "mixed", "single_sale"])
  accessTier!: string;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(50000)
  priceCents?: number;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(240)
  youtubeUrl?: string;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(80)
  licenseCode?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  tags?: string[];
}
