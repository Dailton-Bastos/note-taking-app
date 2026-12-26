import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq, and, sql, isNull } from 'drizzle-orm';
import { sentEmails } from '../database/schema/index.js';
import type { Database } from '../database/database.js';

class EmailInProgressError extends Error {}

@Injectable()
export class SentEmailsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async sendOnce<T>({
    key,
    userId,
    send,
  }: {
    key: string;
    userId: number;
    send: () => Promise<T>;
  }): Promise<'sent' | 'already sent'> {
    const claimed = await this.claim({ key, userId });

    if (!claimed) {
      const [row] = await this.db
        .select({
          sentAt: sentEmails.sentAt,
        })
        .from(sentEmails)
        .where(eq(sentEmails.key, key));

      if (row?.sentAt) return 'already sent';

      throw new EmailInProgressError(`Email ${key} is being sent by another worker`);
    }

    try {
      await send();
    } catch (error) {
      await this.delete({ key });
      throw error;
    }

    await this.updateSentAt({ key });
    return 'sent';
  }

  private async updateSentAt({ key }: { key: string }): Promise<void> {
    await this.db
      .update(sentEmails)
      .set({ sentAt: sql`NOW()` })
      .where(eq(sentEmails.key, key));
  }

  private async delete({ key }: { key: string }): Promise<void> {
    await this.db.delete(sentEmails).where(and(eq(sentEmails.key, key), isNull(sentEmails.sentAt)));
  }

  private async claim({ key, userId }: { key: string; userId: number }): Promise<boolean> {
    const claimed = await this.db
      .insert(sentEmails)
      .values({
        key,
        userId,
      })
      .onConflictDoUpdate({
        target: sentEmails.key,
        set: { claimedAt: sql`NOW()` },
        setWhere: sql`${sentEmails.sentAt} IS NULL AND ${sentEmails.claimedAt} < NOW() - INTERVAL '5 minutes'`,
      })
      .returning({ key: sentEmails.key });

    return claimed.length === 1;
  }
}
