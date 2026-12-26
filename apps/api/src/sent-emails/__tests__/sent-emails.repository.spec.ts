import { Test, TestingModule } from '@nestjs/testing';
import { getDrizzleToken } from '@nestjs/drizzle';
import { and, eq, isNull } from 'drizzle-orm';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SentEmailsRepository } from '../sent-emails.repository.js';
import { sentEmails } from '../../database/schema/index.js';
import type { Database } from '../../database/database.js';

describe('SentEmailsRepository', () => {
  let repository: SentEmailsRepository;
  let database: Database;
  let claimReturning: ReturnType<typeof vi.fn>;
  let lookupWhere: ReturnType<typeof vi.fn>;
  let updateWhere: ReturnType<typeof vi.fn>;
  let deleteWhere: ReturnType<typeof vi.fn>;

  const mockDb = {
    select: vi.fn(),
    from: vi.fn(),
    insert: vi.fn(),
    values: vi.fn(),
    onConflictDoUpdate: vi.fn(),
    returning: vi.fn(),
    where: vi.fn(),
    update: vi.fn(),
    set: vi.fn(),
    delete: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    claimReturning = vi.fn().mockResolvedValue([{ key: 'email-key' }]);
    lookupWhere = vi.fn().mockResolvedValue([]);
    updateWhere = vi.fn().mockResolvedValue(undefined);
    deleteWhere = vi.fn().mockResolvedValue(undefined);

    mockDb.select.mockReturnValue({
      from: vi.fn().mockReturnValue({ where: lookupWhere }),
    });
    mockDb.insert.mockReturnValue({
      values: vi.fn().mockReturnValue({
        onConflictDoUpdate: vi.fn().mockReturnValue({ returning: claimReturning }),
      }),
    });
    mockDb.update.mockReturnValue({
      set: vi.fn().mockReturnValue({ where: updateWhere }),
    });
    mockDb.delete.mockReturnValue({ where: deleteWhere });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SentEmailsRepository,
        {
          provide: getDrizzleToken(),
          useValue: mockDb,
        },
      ],
    }).compile();

    repository = module.get(SentEmailsRepository);
    database = module.get(getDrizzleToken());
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
    expect(database).toBeDefined();
  });

  describe('sendOnce', () => {
    const request = {
      key: 'email-key',
      userId: 1,
    };

    it('should send and mark the email as sent when the claim succeeds', async () => {
      const send = vi.fn().mockResolvedValue(undefined);

      const result = await repository.sendOnce({ ...request, send });

      expect(result).toBe('sent');
      expect(send).toHaveBeenCalledOnce();
      expect(mockDb.insert).toHaveBeenCalledWith(sentEmails);
      expect(mockDb.update).toHaveBeenCalledWith(sentEmails);
      expect(updateWhere).toHaveBeenCalledWith(eq(sentEmails.key, request.key));
    });

    it('should return already sent when a prior send is complete', async () => {
      const sentAt = new Date();
      claimReturning.mockResolvedValueOnce([]);
      lookupWhere.mockResolvedValueOnce([{ sentAt }]);
      const send = vi.fn();

      const result = await repository.sendOnce({ ...request, send });

      expect(result).toBe('already sent');
      expect(send).not.toHaveBeenCalled();
      expect(mockDb.select).toHaveBeenCalledWith({ sentAt: sentEmails.sentAt });
      expect(lookupWhere).toHaveBeenCalledWith(eq(sentEmails.key, request.key));
      expect(mockDb.update).not.toHaveBeenCalled();
      expect(mockDb.delete).not.toHaveBeenCalled();
    });

    it('should throw when another worker currently owns the claim', async () => {
      claimReturning.mockResolvedValueOnce([]);
      lookupWhere.mockResolvedValueOnce([{ sentAt: null }]);
      const send = vi.fn();

      await expect(repository.sendOnce({ ...request, send })).rejects.toThrow(
        'Email email-key is being sent by another worker',
      );

      expect(send).not.toHaveBeenCalled();
      expect(mockDb.update).not.toHaveBeenCalled();
      expect(mockDb.delete).not.toHaveBeenCalled();
    });

    it('should delete the claim and rethrow when sending fails', async () => {
      const error = new Error('Mail transport failed');
      const send = vi.fn().mockRejectedValue(error);

      await expect(repository.sendOnce({ ...request, send })).rejects.toBe(error);

      expect(send).toHaveBeenCalledOnce();
      expect(mockDb.delete).toHaveBeenCalledWith(sentEmails);
      expect(deleteWhere).toHaveBeenCalledWith(
        and(eq(sentEmails.key, request.key), isNull(sentEmails.sentAt)),
      );
      expect(mockDb.update).not.toHaveBeenCalled();
    });
  });
});
