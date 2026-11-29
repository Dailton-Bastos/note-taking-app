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
    it('should call passwordResetService.request with the email', () => {
      const email = 'test@example.com';

      controller.forgot({ email });

      expect(passwordResetService.request).toHaveBeenCalledTimes(1);
      expect(passwordResetService.request).toHaveBeenCalledWith(email);
    });

    it('should propagate errors from passwordResetService.request', () => {
      const error = new Error('Failed to request password reset');
      vi.spyOn(passwordResetService, 'request').mockImplementation(() => {
        throw error;
      });

      expect(() => controller.forgot({ email: 'test@example.com' })).toThrow(error);
    });
  });
});
