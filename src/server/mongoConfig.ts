export interface MongoAuthOptions {
  user?: string;
  pass?: string;
  authSource?: string;
}

export function getMongoAuthOptions(
  username: string | undefined,
  password: string | undefined,
  authSource: string,
  requireAuthentication: boolean
): MongoAuthOptions {
  if (requireAuthentication && (!username || !password)) {
    throw new Error('MongoDB authentication is required in production.');
  }
  if (Boolean(username) !== Boolean(password)) {
    throw new Error('Both MONGO_USERNAME and MONGO_PASSWORD must be set when MongoDB authentication is enabled.');
  }

  return username && password ? { user: username, pass: password, authSource } : {};
}
