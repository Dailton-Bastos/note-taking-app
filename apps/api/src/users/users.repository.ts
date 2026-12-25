import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq, and } from 'drizzle-orm';
import type { User, SignUpDto } from '@repo/schemas';
import type { Database } from '../database/database.js';
import { users } from '../database/schema/index.js';

@Injectable()
export class UsersRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findByEmail({ email }: { email: string }): Promise<User | null> {
    const [user = null] = await this.db
      .select({
        id: users.id,
        email: users.email,
        emailVerified: users.emailVerified,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!user) return null;

    return user;
  }

  async findById({ id }: { id: number }): Promise<User | null> {
    const [user = null] = await this.db
      .select({
        id: users.id,
        email: users.email,
        emailVerified: users.emailVerified,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    if (!user) return null;

    return user;
  }

  async findCredentials({
    email,
  }: {
    email: string;
  }): Promise<{ id: number; password: string } | null> {
    const [credentials = null] = await this.db
      .select({
        id: users.id,
        password: users.password,
      })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!credentials) return null;

    return credentials;
  }

  async create(
    { email, password }: SignUpDto,
    db: Pick<Database, 'insert'> = this.db,
  ): Promise<User | null> {
    const [user = null] = await db
      .insert(users)
      .values({ email, password })
      .onConflictDoNothing({ target: users.email })
      .returning({
        id: users.id,
        email: users.email,
        emailVerified: users.emailVerified,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      });

    return user;
  }

  async markEmailAsVerified({ id, email }: { id: number; email: string }): Promise<boolean> {
    const result = await this.db
      .update(users)
      .set({ emailVerified: true })
      .where(and(eq(users.id, id), eq(users.email, email)))
      .returning({ id: users.id });

    return result.length > 0;
  }

  async updatePasswordHash({
    id,
    passwordHash,
  }: {
    id: number;
    passwordHash: string;
  }): Promise<void> {
    const existingUser = await this.findById({ id });

    if (existingUser) {
      await this.db.update(users).set({ password: passwordHash }).where(eq(users.id, id));
    }
  }

  async updatePasswordHashIfCurrent({
    id,
    currentPasswordHash,
    passwordHash,
  }: {
    id: number;
    currentPasswordHash: string;
    passwordHash: string;
  }): Promise<void> {
    await this.db
      .update(users)
      .set({ password: passwordHash })
      .where(and(eq(users.id, id), eq(users.password, currentPasswordHash)));
  }
}
