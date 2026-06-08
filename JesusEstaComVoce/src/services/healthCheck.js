const cron = require('node-cron');

function startHealthCheck() {
  cron.schedule('*/5 * * * *', () => {
    console.log(`[HealthCheck] Bot ativo - ${new Date().toISOString()}`);
  });

  process.on('uncaughtException', (err) => {
    console.error('[ERROR] Uncaught Exception:', err);
  });

  process.on('unhandledRejection', (reason) => {
    console.error('[ERROR] Unhandled Rejection:', reason);
  });

  console.log('[HealthCheck] Monitoramento 24h ativo');
}

module.exports = { startHealthCheck };
