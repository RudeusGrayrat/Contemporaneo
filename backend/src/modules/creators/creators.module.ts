import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { AuthModule } from "../auth/auth.module";
import { UsersModule } from "../users/users.module";
import { CreatorEconomyController } from "./creator-economy.controller";
import { CheckoutController } from "./checkout.controller";
import { OwnerController } from "./owner.controller";
import { CreatorsController } from "./creators.controller";

@Module({
  imports: [DatabaseModule, AuthModule, UsersModule],
  controllers: [CreatorsController, CreatorEconomyController, CheckoutController, OwnerController],
})
export class CreatorsModule {}
