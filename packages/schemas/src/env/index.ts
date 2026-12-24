import { z } from 'zod';

export enum Environment {
  Development = 'development',
  Production = 'production',
  Test = 'test',
}

export const validationApiSchema = z.object({
  NODE_ENV: z
    .enum([Environment.Development, Environment.Production, Environment.Test])
    .default(Environment.Development),
  PORT: z.coerce.number<number>().default(3000),
  POSTGRES_URL: z
    .string()
    .regex(/^(postgresql|postgres):\/\/.+$/, 'Invalid PostgreSQL connection string'),
  HEALTH_RSS_THRESHOLD: z.coerce
    .number<number>()
    .positive()
    .default(300 * 1024 * 1024),
  HEALTH_HEAP_THRESHOLD: z.coerce
    .number<number>()
    .positive()
    .default(150 * 1024 * 1024),
  HEALTH_DISK_THRESHOLD_PERCENT: z.coerce.number<number>().positive().default(0.5),
  APP_URL: z.url({ message: 'Please provide a valid website address.' }),
  MAIL_FROM: z.email({ message: 'Please provide a valid email address.' }),
  SMTP_URL: z.string().regex(/^smtp:\/\/.+$/, 'Invalid SMTP connection string'),
  REDIS_URL: z.string().regex(/^redis:\/\/.+$/, 'Invalid Redis connection string'),
});
