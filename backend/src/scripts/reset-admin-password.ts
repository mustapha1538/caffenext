import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { User } from '../models/user.js';
import { AdminSetupError, validateAdminInput } from '../validators/admin.js';
import { describeDatabaseError } from '../utils/database-error.js';

// Resets the password of an existing admin account. The new password is hashed
// with bcrypt and written to the database; it is never printed or stored in a file.
if (!process.stdin.isTTY || !process.stdout.isTTY) {
  console.error('Run this command in your own interactive terminal. Password input will be hidden.');
  process.exit(1);
}

let muted = false;
const output = new Writable({ write(chunk, _encoding, callback) {
  if (!muted) process.stdout.write(chunk);
  callback();
} });
const prompt = createInterface({ input: process.stdin, output, terminal: true, historySize: 0 });
async function hiddenQuestion(label: string) {
  process.stdout.write(label);
  muted = true;
  try { return await prompt.question(''); }
  finally { muted = false; process.stdout.write('\n'); }
}

let phase: 'input' | 'database' | 'saving' = 'input';
try {
  const email = await prompt.question('Administrator email: ');
  const password = await hiddenQuestion('New password (12+ characters, at most 72 UTF-8 bytes; hidden): ');
  const confirm = await hiddenQuestion('Confirm new password (hidden): ');
  // Reuse the same validation as account creation. A throwaway name keeps the
  // email/password checks identical without touching the stored name.
  const input = validateAdminInput('placeholder', email, password, confirm);
  phase = 'database';
  await connectDatabase();
  const admin = await User.findOne({ email: input.email, role: 'admin' });
  if (!admin) throw new AdminSetupError('No admin account was found with that email. No account was changed.');
  phase = 'saving';
  admin.passwordHash = await bcrypt.hash(input.password, 12);
  await admin.save();
  console.log('Administrator password reset. No password was printed or stored in a file.');
} catch (error: unknown) {
  const message = error instanceof AdminSetupError ? error.message
    : phase === 'database' ? describeDatabaseError(error)
    : phase === 'saving' ? 'Could not save the new password. Check database write permissions and retry.'
    : 'Could not read account details. Run the command again in your interactive terminal.';
  console.error(`Password reset failed: ${message}`);
  process.exitCode = 1;
} finally {
  prompt.close();
  await disconnectDatabase();
}
