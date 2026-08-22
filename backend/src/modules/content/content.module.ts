import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { AuthModule } from "../auth/auth.module";
import { UsersModule } from "../users/users.module";
import { ContentController } from "./content.controller";

@Module({
  imports: [AuthModule, UsersModule, DatabaseModule],
  controllers: [ContentController],
})
export class ContentModule {}
