import type { Project, ProjectRole, Subtask, Task, User } from '../types';

export type TaskAccess = 'none' | 'read' | 'write';

export function normalizeSubtasks(input: unknown): Subtask[] {
  if (!Array.isArray(input)) return [];

  return input.flatMap((entry: unknown, index: number) => {
    const item = typeof entry === 'string'
      ? { title: entry, id: undefined, completed: false }
      : entry && typeof entry === 'object' && !Array.isArray(entry)
        ? entry as { id?: unknown; title?: unknown; completed?: unknown }
        : null;
    if (!item) return [];

    const title = typeof item.title === 'string' ? item.title.trim() : '';
    if (!title) return [];

    return [{
      id: typeof item.id === 'string' && item.id ? item.id : `st-${Date.now()}-${index}`,
      title,
      completed: item.completed === true,
    }];
  });
}

function matchesIdentity(value: string | undefined, user: User): boolean {
  return value === user.id || value === user.username;
}

export function getUserProjectRole(project: Project, user: User): ProjectRole | null {
  if (user.role === 'ROLE_ADMIN') return 'Owner';
  if (matchesIdentity(project.createdBy, user)) return 'Owner';

  const member = project.projectMembers?.find(
    (candidate) => candidate.userId === user.id || candidate.username === user.username
  );
  return member?.role ?? null;
}

export function canAccessProject(project: Project, user: User): boolean {
  return getUserProjectRole(project, user) !== null;
}

function isTaskParticipant(task: Task, user: User): boolean {
  const identity = [user.id, user.username].filter(Boolean);
  return identity.includes(task.createdBy)
    || identity.includes(task.assignedTo);
}

export function getTaskAccess(task: Task, user: User, project?: Project): TaskAccess {
  if (user.role === 'ROLE_ADMIN') return 'write';

  if (task.projectId) {
    if (!project || project.id !== task.projectId) return 'none';
    const role = getUserProjectRole(project, user);
    if (!role) return 'none';
    return role === 'Viewer' ? 'read' : 'write';
  }

  return isTaskParticipant(task, user) ? 'write' : 'none';
}

export function getVisibleTasks(tasks: Task[], projects: Project[], user: User): Task[] {
  if (user.role === 'ROLE_ADMIN') return tasks;

  const projectsById = new Map(projects.map((project) => [project.id, project]));
  return tasks.filter((task) => {
    const project = task.projectId ? projectsById.get(task.projectId) : undefined;
    return getTaskAccess(task, user, project) !== 'none';
  });
}

export function sanitizeProjectUpdates(input: unknown): Partial<Project> {
  const safeUpdates: Partial<Project> = {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) return safeUpdates;

  const updates = input as Record<string, unknown>;

  for (const key of ['name', 'description', 'startDate', 'endDate', 'color', 'icon'] as const) {
    if (typeof updates[key] === 'string') safeUpdates[key] = updates[key];
  }

  const status = updates.status;
  if (status === 'active' || status === 'completed' || status === 'archived' || status === 'on-hold') {
    safeUpdates.status = status;
  }

  return safeUpdates;
}

export function sanitizeTaskUpdates(input: unknown): Partial<Task> {
  const safeUpdates: Partial<Task> = {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) return safeUpdates;

  const updates = input as Record<string, unknown>;
  for (const key of ['title', 'description', 'category', 'dueDate', 'startDate', 'assignedTo'] as const) {
    if (typeof updates[key] === 'string') safeUpdates[key] = updates[key];
  }

  if (updates.status === 'BACKLOG' || updates.status === 'TODO' || updates.status === 'IN_PROGRESS'
    || updates.status === 'IN_REVIEW' || updates.status === 'COMPLETED') {
    safeUpdates.status = updates.status;
  }
  if (updates.priority === 'LOW' || updates.priority === 'MEDIUM'
    || updates.priority === 'HIGH' || updates.priority === 'URGENT') {
    safeUpdates.priority = updates.priority;
  }
  if (Array.isArray(updates.tags) && updates.tags.every((tag) => typeof tag === 'string')) {
    safeUpdates.tags = updates.tags;
  }
  if (Array.isArray(updates.subtasks)) {
    safeUpdates.subtasks = normalizeSubtasks(updates.subtasks);
  }
  if (typeof updates.estimatedHours === 'number' && Number.isFinite(updates.estimatedHours)) {
    safeUpdates.estimatedHours = updates.estimatedHours;
  }
  if (typeof updates.projectId === 'string') safeUpdates.projectId = updates.projectId;

  return safeUpdates;
}
