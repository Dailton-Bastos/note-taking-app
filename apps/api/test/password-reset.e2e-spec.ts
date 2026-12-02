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

  describe('/api/auth/password/reset (POST)', () => {
    it('should reset the password and invalidate the reset token', async () => {
      const email = 'password-reset-flow@example.com';
      const originalPassword = 'original-password';
      const newPassword = 'new-password';
      const signUpDto: SignUpDto = { email, password: originalPassword };

      await db.delete(users).where(eq(users.email, email));
      await request(app.getHttpServer()).post('/api/auth/sign-up').send(signUpDto);

      const signInBeforeReset = await request(app.getHttpServer())
        .post('/api/auth/sign-in')
        .send(signUpDto);
      expect(signInBeforeReset.status).toBe(200);
      const oldCookie = signInBeforeReset.headers['set-cookie'][0].split(';')[0];

      const forgotResponse = await request(app.getHttpServer())
        .post('/api/auth/password/forgot')
        .send({ email });
      expect(forgotResponse.status).toBe(202);

      const mail = await vi.waitFor(() =>
        mailbox.assertSent({ to: email, mail: PasswordResetMail }),
      );
      const token = mail.link('/reset-password').searchParams.get('token');
      expect(token).toBeTruthy();

      const resetResponse = await request(app.getHttpServer())
        .post('/api/auth/password/reset')
        .send({ token, password: newPassword });

      expect(resetResponse.status).toBe(200);

      const oldPasswordResponse = await request(app.getHttpServer())
        .post('/api/auth/sign-in')
        .send({ email, password: originalPassword });
      expect(oldPasswordResponse.status).toBe(401);

      const newPasswordResponse = await request(app.getHttpServer())
        .post('/api/auth/sign-in')
        .send({ email, password: newPassword });
      expect(newPasswordResponse.status).toBe(200);

      const oldSessionResponse = await request(app.getHttpServer())
        .get('/api/me')
        .set('Cookie', oldCookie);
      expect(oldSessionResponse.status).toBe(401);

      const reusedTokenResponse = await request(app.getHttpServer())
        .post('/api/auth/password/reset')
        .send({ token, password: 'another-password' });
      expect(reusedTokenResponse.status).toBe(400);
      expect(reusedTokenResponse.body).toHaveProperty('message', 'Invalid or expired link');
    });

    it('should return 400 for an invalid reset token', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/password/reset')
        .send({ token: 'invalid-token', password: 'new-password' });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('message', 'Invalid or expired link');
    });
  });

  afterEach(async () => {
    await app.close();
  });
});
