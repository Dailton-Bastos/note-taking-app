import { Injectable, ConflictException } from '@nestjs/common';
import { USER_SIGNED_UP_TOPIC } from '../constants/outbox.js';
import { PasswordHasher } from '@nestjs/authentication';
import { InjectDrizzle } from '@nestjs/drizzle';
import { Outbox } from '@nestjs/outbox';
import type { NodePgTransaction } from 'drizzle-orm/node-postgres';
import type { User, SignUpDto, SignInDto } from '@repo/schemas';
import type { Database } from '../database/database.js';
import type { UserSignedUp } from '../interfaces/user-signed-up.interface.js';
import { UsersRepository } from '../users/users.repository.js';

@Injectable()
export class CredentialsService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly usersRepository: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly outbox: Outbox<NodePgTransaction<{}>>,
  ) {}

  async register({ email, password }: SignUpDto): Promise<User> {
    const hashedPassword = await this.passwordHasher.hash(password);

    const result = await this.db.transaction(async (tx) => {
      const user = await this.usersRepository.create({ email, password: hashedPassword }, tx);

      if (!user) throw new ConflictException('Email already registered');

      await this.outbox.add<UserSignedUp>(tx, {
        topic: USER_SIGNED_UP_TOPIC,
        payload: { userId: user.id },
      });

      return user;
    });

    this.outbox.notify();

    return result;
  }

  async verify({ email, password }: SignInDto): Promise<{ id: number; password: string } | null> {
    const credentials = await this.usersRepository.findCredentials({ email });

    if (!credentials) return null;

    const isPasswordValid = await this.passwordHasher.verify(password, credentials.password);

    if (!isPasswordValid) return null;

    if (this.passwordHasher.needsRehash(credentials.password)) {
      const rehashedPassword = await this.passwordHasher.hash(password);

      await this.usersRepository.updatePasswordHashIfCurrent({
        id: credentials.id,
        currentPasswordHash: credentials.password,
        passwordHash: rehashedPassword,
      });
    }

    return credentials;
  }
}
