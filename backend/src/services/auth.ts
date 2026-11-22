import bcrypt from 'bcryptjs';
import { User } from '../models/user.js';

const dummyHash = bcrypt.hash('Unused timing comparison value', 12);
export const publicUser = (user: { _id: { toString(): string }; name: string; email: string; role: string }) => ({
  id: user._id.toString(), name: user.name, email: user.email, role: user.role,
});

export async function verifyCredentials(email: string, password: string) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const matches = await bcrypt.compare(password, user?.passwordHash ?? await dummyHash);
  // Only active administrators may sign in; customers check out as guests.
  return user && user.isActive && user.role === 'admin' && matches ? user : null;
}
