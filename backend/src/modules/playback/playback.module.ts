import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { AuthModule } from "../auth/auth.module";
import { StorageModule } from "../storage/storage.module";
import { UsersModule } from "../users/users.module";
import { PlaybackController } from "./playback.controller";
import { PlaybackService } from "./playback.service";
import { StudyController } from "./study.controller";

@Module({
  imports: [DatabaseModule, AuthModule, UsersModule, StorageModule],
  controllers: [PlaybackController, StudyController],
  providers: [PlaybackService],
})
export class PlaybackModule {}
