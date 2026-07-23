import { config } from "dotenv";
import { defineConfig, env } from "@prisma/config";

// Force dotenv to load your .env file
config();

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: env("DATABASE_URL"),
  },
});