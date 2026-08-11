import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { UsersModule } from "../users/users.module";
import { ContentController } from "./content.controller";

@Module({
  imports: [AuthModule, UsersModule],
  controllers: [ContentController],
})
export class ContentModule {}
