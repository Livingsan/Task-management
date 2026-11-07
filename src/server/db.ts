import 'dotenv/config';
import mongoose, { type FilterQuery } from 'mongoose';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { getMongoAuthOptions } from './mongoConfig';
import { TaskModel, UserModel, ProjectModel, ProjectInvitationModel, NotificationModel, type IProjectInvitationDocument } from './models';
import {
  DashboardStats,
  Task,
  TaskFilterParams,
  TaskPriority,
  TaskStatus,
  User,
  Project,
  Notification,
  TimeLog,
  ProjectRole,
  ProjectMember,
  ProjectInvitation,
  ProjectInvitationStatus,
} from '../types';

type DatabaseRecord = Record<string, unknown>;

function asDatabaseRecord(value: unknown): DatabaseRecord | undefined {
  return value && typeof value === 'object' ? value as DatabaseRecord : undefined;
}

function stringField(record: DatabaseRecord, key: string, fallback = ''): string {
  const value = record[key];
  return typeof value === 'string' ? value : fallback;
}

function numberField(record: DatabaseRecord, key: string, fallback = 0): number {
  const value = record[key];
  return typeof value === 'number' ? value : fallback;
}

function arrayField<T>(record: DatabaseRecord, key: string): T[] {
  const value = record[key];
  return Array.isArray(value) ? value as T[] : [];
}

function recordId(record: DatabaseRecord): string {
  const id = record.id;
  if (typeof id === 'string') return id;
  const mongoId = record._id;
  return mongoId && typeof mongoId === 'object' ? String(mongoId) : '';
}

export async function connectToDatabase() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/taskflow';
  const username = process.env.MONGO_USERNAME;
  const password = process.env.MONGO_PASSWORD;
  const authOptions = getMongoAuthOptions(
    username,
    password,
    process.env.MONGO_AUTH_SOURCE || process.env.MONGO_DB_NAME || 'taskflow',
    process.env.NODE_ENV === 'production'
  );

  await mongoose.connect(mongoUri, {
    dbName: process.env.MONGO_DB_NAME || 'taskflow',
    ...authOptions,
  });

  return mongoose.connection;
}

