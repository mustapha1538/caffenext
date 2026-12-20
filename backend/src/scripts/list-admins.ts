import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { User } from '../models/user.js';
import { describeDatabaseError } from '../utils/database-error.js';

// Lists admin accounts (name, email, active flag, created date). Password
// hashes are never selected or printed.
try {
  await connectDatabase();
  const admins = await User.find({ role: 'admin' }).sort({ createdAt: 1 }).lean();
  if (admins.length === 0) {
    console.log('No administrator accounts exist. Create one with: npm run admin:create');
  } else {
    console.log(`${admins.length} administrator account(s):`);
    for (const admin of admins) {
      const active = admin.isActive === false ? ' (inactive)' : '';
      const created = admin.createdAt ? new Date(admin.createdAt).toISOString().slice(0, 10) : 'unknown';
      console.log(`  - ${admin.email}  ·  ${admin.name}  ·  created ${created}${active}`);
    }
  }
} catch (error: unknown) {
  console.error(`Could not list administrators: ${describeDatabaseError(error)}`);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
