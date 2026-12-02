import { z } from 'zod';
import { signUpSchema, signInSchema, emailSchema, resetPasswordSchema } from './index.js';

export type SignUpDto = z.infer<typeof signUpSchema>;
export type SignInDto = z.infer<typeof signInSchema>;
export type EmailDto = z.infer<typeof emailSchema>;
export type ResetPasswordDto = z.infer<typeof resetPasswordSchema>;
