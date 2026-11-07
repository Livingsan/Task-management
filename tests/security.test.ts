import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  canAccessProject,
  getTaskAccess,
  getVisibleTasks,
  getUserProjectRole,
  sanitizeProjectUpdates,
  sanitizeTaskUpdates,
} from '../src/server/accessControl.ts';
import { getMongoAuthOptions } from '../src/server/mongoConfig.ts';
import type { Project, Task, User } from '../src/types.ts';

const owner: User = {
  id: 'user-owner',
  username: 'owner',
  email: 'owner@example.test',
  fullName: 'Project Owner',
  role: 'ROLE_USER',
  createdAt: '',
};

const manager: User = {
  ...owner,
  id: 'user-manager',
  username: 'manager',
  fullName: 'Project Manager',
};

const outsider: User = {
  ...owner,
  id: 'user-outsider',
  username: 'outsider',
  fullName: 'Project Member',
};

const viewer: User = {
  ...owner,
  id: 'user-viewer',
  username: 'viewer',
};

const admin: User = { ...owner, id: 'user-admin', username: 'admin', role: 'ROLE_ADMIN' };

const project: Project = {
  id: 'project-1',
  name: 'Private project',
  description: '',
  startDate: '',
  endDate: '',
  status: 'active',
  progress: 0,
  members: ['Project Member'],
  projectMembers: [
    { userId: owner.id, username: owner.username, fullName: owner.fullName, role: 'Owner', joinedAt: '' },
    { userId: manager.id, username: manager.username, fullName: manager.fullName, role: 'Manager', joinedAt: '' },
    { userId: viewer.id, username: viewer.username, fullName: viewer.fullName, role: 'Viewer', joinedAt: '' },
  ],
  color: '',
  icon: '',
  createdBy: owner.username,
  createdAt: '',
  updatedAt: '',
};

const projectTask: Task = {
  id: 'task-1',
  title: 'Private task',
  description: '',
  status: 'TODO',
  priority: 'MEDIUM',
  category: '',
  dueDate: '',
  assignedTo: owner.fullName,
  createdBy: owner.username,
  tags: [],
  subtasks: [],
  estimatedHours: 0,
  spentHours: 0,
  projectId: project.id,
  createdAt: '',
  updatedAt: '',
};

test('project access requires immutable account identity, not a matching display name', () => {
  assert.equal(getUserProjectRole(project, owner), 'Owner');
  assert.equal(getUserProjectRole(project, manager), 'Manager');
  assert.equal(canAccessProject(project, outsider), false);
  assert.equal(getUserProjectRole(project, { ...outsider, fullName: 'Project Owner' }), null);
});

test('project tasks are hidden from outsiders and read-only for viewers', () => {
  assert.equal(getTaskAccess(projectTask, outsider, project), 'none');
  assert.equal(getTaskAccess(projectTask, viewer, project), 'read');
  assert.equal(getTaskAccess(projectTask, manager, project), 'write');
  assert.equal(getTaskAccess(projectTask, admin, project), 'write');
  assert.equal(getTaskAccess(projectTask, owner), 'none');
});

test('task listing scopes project tasks and private tasks to the current user', () => {
  const privateTask = { ...projectTask, id: 'private-task', projectId: '', createdBy: owner.username };
  const visible = getVisibleTasks([projectTask, privateTask], [project], outsider);
  assert.deepEqual(visible, []);
  assert.deepEqual(getVisibleTasks([projectTask, privateTask], [project], manager), [projectTask]);
  assert.equal(getTaskAccess(
    { ...privateTask, createdBy: 'another-user', assignedTo: owner.username },
    owner
  ), 'write');
  assert.equal(getTaskAccess(
    { ...privateTask, createdBy: 'another-user', assignedTo: owner.fullName },
    { ...owner, id: 'other-user', username: 'different-user' }
  ), 'none');
});

test('project updates cannot replace ownership or membership', () => {
  assert.deepEqual(
    sanitizeProjectUpdates({
      name: 'Updated name',
      createdBy: manager.username,
      projectMembers: [{ username: manager.username, role: 'Owner' }],
      members: [manager.fullName],
      status: 'active',
    }),
    { name: 'Updated name', status: 'active' }
  );
});

test('task updates cannot overwrite audit fields or server-managed data', () => {
  assert.deepEqual(
    sanitizeTaskUpdates({
      title: 'Updated title',
      status: 'IN_PROGRESS',
      createdBy: 'attacker',
      reporter: 'attacker',
      comments: [{ authorId: 'attacker' }],
      attachments: [{ fileUrl: 'javascript:alert(1)' }],
      timeLogs: [{ userId: 'attacker' }],
      spentHours: 999,
      progress: 100,
      archived: true,
    }),
    { title: 'Updated title', status: 'IN_PROGRESS' }
  );
});

test('MongoDB credentials are paired and mandatory for production', () => {
  assert.deepEqual(getMongoAuthOptions(undefined, undefined, 'taskflow', false), {});
  assert.deepEqual(
    getMongoAuthOptions('app', 'secret', 'taskflow', true),
    { user: 'app', pass: 'secret', authSource: 'taskflow' }
  );
  assert.throws(() => getMongoAuthOptions('app', undefined, 'taskflow', false), /Both MONGO_USERNAME/);
  assert.throws(() => getMongoAuthOptions(undefined, undefined, 'taskflow', true), /required in production/);
});

test('Compose keeps MongoDB authenticated and host-bound to loopback', () => {
  const compose = readFileSync(new URL('../docker-compose.yml', import.meta.url), 'utf8');
  assert.match(compose, /127\.0\.0\.1:27017:27017/);
  assert.match(compose, /MONGO_INITDB_ROOT_USERNAME:\s*\$\{MONGO_ROOT_USERNAME:\?/);
  assert.match(compose, /MONGO_INITDB_ROOT_PASSWORD:\s*\$\{MONGO_ROOT_PASSWORD:\?/);
  assert.match(compose, /MONGO_APP_PASSWORD:\s*\$\{MONGO_APP_PASSWORD:\?/);
  assert.match(compose, /mongo-init\.js/);
});
