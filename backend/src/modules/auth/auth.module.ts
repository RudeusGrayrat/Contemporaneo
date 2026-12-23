import { Module, forwardRef } from "@nestjs/common";
import { UsersModule } from "../users/users.module";
import { DatabaseModule } from "../../database/database.module";
import { AccessController } from "./access.controller";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { JwtService } from "./jwt.service";
import { PasswordService } from "./password.service";

@Module({
  imports: [DatabaseModule, forwardRef(() => UsersModule)],
  controllers: [AuthController, AccessController],
  providers: [AuthService, JwtService, PasswordService],
  exports: [AuthService, JwtService, PasswordService],
})
export class AuthModule {}
