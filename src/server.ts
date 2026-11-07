import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

import { connectToDatabase, initializeDatabase } from './server/db';
import {
  handleRegister,
  handleLogin,
  handleGetMe,
  handleGetAllUsers,
  handleGetUserDirectory,
  handleUpdateProfile,
  handleChangePassword,
  handleDeleteUser,
  handleToggleUserActive,
  handleUpdateUserRole,
  authenticateJwt,
  requireAdmin,
} from './server/auth';
import {
  getAllTasksHandler,
  getTaskByIdHandler,
  createTaskHandler,
  updateTaskHandler,
  deleteTaskHandler,
  archiveTaskHandler,
  restoreTaskHandler,
  patchTaskStatusHandler,
  patchSubtasksHandler,
  addTaskCommentHandler,
  addTaskAttachmentHandler,
  bulkDeleteHandler,
  bulkUpdateStatusHandler,
  bulkUpdatePriorityHandler,
  getAllProjectsHandler,
  createProjectHandler,
  updateProjectHandler,
  deleteProjectHandler,
  getNotificationsHandler,
  markNotificationReadHandler,
  deleteNotificationHandler,
  clearAllNotificationsHandler,
  getAnalyticsDashboardHandler,
  logTaskTimeHandler,
  getProjectByIdHandler,
  createProjectInvitationHandler,
  getProjectInvitationsHandler,
  cancelProjectInvitationHandler,
  getMyInvitationsHandler,
  respondToInvitationHandler,
} from './server/taskController';
import { aiBreakdownHandler, aiPriorityHandler } from './server/aiController';

dotenv.config();

const app = express();
app.use(express.json({ limit: '100kb' }));
app.use((req, res, next) => {
  if (!['POST', 'PUT', 'PATCH'].includes(req.method)) return next();
  if (!req.is('application/json') || !req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({ error: 'A JSON object body is required' });
  }
  return next();
});

// CORS: allow configured origins (defaults to localhost in dev, override via ALLOWED_ORIGINS in production)
const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://localhost:3000,http://localhost:4173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  return next();
});

const port = Number(process.env.PORT || 3000);

app.get('/api/v1/health', (_req, res) => {
  res.json({ status: 'ok', service: 'liv-taskflow' });
});

/* Auth Routes */
app.post('/api/v1/auth/register', handleRegister);
app.post('/api/v1/auth/login', handleLogin);
app.get('/api/v1/auth/me', authenticateJwt, handleGetMe);
app.put('/api/v1/auth/profile', authenticateJwt, handleUpdateProfile);
app.post('/api/v1/auth/change-password', authenticateJwt, handleChangePassword);

/* User & Admin Routes */
app.get('/api/v1/users', authenticateJwt, requireAdmin, handleGetAllUsers);
app.get('/api/v1/users/directory', authenticateJwt, handleGetUserDirectory);
app.delete('/api/v1/admin/users/:id', authenticateJwt, requireAdmin, handleDeleteUser);
app.put('/api/v1/admin/users/:id/role', authenticateJwt, requireAdmin, handleUpdateUserRole);
app.put('/api/v1/admin/users/:id/active', authenticateJwt, requireAdmin, handleToggleUserActive);

/* Task Routes */
app.get('/api/v1/tasks', authenticateJwt, getAllTasksHandler);
app.get('/api/v1/tasks/:id', authenticateJwt, getTaskByIdHandler);
app.post('/api/v1/tasks', authenticateJwt, createTaskHandler);
app.put('/api/v1/tasks/:id', authenticateJwt, updateTaskHandler);
app.delete('/api/v1/tasks/:id', authenticateJwt, deleteTaskHandler);
app.post('/api/v1/tasks/:id/archive', authenticateJwt, archiveTaskHandler);
app.post('/api/v1/tasks/:id/restore', authenticateJwt, restoreTaskHandler);
app.patch('/api/v1/tasks/:id/status', authenticateJwt, patchTaskStatusHandler);
app.patch('/api/v1/tasks/:id/subtasks', authenticateJwt, patchSubtasksHandler);
app.post('/api/v1/tasks/:id/comments', authenticateJwt, addTaskCommentHandler);
app.post('/api/v1/tasks/:id/attachments', authenticateJwt, addTaskAttachmentHandler);
app.post('/api/v1/tasks/:id/log-time', authenticateJwt, logTaskTimeHandler);

