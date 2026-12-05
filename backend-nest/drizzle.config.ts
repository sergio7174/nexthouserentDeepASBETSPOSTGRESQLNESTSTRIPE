import "dotenv/config";
import { defineConfig } from "drizzle-kit";

const env = (globalThis as { process?: { env?: Record<string, string | undefined> } })
  .process?.env;

export default defineConfig({
  schema: "./src/database/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url:
      env?.DATABASE_URL ||
      "postgresql://postgres:your_password@localhost:5432/nexthouserent_pg",
  },
});