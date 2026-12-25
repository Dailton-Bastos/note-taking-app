import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { EMAILS_QUEUE } from '../constants/emails.js';
import { EmailVerificationJob } from '../jobs/email-verification.job.js';
import { CredentialsService } from './credentials.service.js';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { PasswordResetMailer } from './password-reset.mailer.js';
import { EmailVerificationMailer } from './email-verification.mailer.js';
import { EmailVerificationController } from './email-verification.controller.js';
import { EmailVerificationHandler } from './email-verification.handler.js';
import { EmailTokensModule } from '../email-tokens/email-tokens.module.js';
import { PasswordResetController } from './password-reset.controller.js';

@Module({
  imports: [
    BullModule.registerQueue({ name: EMAILS_QUEUE }),
    UsersModule,
    SessionsModule,
    EmailTokensModule,
  ],
  providers: [
    CredentialsService,
    EmailVerificationMailer,
    PasswordResetMailer,
    EmailVerificationJob,
    EmailVerificationHandler,
  ],
  controllers: [AuthController, EmailVerificationController, PasswordResetController],
  exports: [EmailVerificationJob],
})
export class AuthModule {}
