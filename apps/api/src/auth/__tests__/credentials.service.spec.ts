import { Test, TestingModule } from '@nestjs/testing';
import { PasswordHasher } from '@nestjs/authentication';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Outbox } from '@nestjs/outbox';
import type { NodePgTransaction } from 'drizzle-orm/node-postgres';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { SignUpDto, SignInDto, User } from '@repo/schemas';
import { CredentialsService } from '../credentials.service.js';
import { UsersRepository } from '../../users/users.repository.js';
import type { Database } from '../../database/database.js';
import { USER_SIGNED_UP_TOPIC } from '../../constants/outbox.js';

describe('CredentialsService', () => {
  let service: CredentialsService;
  let usersRepository: UsersRepository;
  let passwordHasher: PasswordHasher;
  let database: Database;
  let outbox: Outbox<NodePgTransaction<{}>>;

  let mockDb: {
    transaction: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    mockDb = {
      transaction: vi
        .fn()
        .mockImplementation(async (callback: (tx: typeof mockDb) => Promise<unknown>) => {
          return callback(mockDb);
        }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CredentialsService,
        {
          provide: UsersRepository,
          useValue: {
            findByEmail: vi.fn(),
            findCredentials: vi.fn(),
            create: vi.fn(),
            updatePasswordHash: vi.fn(),
            updatePasswordHashIfCurrent: vi.fn(),
          },
        },
        {
          provide: PasswordHasher,
          useValue: {
            hash: vi.fn(),
            verify: vi.fn(),
            needsRehash: vi.fn(),
          },
        },
        {
          provide: getDrizzleToken(),
          useValue: mockDb,
        },
        {
          provide: Outbox,
          useValue: {
            add: vi.fn(),
            notify: vi.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<CredentialsService>(CredentialsService);
    usersRepository = module.get<UsersRepository>(UsersRepository);
    passwordHasher = module.get<PasswordHasher>(PasswordHasher);
    database = module.get<Database>(getDrizzleToken());
    outbox = module.get<Outbox<NodePgTransaction<{}>>>(Outbox);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
    expect(usersRepository).toBeDefined();
    expect(passwordHasher).toBeDefined();
    expect(database).toBeDefined();
    expect(outbox).toBeDefined();
  });

  describe('register', () => {
    it('should register a new user correctly', async () => {
      const createUserDto: SignUpDto = { email: 'test@example.com', password: 'password' };
      const hashedPassword = 'hashedPassword';
      const createdUser = {
        id: 1,
        email: createUserDto.email,
        emailVerified: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as User;

      vi.spyOn(passwordHasher, 'hash').mockResolvedValue(hashedPassword);
      vi.spyOn(usersRepository, 'create').mockResolvedValue(createdUser);

      const result = await service.register(createUserDto);

      expect(result).toEqual(createdUser);
      expect(passwordHasher.hash).toHaveBeenCalledWith(createUserDto.password);
      expect(usersRepository.create).toHaveBeenCalledWith(
        { email: createUserDto.email, password: hashedPassword },
        mockDb,
      );
      expect(mockDb.transaction).toHaveBeenCalledOnce();
      expect(outbox.add).toHaveBeenCalledWith(mockDb, {
        topic: USER_SIGNED_UP_TOPIC,
        payload: { userId: createdUser.id },
      });
      expect(outbox.notify).toHaveBeenCalledOnce();
    });

    it('should throw an error if the email is already registered', async () => {
      const createUserDto: SignUpDto = { email: 'test@example.com', password: 'password' };
      vi.spyOn(passwordHasher, 'hash').mockResolvedValue('hashedPassword');
      vi.spyOn(usersRepository, 'create').mockResolvedValue(null);

      await expect(service.register(createUserDto)).rejects.toThrow('Email already registered');

      expect(usersRepository.create).toHaveBeenCalledWith(
        { email: createUserDto.email, password: 'hashedPassword' },
        mockDb,
      );
      expect(outbox.add).not.toHaveBeenCalled();
      expect(outbox.notify).not.toHaveBeenCalled();
    });
  });

  describe('verify', () => {
    it('should verify a user with correct credentials', async () => {
      const verifyUserDto: SignInDto = { email: 'test@example.com', password: 'password' };
      const credentials = { id: 1, password: 'hashedPassword' };

      vi.spyOn(usersRepository, 'findCredentials').mockResolvedValue(credentials);
      vi.spyOn(passwordHasher, 'verify').mockResolvedValue(true);

      const result = await service.verify(verifyUserDto);

      expect(result).toEqual(credentials);
      expect(usersRepository.findCredentials).toHaveBeenCalledWith({ email: verifyUserDto.email });
      expect(passwordHasher.verify).toHaveBeenCalledWith(
        verifyUserDto.password,
        credentials.password,
      );
    });

    it('should return null if the credentials are incorrect', async () => {
      const verifyUserDto: SignInDto = { email: 'test@example.com', password: 'wrongpassword' };

      vi.spyOn(usersRepository, 'findCredentials').mockResolvedValue({
        id: 1,
        password: 'hashedPassword',
      });

      vi.spyOn(passwordHasher, 'verify').mockResolvedValue(false);

      const result = await service.verify(verifyUserDto);

      expect(result).toBeNull();
      expect(usersRepository.findCredentials).toHaveBeenCalledWith({ email: verifyUserDto.email });
      expect(passwordHasher.verify).toHaveBeenCalledWith(verifyUserDto.password, 'hashedPassword');
    });

    it('should return null if the user does not exist', async () => {
      const verifyUserDto: SignInDto = { email: 'nonexistent@example.com', password: 'password' };

      vi.spyOn(usersRepository, 'findCredentials').mockResolvedValue(null);

      const result = await service.verify(verifyUserDto);

      expect(result).toBeNull();
      expect(usersRepository.findCredentials).toHaveBeenCalledWith({ email: verifyUserDto.email });
      expect(passwordHasher.verify).not.toHaveBeenCalled();
    });

    it('should rehash the password if needed', async () => {
      const verifyUserDto: SignInDto = { email: 'test@example.com', password: 'password' };
      const credentials = { id: 1, password: 'hashedPassword' };

      vi.spyOn(usersRepository, 'findCredentials').mockResolvedValue(credentials);
      vi.spyOn(passwordHasher, 'verify').mockResolvedValue(true);
      vi.spyOn(passwordHasher, 'needsRehash').mockReturnValue(true);
      vi.spyOn(passwordHasher, 'hash').mockResolvedValue('rehashedPassword');
      vi.spyOn(usersRepository, 'updatePasswordHash').mockResolvedValue(undefined);

      const result = await service.verify(verifyUserDto);

      expect(result).toEqual(credentials);
      expect(passwordHasher.needsRehash).toHaveBeenCalledWith(credentials.password);
      expect(passwordHasher.hash).toHaveBeenCalledWith(verifyUserDto.password);
      expect(usersRepository.updatePasswordHashIfCurrent).toHaveBeenCalledWith({
        id: credentials.id,
        currentPasswordHash: credentials.password,
        passwordHash: 'rehashedPassword',
      });
    });
  });
});
