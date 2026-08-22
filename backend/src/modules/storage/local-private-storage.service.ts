import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createReadStream } from "node:fs";
import { mkdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, resolve, sep } from "node:path";
import { randomUUID } from "node:crypto";
import { PrivateStoragePort, StoredObject } from "./private-storage.port";

@Injectable()
export class LocalPrivateStorageService implements PrivateStoragePort {
  private readonly root: string;

  constructor(configService: ConfigService) {
    this.root = resolve(configService.getOrThrow<string>("app.storage.privateRoot"));
  }

  async put(key: string, data: Buffer) {
    const target = this.resolveKey(key);
    const temporary = target + "." + randomUUID() + ".tmp";
    await mkdir(dirname(target), { recursive: true });

    try {
      await writeFile(temporary, data, { flag: "wx" });
      await rename(temporary, target);
    } finally {
      await rm(temporary, { force: true }).catch(() => undefined);
    }
  }

  async open(key: string): Promise<StoredObject> {
    const absolutePath = this.resolveKey(key);
    try {
      const metadata = await stat(absolutePath);
      if (!metadata.isFile()) throw new NotFoundException("El asset no es un archivo.");
      return {
        stream: createReadStream(absolutePath),
        size: metadata.size,
        absolutePath,
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new NotFoundException("El archivo privado no esta disponible.");
    }
  }

  async delete(key: string) {
    const absolutePath = this.resolveKey(key);
    await rm(absolutePath, { force: true });
  }

  private resolveKey(key: string) {
    const normalized = key.replaceAll("\\", "/").replace(/^\/+/, "");
    if (!normalized || isAbsolute(key) || normalized.split("/").includes("..")) {
      throw new ForbiddenException("Clave de almacenamiento invalida.");
    }

    const absolutePath = resolve(this.root, normalized);
    if (absolutePath !== this.root && !absolutePath.startsWith(this.root + sep)) {
      throw new ForbiddenException("Clave de almacenamiento fuera del espacio privado.");
    }

    return absolutePath;
  }
}
