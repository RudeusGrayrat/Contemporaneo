import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { UsersModule } from "../users/users.module";
import { CreatorsController } from "./creators.controller";

@Module({
  imports: [AuthModule, UsersModule],
  controllers: [CreatorsController],
})
export class CreatorsModule {}
