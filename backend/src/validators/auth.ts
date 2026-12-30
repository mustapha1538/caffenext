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

// Changing one's own password from the admin Settings page.
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: passwordSchema,
}).strict();

// Store contact details editable from the admin Settings page.
// The number is kept as digits only (international form). Empty hides the WhatsApp button.
export const contactSchema = z.object({
  whatsappNumber: z.string().trim().transform(value => value.replace(/\D/g, '')).pipe(z.string().max(20)),
  whatsappMessage: z.string().trim().max(300),
}).strict();

export type RegistrationInput = z.infer<typeof registrationSchema>;
