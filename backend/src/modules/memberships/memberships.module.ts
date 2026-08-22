import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { MembershipsController } from "./memberships.controller";

@Module({
  imports: [DatabaseModule],
  controllers: [MembershipsController],
})
export class MembershipsModule {}
