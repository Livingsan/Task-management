import 'dotenv/config';
import { Request, Response, NextFunction } from 'express';
import jwt, { type SignOptions } from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import {
  findUserByEmail,
  findUserById,
  createUser,
  getStoredPasswordHash,
  getAllUsers,
  updateUserProfile,
  updateUserPassword,
  deleteUser,
  updateUserRole,
  toggleUserActiveStatus,
} from './db';
import { User } from '../types';

const JWT_SECRET = process.env.JWT_SECRET as string;
function getJwtExpiration(): SignOptions['expiresIn'] {
  const configured = process.env.JWT_EXPIRES_IN;
  if (!configured) return '24h';

  if (/^\d+$/.test(configured)) {
    const seconds = Number(configured);
    if (Number.isSafeInteger(seconds) && seconds > 0) return seconds;
  }

  const match = configured.match(/^(\d+)\s*(s|sec|seconds?|m|min|minutes?|h|hours?|d|days?)$/i);
  if (match && Number(match[1]) > 0) {
    const unit = match[2].toLowerCase()[0];
    return `${match[1]}${unit}` as NonNullable<SignOptions['expiresIn']>;
  }

  throw new Error('JWT_EXPIRES_IN must be a positive number of seconds or a duration such as 24h or 7d.');
}

const JWT_EXPIRES_IN = getJwtExpiration();
if (!JWT_SECRET) {
  console.error('FATAL ERROR: JWT_SECRET environment variable is not set.');
  process.exit(1);
}

export interface AuthenticatedRequest extends Request {
  user?: User;
}

export function generateToken(user: User): string {
  return jwt.sign(
    {
      sub: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

export async function authenticateJwt(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      timestamp: new Date().toISOString(),
      status: 401,
      error: 'Unauthorized',
      message: 'JWT token is missing or malformed',
      path: req.originalUrl,
    });
  }

  const token = authHeader.substring(7);

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { sub: string };
    const user = await findUserById(decoded.sub);

    if (!user) {
      return res.status(401).json({
        timestamp: new Date().toISOString(),
        status: 401,
        error: 'Unauthorized',
        message: 'User belonging to this token no longer exists',
        path: req.originalUrl,
      });
    }

    if (user.active === false) {
      return res.status(403).json({
        timestamp: new Date().toISOString(),
        status: 403,
        error: 'Forbidden',
        message: 'Your user account has been deactivated by an administrator.',
        path: req.originalUrl,
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    return res.status(401).json({
      timestamp: new Date().toISOString(),
      status: 401,
      error: 'Unauthorized',
      message: 'Invalid or expired JWT token',
      path: req.originalUrl,
    });
  }
}

export async function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'ROLE_ADMIN') {
    return res.status(403).json({
      timestamp: new Date().toISOString(),
      status: 403,
      error: 'Forbidden',
      message: 'Access restricted to administrators only.',
    });
  }
  return next();
}

