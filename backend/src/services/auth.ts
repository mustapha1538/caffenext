import bcrypt from 'bcryptjs';
import { User } from '../models/user.js';
import type { RegistrationInput } from '../validators/auth.js';

const dummyHash = bcrypt.hash('Unused timing comparison value', 12);
export const publicUser = (user: { _id: { toString(): string }; name: string; email: string; role: string }) => ({
  id: user._id.toString(), name: user.name, email: user.email, role: user.role,
});

export async function createCustomer(input: RegistrationInput) {
  const passwordHash = await bcrypt.hash(input.password, 12);
  // Explicit fields and role prevent caller-controlled privilege escalation.
  return User.create({ name: input.name, email: input.email, passwordHash, role: 'customer' });
}

export async function verifyCredentials(email: string, password: string) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const matches = await bcrypt.compare(password, user?.passwordHash ?? await dummyHash);
  return user && user.isActive && matches ? user : null;
}
