import {
  Injectable,
  LoggerService as NestLoggerService,
  Scope,
} from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

@Injectable({ scope: Scope.TRANSIENT })
export class LoggerService implements NestLoggerService {
  private context?: string;

  constructor(private readonly logger: PinoLogger) {}

  setContext(context: string) {
    this.context = context;
  }

  log(message: string, context?: string) {
    this.logger.info({ context: context || this.context }, message);
  }

  error(message: string, trace?: string, context?: string) {
    this.logger.error({ context: context || this.context, trace }, message);
  }

  warn(message: string, context?: string) {
    this.logger.warn({ context: context || this.context }, message);
  }

  debug(message: string, context?: string) {
    this.logger.debug({ context: context || this.context }, message);
  }

  verbose(message: string, context?: string) {
    this.logger.trace({ context: context || this.context }, message);
  }

  // Métodos extras para logs estruturados
  logWithData(message: string, data: Record<string, any>, context?: string) {
    this.logger.info({ ...data, context: context || this.context }, message);
  }

  logPerformance(operation: string, durationMs: number, context?: string) {
    this.logger.info(
      {
        context: context || this.context,
        operation,
        durationMs,
        type: 'performance',
      },
      `${operation} completed in ${durationMs}ms`,
    );
  }

  logDatabaseQuery(query: string, durationMs: number, context?: string) {
    this.logger.debug(
      {
        context: context || this.context,
        query,
        durationMs,
        type: 'database',
      },
      'Database query executed',
    );
  }

  logExternalApiCall(
    service: string,
    endpoint: string,
    method: string,
    statusCode: number,
    durationMs: number,
    context?: string,
  ) {
    this.logger.info(
      {
        context: context || this.context,
        service,
        endpoint,
        method,
        statusCode,
        durationMs,
        type: 'external-api',
      },
      `External API call to ${service}`,
    );
  }
}
