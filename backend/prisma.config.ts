<<<<<<< HEAD
// prisma.config.ts
import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: env('DATABASE_URL'),
  },
});
=======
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
>>>>>>> 984beb4af0f8a9a628de6ed4eb4bc92638dd0f50
