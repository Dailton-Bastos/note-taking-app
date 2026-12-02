import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PasswordResetService } from '@nestjs/authentication';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PasswordResetController } from '../password-reset.controller.js';

describe('PasswordResetController', () => {
  let controller: PasswordResetController;
  let passwordResetService: PasswordResetService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PasswordResetController],
      providers: [
        {
          provide: PasswordResetService,
          useValue: {
            request: vi.fn(),
            reset: vi.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<PasswordResetController>(PasswordResetController);
    passwordResetService = module.get<PasswordResetService>(PasswordResetService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
    expect(passwordResetService).toBeDefined();
  });

  describe('forgot', () => {
    it('should call passwordResetService.request with the email', async () => {
      const email = 'test@example.com';

      await controller.forgot({ email });

      expect(passwordResetService.request).toHaveBeenCalledTimes(1);
      expect(passwordResetService.request).toHaveBeenCalledWith(email);
    });

    it('should propagate errors from passwordResetService.request', async () => {
      const error = new Error('Failed to request password reset');
      vi.spyOn(passwordResetService, 'request').mockImplementation(() => {
        throw error;
      });

      await expect(controller.forgot({ email: 'test@example.com' })).rejects.toThrow(error);
    });
  });

  describe('reset', () => {
    it('should call passwordResetService.reset with the token and new password', async () => {
      const token = 'resetToken';
      const password = 'password';
      vi.spyOn(passwordResetService, 'reset').mockResolvedValue({ userId: 'test-user-id' });

      await controller.reset({ token, password });

      expect(passwordResetService.reset).toHaveBeenCalledTimes(1);
      expect(passwordResetService.reset).toHaveBeenCalledWith(token, password, {
        signIn: expect.any(Boolean),
      });
    });

    it('should propagate errors from passwordResetService.reset', async () => {
      vi.spyOn(passwordResetService, 'reset').mockResolvedValue(null);

      await expect(
        controller.reset({ token: 'resetToken', password: 'newPassword' }),
      ).rejects.toThrow(new BadRequestException('Invalid or expired link'));
    });
  });
});
