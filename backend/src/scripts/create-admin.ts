import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { User } from '../models/user.js';
import { registrationSchema } from '../validators/auth.js';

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

try {
  const name = await prompt.question('Administrator name: ');
  const email = await prompt.question('Administrator email: ');
  const password = await hiddenQuestion('Password (12+ characters, at most 72 UTF-8 bytes; hidden): ');
  const confirm = await hiddenQuestion('Confirm password (hidden): ');
  if (password !== confirm) throw new Error('Passwords do not match.');
  const input = registrationSchema.safeParse({ name, email, password });
  if (!input.success) throw new Error('Check your name, email, and password requirements.');
  await connectDatabase();
  await User.createIndexes();
  if (await User.exists({ email: input.data.email })) throw new Error('That email already exists. No account was changed.');
  const passwordHash = await bcrypt.hash(input.data.password, 12);
  await User.create({ name: input.data.name, email: input.data.email, passwordHash, role: 'admin' });
  console.log('Administrator account created. No password was printed or stored in a file.');
} catch {
  console.error('Administrator creation failed. Check input, whether the email already exists, and database connectivity. No existing account was changed.');
  process.exitCode = 1;
} finally {
  prompt.close();
  await disconnectDatabase();
}
