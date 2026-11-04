// Never print driver error messages: they may contain connection credentials.
export function describeDatabaseError(error: unknown): string {
  const details = error as { name?: string; code?: number | string; message?: string } | null;
  if (details?.code === 18 || (details?.code === 8000 && /bad auth|authentication failed/i.test(details.message ?? ''))) {
    return 'Authentication failed. Check the database username and URL-encoded password in backend/.env.';
  }
  if (details?.name === 'MongoParseError') {
    return 'Invalid connection string. Check its format and password encoding in backend/.env.';
  }
  if (details?.name === 'MongooseServerSelectionError') {
    return 'Cannot reach Atlas. Check Network Access allows your current IP, that the cluster is active, and your network permits MongoDB connections.';
  }
  if (details?.code === 'ENOTFOUND' || details?.code === 'ECONNREFUSED' || details?.code === 'ETIMEOUT') {
    return 'Database DNS or network connection failed. Check your cluster hostname and network settings.';
  }
  return 'Database connection failed. Check backend/.env placeholders, credentials, Atlas network access, and DNS. Credentials have been omitted.';
}
