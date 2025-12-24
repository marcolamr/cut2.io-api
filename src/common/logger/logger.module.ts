import { Module } from '@nestjs/common';
import { LoggerModule as PinoLoggerModule } from 'nestjs-pino';

import { loggerConfig } from './logger.config';
import { LoggerService } from './logger.service';

@Module({
  imports: [PinoLoggerModule.forRoot(loggerConfig)],
  providers: [LoggerService],
  exports: [LoggerService],
})
export class LoggerModule {}
