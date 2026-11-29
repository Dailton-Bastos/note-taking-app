import { Module } from '@nestjs/common';
import { CredentialsService } from './credentials.service.js';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { PasswordResetMailer } from './password-reset.mailer.js';
import { EmailVerificationMailer } from './email-verification.mailer.js';
import { EmailVerificationController } from './email-verification.controller.js';
import { EmailTokensModule } from '../email-tokens/email-tokens.module.js';
import { PasswordResetController } from './password-reset.controller.js';

@Module({
  imports: [UsersModule, SessionsModule, EmailTokensModule],
  providers: [CredentialsService, EmailVerificationMailer, PasswordResetMailer],
  controllers: [AuthController, EmailVerificationController, PasswordResetController],
})
export class AuthModule {}
