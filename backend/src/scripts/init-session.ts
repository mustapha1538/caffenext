import { existsSync, readFileSync, appendFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

if (!existsSync('.env')) {
  console.error('Create backend/.env from .env.example first, without overwriting any existing credentials.');
  process.exitCode = 1;
} else {
  const contents = readFileSync('.env', 'utf8');
  const existing = contents.match(/^SESSION_SECRET=(.*)$/m)?.[1]?.trim();
  if (existing && !existing.startsWith('YOUR_') && existing.length >= 64) {
    console.log('Existing session secret retained.');
  } else if (existing !== undefined) {
    // Replace the placeholder only; preserve the rest of the private file.
    const { writeFileSync } = await import('node:fs');
    writeFileSync('.env', contents.replace(/^SESSION_SECRET=.*$/m, `SESSION_SECRET=${randomBytes(48).toString('hex')}`));
    console.log('Private session secret generated. Its value was not displayed.');
  } else {
    appendFileSync('.env', `\nSESSION_SECRET=${randomBytes(48).toString('hex')}\n`);
    console.log('Private session secret generated. Its value was not displayed.');
  }
}
