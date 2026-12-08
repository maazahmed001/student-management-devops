'use strict';

const { createApp } = require('./app');
const { createStore } = require('./store');

const PORT = Number(process.env.PORT || 5000);
const DATABASE_URL = process.env.DATABASE_URL || '';
const APP_VERSION = process.env.APP_VERSION || '1.0.0';

async function start() {
  const store = createStore(DATABASE_URL);
  await store.init();

  const server = createApp(store, {
    version: APP_VERSION,
    storageMode: DATABASE_URL ? 'postgresql' : 'in-memory'
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Student Management System v${APP_VERSION} running on http://localhost:${PORT} (storage: ${DATABASE_URL ? 'postgresql' : 'in-memory'})`
    );
  });

  const shutdown = async () => {
    server.close(async () => {
      await store.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
