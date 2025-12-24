import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HttpLoggerInterceptor } from './common/logger/http-logger.interceptor';
import { LoggerModule } from './common/logger/logger.module';

@Module({
  imports: [LoggerModule],
  controllers: [AppController],
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: HttpLoggerInterceptor,
    },
    AppService,
  ],
})
export class AppModule {}
