import { Test, TestingModule } from '@nestjs/testing';
import { getDrizzleToken } from '@nestjs/drizzle';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UsersRepository } from '../users.repository.js';
import type { User, SignUpDto } from '@repo/schemas';
import type { Database } from '../../database/database';

describe('UsersRepository', () => {
  let repository: UsersRepository;
  let database: Database;

  let mockDb: {
    select: ReturnType<typeof vi.fn>;
    insert: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    set: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    mockDb = {
      select: vi.fn().mockReturnThis(),
      insert: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      set: vi.fn().mockReturnThis(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersRepository,
        {
          provide: getDrizzleToken(),
          useValue: mockDb,
        },
      ],
    }).compile();

    repository = module.get<UsersRepository>(UsersRepository);
    database = module.get(getDrizzleToken());
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
    expect(database).toBeDefined();
  });

  describe('findByEmail', () => {
    it('should find a user by email', async () => {
      const user = { id: 1, email: 'test@example.com' } as User;

      const selectSpy = vi.spyOn(mockDb, 'select');

      selectSpy.mockReturnValueOnce({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValueOnce([user]),
      });

      const email = 'test@example.com';

      const result = await repository.findByEmail({ email });

      expect(result).toEqual(user);
      expect(selectSpy).toHaveBeenCalled();
    });

    it('should return null if no user is found', async () => {
      const selectSpy = vi.spyOn(mockDb, 'select');

      selectSpy.mockReturnValueOnce({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValueOnce([]),
      });

      const email = 'nonexistent@example.com';

      const result = await repository.findByEmail({ email });

      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    it('should create a new user', async () => {
      const newUser = { email: 'test@example.com', password: 'password123' } as SignUpDto;

      const insertSpy = vi.spyOn(mockDb, 'insert');

      insertSpy.mockReturnValueOnce({
        values: vi.fn().mockReturnThis(),
        onConflictDoNothing: vi.fn().mockReturnThis(),
        returning: vi.fn().mockResolvedValueOnce([newUser]),
      });

      const result = await repository.create({
        email: 'test@example.com',
        password: 'password123',
      });

      expect(result).toEqual(newUser);
      expect(insertSpy).toHaveBeenCalled();
    });

    it('should return null if the user could not be created', async () => {
      const insertSpy = vi.spyOn(mockDb, 'insert');

      insertSpy.mockReturnValueOnce({
        values: vi.fn().mockReturnThis(),
        onConflictDoNothing: vi.fn().mockReturnThis(),
        returning: vi.fn().mockResolvedValueOnce([]),
      });

      const newUser = { email: 'test@example.com', password: 'password123' } as SignUpDto;

      const result = await repository.create(newUser);
      expect(result).toBeNull();
      expect(insertSpy).toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should find a user by id', async () => {
      const user = { id: 1, email: 'test@example.com' } as User;

      const selectSpy = vi.spyOn(mockDb, 'select');

      selectSpy.mockReturnValueOnce({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValueOnce([user]),
      });

      const id = 1;

      const result = await repository.findById({ id });

      expect(result).toEqual(user);
      expect(selectSpy).toHaveBeenCalled();
    });

    it('should return null if no user is found', async () => {
      const selectSpy = vi.spyOn(mockDb, 'select');

      selectSpy.mockReturnValueOnce({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValueOnce([]),
      });

      const id = 999;

      const result = await repository.findById({ id });

      expect(result).toBeNull();
    });
  });

  describe('findCredentials', () => {
    it('should find credentials by email', async () => {
      const credentials = { id: 1, password: 'hashedPassword' };

      const selectSpy = vi.spyOn(mockDb, 'select');

      selectSpy.mockReturnValueOnce({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValueOnce([credentials]),
      });

      const email = 'test@example.com';

      const result = await repository.findCredentials({ email });

      expect(result).toEqual(credentials);
      expect(selectSpy).toHaveBeenCalled();
    });

    it('should return null if no credentials are found', async () => {
      const selectSpy = vi.spyOn(mockDb, 'select');

      selectSpy.mockReturnValueOnce({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValueOnce([]),
      });

      const email = 'nonexistent@example.com';

      const result = await repository.findCredentials({ email });

      expect(result).toBeNull();
    });
  });

  describe('markEmailAsVerified', () => {
    it('should mark email as verified', async () => {
      const updateSpy = vi.spyOn(mockDb, 'update');

      updateSpy.mockReturnValueOnce({
        set: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        returning: vi.fn().mockResolvedValueOnce([{ id: 1 }]),
      });

      const result = await repository.markEmailAsVerified({ id: 1, email: 'test@example.com' });

      expect(result).toBe(true);
      expect(updateSpy).toHaveBeenCalled();
    });

    it('should return false if no rows are updated', async () => {
      const updateSpy = vi.spyOn(mockDb, 'update');

      updateSpy.mockReturnValueOnce({
        set: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        returning: vi.fn().mockResolvedValueOnce([]),
      });

      const result = await repository.markEmailAsVerified({
        id: 999,
        email: 'nonexistent@example.com',
      });

      expect(result).toBe(false);
      expect(updateSpy).toHaveBeenCalled();
    });
  });

  describe('updatePasswordHash', () => {
    it('should update the password hash if the user exists', async () => {
      vi.spyOn(repository, 'findById').mockResolvedValueOnce({ id: 1 } as User);

      const updateSpy = vi.spyOn(mockDb, 'update');

      updateSpy.mockReturnValueOnce({
        set: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
      });

      const id = 1;
      const passwordHash = 'newHashedPassword';

      await repository.updatePasswordHash({ id, passwordHash });

      expect(updateSpy).toHaveBeenCalled();
    });

    it('should not update the password hash if the user does not exist', async () => {
      vi.spyOn(repository, 'findById').mockResolvedValueOnce(null);

      const updateSpy = vi.spyOn(mockDb, 'update');

      updateSpy.mockReturnValueOnce({
        set: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
      });

      const id = 999;
      const passwordHash = 'newHashedPassword';

      await repository.updatePasswordHash({ id, passwordHash });

      expect(updateSpy).not.toHaveBeenCalled();
    });
  });

  describe('updatePasswordHashIfCurrent', () => {
    it('should update the password hash only when the current hash matches', async () => {
      const updateSpy = vi.spyOn(mockDb, 'update');
      const where = vi.fn().mockResolvedValue([]);
      const set = vi.fn().mockReturnValue({ where });

      updateSpy.mockReturnValueOnce({ set });

      await repository.updatePasswordHashIfCurrent({
        id: 1,
        currentPasswordHash: 'verifiedPasswordHash',
        passwordHash: 'rehash',
      });

      expect(updateSpy).toHaveBeenCalled();
      expect(set).toHaveBeenCalledWith({ password: 'rehash' });
      expect(where).toHaveBeenCalledOnce();
    });
  });
});
