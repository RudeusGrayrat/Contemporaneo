import { Transform, Type } from "class-transformer";
import { IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from "class-validator";

const trim = ({ value }: { value: unknown }) => typeof value === "string" ? value.trim() : value;

export class BlockWorkDto {
  @Transform(trim)
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  reason!: string;
}

export class CatalogSearchDto {
  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(120)
  query?: string;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(80)
  instrument?: string;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(40)
  level?: string;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(40)
  accessTier?: string;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(60)
  tag?: string;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(48)
  pageSize?: number;
}
