import mongoose, { Schema, type Document } from 'mongoose';
import type { TaskPriority, TaskStatus, UserRole, NotificationType, ProjectRole, ProjectInvitationStatus } from '../types';

export interface IUserDocument extends Document {
  username: string;
  email: string;
  fullName: string;
  role: UserRole;
  avatarUrl?: string;
  phone?: string;
  active?: boolean;
  createdAt: string;
  passwordHash: string;
}

export interface ITaskDocument extends Document {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  category: string;
  dueDate: string;
  startDate?: string;
  assignedTo: string;
  reporter?: string;
  createdBy: string;
  tags: string[];
  subtasks: Array<{ id: string; title: string; completed: boolean }>;
  attachments?: Array<{ id: string; fileName: string; fileUrl: string; fileSize?: string; uploadedAt: string }>;
  comments?: Array<{ id: string; text: string; authorId: string; authorName: string; createdAt: string }>;
  timeLogs?: Array<{ id: string; hours: number; minutes?: number; description?: string; userId: string; userName: string; loggedAt: string }>;
  estimatedHours: number;
  spentHours: number;
  progress?: number;
  projectId?: string;
  archived?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IProjectDocument extends Document {
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  status: 'active' | 'completed' | 'archived' | 'on-hold';
  progress: number;
  members: string[];
  projectMembers?: Array<{ userId?: string; username: string; fullName: string; role: ProjectRole; joinedAt: string }>;
  color: string;
  icon: string;
  files?: Array<{ id: string; name: string; size: string; uploadedBy: string; uploadedAt: string }>;
  activity?: Array<{ id: string; user: string; action: string; target: string; timestamp: string }>;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface IProjectInvitationDocument extends Document {
  projectId: string;
  projectName: string;
  invitedUserId: string;
  invitedUserEmail: string;
  invitedUserName: string;
  invitedUserFullName: string;
  inviterId: string;
  inviterName: string;
  role: ProjectRole;
  status: ProjectInvitationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface INotificationDocument extends Document {
  type: NotificationType;
  title: string;
  message: string;
  userId: string;
  read: boolean;
  taskId?: string;
  projectId?: string;
  invitationId?: string;
  createdAt: string;
}

const userSchema = new Schema<IUserDocument>({
  username: { type: String, required: true, unique: true, trim: true, lowercase: true },
  email: { type: String, required: true, unique: true, trim: true, lowercase: true },
  fullName: { type: String, required: true, trim: true },
  role: { type: String, enum: ['ROLE_USER', 'ROLE_ADMIN'], default: 'ROLE_USER' },
  avatarUrl: { type: String },
  phone: { type: String, default: '' },
  active: { type: Boolean, default: true },
  createdAt: { type: String, default: () => new Date().toISOString() },
  passwordHash: { type: String, required: true },
}, {
  versionKey: false,
});

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    const { _id, passwordHash, ...rest } = ret;
    return rest;
  },
});

const subtaskSchema = new Schema({
  id: { type: String, required: true },
  title: { type: String, required: true },
  completed: { type: Boolean, default: false },
}, { _id: false });

const attachmentSchema = new Schema({
  id: { type: String, required: true },
  fileName: { type: String, required: true },
  fileUrl: { type: String, required: true },
  fileSize: { type: String, default: '1.2 MB' },
  uploadedAt: { type: String, default: () => new Date().toISOString() },
}, { _id: false });

const commentSchema = new Schema({
  id: { type: String, required: true },
  text: { type: String, required: true },
  authorId: { type: String, required: true },
  authorName: { type: String, required: true },
  createdAt: { type: String, default: () => new Date().toISOString() },
}, { _id: false });

const timeLogSchema = new Schema({
  id: { type: String, required: true },
  hours: { type: Number, required: true },
  minutes: { type: Number, default: 0 },
  description: { type: String, default: '' },
  userId: { type: String, required: true },
  userName: { type: String, required: true },
  loggedAt: { type: String, default: () => new Date().toISOString() },
}, { _id: false });

