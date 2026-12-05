// src/health/health.controller.ts
import { Controller, Get, Inject } from "@nestjs/common";
import { AppDb, DRIZZLE_DB } from "../database/database.module";
import { users } from "../database/schema";

@Controller("api/health")
export class HealthController {
  constructor(@Inject(DRIZZLE_DB) private readonly db: AppDb) {}

  @Get("db")
  async checkDatabase() {
    await this.db.select({ id: users.id }).from(users).limit(0);
    return {
      status: "ok",
      database: "nexthouserent_pg",
      provider: "nest-drizzle-manual",
    };
  }
}