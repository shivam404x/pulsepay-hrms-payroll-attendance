const app = require('./app');
const env = require('./config/env');
const { testConnection } = require('./config/db');

async function start() {
  try {
    await testConnection();
    console.log(`[DB] Connected to MySQL (${env.db.host}:${env.db.port}/${env.db.database})`);
    app.listen(env.port, () => {
      console.log(`[API] PulsePay HRMS Server running on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('[Startup Error] Could not connect to MySQL:', err.message);
    process.exit(1);
  }
}

start();
