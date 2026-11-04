export function getMongoUri(): string {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri || /YOUR_|<db_password>|<password>/.test(uri)) {
    throw new Error('Set MONGODB_URI in backend/.env and replace its placeholders.');
  }
  if (!uri.startsWith('mongodb+srv://') && !uri.startsWith('mongodb://')) {
    throw new Error('MONGODB_URI must start with mongodb+srv:// or mongodb://.');
  }
  return uri;
}

export function getPort(): number {
  const port = Number(process.env.PORT ?? 4000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a whole number between 1 and 65535.');
  }
  return port;
}
