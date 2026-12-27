// ============================================================================
// server.js (project entry point - started by "npm start")
// ============================================================================

const app = require('./src/app');
const { PORT, IS_PRODUCTION } = require('./src/config/env');
const prisma = require('./src/config/prismaClient');

const server = app.listen(PORT, () => {
  console.log('====================================================');
  console.log(`Anime Store API running on port ${PORT} (${IS_PRODUCTION ? 'production' : 'development'})`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
  console.log('====================================================');
});

async function shutdown(signal) {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    try {
      await prisma.$disconnect();
    } catch (err) {
      console.error('Error disconnecting Prisma:', err);
    }
    process.exit(0);
  });

  setTimeout(() => {
    console.error('Forced shutdown after timeout.');
    process.exit(1);
  }, 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
