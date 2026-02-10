import { PrismaClient } from '@prisma/client';
import { createApp } from './app.js';
import { config } from './config.js';
import { logger } from './logger.js';

const prisma = new PrismaClient();

async function main() {
  try {
    // Test database connection
    logger.info('Connecting to database...');
    await prisma.$connect();
    logger.info('Database connection successful');

    // Create Express app
    const app = createApp(prisma);

    // Start server
    const server = app.listen(config.port, config.host, () => {
      logger.info(
        { port: config.port, host: config.host, environment: config.env },
        `🚀 EHAzone Control Plane listening at http://${config.host}:${config.port}`,
      );
    });

    // Graceful shutdown
    const shutdown = async (signal: string) => {
      logger.info(`${signal} received, starting graceful shutdown...`);

      server.close(async () => {
        logger.info('HTTP server closed');
        await prisma.$disconnect();
        logger.info('Database connection closed');
        process.exit(0);
      });

      // Force shutdown after 10 seconds
      setTimeout(() => {
        logger.warn('Forcing shutdown after 10 seconds');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    logger.error(err, 'Failed to start server');
    await prisma.$disconnect();
    process.exit(1);
  }
}

main();
