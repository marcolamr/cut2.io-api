import type { Request, Response } from 'express';
import type { Params } from 'nestjs-pino';

const isDevelopment = process.env.NODE_ENV !== 'production';

export const loggerConfig: Params = {
  pinoHttp: {
    level: process.env.LOG_LEVEL || (isDevelopment ? 'debug' : 'info'),

    transport: isDevelopment
      ? {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'HH:MM:ss.l',
            ignore: 'pid,hostname',
            singleLine: false,
            messageFormat: '{req.method} {req.url} - {msg}',
          },
        }
      : undefined,

    customProps: () => ({
      context: 'HTTP',
    }),

    autoLogging: {
      ignore: (req: Request) => {
        const url = req.url || '';
        return url === '/health' || url === '/metrics';
      },
    },

    customSuccessMessage: (req: Request, res: Response) => {
      return `${req.method} ${req.url} completed with ${res.statusCode}`;
    },

    customErrorMessage: (req: Request, res: Response, err: Error) => {
      return `${req.method} ${req.url} failed with ${res.statusCode} - ${err.message}`;
    },

    customAttributeKeys: {
      req: 'request',
      res: 'response',
      err: 'error',
      responseTime: 'duration',
    },

    serializers: {
      req(req: Request) {
        return {
          id: req.id,
          method: req.method,
          url: req.url,
          headers: {
            host: req.headers?.host,
            'user-agent': req.headers?.['user-agent'],
          },
        };
      },
      res(res: Response) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  },
};
