import { Injectable } from '@nestjs/common';
import { OnOutboxMessage } from '@nestjs/outbox';
import { USER_SIGNED_UP_TOPIC } from '../constants/outbox.js';
import { EMAIL_VERIFICATION_EMAIL } from '../constants/emails.js';
import { EmailVerificationJob } from '../jobs/email-verification.job.js';
import type { UserSignedUp } from '../interfaces/user-signed-up.interface.js';

@Injectable()
export class EmailVerificationHandler {
  constructor(private readonly emailVerificationJob: EmailVerificationJob) {}

  // Runs once the sign-up committed. If Redis is down, the outbox retries with backoff.
  @OnOutboxMessage(USER_SIGNED_UP_TOPIC, { consumer: EMAIL_VERIFICATION_EMAIL })
  async queueUserSignedUp({ userId }: UserSignedUp): Promise<void> {
    await this.emailVerificationJob.addEmailVerificationQueue(userId);
  }
}