export async function initializeDatabase() {
  await connectToDatabase();

  const existingUsers = await UserModel.countDocuments();
  if (existingUsers === 0) {
    const adminPassword = process.env.DEFAULT_ADMIN_PASSWORD;
    if (!adminPassword) {
      console.error('FATAL ERROR: DEFAULT_ADMIN_PASSWORD environment variable is not set. Cannot seed admin user.');
      process.exit(1);
    }
    const hashedPassword = await bcrypt.hash(adminPassword, 10);
    const demoPasswordHashes = await Promise.all(
      Array.from({ length: 2 }, () => bcrypt.hash(randomBytes(32).toString('hex'), 10))
    );
    const users = [
      {
        username: 'admin',
        email: 'admin@example.test',
        fullName: 'Demo Admin',
        role: 'ROLE_ADMIN',
        avatarUrl: '',
        phone: '',
        active: true,
        createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        passwordHash: hashedPassword,
      },
      {
        username: 'demo_user_one',
        email: 'demo_user_one@example.test',
        fullName: 'Demo User One',
        role: 'ROLE_USER',
        avatarUrl: '',
        phone: '',
        active: true,
        createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
        passwordHash: demoPasswordHashes[0],
      },
      {
        username: 'demo_user_two',
        email: 'demo_user_two@example.test',
        fullName: 'Demo User Two',
        role: 'ROLE_USER',
        avatarUrl: '',
        phone: '',
        active: true,
        createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        passwordHash: demoPasswordHashes[1],
      },
    ];

    await UserModel.create(users);
  }

  const existingProjects = await ProjectModel.countDocuments();
  if (existingProjects === 0) {
    const now = new Date();
    const projects = [
      {
        name: 'Enterprise Platform Redesign',
        description: 'Complete UI/UX overhaul of the core product suite with modern design standards.',
        startDate: new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        endDate: new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        status: 'active',
        progress: 65,
        members: ['Demo Admin', 'Demo User One', 'Demo User Two'],
        projectMembers: [
          { username: 'admin', fullName: 'Demo Admin', role: 'Owner', joinedAt: new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000).toISOString() },
          { username: 'demo_user_one', fullName: 'Demo User One', role: 'Manager', joinedAt: new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000).toISOString() },
          { username: 'demo_user_two', fullName: 'Demo User Two', role: 'Member', joinedAt: new Date(now.getTime() - 12 * 24 * 60 * 60 * 1000).toISOString() },
        ],
        color: '#7C3AED',
        icon: 'FolderKanban',
        files: [
          { id: 'f-1', name: 'UI_Design_Tokens.pdf', size: '2.4 MB', uploadedBy: 'Demo Admin', uploadedAt: new Date().toISOString() },
          { id: 'f-2', name: 'Architecture_Blueprint.png', size: '1.8 MB', uploadedBy: 'Demo User One', uploadedAt: new Date().toISOString() },
        ],
        activity: [
          { id: 'a-1', user: 'Demo Admin', action: 'created project', target: 'Enterprise Platform Redesign', timestamp: new Date().toISOString() },
        ],
        createdBy: 'admin',
      },
      {
        name: 'Cloud Infrastructure Upgrade',
        description: 'Migration to auto-scaling Kubernetes cluster with automated failover and regional replication.',
        startDate: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        endDate: new Date(now.getTime() + 25 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        status: 'active',
        progress: 35,
        members: ['Demo User Two', 'Demo Admin'],
        projectMembers: [
          { username: 'admin', fullName: 'Demo Admin', role: 'Owner', joinedAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString() },
          { username: 'demo_user_two', fullName: 'Demo User Two', role: 'Member', joinedAt: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000).toISOString() },
        ],
        color: '#4F46E5',
        icon: 'Server',
        files: [],
        activity: [],
        createdBy: 'admin',
      },
      {
        name: 'Mobile App V2 Release',
        description: 'Native mobile experience for iOS and Android with real-time offline sync capabilities.',
        startDate: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        endDate: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        status: 'active',
        progress: 85,
        members: ['Demo User One'],
        projectMembers: [
          { username: 'demo_user_one', fullName: 'Demo User One', role: 'Owner', joinedAt: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString() },
        ],
        color: '#10B981',
        icon: 'Smartphone',
        files: [],
        activity: [],
        createdBy: 'demo_user_one',
      },
    ];

    await ProjectModel.create(projects);
  }

  const existingTasks = await TaskModel.countDocuments();
  if (existingTasks === 0) {
    const now = new Date();
    const projectsList = await ProjectModel.find({});
    const mainProjectId = projectsList[0]?._id?.toString() || '';

    const tasks = [
      {
        title: 'Design Component System & Theme Switcher',
        description: 'Establish unified design token system supporting smooth switching between enterprise dark mode and purple light mode.',
        status: 'COMPLETED',
        priority: 'URGENT',
        category: 'UI/UX Design',
        dueDate: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        startDate: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        assignedTo: 'Demo Admin',
        reporter: 'Demo User One',
        createdBy: 'admin',
        tags: ['Design System', 'UI/UX', 'Frontend'],
        subtasks: [
          { id: 'st-1', title: 'Define HSL color palette tokens', completed: true },
          { id: 'st-2', title: 'Build ThemeContext provider', completed: true },
          { id: 'st-3', title: 'Verify contrast ratio compliance', completed: true },
        ],
        attachments: [
          { id: 'att-1', fileName: 'Design_System_Spec.pdf', fileUrl: '#', fileSize: '1.4 MB', uploadedAt: new Date().toISOString() },
        ],
        comments: [
          { id: 'c-1', text: 'Color tokens look great! Purple accent adds a sleek SaaS feel.', authorId: 'usr-2', authorName: 'Demo User One', createdAt: new Date().toISOString() }
        ],
        estimatedHours: 8,
        spentHours: 7.5,
        progress: 100,
        projectId: mainProjectId,
        archived: false,
        createdAt: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        title: 'Interactive Kanban Board Column Drag-and-Drop',
        description: 'Implement responsive 5-column Kanban board (Backlog, To Do, In Progress, In Review, Completed) with quick editing.',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        category: 'Product Features',
        dueDate: new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        startDate: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        assignedTo: 'Demo User One',
        reporter: 'Demo Admin',
        createdBy: 'admin',
        tags: ['Kanban', 'Interactive', 'UX'],
        subtasks: [
          { id: 'st-102-1', title: 'Setup column grid layout', completed: true },
          { id: 'st-102-2', title: 'Add priority badge indicators', completed: true },
          { id: 'st-102-3', title: 'Implement subtask checklist preview', completed: false },
        ],
        attachments: [],
        comments: [],
        estimatedHours: 12,
        spentHours: 8,
        progress: 65,
        projectId: mainProjectId,
        archived: false,
        createdAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        title: 'Database Query Indexing & Performance Tuning',
        description: 'Optimize database indexes for fast sorting and filtering across project tasks.',
        status: 'TODO',
        priority: 'HIGH',
        category: 'Backend Architecture',
        dueDate: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        startDate: new Date(now.getTime()).toISOString().split('T')[0],
        assignedTo: 'Demo User Two',
        reporter: 'Demo User One',
        createdBy: 'demo_user_one',
        tags: ['Performance', 'Database', 'Backend'],
        subtasks: [
          { id: 'st-103-1', title: 'Benchmark current query execution plan', completed: false },
          { id: 'st-103-2', title: 'Apply indexing strategy for status and priority', completed: false },
        ],
        attachments: [],
        comments: [],
        estimatedHours: 6,
        spentHours: 1,
        progress: 15,
        projectId: mainProjectId,
        archived: false,
        createdAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        title: 'Multi-Filter Task Data Table with Export',
        description: 'Develop enterprise task list table with multi-select, bulk operations, and CSV/Excel exports.',
        status: 'IN_REVIEW',
        priority: 'MEDIUM',
        category: 'Product Features',
        dueDate: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        startDate: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        assignedTo: 'Demo Admin',
        reporter: 'Demo User Two',
        createdBy: 'admin',
        tags: ['Data Table', 'Export', 'Bulk Actions'],
        subtasks: [
          { id: 'st-104-1', title: 'Write repository query logic', completed: true },
          { id: 'st-104-2', title: 'Test CSV export functionality', completed: true },
        ],
        attachments: [],
        comments: [],
        estimatedHours: 10,
        spentHours: 9.5,
        progress: 90,
        projectId: mainProjectId,
        archived: false,
        createdAt: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(now.getTime() - 12 * 60 * 60 * 1000).toISOString(),
      },
      {
        title: 'Automated Notification Pipeline & Event Triggers',
        description: 'Send real-time in-app notifications when tasks are assigned, completed, or approaching deadline.',
        status: 'BACKLOG',
        priority: 'LOW',
        category: 'Productivity',
        dueDate: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        startDate: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        assignedTo: 'Demo User One',
        reporter: 'Demo User Two',
        createdBy: 'demo_user_two',
        tags: ['Notifications', 'Events'],
        subtasks: [
          { id: 'st-105-1', title: 'Setup event listeners', completed: false },
          { id: 'st-105-2', title: 'Build notifications UI center', completed: false },
        ],
        attachments: [],
        comments: [],
        estimatedHours: 16,
        spentHours: 2,
        progress: 10,
        projectId: mainProjectId,
        archived: false,
        createdAt: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        title: 'User Access Control & Security Auditing',
        description: 'Ensure role-based authorization for administrative panel and project settings.',
        status: 'TODO',
        priority: 'URGENT',
        category: 'Security',
        dueDate: new Date(now.getTime()).toISOString().split('T')[0], // Due Today!
        startDate: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        assignedTo: 'Demo User Two',
        reporter: 'Demo Admin',
        createdBy: 'admin',
        tags: ['Security', 'RBAC', 'Auth'],
        subtasks: [
          { id: 'st-106-1', title: 'Enforce ROLE_ADMIN route protections', completed: false },
          { id: 'st-106-2', title: 'Audit password hashing specs', completed: false },
        ],
        attachments: [],
        comments: [],
        estimatedHours: 4,
        spentHours: 1,
        progress: 25,
        projectId: mainProjectId,
        archived: false,
        createdAt: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ];

    await TaskModel.create(tasks);
  }

  const existingNotifications = await NotificationModel.countDocuments();
  if (existingNotifications === 0) {
    const adminUser = await UserModel.findOne({ username: 'admin' });
    if (adminUser) {
      const sampleNotifications = [
        {
          type: 'task_assigned',
          title: 'New Task Assigned',
          message: 'You have been assigned to "Design Component System & Theme Switcher".',
          userId: adminUser._id.toString(),
          read: false,
          createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        },
        {
          type: 'deadline_tomorrow',
          title: 'Deadline Approaching',
          message: 'Task "User Access Control & Security Auditing" is due today!',
          userId: adminUser._id.toString(),
          read: false,
          createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
        },
      ];
      await NotificationModel.create(sampleNotifications);
    }
  }
}

