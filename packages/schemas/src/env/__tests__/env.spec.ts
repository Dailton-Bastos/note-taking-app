import { validationApiSchema } from '../';
import { describe, it, expect } from 'vitest';

describe('validationApiSchema', () => {
  it('should have default values', () => {
    const parsed = validationApiSchema.parse({
      POSTGRES_URL: 'postgres://user:password@localhost:5432/db',
      APP_URL: 'http://localhost:5173',
      MAIL_FROM: 'no-reply@example.com',
      SMTP_URL: 'smtp://user:password@smtp.example.com:587',
      REDIS_URL: 'redis://localhost:6379',
    });
    expect(parsed.NODE_ENV).toBe('development');
    expect(parsed.PORT).toBe(3000);
  });

  it('should parse custom values correctly', () => {
    const parsed = validationApiSchema.parse({
      NODE_ENV: 'production',
      PORT: 4000,
      POSTGRES_URL: 'postgres://user:password@localhost:5432/db',
      APP_URL: 'http://localhost:5173',
      MAIL_FROM: 'no-reply@example.com',
      SMTP_URL: 'smtp://user:password@smtp.example.com:587',
      REDIS_URL: 'redis://localhost:6379',
    });
    expect(parsed.NODE_ENV).toBe('production');
    expect(parsed.PORT).toBe(4000);
    expect(parsed.POSTGRES_URL).toBe('postgres://user:password@localhost:5432/db');
  });

  it('should throw an error for invalid values', () => {
    expect(() =>
      validationApiSchema.parse({
        NODE_ENV: 'invalid',
        PORT: 'not-a-number',
        POSTGRES_URL: 'invalid-url',
        APP_URL: 'invalid-url',
        MAIL_FROM: 'invalid-email',
        SMTP_URL: 'invalid-smtp-url',
        REDIS_URL: 'invalid-redis-url',
      }),
    ).toThrow();
  });
});
