import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';

import { LoggerService } from './logger.service';

@Injectable()
export class HttpLoggerInterceptor implements NestInterceptor {
  constructor(private readonly logger: LoggerService) {
    this.logger.setContext('HttpLoggerInterceptor');
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, url, body, query, params } = request;
    const userAgent = request.headers['user-agent'] || '';
    const ip = request.ip;

    const startTime = Date.now();

    return next.handle().pipe(
      tap({
        next: (data) => {
          const response = context.switchToHttp().getResponse();
          const { statusCode } = response;
          const duration = Date.now() - startTime;

          this.logger.logWithData(
            `${method} ${url} ${statusCode}`,
            {
              method,
              url,
              statusCode,
              duration,
              userAgent,
              ip,
              body: this.sanitizeBody(body),
              query,
              params,
              responseSize: JSON.stringify(data).length,
            },
            'HTTP',
          );
        },
        error: (error) => {
          const duration = Date.now() - startTime;

          this.logger.error(
            `${method} ${url} failed`,
            JSON.stringify({
              method,
              url,
              duration,
              userAgent,
              ip,
              error: error.message,
              stack: error.stack,
            }),
            'HTTP',
          );
        },
      }),
    );
  }

  private sanitizeBody(body: any): any {
    if (!body) return body;

    const sensitiveFields = ['password', 'token', 'apiKey', 'secret'];
    const sanitized = { ...body };

    sensitiveFields.forEach((field) => {
      if (sanitized[field]) {
        sanitized[field] = '***REDACTED***';
      }
    });

    return sanitized;
  }
}
