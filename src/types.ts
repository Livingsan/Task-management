export type TaskStatus = 'BACKLOG' | 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'COMPLETED';

export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export type UserRole = 'ROLE_USER' | 'ROLE_ADMIN';

export type AppView =
  | 'dashboard'
  | 'mytasks'
  | 'kanban'
  | 'list'
  | 'calendar'
  | 'projects'
  | 'reports'
  | 'notifications'
  | 'profile'
  | 'settings'
  | 'admin';

export interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: UserRole;
  avatarUrl?: string;
  phone?: string;
  active?: boolean;
  createdAt: string;
}

export type UserDirectoryEntry = Pick<User, 'id' | 'username' | 'fullName' | 'avatarUrl'>;

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Attachment {
  id: string;
  fileName: string;
  fileUrl: string;
  fileSize?: string;
  uploadedAt: string;
}

export interface Comment {
  id: string;
  text: string;
  authorId: string;
  authorName: string;
  createdAt: string;
}

export interface Task {
  id: string;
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
  subtasks: Subtask[];
  attachments?: Attachment[];
  comments?: Comment[];
  estimatedHours: number;
  spentHours: number; // Logged Hours
  timeLogs?: TimeLog[];
  progress?: number;
  projectId?: string;
  archived?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TaskInput {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  category: string;
  dueDate: string;
  startDate?: string;
  assignedTo: string;
  tags: string[];
  subtasks: Subtask[];
  estimatedHours: number;
  projectId?: string;
}

export interface TimeLog {
  id: string;
  hours: number;
  minutes?: number;
  description?: string;
  userId: string;
  userName: string;
  loggedAt: string;
}

export type ProjectRole = 'Owner' | 'Manager' | 'Member' | 'Viewer';

export interface ProjectMember {
  userId?: string;
  username: string;
  fullName: string;
  role: ProjectRole;
  joinedAt: string;
}

export interface ProjectFile {
  id: string;
  name: string;
  size: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface ActivityItem {
  id: string;
  user: string;
  action: string;
  target: string;
  timestamp: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  status: 'active' | 'completed' | 'archived' | 'on-hold';
  progress: number;
  members: string[];
  projectMembers?: ProjectMember[];
  color: string;
  icon: string;
  files?: ProjectFile[];
  activity?: ActivityItem[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type ProjectInvitationStatus = 'Pending' | 'Accepted' | 'Declined' | 'Cancelled';

export interface ProjectInvitation {
  id: string;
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

export type NotificationType =
  | 'task_assigned'
  | 'task_completed'
  | 'deadline_tomorrow'
  | 'deadline_overdue'
  | 'project_created'
  | 'project_invitation'
  | 'comment_added';

export interface Notification {
  id: string;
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

export interface AuthResponse {
  token: string;
  user: User;
}

export interface DashboardStats {
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  inProgressTasks: number;
  urgentTasks: number;
  highPriorityTasks: number;
  overdueTasks: number;
  dueTodayTasks: number;
  todoTasks: number;
  completionRate: number;
  totalEstimatedHours: number;
  totalSpentHours: number;
  byCategory: Record<string, number>;
  byPriority: Record<TaskPriority, number>;
  byStatus: Record<TaskStatus, number>;
}

export interface TaskFilterParams {
  search?: string;
  status?: TaskStatus | 'ALL';
  priority?: TaskPriority | 'ALL';
  category?: string;
  tag?: string;
  assignedTo?: string;
  projectId?: string;
  archived?: boolean;
  sortBy?: 'dueDate' | 'priority' | 'createdAt' | 'title';
  sortOrder?: 'asc' | 'desc';
}
