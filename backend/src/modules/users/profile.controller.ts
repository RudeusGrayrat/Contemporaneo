import { Body, Controller, Get, Patch, UseGuards } from "@nestjs/common";
import { IsOptional, IsString, MaxLength } from "class-validator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { SafeUser } from "../../common/types/auth.types";
import { PrismaService } from "../../database/prisma.service";

class UpdateProfileDto {
  @IsOptional() @IsString() @MaxLength(100) headline?: string;
  @IsOptional() @IsString() @MaxLength(2000) bio?: string;
  @IsOptional() @IsString() @MaxLength(100) location?: string;
}

@Controller("profile")
@UseGuards(JwtAuthGuard)
export class ProfileController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async get(@CurrentUser() user: SafeUser) {
    return { profile: await this.prisma.profile.findUnique({ where: { userId: user.id } }) };
  }

  @Patch()
  async update(@CurrentUser() user: SafeUser, @Body() input: UpdateProfileDto) {
    const data = Object.fromEntries(Object.entries(input).filter(([, value]) => typeof value === "string").map(([key, value]) => [key, value!.trim()]));
    const profile = await this.prisma.profile.upsert({
      where: { userId: user.id },
      create: { userId: user.id, ...data },
      update: data,
    });
    return { profile };
  }
}