function toUser(value: unknown): User | undefined {
  const data = asDatabaseRecord(value);
  if (!data) return undefined;
  return {
    id: recordId(data),
    username: stringField(data, 'username'),
    email: stringField(data, 'email'),
    fullName: stringField(data, 'fullName'),
    role: data.role === 'ROLE_ADMIN' ? 'ROLE_ADMIN' : 'ROLE_USER',
    avatarUrl: stringField(data, 'avatarUrl') || undefined,
    phone: stringField(data, 'phone'),
    active: data.active !== false,
    createdAt: stringField(data, 'createdAt'),
  };
}

function toTask(value: unknown): Task | undefined {
  const data = asDatabaseRecord(value);
  if (!data) return undefined;
  return {
    id: recordId(data),
    title: stringField(data, 'title'),
    description: stringField(data, 'description'),
    status: ['BACKLOG', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETED'].includes(String(data.status))
      ? data.status as TaskStatus
      : 'TODO',
    priority: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(String(data.priority))
      ? data.priority as TaskPriority
      : 'MEDIUM',
    category: stringField(data, 'category'),
    dueDate: stringField(data, 'dueDate'),
    startDate: stringField(data, 'startDate'),
    assignedTo: stringField(data, 'assignedTo'),
    reporter: stringField(data, 'reporter'),
    createdBy: stringField(data, 'createdBy'),
    tags: arrayField<string>(data, 'tags'),
    subtasks: arrayField<Task['subtasks'][number]>(data, 'subtasks'),
    attachments: arrayField<NonNullable<Task['attachments']>[number]>(data, 'attachments'),
    comments: arrayField<NonNullable<Task['comments']>[number]>(data, 'comments'),
    timeLogs: arrayField<NonNullable<Task['timeLogs']>[number]>(data, 'timeLogs'),
    estimatedHours: numberField(data, 'estimatedHours', 4),
    spentHours: numberField(data, 'spentHours'),
    progress: numberField(data, 'progress'),
    projectId: stringField(data, 'projectId'),
    archived: Boolean(data.archived),
    createdAt: stringField(data, 'createdAt'),
    updatedAt: stringField(data, 'updatedAt'),
  };
}

function toProject(value: unknown): Project | undefined {
  const data = asDatabaseRecord(value);
  if (!data) return undefined;
  return {
    id: recordId(data),
    name: stringField(data, 'name'),
    description: stringField(data, 'description'),
    startDate: stringField(data, 'startDate'),
    endDate: stringField(data, 'endDate'),
    status: ['active', 'completed', 'archived', 'on-hold'].includes(String(data.status))
      ? data.status as Project['status']
      : 'active',
    progress: numberField(data, 'progress'),
    members: arrayField<string>(data, 'members'),
    projectMembers: arrayField<NonNullable<Project['projectMembers']>[number]>(data, 'projectMembers'),
    color: stringField(data, 'color', '#7C3AED'),
    icon: stringField(data, 'icon', 'FolderKanban'),
    files: arrayField<NonNullable<Project['files']>[number]>(data, 'files'),
    activity: arrayField<NonNullable<Project['activity']>[number]>(data, 'activity'),
    createdBy: stringField(data, 'createdBy'),
    createdAt: stringField(data, 'createdAt'),
    updatedAt: stringField(data, 'updatedAt'),
  };
}

function toNotification(value: unknown): Notification | undefined {
  const data = asDatabaseRecord(value);
  if (!data) return undefined;
  return {
    id: recordId(data),
    type: data.type as Notification['type'],
    title: stringField(data, 'title'),
    message: stringField(data, 'message'),
    userId: stringField(data, 'userId'),
    read: Boolean(data.read),
    taskId: stringField(data, 'taskId') || undefined,
    projectId: stringField(data, 'projectId') || undefined,
    invitationId: stringField(data, 'invitationId') || undefined,
    createdAt: stringField(data, 'createdAt'),
  };
}

function toProjectInvitation(value: unknown): ProjectInvitation | undefined {
  const data = asDatabaseRecord(value);
  if (!data) return undefined;
  return {
    id: recordId(data),
    projectId: stringField(data, 'projectId'),
    projectName: stringField(data, 'projectName'),
    invitedUserId: stringField(data, 'invitedUserId'),
    invitedUserEmail: stringField(data, 'invitedUserEmail'),
    invitedUserName: stringField(data, 'invitedUserName'),
    invitedUserFullName: stringField(data, 'invitedUserFullName'),
    inviterId: stringField(data, 'inviterId'),
    inviterName: stringField(data, 'inviterName'),
    role: data.role as ProjectRole,
    status: data.status as ProjectInvitationStatus,
    createdAt: stringField(data, 'createdAt'),
    updatedAt: stringField(data, 'updatedAt'),
  };
}

export async function findUserByEmail(email: string): Promise<User | undefined> {
  const user = await UserModel.findOne({ email: email.toLowerCase() });
  return toUser(user?.toJSON());
}

export async function findUserById(id: string): Promise<User | undefined> {
  if (!id) return undefined;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    const userByUsername = await UserModel.findOne({ username: id });
    return toUser(userByUsername?.toJSON());
  }
  const user = await UserModel.findById(id);
  return toUser(user?.toJSON());
}

