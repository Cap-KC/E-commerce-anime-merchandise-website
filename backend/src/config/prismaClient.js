// ============================================================================
// src/config/prismaClient.js
//
// One shared Prisma Client instance for the whole app. Every repository
// imports THIS file rather than creating its own `new PrismaClient()` -
// creating more than one client per process wastes connections and, in
// dev with --watch/nodemon, can exhaust your MySQL connection limit.
// ============================================================================

// Load .env BEFORE anything else reads process.env
require('dotenv').config();

const { PrismaClient } = require('@prisma/client');

// Fallback to default local MySQL if DATABASE_URL isn't detected
const databaseUrl = process.env.DATABASE_URL || "mysql://root:@localhost:3306/anime_store_db";

const prisma =
  global.__prisma ||
  new PrismaClient({
    datasources: {
      db: {
        url: databaseUrl,
      },
    },
    log: process.env.NODE_ENV === 'production' ? ['error', 'warn'] : ['error', 'warn'],
  });

// In development, `node --watch` reloads modules but keeps the same Node
// process alive, which would otherwise create a new PrismaClient (and a
// new pool of DB connections) on every file save. Stashing it on `global`
// keeps a single instance across reloads.
if (process.env.NODE_ENV !== 'production') {
  global.__prisma = prisma;
}

module.exports = prisma;