const taskSchema = new Schema<ITaskDocument>({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  status: { type: String, enum: ['BACKLOG', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETED'], default: 'TODO' },
  priority: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'], default: 'MEDIUM' },
  category: { type: String, default: 'General' },
  dueDate: { type: String, default: '' },
  startDate: { type: String, default: '' },
  assignedTo: { type: String, default: '' },
  reporter: { type: String, default: '' },
  createdBy: { type: String, default: '' },
  tags: { type: [String], default: [] },
  subtasks: { type: [subtaskSchema], default: [] },
  attachments: { type: [attachmentSchema], default: [] },
  comments: { type: [commentSchema], default: [] },
  timeLogs: { type: [timeLogSchema], default: [] },
  estimatedHours: { type: Number, default: 4 },
  spentHours: { type: Number, default: 0 },
  progress: { type: Number, default: 0 },
  projectId: { type: String, default: '' },
  archived: { type: Boolean, default: false },
  createdAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: { type: String, default: () => new Date().toISOString() },
}, {
  versionKey: false,
});

// Indexes for common task queries
taskSchema.index({ assignedTo: 1, status: 1 });
taskSchema.index({ projectId: 1, status: 1 });
taskSchema.index({ projectId: 1, archived: 1 });
taskSchema.index({ createdBy: 1 });
taskSchema.index({ dueDate: 1, status: 1 });

taskSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    const { _id, ...rest } = ret;
    return rest;
  },
});

const projectMemberSchema = new Schema({
  userId: { type: String },
  username: { type: String, required: true },
  fullName: { type: String, required: true },
  role: { type: String, enum: ['Owner', 'Manager', 'Member', 'Viewer'], default: 'Member' },
  joinedAt: { type: String, default: () => new Date().toISOString() },
}, { _id: false });

const projectFileSchema = new Schema({
  id: { type: String, required: true },
  name: { type: String, required: true },
  size: { type: String, required: true },
  uploadedBy: { type: String, required: true },
  uploadedAt: { type: String, default: () => new Date().toISOString() },
}, { _id: false });

const activitySchema = new Schema({
  id: { type: String, required: true },
  user: { type: String, required: true },
  action: { type: String, required: true },
  target: { type: String, required: true },
  timestamp: { type: String, default: () => new Date().toISOString() },
}, { _id: false });

const projectSchema = new Schema<IProjectDocument>({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  startDate: { type: String, default: () => new Date().toISOString().split('T')[0] },
  endDate: { type: String, default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] },
  status: { type: String, enum: ['active', 'completed', 'archived', 'on-hold'], default: 'active' },
  progress: { type: Number, default: 0 },
  members: { type: [String], default: [] },
  projectMembers: { type: [projectMemberSchema], default: [] },
  color: { type: String, default: '#7C3AED' },
  icon: { type: String, default: 'FolderKanban' },
  files: { type: [projectFileSchema], default: [] },
  activity: { type: [activitySchema], default: [] },
  createdBy: { type: String, default: 'admin' },
  createdAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: { type: String, default: () => new Date().toISOString() },
}, {
  versionKey: false,
});

projectSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    const { _id, ...rest } = ret;
    return rest;
  },
});

// Index for project ownership lookups
projectSchema.index({ createdBy: 1 });

const projectInvitationSchema = new Schema<IProjectInvitationDocument>({
  projectId: { type: String, required: true, index: true },
  projectName: { type: String, required: true },
  invitedUserId: { type: String, required: true, index: true },
  invitedUserEmail: { type: String, required: true },
  invitedUserName: { type: String, required: true },
  invitedUserFullName: { type: String, required: true },
  inviterId: { type: String, required: true },
  inviterName: { type: String, required: true },
  role: { type: String, enum: ['Owner', 'Manager', 'Member', 'Viewer'], default: 'Member' },
  status: { type: String, enum: ['Pending', 'Accepted', 'Declined', 'Cancelled'], default: 'Pending' },
  createdAt: { type: String, default: () => new Date().toISOString() },
  updatedAt: { type: String, default: () => new Date().toISOString() },
}, {
  versionKey: false,
});

// Compound index for invitation deduplication queries
projectInvitationSchema.index({ projectId: 1, invitedUserId: 1, status: 1 });

projectInvitationSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    const { _id, ...rest } = ret;
    return rest;
  },
});

const notificationSchema = new Schema<INotificationDocument>({
  type: { type: String, required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  userId: { type: String, required: true },
  read: { type: Boolean, default: false },
  taskId: { type: String },
  projectId: { type: String },
  invitationId: { type: String },
  createdAt: { type: String, default: () => new Date().toISOString() },
}, {
  versionKey: false,
});

// Index for efficient per-user notification queries
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, read: 1 });

notificationSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    const { _id, ...rest } = ret;
    return rest;
  },
});

export const UserModel = mongoose.model<IUserDocument>('User', userSchema);
export const TaskModel = mongoose.model<ITaskDocument>('Task', taskSchema);
export const ProjectModel = mongoose.model<IProjectDocument>('Project', projectSchema);
export const ProjectInvitationModel = mongoose.model<IProjectInvitationDocument>('ProjectInvitation', projectInvitationSchema);
export const NotificationModel = mongoose.model<INotificationDocument>('Notification', notificationSchema);

