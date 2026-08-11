import { MiddlewareConsumer, Module, NestModule } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { SecurityHeadersMiddleware } from "./common/middleware/security-headers.middleware";
import { appConfig } from "./config/app.config";
import { AccessControlModule } from "./modules/access-control/access-control.module";
import { AdminModule } from "./modules/admin/admin.module";
import { AuthModule } from "./modules/auth/auth.module";
import { ContentModule } from "./modules/content/content.module";
import { CreatorsModule } from "./modules/creators/creators.module";
import { MembershipsModule } from "./modules/memberships/memberships.module";
import { UsersModule } from "./modules/users/users.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [appConfig] }),
    UsersModule,
    AuthModule,
    AccessControlModule,
    MembershipsModule,
    CreatorsModule,
    ContentModule,
    AdminModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(SecurityHeadersMiddleware).forRoutes("*");
  }
}