export async function handleRegister(req: Request, res: Response) {
  try {
    const { username, email, password, fullName, phone } = req.body;

    if (!email || !password || !username) {
      return res.status(400).json({
        timestamp: new Date().toISOString(),
        status: 400,
        error: 'Bad Request',
        message: 'Username, email, and password are required fields.',
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        timestamp: new Date().toISOString(),
        status: 400,
        error: 'Bad Request',
        message: 'Invalid email address format.',
      });
    }

    // Validate password length
    if (typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({
        timestamp: new Date().toISOString(),
        status: 400,
        error: 'Bad Request',
        message: 'Password must be at least 8 characters long.',
      });
    }

    const existingUser = await findUserByEmail(email);
    if (existingUser) {
      return res.status(409).json({
        timestamp: new Date().toISOString(),
        status: 409,
        error: 'Conflict',
        message: 'A user with this email address already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const newUser: User = {
      id: `usr-${Date.now().toString().slice(-6)}`,
      username: username.toLowerCase().replace(/\s+/g, '_'),
      email,
      fullName: fullName || username,
      role: 'ROLE_USER', // Public registration always creates ROLE_USER; admins use the admin panel
      avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`,
      phone: phone || '',
      active: true,
      createdAt: new Date().toISOString(),
    };

    const createdUser = await createUser(newUser, passwordHash);
    const token = generateToken(createdUser);

    return res.status(201).json({
      token,
      user: createdUser,
      message: 'User registered successfully.',
    });
  } catch (err: unknown) {
    return res.status(500).json({
      timestamp: new Date().toISOString(),
      status: 500,
      error: 'Internal Server Error',
      message: err instanceof Error ? err.message : 'Unknown error',
    });
  }
}

export async function handleLogin(req: Request, res: Response) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        timestamp: new Date().toISOString(),
        status: 400,
        error: 'Bad Request',
        message: 'Email and password are required fields.',
      });
    }

    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(401).json({
        timestamp: new Date().toISOString(),
        status: 401,
        error: 'Unauthorized',
        message: 'Invalid credentials. User not found.',
      });
    }

    if (user.active === false) {
      return res.status(403).json({
        timestamp: new Date().toISOString(),
        status: 403,
        error: 'Forbidden',
        message: 'Account is deactivated. Contact an administrator.',
      });
    }

    const storedHash = await getStoredPasswordHash(email);
    if (!storedHash) {
      return res.status(401).json({
        timestamp: new Date().toISOString(),
        status: 401,
        error: 'Unauthorized',
        message: 'Invalid credentials.',
      });
    }

    const isMatch = await bcrypt.compare(password, storedHash);
    if (!isMatch) {
      return res.status(401).json({
        timestamp: new Date().toISOString(),
        status: 401,
        error: 'Unauthorized',
        message: 'Invalid credentials. Incorrect password.',
      });
    }

    const token = generateToken(user);

    return res.json({
      token,
      user,
      message: 'Authentication successful.',
    });
  } catch (err: unknown) {
    return res.status(500).json({
      timestamp: new Date().toISOString(),
      status: 500,
      error: 'Internal Server Error',
      message: err instanceof Error ? err.message : 'Unknown error',
    });
  }
}

export function handleGetMe(req: AuthenticatedRequest, res: Response) {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  return res.json({ user: req.user });
}

export async function handleUpdateProfile(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  const { fullName, phone, avatarUrl } = req.body;
  const updated = await updateUserProfile(req.user.id, { fullName, phone, avatarUrl });
  if (!updated) return res.status(404).json({ error: 'User not found' });

  return res.json({ user: updated, message: 'Profile updated successfully' });
}

export async function handleChangePassword(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Both current and new password are required' });
  }

  if (typeof newPassword !== 'string' || newPassword.length < 8) {
    return res.status(400).json({ error: 'New password must be at least 8 characters long' });
  }

  const storedHash = await getStoredPasswordHash(req.user.email);
  if (!storedHash) return res.status(401).json({ error: 'User hash not found' });

  const isMatch = await bcrypt.compare(currentPassword, storedHash);
  if (!isMatch) {
    return res.status(400).json({ error: 'Incorrect current password' });
  }

  const newHash = await bcrypt.hash(newPassword, 10);
  await updateUserPassword(req.user.id, newHash);

  return res.json({ message: 'Password changed successfully' });
}

export async function handleGetAllUsers(_req: Request, res: Response) {
  const users = await getAllUsers();
  return res.json(users);
}

export async function handleGetUserDirectory(_req: AuthenticatedRequest, res: Response) {
  const users = await getAllUsers();
  const directory = users
    .filter((user) => user.active !== false)
    .map(({ id, username, fullName, avatarUrl }) => ({ id, username, fullName, avatarUrl }));
  return res.json(directory);
}

export async function handleDeleteUser(req: AuthenticatedRequest, res: Response) {
  const id = req.params.id;
  const success = await deleteUser(id);
  if (!success) return res.status(404).json({ error: 'User not found' });
  return res.json({ message: 'User deleted successfully' });
}

export async function handleToggleUserActive(req: AuthenticatedRequest, res: Response) {
  const id = req.params.id;
  const { active } = req.body;
  const updated = await toggleUserActiveStatus(id, Boolean(active));
  if (!updated) return res.status(404).json({ error: 'User not found' });
  return res.json(updated);
}

export async function handleUpdateUserRole(req: AuthenticatedRequest, res: Response) {
  const id = req.params.id;
  const { role } = req.body;
  if (!role || (role !== 'ROLE_USER' && role !== 'ROLE_ADMIN')) {
    return res.status(400).json({ error: 'Invalid role specified' });
  }
  const updated = await updateUserRole(id, role);
  return res.json(updated);
}
