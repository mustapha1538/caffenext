import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { User } from '../models/user.js';
import { AdminSetupError, validateAdminInput } from '../validators/admin.js';
import { describeDatabaseError } from '../utils/database-error.js';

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
  const name = await prompt.question('Administrator name: ');
  const email = await prompt.question('Administrator email: ');
  const password = await hiddenQuestion('Password (12+ characters, at most 72 UTF-8 bytes; hidden): ');
  const confirm = await hiddenQuestion('Confirm password (hidden): ');
  const input = validateAdminInput(name, email, password, confirm);
  phase = 'database';
  await connectDatabase();
  await User.createIndexes();
  if (await User.exists({ email: input.email })) throw new AdminSetupError('That email already has an account. No account was changed.');
  phase = 'saving';
  const passwordHash = await bcrypt.hash(input.password, 12);
  await User.create({ name: input.name, email: input.email, passwordHash, role: 'admin' });
  console.log('Administrator account created. No password was printed or stored in a file.');
} catch (error: unknown) {
  const message = error instanceof AdminSetupError ? error.message
    : (error as { code?: number } | null)?.code === 11000 ? 'That email already has an account. No account was changed.'
    : phase === 'database' ? describeDatabaseError(error)
    : phase === 'saving' ? 'Could not save the administrator. Check database write permissions and retry.'
    : 'Could not read account details. Run the command again in your interactive terminal.';
  console.error(`Administrator creation failed: ${message}`);
  process.exitCode = 1;
} finally {
  prompt.close();
  await disconnectDatabase();
}