export async function createUser(user: User, passwordHash: string): Promise<User> {
  const created = await UserModel.create({
    username: user.username,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    avatarUrl: user.avatarUrl,
    phone: user.phone || '',
    active: true,
    createdAt: user.createdAt,
    passwordHash,
  });

  return toUser(created.toJSON()) as User;
}

export async function updateUserProfile(id: string, updates: { fullName?: string; phone?: string; avatarUrl?: string }): Promise<User | undefined> {
  const updated = await UserModel.findByIdAndUpdate(id, updates, { new: true });
  return toUser(updated?.toJSON());
}

export async function updateUserPassword(id: string, newPasswordHash: string): Promise<boolean> {
  const res = await UserModel.findByIdAndUpdate(id, { passwordHash: newPasswordHash });
  return Boolean(res);
}

export async function getStoredPasswordHash(email: string): Promise<string | undefined> {
  const user = await UserModel.findOne({ email: email.toLowerCase() });
  return user?.passwordHash;
}

export async function getAllUsers(): Promise<User[]> {
  const users = await UserModel.find({}).sort({ fullName: 1 });
  return users.map((u) => toUser(u.toJSON())).filter(Boolean) as User[];
}

export async function deleteUser(id: string): Promise<boolean> {
  const res = await UserModel.deleteOne({ _id: id });
  return res.deletedCount > 0;
}

