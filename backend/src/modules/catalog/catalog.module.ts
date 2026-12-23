import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { MulterModule } from "@nestjs/platform-express";
import { memoryStorage } from "multer";
import { DatabaseModule } from "../../database/database.module";
import { AuthModule } from "../auth/auth.module";
import { StorageModule } from "../storage/storage.module";
import { UsersModule } from "../users/users.module";
import { AdminCatalogController } from "./admin-catalog.controller";
import { CatalogService } from "./catalog.service";
import { ContentAssetsController } from "./content-assets.controller";
import { CreatorCatalogController } from "./creator-catalog.controller";
import { PublicCatalogController } from "./public-catalog.controller";
import { CommunityCommentsController } from "./community-comments.controller";
import { MusicFileValidatorService } from "./validation/music-file-validator.service";
import { MusicXmlQualityGateService } from "./validation/musicxml-quality-gate.service";

@Module({
  imports: [
    DatabaseModule,
    AuthModule,
    UsersModule,
    StorageModule,
    MulterModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        storage: memoryStorage(),
        limits: {
          files: 4,
          fileSize: configService.getOrThrow<number>("app.storage.uploadMaxFileBytes"),
          fields: 8,
          fieldNestingDepth: 0,
        },
      }),
    }),
  ],
  controllers: [
    CreatorCatalogController,
    AdminCatalogController,
    PublicCatalogController,
    ContentAssetsController,
    CommunityCommentsController,
  ],
  providers: [CatalogService, MusicFileValidatorService, MusicXmlQualityGateService],
  exports: [CatalogService],
})
export class CatalogModule {}
