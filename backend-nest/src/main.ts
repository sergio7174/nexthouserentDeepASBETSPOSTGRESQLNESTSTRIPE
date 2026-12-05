// src/main.ts
import { ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import * as fs from "fs";
import { join } from "path";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);

  const allowedOrigins = [
    configService.get<string>("CLIENT_URL") || "http://localhost:3000",
    configService.get<string>("FRONTEND_URL") || "http://localhost:3000",
  ];

  app.enableCors({
    origin: Array.from(new Set(allowedOrigins)),
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    })
  );

  // Serve static images from both `uploads` and `src/uploads` under `/uploads/`
  const staticDirs = [
    join(process.cwd(), "uploads"),
  ];

  for (const dir of staticDirs) {
    fs.mkdirSync(dir, { recursive: true });
    app.useStaticAssets(dir, {
      prefix: "/uploads/",
    });
  }

  const port = Number(configService.get<string>("PORT") || 3001);
  await app.listen(port);
  console.log(`NestJS backend listening on http://localhost:${port}`);
}

bootstrap();