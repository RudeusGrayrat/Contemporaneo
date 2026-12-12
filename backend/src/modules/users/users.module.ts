import { Module, forwardRef } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { AuthModule } from "../auth/auth.module";
import { UsersRepository } from "./users.repository";
import { UsersService } from "./users.service";
import { ProfileController } from "./profile.controller";
import { FavoritesController } from "./favorites.controller";

@Module({
  imports: [DatabaseModule, forwardRef(() => AuthModule)],
  controllers: [ProfileController, FavoritesController],
  providers: [UsersRepository, UsersService],
  exports: [UsersRepository, UsersService],
})
export class UsersModule {}