/* Bulk Task Operations */
app.post('/api/v1/tasks/bulk-delete', authenticateJwt, bulkDeleteHandler);
app.post('/api/v1/tasks/bulk-status', authenticateJwt, bulkUpdateStatusHandler);
app.post('/api/v1/tasks/bulk-priority', authenticateJwt, bulkUpdatePriorityHandler);

/* Project Routes */
app.get('/api/v1/projects', authenticateJwt, getAllProjectsHandler);
app.get('/api/v1/projects/:id', authenticateJwt, getProjectByIdHandler);
app.post('/api/v1/projects', authenticateJwt, createProjectHandler);
app.put('/api/v1/projects/:id', authenticateJwt, updateProjectHandler);
app.delete('/api/v1/projects/:id', authenticateJwt, deleteProjectHandler);

/* Project Invitations */
app.post('/api/v1/projects/:id/invitations', authenticateJwt, createProjectInvitationHandler);
app.get('/api/v1/projects/:id/invitations', authenticateJwt, getProjectInvitationsHandler);
app.post('/api/v1/projects/invitations/:id/cancel', authenticateJwt, cancelProjectInvitationHandler);
app.get('/api/v1/invitations/my', authenticateJwt, getMyInvitationsHandler);
app.post('/api/v1/invitations/:id/respond', authenticateJwt, respondToInvitationHandler);

/* Notification Routes */
app.get('/api/v1/notifications', authenticateJwt, getNotificationsHandler);
app.patch('/api/v1/notifications/:id/read', authenticateJwt, markNotificationReadHandler);
app.delete('/api/v1/notifications/:id', authenticateJwt, deleteNotificationHandler);
app.delete('/api/v1/notifications', authenticateJwt, clearAllNotificationsHandler);

/* Analytics */
app.get('/api/v1/analytics/dashboard', authenticateJwt, getAnalyticsDashboardHandler);

/* AI Routes */
app.post('/api/v1/ai/breakdown', authenticateJwt, aiBreakdownHandler);
app.post('/api/v1/ai/priority', authenticateJwt, aiPriorityHandler);
app.post('/api/ai/task-breakdown', authenticateJwt, aiBreakdownHandler);
app.post('/api/ai/task-analysis', authenticateJwt, aiPriorityHandler);

async function serveFrontend() {
  const root = process.cwd();

  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(root, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(root, 'dist', 'index.html'));
    });
    return;
  }

  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    root,
    server: { middlewareMode: true },
    appType: 'spa',
  });

  app.use(vite.middlewares);

  app.use('*', async (req, res, next) => {
    const url = req.originalUrl;
    try {
      let template = fs.readFileSync(path.resolve(root, 'index.html'), 'utf-8');
      template = await vite.transformIndexHtml(url, template);
      res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
}

async function start() {
  await connectToDatabase();
  await initializeDatabase();
  await serveFrontend();

  // Centralized JSON error handler — must be registered after all routes
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[Unhandled Error]', err);
    const errorRecord = err && typeof err === 'object' ? err as Record<string, unknown> : undefined;
    const candidateStatus = errorRecord?.status ?? errorRecord?.statusCode;
    const status = typeof candidateStatus === 'number' && candidateStatus >= 400 && candidateStatus < 600
      ? candidateStatus
      : 500;
    const message = status < 500 && typeof errorRecord?.message === 'string'
      ? errorRecord.message
      : 'Internal Server Error';
    return res.status(status).json({ error: message });
  });

  app.listen(port, () => {
    console.log(`Liv TaskFlow listening on http://localhost:${port}`);
  });
}

start().catch((error) => {
  console.error('Failed to start Liv TaskFlow server', error);
  process.exit(1);
});
