import { Module } from "@nestjs/common";
import { AssetUrlSignerService } from "./asset-url-signer.service";
import { LocalPrivateStorageService } from "./local-private-storage.service";
import { PRIVATE_STORAGE } from "./private-storage.port";

@Module({
  providers: [
    LocalPrivateStorageService,
    AssetUrlSignerService,
    { provide: PRIVATE_STORAGE, useExisting: LocalPrivateStorageService },
  ],
  exports: [PRIVATE_STORAGE, LocalPrivateStorageService, AssetUrlSignerService],
})
export class StorageModule {}
