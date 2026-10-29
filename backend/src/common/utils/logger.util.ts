import * as winston from 'winston';

export function createLogger(): winston.Logger {
  const isProduction = process.env.NODE_ENV === 'production';
  return winston.createLogger({
    level: process.env.LOG_LEVEL ?? 'info',
    format: isProduction
      ? winston.format.json()
      : winston.format.combine(
          winston.format.colorize(),
          winston.format.timestamp(),
          winston.format.printf(({ timestamp, level, message, ...meta }) =>
            `${timestamp} [${level}] ${message}${Object.keys(meta).length ? ' ' + JSON.stringify(meta) : ''}`
          ),
        ),
    transports: [new winston.transports.Console()],
  });
}
