import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { User } from '../models/user.js';
import { AdminSetupError } from '../validators/admin.js';
import { emailSchema, passwordSchema } from '../validators/auth.js';
import { describeDatabaseError } from '../utils/database-error.js';

// Updates an existing admin's email and/or password. Leave a field blank to
// keep its current value. The password is hashed with bcrypt and is never
// printed or written to a file.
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
  const currentEmail = await prompt.question('Current admin email (to locate the account): ');
  const currentEmailParsed = emailSchema.safeParse(currentEmail);
  if (!currentEmailParsed.success) throw new AdminSetupError('Enter a valid current email address.');

  const newEmailRaw = await prompt.question('New email (leave blank to keep current): ');
  const newPassword = await hiddenQuestion('New password (12+ characters; leave blank to keep current): ');
  const confirm = newPassword ? await hiddenQuestion('Confirm new password (hidden): ') : '';

  let newEmail: string | undefined;
  if (newEmailRaw.trim()) {
    const parsed = emailSchema.safeParse(newEmailRaw);
    if (!parsed.success) throw new AdminSetupError('Enter a valid new email address.');
    newEmail = parsed.data;
  }

  let passwordHash: string | undefined;
  if (newPassword) {
    if (newPassword !== confirm) throw new AdminSetupError('The two passwords did not match. Enter the same password twice.');
    const parsed = passwordSchema.safeParse(newPassword);
    if (!parsed.success) throw new AdminSetupError('Use a password of at least 12 characters and at most 72 UTF-8 bytes, without null characters.');
  }

  if (!newEmail && !newPassword) throw new AdminSetupError('Nothing to change: both new email and new password were blank.');

  phase = 'database';
  await connectDatabase();
  const admin = await User.findOne({ email: currentEmailParsed.data, role: 'admin' });
  if (!admin) throw new AdminSetupError('No admin account was found with that email. No account was changed.');

  if (newEmail && newEmail !== admin.email) {
    if (await User.exists({ email: newEmail })) {
      throw new AdminSetupError('Another account already uses that new email. No account was changed.');
    }
    admin.email = newEmail;
  }
  if (newPassword) {
    passwordHash = await bcrypt.hash(newPassword, 12);
    admin.passwordHash = passwordHash;
  }

  phase = 'saving';
  await admin.save();
  const changed = [newEmail && newEmail !== currentEmailParsed.data ? 'email' : null, newPassword ? 'password' : null]
    .filter(Boolean).join(' and ');
  console.log(`Administrator ${changed} updated. No password was printed or stored in a file.`);
} catch (error: unknown) {
  const message = error instanceof AdminSetupError ? error.message
    : (error as { code?: number } | null)?.code === 11000 ? 'Another account already uses that new email. No account was changed.'
    : phase === 'database' ? describeDatabaseError(error)
    : phase === 'saving' ? 'Could not save the changes. Check database write permissions and retry.'
    : 'Could not read account details. Run the command again in your interactive terminal.';
  console.error(`Administrator update failed: ${message}`);
  process.exitCode = 1;
} finally {
  prompt.close();
  await disconnectDatabase();
}
