import { ForbiddenException, Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createHmac, timingSafeEqual } from "node:crypto";

export type AssetDisposition = "inline" | "attachment";

@Injectable()
export class AssetUrlSignerService {
  private readonly secret: string;
  private readonly ttlSeconds: number;
  private readonly publicApiUrl: string;

  constructor(configService: ConfigService) {
    this.secret = configService.getOrThrow<string>("app.storage.assetSigningSecret");
    this.ttlSeconds = configService.getOrThrow<number>("app.storage.signedUrlTtlSeconds");
    this.publicApiUrl = configService.getOrThrow<string>("app.storage.publicApiUrl");
  }

  create(assetId: string, disposition: AssetDisposition) {
    const expires = Math.floor(Date.now() / 1000) + this.ttlSeconds;
    const signature = this.sign(assetId, expires, disposition);
    const query = new URLSearchParams({
      expires: String(expires),
      disposition,
      signature,
    });

    return {
      url: this.publicApiUrl + "/content-assets/" + encodeURIComponent(assetId) + "/file?" + query,
      expiresAt: new Date(expires * 1000).toISOString(),
    };
  }

  verify(assetId: string, expires: number, disposition: AssetDisposition, signature: string) {
    if (!Number.isSafeInteger(expires) || expires < Math.floor(Date.now() / 1000)) {
      throw new ForbiddenException("La URL firmada ha expirado.");
    }
    if (expires > Math.floor(Date.now() / 1000) + 3600 || !/^[a-f0-9]{64}$/.test(signature)) {
      throw new ForbiddenException("Firma de asset invalida.");
    }

    const expected = Buffer.from(this.sign(assetId, expires, disposition), "hex");
    const provided = Buffer.from(signature, "hex");
    if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) {
      throw new ForbiddenException("Firma de asset invalida.");
    }
  }

  private sign(assetId: string, expires: number, disposition: AssetDisposition) {
    return createHmac("sha256", this.secret)
      .update(assetId + ":" + expires + ":" + disposition)
      .digest("hex");
  }
}
