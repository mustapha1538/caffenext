import { registrationSchema } from './auth.js';

export class AdminSetupError extends Error {}

export function validateAdminInput(name: string, email: string, password: string, confirmation: string) {
  if (password !== confirmation) throw new AdminSetupError('The two passwords did not match. Enter the same password twice.');
  const result = registrationSchema.safeParse({ name, email, password });
  if (!result.success) {
    const fields = new Set(result.error.issues.map(issue => issue.path[0]));
    const messages: string[] = [];
    if (fields.has('name')) messages.push('Enter a name between 1 and 100 characters.');
    if (fields.has('email')) messages.push('Enter a valid email address.');
    if (fields.has('password')) messages.push('Use a password of at least 12 characters and at most 72 UTF-8 bytes, without null characters.');
    throw new AdminSetupError(messages.join(' ') || 'Check the account details and try again.');
  }
  return result.data;
}
