import { Type } from "class-transformer";
import { IsIn, IsInt, IsString, Matches, Max } from "class-validator";

export class AssetAccessQueryDto {
  @IsIn(["inline", "attachment"])
  disposition: "inline" | "attachment" = "inline";
}

export class SignedAssetQueryDto extends AssetAccessQueryDto {
  @Type(() => Number)
  @IsInt()
  @Max(4_102_444_800)
  expires!: number;

  @IsString()
  @Matches(/^[a-f0-9]{64}$/)
  signature!: string;
}
