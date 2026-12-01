import { z } from 'zod';

export const signUpSchema = z.object({
  email: z.email(),
  password: z.string().min(8).max(128),
});

export const signInSchema = z.object({
  email: z.email(),
  password: z.string().min(1, 'Please enter your password'),
});

export const emailVerificationSchema = z.object({
  token: z.string().min(1, 'Please provide a verification token'),
});

export const emailSchema = z.object({
  email: z.email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Please provide a reset token'),
  password: z.string().min(8).max(128),
});
