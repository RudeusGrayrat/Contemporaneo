import { Injectable, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";

@Injectable()
export class JsonDatabaseService implements OnModuleInit {
  private dataDir = "data";

  constructor(private readonly configService: ConfigService) {}

  onModuleInit() {
    this.dataDir = this.configService.get<string>("app.dataDir") ?? join(process.cwd(), "data");
    mkdirSync(this.dataDir, { recursive: true });
  }

  readCollection<T>(collectionName: string, initialValue: T): T {
    const filePath = this.getCollectionPath(collectionName);
    this.ensureCollection(filePath, initialValue);
    const raw = readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
    return JSON.parse(raw || JSON.stringify(initialValue)) as T;
  }

  writeCollection<T>(collectionName: string, value: T) {
    const filePath = this.getCollectionPath(collectionName);
    this.ensureCollection(filePath, value);
    writeFileSync(filePath, JSON.stringify(value, null, 2));
  }

  private getCollectionPath(collectionName: string) {
    return join(this.dataDir, `${collectionName}.json`);
  }

  private ensureCollection<T>(filePath: string, initialValue: T) {
    if (!existsSync(filePath)) {
      writeFileSync(filePath, JSON.stringify(initialValue, null, 2));
    }
  }
}
