import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { PlatformSeedService } from "./database/platform-seed.service";

async function main() {
  const logger = new Logger("DatabaseSeed");
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ["error", "warn", "log"],
  });

  try {
    await app.get(PlatformSeedService).run();
    logger.log("PostgreSQL seed completed successfully.");
  } finally {
    await app.close();
  }
}

void main().catch((error: unknown) => {
  const message =
    error instanceof Error ? error.stack || error.message : String(error);
  new Logger("DatabaseSeed").error(message);
  process.exitCode = 1;
});
