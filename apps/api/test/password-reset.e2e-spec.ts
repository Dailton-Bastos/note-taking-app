import { Test, TestingModule } from '@nestjs/testing';
import { getDrizzleToken } from '@nestjs/drizzle';
import { InMemoryMailTransport, MailTransport } from '@nestjs/mail';
import { type INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import type { SignUpDto } from '@repo/schemas';
import type { App } from 'supertest/types';
import request from 'supertest';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { eq } from 'drizzle-orm';
import { fileURLToPath } from 'node:url';
import { AppModule } from './../src/app.module.js';
import { Database } from '../src/database/database.js';
import { users } from '../src/database/schema/index.js';
import { PasswordResetMail } from '../src/auth/password-reset.mailer.js';

import 'dotenv/config';

describe('PasswordResetController (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  const mailbox = new InMemoryMailTransport();

  beforeEach(async () => {
    mailbox.clear();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(getDrizzleToken())
      .useValue(drizzle({ connection: process.env.POSTGRES_URL_TEST as string }))
      .overrideProvider(MailTransport)
      .useValue(mailbox)
      .compile();

    app = moduleFixture.createNestApplication();
    db = moduleFixture.get<Database>(getDrizzleToken());

    app.useGlobalPipes(new StandardSchemaValidationPipe());
    app.setGlobalPrefix('api');

    await migrate(db, {
      migrationsFolder: fileURLToPath(new URL('../drizzle', import.meta.url)),
    });
    await app.init();
  });

  describe('/api/auth/password/forgot (POST)', () => {
    it('should send a password reset email for an existing user', async () => {
      const signUpDto: SignUpDto = {
        email: 'password-reset@example.com',
        password: 'password',
      };

      await db.delete(users).where(eq(users.email, signUpDto.email));
      await request(app.getHttpServer()).post('/api/auth/sign-up').send(signUpDto);

      const response = await request(app.getHttpServer())
        .post('/api/auth/password/forgot')
        .send({ email: signUpDto.email });

      expect(response.status).toBe(202);

      const mail = await vi.waitFor(() =>
        mailbox.assertSent({ to: signUpDto.email, mail: PasswordResetMail }),
      );
      expect(mail.subject).toBe('Reset your password');
      expect(mail.link('/reset-password').searchParams.get('token')).toBeTruthy();
    });

    it('should return 400 for an invalid email', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/password/forgot')
        .send({ email: 'invalid-email' });

      expect(response.status).toBe(400);
    });
  });

  afterEach(async () => {
    await app.close();
  });
});
