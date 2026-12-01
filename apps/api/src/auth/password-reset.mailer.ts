import { Injectable } from '@nestjs/common';
import {
  type PasswordResetLink,
  AuthenticationRegistry,
  PasswordResetHandler,
} from '@nestjs/authentication';
import { type Mailable, Mailer } from '@nestjs/mail';
import { UsersRepository } from '../users/users.repository.js';

@Injectable()
export class PasswordResetMail implements Mailable<PasswordResetLink> {
  render({ url }: PasswordResetLink) {
    return {
      subject: 'Reset your password',
      template: 'password-reset',
      context: { url },
    };
  }
}

@Injectable()
export class PasswordResetMailer extends PasswordResetHandler {
  constructor(
    private readonly mailer: Mailer,
    private readonly usersRepository: UsersRepository,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerHandler('passwordReset', this);
  }

  async findUser(email: string) {
    const credentials = await this.usersRepository.findCredentials({ email });

    if (!credentials) return null;

    return { id: String(credentials.id), email, passwordHash: credentials.password };
  }

  async send(link: PasswordResetLink) {
    await this.mailer.send(PasswordResetMail, { to: link.email, data: link });
  }

  async updatePassword(userId: string, passwordHash: string) {
    await this.usersRepository.updatePasswordHash({ id: Number(userId), passwordHash });
  }
}