export async function toggleUserActiveStatus(id: string, active: boolean): Promise<User | undefined> {
  const updated = await UserModel.findByIdAndUpdate(id, { active }, { new: true });
  return toUser(updated?.toJSON());
}

export async function updateUserRole(id: string, role: 'ROLE_USER' | 'ROLE_ADMIN'): Promise<User | undefined> {
  const updated = await UserModel.findByIdAndUpdate(id, { role }, { new: true });
  return toUser(updated?.toJSON());
}

/* Tasks */
export async function getTasks(params?: TaskFilterParams): Promise<Task[]> {
  const query: Record<string, unknown> = {};
  const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  if (params?.archived === true) {
    query.archived = true;
  } else if (params?.archived !== undefined) {
    query.archived = false;
  } else {
    query.archived = { $ne: true };
  }

  if (params?.search && params.search.trim() !== '') {
    const q = escapeRegex(params.search.toLowerCase().trim());
    query.$or = [
      { title: { $regex: q, $options: 'i' } },
      { description: { $regex: q, $options: 'i' } },
      { category: { $regex: q, $options: 'i' } },
      { assignedTo: { $regex: q, $options: 'i' } },
    ];
  }

  if (params?.status && params.status !== 'ALL') {
    query.status = params.status;
  }

  if (params?.priority && params.priority !== 'ALL') {
    query.priority = params.priority;
  }

  if (params?.category && params.category !== 'ALL') {
    query.category = { $regex: `^${escapeRegex(params.category)}$`, $options: 'i' };
  }

  if (params?.tag && params.tag !== 'ALL') {
    query.tags = { $elemMatch: { $regex: `^${escapeRegex(params.tag)}$`, $options: 'i' } };
  }

  if (params?.assignedTo) {
    query.assignedTo = { $regex: escapeRegex(params.assignedTo), $options: 'i' };
  }

  if (params?.projectId) {
    query.projectId = params.projectId;
  }

  const docs = await TaskModel.find(query).sort({ createdAt: -1 });
  const tasks = docs.map((doc) => toTask(doc.toJSON())).filter(Boolean) as Task[];

  if (!params) return tasks;

  const sortBy = params.sortBy || 'createdAt';
  const sortOrder = params.sortOrder || 'desc';

  tasks.sort((a, b) => {
    let cmp = 0;
    if (sortBy === 'priority') {
      const pWeights: Record<TaskPriority, number> = { URGENT: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
      cmp = pWeights[b.priority] - pWeights[a.priority];
    } else if (sortBy === 'dueDate') {
      cmp = new Date(a.dueDate || 0).getTime() - new Date(b.dueDate || 0).getTime();
    } else if (sortBy === 'title') {
      cmp = a.title.localeCompare(b.title);
    } else {
      cmp = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    return sortOrder === 'desc' ? cmp : -cmp;
  });

  return tasks;
}

export async function getTaskById(id: string): Promise<Task | undefined> {
  const doc = await TaskModel.findById(id);
  return toTask(doc?.toJSON());
}

export async function createTask(taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>): Promise<Task> {
  const created = await TaskModel.create({
    ...taskData,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  return toTask(created.toJSON()) as Task;
}

export async function updateTask(id: string, updates: Partial<Task>): Promise<Task | undefined> {
  const updated = await TaskModel.findByIdAndUpdate(id, { ...updates, updatedAt: new Date().toISOString() }, { new: true });
  return toTask(updated?.toJSON());
}

export async function deleteTask(id: string): Promise<boolean> {
  const deleted = await TaskModel.deleteOne({ _id: id });
  return deleted.deletedCount > 0;
}

export async function archiveTask(id: string): Promise<Task | undefined> {
  return updateTask(id, { archived: true });
}

export async function restoreTask(id: string): Promise<Task | undefined> {
  return updateTask(id, { archived: false });
}

export async function bulkDeleteTasks(ids: string[]): Promise<number> {
  const res = await TaskModel.deleteMany({ _id: { $in: ids } });
  return res.deletedCount;
}

export async function bulkUpdateTaskStatus(ids: string[], status: TaskStatus): Promise<number> {
  const res = await TaskModel.updateMany({ _id: { $in: ids } }, { status, updatedAt: new Date().toISOString() });
  return res.modifiedCount;
}

export async function bulkUpdateTaskPriority(ids: string[], priority: TaskPriority): Promise<number> {
  const res = await TaskModel.updateMany({ _id: { $in: ids } }, { priority, updatedAt: new Date().toISOString() });
  return res.modifiedCount;
}

/* Projects */
export async function recalculateProjectProgress(projectId: string): Promise<number> {
  if (!projectId) return 0;
  const projectTasks = await TaskModel.find({ projectId, archived: { $ne: true } });
  const total = projectTasks.length;
  const completed = projectTasks.filter((t) => t.status === 'COMPLETED').length;
  const progress = total === 0 ? 0 : Math.round((completed / total) * 100);

  const project = await ProjectModel.findById(projectId);
  if (project) {
    let newStatus = project.status;
    if (progress === 100 && total > 0) {
      if (newStatus === 'active') newStatus = 'completed';
    } else if (progress < 100 && newStatus === 'completed') {
      newStatus = 'active';
    }
    await ProjectModel.findByIdAndUpdate(projectId, {
      progress,
      status: newStatus,
      updatedAt: new Date().toISOString(),
    });
  }
  return progress;
}

export async function logTaskTime(
  taskId: string,
  logData: { hours: number; minutes?: number; description?: string; userId: string; userName: string }
): Promise<Task | undefined> {
  const task = await TaskModel.findById(taskId);
  if (!task) return undefined;

  const hours = Number(logData.hours) || 0;
  const minutes = Number(logData.minutes) || 0;
  const totalAddedHours = Math.round((hours + minutes / 60) * 100) / 100;

  const newLog = {
    id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    hours,
    minutes,
    description: logData.description || '',
    userId: logData.userId,
    userName: logData.userName,
    loggedAt: new Date().toISOString(),
  };

  const newSpentHours = Math.round(((task.spentHours || 0) + totalAddedHours) * 100) / 100;
  const updatedTimeLogs = [...(task.timeLogs || []), newLog];

  const updated = await TaskModel.findByIdAndUpdate(
    taskId,
    {
      timeLogs: updatedTimeLogs,
      spentHours: newSpentHours,
      updatedAt: new Date().toISOString(),
    },
    { new: true }
  );

  return toTask(updated?.toJSON());
}

export async function getProjects(): Promise<Project[]> {
  const docs = await ProjectModel.find({}).sort({ createdAt: -1 });
  for (const doc of docs) {
    const pId = doc._id.toString();
    const tasks = await TaskModel.find({ projectId: pId, archived: { $ne: true } });
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === 'COMPLETED').length;
    const progress = total === 0 ? 0 : Math.round((completed / total) * 100);
    let newStatus = doc.status;
    if (progress === 100 && total > 0 && newStatus === 'active') newStatus = 'completed';
    else if (progress < 100 && newStatus === 'completed') newStatus = 'active';
    if (doc.progress !== progress || doc.status !== newStatus) {
      doc.progress = progress;
      doc.status = newStatus;
      await doc.save();
    }
  }
  return docs.map((d) => toProject(d.toJSON())).filter(Boolean) as Project[];
}

export async function getProjectById(id: string): Promise<Project | undefined> {
  await recalculateProjectProgress(id);
  const doc = await ProjectModel.findById(id);
  return toProject(doc?.toJSON());
}

export async function createProject(projectData: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>): Promise<Project> {
  const created = await ProjectModel.create({
    ...projectData,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  return toProject(created.toJSON()) as Project;
}

export async function updateProject(id: string, updates: Partial<Project>): Promise<Project | undefined> {
  const updated = await ProjectModel.findByIdAndUpdate(id, { ...updates, updatedAt: new Date().toISOString() }, { new: true });
  return toProject(updated?.toJSON());
}

export async function deleteProject(id: string): Promise<boolean> {
  const deleted = await ProjectModel.deleteOne({ _id: id });
  return deleted.deletedCount > 0;
}

export async function cascadeDeleteProject(id: string): Promise<boolean> {
  // Remove all tasks belonging to this project
  await TaskModel.deleteMany({ projectId: id });
  // Cancel or remove all pending invitations for this project
  await ProjectInvitationModel.deleteMany({ projectId: id });
  // Remove project-scoped notifications
  await NotificationModel.deleteMany({ projectId: id });
  // Finally delete the project itself
  const deleted = await ProjectModel.deleteOne({ _id: id });
  return deleted.deletedCount > 0;
}

export async function addProjectMember(projectId: string, member: ProjectMember): Promise<Project | undefined> {
  const project = await ProjectModel.findById(projectId);
  if (!project) return undefined;

  const existingMembers = project.members || [];
  const existingProjectMembers = project.projectMembers || [];

  const alreadyMember = existingProjectMembers.some(
    (m) => m.userId === member.userId || m.username === member.username || m.fullName === member.fullName
  );

  if (!alreadyMember) {
    existingProjectMembers.push(member);
    if (!existingMembers.includes(member.fullName)) {
      existingMembers.push(member.fullName);
    }
    project.projectMembers = existingProjectMembers;
    project.members = existingMembers;
    project.updatedAt = new Date().toISOString();
    await project.save();
  }

  return toProject(project.toJSON());
}

export async function removeProjectMember(projectId: string, memberIdentifier: string): Promise<Project | undefined> {
  const project = await ProjectModel.findById(projectId);
  if (!project) return undefined;

  project.members = (project.members || []).filter((m) => m !== memberIdentifier);
  project.projectMembers = (project.projectMembers || []).filter(
    (m) => m.userId !== memberIdentifier && m.username !== memberIdentifier && m.fullName !== memberIdentifier
  );
  project.updatedAt = new Date().toISOString();
  await project.save();

  return toProject(project.toJSON());
}

/* Project Invitations */
export async function createProjectInvitation(data: Omit<ProjectInvitation, 'id' | 'createdAt' | 'updatedAt'>): Promise<ProjectInvitation> {
  const created = await ProjectInvitationModel.create({
    ...data,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  return toProjectInvitation(created.toJSON()) as ProjectInvitation;
}

export async function getInvitationsByProjectId(projectId: string): Promise<ProjectInvitation[]> {
  const docs = await ProjectInvitationModel.find({ projectId }).sort({ createdAt: -1 });
  return docs.map((d) => toProjectInvitation(d.toJSON())).filter(Boolean) as ProjectInvitation[];
}

export async function getInvitationsForUser(userId: string, email?: string, username?: string): Promise<ProjectInvitation[]> {
  const orConditions: FilterQuery<IProjectInvitationDocument>[] = [{ invitedUserId: userId }];
  if (email) orConditions.push({ invitedUserEmail: email.toLowerCase() });
  if (username) orConditions.push({ invitedUserName: username.toLowerCase() });

  const docs = await ProjectInvitationModel.find({
    $or: orConditions,
    status: 'Pending',
  }).sort({ createdAt: -1 });
  return docs.map((d) => toProjectInvitation(d.toJSON())).filter(Boolean) as ProjectInvitation[];
}

export async function getInvitationById(id: string): Promise<ProjectInvitation | undefined> {
  const doc = await ProjectInvitationModel.findById(id);
  return toProjectInvitation(doc?.toJSON());
}

export async function updateInvitationStatus(id: string, status: ProjectInvitationStatus): Promise<ProjectInvitation | undefined> {
  const updated = await ProjectInvitationModel.findByIdAndUpdate(
    id,
    { status, updatedAt: new Date().toISOString() },
    { new: true }
  );
  return toProjectInvitation(updated?.toJSON());
}

export async function cancelProjectInvitation(id: string): Promise<boolean> {
  const res = await ProjectInvitationModel.findByIdAndUpdate(
    id,
    { status: 'Cancelled', updatedAt: new Date().toISOString() }
  );
  return Boolean(res);
}

/* Notifications */
export async function getNotifications(userId: string): Promise<Notification[]> {
  const docs = await NotificationModel.find({ userId }).sort({ createdAt: -1 });
  return docs.map((d) => toNotification(d.toJSON())).filter(Boolean) as Notification[];
}

export async function markNotificationRead(id: string): Promise<boolean> {
  const res = await NotificationModel.findByIdAndUpdate(id, { read: true });
  return Boolean(res);
}

export async function deleteNotification(id: string): Promise<boolean> {
  const res = await NotificationModel.deleteOne({ _id: id });
  return res.deletedCount > 0;
}

export async function clearAllNotifications(userId: string): Promise<number> {
  const res = await NotificationModel.deleteMany({ userId });
  return res.deletedCount;
}

export async function createNotification(notif: Omit<Notification, 'id' | 'createdAt' | 'read'>): Promise<Notification> {
  const created = await NotificationModel.create({
    ...notif,
    read: false,
    createdAt: new Date().toISOString(),
  });
  return toNotification(created.toJSON()) as Notification;
}

/* Analytics */
export async function getDashboardStats(visibleTasks?: Task[]): Promise<DashboardStats> {
  const taskData = visibleTasks ?? (await TaskModel.find({ archived: { $ne: true } }))
    .map((doc) => toTask(doc.toJSON()))
    .filter(Boolean) as Task[];

  const todayStr = new Date().toISOString().split('T')[0];

  const totalTasks = taskData.length;
  const completedTasks = taskData.filter((t) => t.status === 'COMPLETED').length;
  const inProgressTasks = taskData.filter((t) => t.status === 'IN_PROGRESS' || t.status === 'IN_REVIEW').length;
  const todoTasks = taskData.filter((t) => t.status === 'TODO').length;
  const pendingTasks = taskData.filter((t) => t.status === 'TODO' || t.status === 'BACKLOG').length;
  const urgentTasks = taskData.filter((t) => t.priority === 'URGENT').length;
  const highPriorityTasks = taskData.filter((t) => t.priority === 'HIGH').length;

  const overdueTasks = taskData.filter((t) => t.status !== 'COMPLETED' && t.dueDate && t.dueDate < todayStr).length;
  const dueTodayTasks = taskData.filter((t) => t.status !== 'COMPLETED' && t.dueDate && t.dueDate === todayStr).length;

  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const totalEstimatedHours = taskData.reduce((acc, t) => acc + (t.estimatedHours || 0), 0);
  const totalSpentHours = taskData.reduce((acc, t) => acc + (t.spentHours || 0), 0);

  const byCategory: Record<string, number> = {};
  const byPriority: Record<TaskPriority, number> = { URGENT: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
  const byStatus: Record<TaskStatus, number> = { BACKLOG: 0, TODO: 0, IN_PROGRESS: 0, IN_REVIEW: 0, COMPLETED: 0 };

  taskData.forEach((t) => {
    byCategory[t.category] = (byCategory[t.category] || 0) + 1;
    byPriority[t.priority] = (byPriority[t.priority] || 0) + 1;
    byStatus[t.status] = (byStatus[t.status] || 0) + 1;
  });

  return {
    totalTasks,
    completedTasks,
    pendingTasks,
    inProgressTasks,
    urgentTasks,
    highPriorityTasks,
    overdueTasks,
    dueTodayTasks,
    todoTasks,
    completionRate,
    totalEstimatedHours,
    totalSpentHours,
    byCategory,
    byPriority,
    byStatus,
  };
}
