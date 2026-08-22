import { Transform } from "class-transformer";
import { IsOptional, IsString, MaxLength, MinLength } from "class-validator";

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
}
