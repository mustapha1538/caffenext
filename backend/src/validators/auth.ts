import { z } from 'zod';

export const emailSchema = z.string().trim().toLowerCase().max(254).email();
export const passwordSchema = z.string().min(12).refine(
  value => Buffer.byteLength(value, 'utf8') <= 72 && !value.includes('\0'),
  'Use a password between 12 characters and 72 UTF-8 bytes, without null characters.',
);
export const registrationSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: emailSchema,
  password: passwordSchema,
}).strict();
export const loginSchema = z.object({ email: emailSchema, password: passwordSchema }).strict();

export type RegistrationInput = z.infer<typeof registrationSchema>;
