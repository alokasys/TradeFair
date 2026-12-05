/**
 * Server entry point.
 * Connects to all databases, then starts listening.
 * Handles graceful shutdown on SIGTERM / SIGINT.
 */
import { env } from './config/env.js';
import { connectAll, disconnectAll } from './lib/db.js';
import { initEmailTransport } from './lib/email.js';
import { logger } from './lib/logger.js';
import { createApp } from './app.js';

async function main(): Promise<void> {
  logger.info({ env: env.NODE_ENV }, 'Starting CogniMesh API...');

  await connectAll();
  initEmailTransport();

  const app = createApp();

  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT }, 'CogniMesh API listening');
  });

  // ─── Graceful shutdown ──────────────────────────────────────
  const shutdown = async (signal: string): Promise<void> => {
    logger.info({ signal }, 'Shutdown signal received');

    server.close(() => {
      void (async () => {
        logger.info('HTTP server closed');
        await disconnectAll();
        logger.info('All connections closed. Exiting.');
        process.exit(0);
      })();
    });

    // Force exit after 10 seconds if graceful shutdown stalls
    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10_000);
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));

  process.on('uncaughtException', (err) => {
    logger.fatal({ err }, 'Uncaught exception — exiting');
    process.exit(1);
  });

  process.on('unhandledRejection', (reason) => {
    logger.fatal({ reason }, 'Unhandled promise rejection — exiting');
    process.exit(1);
  });
}

main().catch((err) => {
  logger.fatal({ err }, 'Failed to start server');
  process.exit(1);
});
