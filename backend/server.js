// ============================================================================
// server.js  (project entry point - this is what "npm start" runs)
//
// Keeping this file tiny on purpose: it just loads the fully-configured
// Express app from src/app.js and starts it listening. All the actual
// setup logic lives in src/app.js so it stays easy to find.
// ============================================================================

const app = require('./src/app');
const { PORT } = require('./src/config/env');

app.listen(PORT, () => {
  console.log('====================================================');
  console.log(`🚀 Anime Store API running at http://localhost:${PORT}`);
  console.log(`   Health check: http://localhost:${PORT}/api/health`);
  console.log('====================================================');
});
