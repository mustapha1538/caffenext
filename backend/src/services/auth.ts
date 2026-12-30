import bcrypt from 'bcryptjs';
import { User } from '../models/user.js';
import { HttpError } from '../utils/http-error.js';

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

// Change the signed-in administrator's own password. Verifies the current one first.
export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw new HttpError(401, 'Session expirée. Reconnectez-vous.');
  const matches = await bcrypt.compare(currentPassword, user.passwordHash ?? await dummyHash);
  if (!matches) throw new HttpError(400, 'Mot de passe actuel incorrect.');
  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();
}
