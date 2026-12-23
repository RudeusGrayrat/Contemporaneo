import { IsEmail, IsIn, IsOptional, IsString, MinLength } from "class-validator";
import { ExperienceLevel } from "../../../common/types/auth.types";

export class RegisterDto {
  @IsString()
  @MinLength(2)
  displayName!: string;

  @IsString()
  @MinLength(3)
  username!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsOptional()
  @IsIn(["beginner", "student", "professional"])
  experienceLevel?: ExperienceLevel;
}
