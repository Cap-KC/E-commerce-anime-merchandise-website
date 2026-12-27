// ============================================================================
// src/config/prismaClient.js
//
// Single shared Prisma Client instance for the application.
// ============================================================================

require('dotenv').config();

const { PrismaClient } = require('@prisma/client');

const isProduction = process.env.NODE_ENV === 'production';
const databaseUrl = process.env.DATABASE_URL || (isProduction ? '' : 'mysql://root:@localhost:3306/anime_store_db');

if (!databaseUrl) {
  throw new Error('FATAL: DATABASE_URL environment variable is required in production.');
}

const prisma =
  global.__prisma ||
  new PrismaClient({
    datasources: {
      db: {
        url: databaseUrl,
      },
    },
    log: isProduction ? ['error'] : ['error', 'warn'],
  });

if (!isProduction) {
  global.__prisma = prisma;
}

module.exports = prisma;
