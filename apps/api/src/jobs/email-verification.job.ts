import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue, JobsOptions } from 'bullmq';
import { EMAILS_QUEUE } from '../constants/emails.js';
import { EmailVerificationJobData } from '../interfaces/email-verification-job.interface.js';

const jobOptions = {
  attempts: 10,
  backoff: { type: 'exponential', delay: 2_000 },
  removeOnComplete: { age: 24 * 3600, count: 10_000 },
  removeOnFail: { age: 7 * 24 * 3600 },
} satisfies JobsOptions;

@Injectable()
export class EmailVerificationJob {
  constructor(@InjectQueue(EMAILS_QUEUE) private readonly emailQueue: Queue) {}

  async addEmailVerificationQueue(userId: string): Promise<void> {
    const data: EmailVerificationJobData = { userId: Number(userId) };

    await this.emailQueue.add('email-verification', data, {
      ...jobOptions,
      jobId: `email-verification-${userId}`,
    });
  }
}
