// prisma.config.ts
import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    // Allow `prisma generate` during CI/Docker builds when DATABASE_URL is not injected yet
    url: process.env.DATABASE_URL || 'mysql://placeholder:placeholder@localhost:3306/placeholder',
  },
});
