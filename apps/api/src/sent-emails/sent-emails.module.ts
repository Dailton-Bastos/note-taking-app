import { Module } from '@nestjs/common';
import { SentEmailsRepository } from './sent-emails.repository.js';

@Module({
  providers: [SentEmailsRepository],
})
export class SentEmailsModule {}
