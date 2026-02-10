import pino from 'pino';
import { config } from './config.js';

const pinoInstance = pino({
  level: config.logLevel,
  transport:
    config.env === 'development'
      ? {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:standard',
            ignore: 'pid,hostname',
          },
        }
      : undefined,
  timestamp:
    config.env === 'development'
      ? pino.stdTimeFunctions.isoTime
      : pino.stdTimeFunctions.epochTime,
});

export const logger = pinoInstance;
