import { pgTable as table, timestamp, index } from 'drizzle-orm/pg-core';
import * as t from 'drizzle-orm/pg-core';
import { timestamps } from '../helpers/columns.helpers.js';

export const users = table('users', {
  id: t.integer().primaryKey().generatedAlwaysAsIdentity(),
  email: t.varchar().notNull().unique(),
  emailVerified: t.boolean('email_verified').notNull().default(false),
  password: t.varchar().notNull(),
  ...timestamps,
});

export const sessions = table(
  'sessions',
  {
    id: t.text('id').primaryKey(),
    userId: t
      .integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }).notNull(),
    lastActiveAt: timestamp('last_active_at', { withTimezone: true, mode: 'date' }).notNull(),
    mfa: t.text('mfa', { enum: ['pending', 'verified'] }),
    metadata: t.jsonb('metadata').$type<Record<string, unknown>>(),
    ...timestamps,
  },
  (t) => [
    index('sessions_user_id_idx').on(t.userId),
    index('sessions_expires_at_idx').on(t.expiresAt),
  ],
);

export const emailTokens = table(
  'email_tokens',
  {
    id: t.text('id').primaryKey(),
    userId: t
      .integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    email: t.text('email').notNull(),
    purpose: t.text('purpose', { enum: ['password-reset', 'email-verification'] }).notNull(),
    fingerprint: t.text('fingerprint'),
    expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }).notNull(),
    ...timestamps,
  },
  (t) => [
    index('email_tokens_user_id_purpose_idx').on(t.userId, t.purpose),
    index('email_tokens_expires_at_idx').on(t.expiresAt),
  ],
);

export const sentEmails = table(
  'sent_emails',
  {
    key: t.text('key').primaryKey(),
    userId: t
      .integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    claimedAt: timestamp('claimed_at').notNull().defaultNow(),
    sentAt: timestamp('sent_at'),
  },
  (t) => [
    index('sent_emails_user_id_idx').on(t.userId),
    index('sent_emails_claimed_at_idx').on(t.claimedAt),
  ],
);
