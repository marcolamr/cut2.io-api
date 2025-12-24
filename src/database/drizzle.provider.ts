import { ConfigService } from '@nestjs/config';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import { DRIZZLE, DrizzleDB } from './drizzle.service';
import * as schema from './schema';

export const drizzleProvider = {
  provide: DRIZZLE,
  useFactory: (configService: ConfigService): DrizzleDB => {
    const connectionString = configService.get<string>('DATABASE_URL');

    if (!connectionString) {
      throw new Error('DATABASE_URL is not defined');
    }

    const client = postgres(connectionString, { max: 10 });

    return drizzle(client, { schema });
  },
  inject: [ConfigService],
};
