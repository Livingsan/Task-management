import { Response } from 'express';
import { AuthenticatedRequest } from './auth';
import {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  archiveTask,
  restoreTask,
  bulkDeleteTasks,
  bulkUpdateTaskStatus,
  bulkUpdateTaskPriority,
  getDashboardStats,
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  cascadeDeleteProject,
  recalculateProjectProgress,
  logTaskTime,
  addProjectMember,
  removeProjectMember,
  createProjectInvitation,
  getInvitationsByProjectId,
  getInvitationsForUser,
  getInvitationById,
  updateInvitationStatus,
  cancelProjectInvitation,
  getNotifications,
  markNotificationRead,
  deleteNotification,
  clearAllNotifications,
  createNotification,
  findUserByEmail,
  getAllUsers,
} from './db';
import { TaskStatus, TaskPriority, TaskFilterParams, ProjectRole, Project, User } from '../types';

/* Helper: Task Status to Progress mapping (Req 5) */
export function getProgressForStatus(status: TaskStatus): number {
  switch (status) {
    case 'BACKLOG':
    case 'TODO':
      return 0;
    case 'IN_PROGRESS':
      return 50;
    case 'IN_REVIEW':
      return 85;
    case 'COMPLETED':
      return 100;
    default:
      return 0;
  }
}

/* Helper: Determine user's role in a project (Req 7) */
export function getUserProjectRole(project: Project, user: User): ProjectRole | null {
  if (user.role === 'ROLE_ADMIN') return 'Owner';
  if (project.createdBy === user.username || project.createdBy === user.id) return 'Owner';

  const found = project.projectMembers?.find(
    (m) => (m.userId && m.userId === user.id) || m.username === user.username || m.fullName === user.fullName
  );
  if (found) return found.role;

  if (project.members?.includes(user.fullName) || project.members?.includes(user.username)) {
    return 'Member';
  }
  return null;
}

/* Tasks */
export async function getAllTasksHandler(req: AuthenticatedRequest, res: Response) {
  const params: TaskFilterParams = {
    search: req.query.search as string,
    status: req.query.status as TaskStatus,
    priority: req.query.priority as TaskPriority,
    category: req.query.category as string,
    tag: req.query.tag as string,
    assignedTo: req.query.assignedTo as string,
    projectId: req.query.projectId as string,
    archived: req.query.archived === 'true' ? true : req.query.archived === 'false' ? false : undefined,
    sortBy: req.query.sortBy as TaskFilterParams['sortBy'],
    sortOrder: req.query.sortOrder as TaskFilterParams['sortOrder'],
  };

  const tasks = await getTasks(params);
  return res.json({
    content: tasks,
    totalElements: tasks.length,
    totalPages: 1,
    size: tasks.length,
    number: 0,
    pageable: {
      sort: { sorted: true, unsorted: false, empty: false },
      pageNumber: 0,
      pageSize: 50,
    },
  });
}

export async function getTaskByIdHandler(req: AuthenticatedRequest, res: Response) {
  const id = req.params.id;
  const task = await getTaskById(id);

  if (!task) {
    return res.status(404).json({
      timestamp: new Date().toISOString(),
      status: 404,
      error: 'Not Found',
      message: `Task with ID ${id} was not found`,
    });
  }

  return res.json(task);
}

export async function createTaskHandler(req: AuthenticatedRequest, res: Response) {
  const { title, description, category, priority, status, dueDate, startDate, assignedTo, tags, subtasks, estimatedHours, projectId } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({
      timestamp: new Date().toISOString(),
      status: 400,
      error: 'Bad Request',
      message: 'Task title is a required field',
    });
  }

  // Req 1: Reporter is ALWAYS the authenticated user
  const reporter = req.user?.fullName || req.user?.username || 'Authenticated User';
  const createdBy = req.user?.username || req.user?.id || 'admin';

  // Req 2 & 7: Validate project membership and permissions
  let validatedProjectId = '';
  if (projectId && projectId.trim()) {
    const project = await getProjectById(projectId);
    if (!project) {
      return res.status(400).json({ message: `Project with ID ${projectId} does not exist` });
    }

    // Permission check
    if (req.user) {
      const userRole = getUserProjectRole(project, req.user);
      if (userRole === 'Viewer') {
        return res.status(403).json({ message: 'Viewers have read-only access and cannot create tasks in this project' });
      }
    }

    // Req 2: Assignee must be a member of the project
    if (assignedTo && assignedTo.trim()) {
      const isMember = (project.members || []).some(
        (m) => m === assignedTo || m.toLowerCase() === assignedTo.toLowerCase()
      ) || (project.projectMembers || []).some(
        (pm) => pm.fullName === assignedTo || pm.username === assignedTo
      );

      if (!isMember) {
        return res.status(400).json({
          message: `Cannot assign task: "${assignedTo}" is not a member of project "${project.name}".`,
        });
      }
    }

    validatedProjectId = projectId;
  }

  // Req 4: Sanitize subtasks (persists both manual and AI subtasks)
  const validatedSubtasks = Array.isArray(subtasks)
    ? subtasks.map((st: any, idx: number) => ({
        id: String(st.id || `st-${Date.now()}-${idx}`),
        title: String(typeof st === 'string' ? st : (st.title || '')).trim(),
        completed: Boolean(st.completed),
      })).filter((st) => st.title.length > 0)
    : [];

  const taskStatus: TaskStatus = status || 'TODO';
  // Req 5: Task progress strictly synchronized
  const taskProgress = getProgressForStatus(taskStatus);

  const newTask = await createTask({
    title: title.trim(),
    description: description || '',
    category: category || 'General',
    priority: priority || 'MEDIUM',
    status: taskStatus,
    dueDate: dueDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    startDate: startDate || new Date().toISOString().split('T')[0],
    assignedTo: assignedTo || reporter,
    reporter,
    createdBy,
    tags: Array.isArray(tags) ? tags : [],
    subtasks: validatedSubtasks,
    attachments: [],
    comments: [],
    timeLogs: [],
    estimatedHours: Number(estimatedHours) || 4,
    spentHours: 0,
    progress: taskProgress,
    projectId: validatedProjectId,
    archived: false,
  });

  // Req 6: Recalculate project progress
  if (validatedProjectId) {
    await recalculateProjectProgress(validatedProjectId);
  }

  if (req.user) {
    await createNotification({
      type: 'task_assigned',
      title: 'New Task Created',
      message: `Task "${newTask.title}" was created and assigned to ${newTask.assignedTo}`,
      userId: req.user.id,
      taskId: newTask.id,
      projectId: validatedProjectId || undefined,
    });
  }

  return res.status(201).json(newTask);
}

export async function updateTaskHandler(req: AuthenticatedRequest, res: Response) {
  const id = req.params.id;
  const existing = await getTaskById(id);

  if (!existing) {
    return res.status(404).json({
      timestamp: new Date().toISOString(),
      status: 404,
      error: 'Not Found',
      message: `Task with ID ${id} not found`,
    });
  }

  const updates = { ...req.body };

  // Never allow changing the reporter or createdBy via update
  delete updates.reporter;
  delete updates.createdBy;

  const targetProjectId = updates.projectId !== undefined ? updates.projectId : existing.projectId;

  // Project membership validation & permissions
  if (targetProjectId) {
    const project = await getProjectById(targetProjectId);
    if (project && req.user) {
      const userRole = getUserProjectRole(project, req.user);
      if (userRole === 'Viewer') {
        return res.status(403).json({ message: 'Viewers have read-only access and cannot modify tasks in this project' });
      }

      const targetAssignee = updates.assignedTo || existing.assignedTo;
      if (targetAssignee) {
        const isMember = (project.members || []).some(
          (m) => m === targetAssignee || m.toLowerCase() === targetAssignee.toLowerCase()
        ) || (project.projectMembers || []).some(
          (pm) => pm.fullName === targetAssignee || pm.username === targetAssignee
        );

        if (!isMember) {
          return res.status(400).json({
            message: `Cannot assign task: "${targetAssignee}" is not a member of project "${project.name}".`,
          });
        }
      }
    }
  }

  // Req 5: Status and Progress synchronization
  if (updates.status) {
    updates.progress = getProgressForStatus(updates.status as TaskStatus);
  }

  // Sanitize subtasks if updated
  if (updates.subtasks && Array.isArray(updates.subtasks)) {
    updates.subtasks = updates.subtasks.map((st: any, idx: number) => ({
      id: String(st.id || `st-${Date.now()}-${idx}`),
      title: String(typeof st === 'string' ? st : (st.title || '')).trim(),
      completed: Boolean(st.completed),
    })).filter((st: any) => st.title.length > 0);
  }

  const updated = await updateTask(id, updates);

  // Req 6: Recalculate project progress
  if (existing.projectId) {
    await recalculateProjectProgress(existing.projectId);
  }
  if (targetProjectId && targetProjectId !== existing.projectId) {
    await recalculateProjectProgress(targetProjectId);
  }

  return res.json(updated);
}

export async function deleteTaskHandler(req: AuthenticatedRequest, res: Response) {
  const id = req.params.id;
  const existing = await getTaskById(id);

  if (!existing) {
    return res.status(404).json({
      timestamp: new Date().toISOString(),
      status: 404,
      error: 'Not Found',
      message: `Cannot delete task ${id}. Document does not exist.`,
    });
  }

  if (existing.projectId && req.user) {
    const project = await getProjectById(existing.projectId);
    if (project) {
      const userRole = getUserProjectRole(project, req.user);
      if (userRole === 'Viewer') {
        return res.status(403).json({ message: 'Viewers have read-only access and cannot delete tasks' });
      }
    }
  }

  const success = await deleteTask(id);
  if (!success) {
    return res.status(404).json({ message: 'Task could not be deleted' });
  }

  if (existing.projectId) {
    await recalculateProjectProgress(existing.projectId);
  }

  return res.status(204).send();
}

export async function archiveTaskHandler(req: AuthenticatedRequest, res: Response) {
  const id = req.params.id;
  const existing = await getTaskById(id);
  if (!existing) return res.status(404).json({ message: 'Task not found' });

  if (existing.projectId && req.user) {
    const project = await getProjectById(existing.projectId);
    if (project) {
      const userRole = getUserProjectRole(project, req.user);
      if (userRole === 'Viewer') {
        return res.status(403).json({ message: 'Viewers have read-only access and cannot archive tasks' });
      }
    }
  }

  const updated = await archiveTask(id);
  if (existing.projectId) {
    await recalculateProjectProgress(existing.projectId);
  }
  return res.json(updated);
}

export async function restoreTaskHandler(req: AuthenticatedRequest, res: Response) {
  const id = req.params.id;
  const existing = await getTaskById(id);
  if (!existing) return res.status(404).json({ message: 'Task not found' });

  if (existing.projectId && req.user) {
    const project = await getProjectById(existing.projectId);
    if (project) {
      const userRole = getUserProjectRole(project, req.user);
      if (userRole === 'Viewer') {
        return res.status(403).json({ message: 'Viewers have read-only access and cannot restore tasks' });
      }
    }
  }

  const updated = await restoreTask(id);
  if (existing.projectId) {
    await recalculateProjectProgress(existing.projectId);
  }
  return res.json(updated);
}

export async function patchTaskStatusHandler(req: AuthenticatedRequest, res: Response) {
  const id = req.params.id;
  const { status } = req.body;

  if (!status) {
    return res.status(400).json({ message: 'Status field is required' });
  }

  const existing = await getTaskById(id);
  if (!existing) {
    return res.status(404).json({ message: `Task ${id} not found` });
  }

  if (existing.projectId && req.user) {
    const project = await getProjectById(existing.projectId);
    if (project) {
      const userRole = getUserProjectRole(project, req.user);
      if (userRole === 'Viewer') {
        return res.status(403).json({ message: 'Viewers have read-only access and cannot update task status' });
      }
    }
  }

  // Req 5: Consistent mapping
  const progress = getProgressForStatus(status as TaskStatus);
  const updated = await updateTask(id, { status, progress });

  if (existing.projectId) {
    await recalculateProjectProgress(existing.projectId);
  }

  if (status === 'COMPLETED' && req.user && updated) {
    await createNotification({
      type: 'task_completed',
      title: 'Task Completed',
      message: `Task "${updated.title}" has been marked as COMPLETED.`,
      userId: req.user.id,
      taskId: updated.id,
      projectId: existing.projectId || undefined,
    });
  }

  return res.json(updated);
}

export async function patchSubtasksHandler(req: AuthenticatedRequest, res: Response) {
  const id = req.params.id;
  const { subtasks } = req.body;

  if (!Array.isArray(subtasks)) {
    return res.status(400).json({ message: 'Subtasks must be an array' });
  }

  const existing = await getTaskById(id);
  if (!existing) return res.status(404).json({ message: `Task ${id} not found` });

  if (existing.projectId && req.user) {
    const project = await getProjectById(existing.projectId);
    if (project) {
      const userRole = getUserProjectRole(project, req.user);
      if (userRole === 'Viewer') {
        return res.status(403).json({ message: 'Viewers have read-only access and cannot modify subtasks' });
      }
    }
  }

  const validatedSubtasks = subtasks.map((st: any, idx: number) => ({
    id: String(st.id || `st-${Date.now()}-${idx}`),
    title: String(typeof st === 'string' ? st : (st.title || '')).trim(),
    completed: Boolean(st.completed),
  })).filter((st) => st.title.length > 0);

  const updated = await updateTask(id, { subtasks: validatedSubtasks });
  if (!updated) {
    return res.status(404).json({ message: `Task ${id} not found` });
  }

  return res.json(updated);
}

/* Req 3: Log Task Time */
export async function logTaskTimeHandler(req: AuthenticatedRequest, res: Response) {
  const id = req.params.id;
  const { hours, minutes, description } = req.body;

  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

  const parsedHours = Number(hours) || 0;
  const parsedMinutes = Number(minutes) || 0;

  if (parsedHours <= 0 && parsedMinutes <= 0) {
    return res.status(400).json({ message: 'Must provide positive hours or minutes worked' });
  }

  const task = await getTaskById(id);
  if (!task) return res.status(404).json({ message: `Task ${id} not found` });

  if (task.projectId) {
    const project = await getProjectById(task.projectId);
    if (project) {
      const userRole = getUserProjectRole(project, req.user);
      if (userRole === 'Viewer') {
        return res.status(403).json({ message: 'Viewers have read-only access and cannot log time' });
      }
    }
  }

  const updated = await logTaskTime(id, {
    hours: parsedHours,
    minutes: parsedMinutes,
    description: description ? String(description).trim() : '',
    userId: req.user.id,
    userName: req.user.fullName || req.user.username,
  });

  return res.json(updated);
}

export async function addTaskCommentHandler(req: AuthenticatedRequest, res: Response) {
  const id = req.params.id;
  const { text } = req.body;

  if (!text || !text.trim()) {
    return res.status(400).json({ message: 'Comment text is required' });
  }

  const task = await getTaskById(id);
  if (!task) return res.status(404).json({ message: `Task ${id} not found` });

  if (task.projectId && req.user) {
    const project = await getProjectById(task.projectId);
    if (project) {
      const userRole = getUserProjectRole(project, req.user);
      if (userRole === 'Viewer') {
        return res.status(403).json({ message: 'Viewers have read-only access and cannot add comments' });
      }
    }
  }

  const newComment = {
    id: `c-${Date.now()}`,
    text: text.trim(),
    authorId: req.user?.id || 'admin',
    authorName: req.user?.fullName || 'Alexander Vance',
    createdAt: new Date().toISOString(),
  };

  const updatedComments = [...(task.comments || []), newComment];
  const updated = await updateTask(id, { comments: updatedComments });

  if (req.user) {
    await createNotification({
      type: 'comment_added',
      title: 'New Comment Added',
      message: `${req.user.fullName} commented on "${task.title}"`,
      userId: req.user.id,
      taskId: task.id,
      projectId: task.projectId || undefined,
    });
  }

  return res.json(updated);
}

export async function addTaskAttachmentHandler(req: AuthenticatedRequest, res: Response) {
  const id = req.params.id;
  const { fileName, fileUrl, fileSize } = req.body;

  if (!fileName) return res.status(400).json({ message: 'fileName is required' });

  const task = await getTaskById(id);
  if (!task) return res.status(404).json({ message: `Task ${id} not found` });

  if (task.projectId && req.user) {
    const project = await getProjectById(task.projectId);
    if (project) {
      const userRole = getUserProjectRole(project, req.user);
      if (userRole === 'Viewer') {
        return res.status(403).json({ message: 'Viewers have read-only access and cannot add attachments' });
      }
    }
  }

  const newAtt = {
    id: `att-${Date.now()}`,
    fileName,
    fileUrl: fileUrl || '#',
    fileSize: fileSize || '1.2 MB',
    uploadedAt: new Date().toISOString(),
  };

  const updatedAtts = [...(task.attachments || []), newAtt];
  const updated = await updateTask(id, { attachments: updatedAtts });
  return res.json(updated);
}

/* Bulk Task Actions */
export async function bulkDeleteHandler(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
  const { ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ message: 'Array of task IDs is required' });
  }

  // Enforce project-level permissions: reject if user is a Viewer on any affected project task
  if (req.user.role !== 'ROLE_ADMIN') {
    for (const id of ids) {
      const task = await getTaskById(id);
      if (task?.projectId) {
        const project = await getProjectById(task.projectId);
        if (project) {
          const userRole = getUserProjectRole(project, req.user);
          if (userRole === 'Viewer') {
            return res.status(403).json({ message: 'Viewers have read-only access and cannot delete tasks' });
          }
        }
      }
    }
  }

  const count = await bulkDeleteTasks(ids);
  return res.json({ deletedCount: count, message: `${count} tasks deleted successfully.` });
}

export async function bulkUpdateStatusHandler(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
  const { ids, status } = req.body;
  if (!Array.isArray(ids) || !status) {
    return res.status(400).json({ message: 'Task IDs array and status are required' });
  }

  if (req.user.role !== 'ROLE_ADMIN') {
    for (const id of ids) {
      const task = await getTaskById(id);
      if (task?.projectId) {
        const project = await getProjectById(task.projectId);
        if (project) {
          const userRole = getUserProjectRole(project, req.user);
          if (userRole === 'Viewer') {
            return res.status(403).json({ message: 'Viewers have read-only access and cannot update task status' });
          }
        }
      }
    }
  }

  const count = await bulkUpdateTaskStatus(ids, status);
  return res.json({ modifiedCount: count, message: `${count} tasks updated to ${status}.` });
}

export async function bulkUpdatePriorityHandler(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
  const { ids, priority } = req.body;
  if (!Array.isArray(ids) || !priority) {
    return res.status(400).json({ message: 'Task IDs array and priority are required' });
  }

  if (req.user.role !== 'ROLE_ADMIN') {
    for (const id of ids) {
      const task = await getTaskById(id);
      if (task?.projectId) {
        const project = await getProjectById(task.projectId);
        if (project) {
          const userRole = getUserProjectRole(project, req.user);
          if (userRole === 'Viewer') {
            return res.status(403).json({ message: 'Viewers have read-only access and cannot update task priority' });
          }
        }
      }
    }
  }

  const count = await bulkUpdateTaskPriority(ids, priority);
  return res.json({ modifiedCount: count, message: `${count} tasks priority set to ${priority}.` });
}

/* Projects */
export async function getAllProjectsHandler(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
  const allProjects = await getProjects();
  // Admins can see all projects; regular users only see projects they belong to
  if (req.user.role === 'ROLE_ADMIN') {
    return res.json(allProjects);
  }
  const userId = req.user.id;
  const username = req.user.username;
  const fullName = req.user.fullName;
  const myProjects = allProjects.filter((p) => {
    if (p.createdBy === userId || p.createdBy === username) return true;
    return (p.projectMembers || []).some(
      (m) => m.userId === userId || m.username === username || m.fullName === fullName
    );
  });
  return res.json(myProjects);
}

export async function getProjectByIdHandler(req: AuthenticatedRequest, res: Response) {
  const id = req.params.id;
  const project = await getProjectById(id);
  if (!project) return res.status(404).json({ message: 'Project not found' });
  return res.json(project);
}

export async function createProjectHandler(req: AuthenticatedRequest, res: Response) {
  const { name, description, startDate, endDate, status, color, icon } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ message: 'Project name is required' });
  }

  const creatorName = req.user?.fullName || 'Alexander Vance';
  const creatorUsername = req.user?.username || 'admin';
  const creatorId = req.user?.id || '';

  // Req 7: Creator becomes Project Owner
  const project = await createProject({
    name: name.trim(),
    description: description || '',
    startDate: startDate || new Date().toISOString().split('T')[0],
    endDate: endDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    status: status || 'active',
    progress: 0,
    members: [creatorName],
    projectMembers: [
      {
        userId: creatorId,
        username: creatorUsername,
        fullName: creatorName,
        role: 'Owner',
        joinedAt: new Date().toISOString(),
      },
    ],
    color: color || '#7C3AED',
    icon: icon || 'FolderKanban',
    files: [],
    activity: [
      {
        id: `act-${Date.now()}`,
        user: creatorName,
        action: 'created project',
        target: name.trim(),
        timestamp: new Date().toISOString(),
      },
    ],
    createdBy: creatorUsername,
  });

  if (req.user) {
    await createNotification({
      type: 'project_created',
      title: 'New Project Created',
      message: `Project "${project.name}" was launched.`,
      userId: req.user.id,
      projectId: project.id,
    });
  }

  return res.status(201).json(project);
}

export async function updateProjectHandler(req: AuthenticatedRequest, res: Response) {
  const id = req.params.id;
  const existing = await getProjectById(id);
  if (!existing) return res.status(404).json({ message: 'Project not found' });

  // Req 7: Check project permissions
  if (req.user) {
    const userRole = getUserProjectRole(existing, req.user);
    if (!userRole || (userRole !== 'Owner' && userRole !== 'Manager')) {
      return res.status(403).json({ message: 'Forbidden: Only project Owners and Managers can edit project details' });
    }

    // Only Owner can archive project
    if (req.body.status === 'archived' && userRole !== 'Owner' && req.user.role !== 'ROLE_ADMIN') {
      return res.status(403).json({ message: 'Forbidden: Only the Project Owner can archive this project' });
    }
  }

  // Prevent overriding project progress manually; progress is calculated from tasks
  const updates = { ...req.body };
  delete updates.progress;

  const updated = await updateProject(id, updates);
  if (!updated) return res.status(404).json({ message: 'Project not found' });

  await recalculateProjectProgress(id);
  const refreshed = await getProjectById(id);
  return res.json(refreshed);
}

export async function deleteProjectHandler(req: AuthenticatedRequest, res: Response) {
  const id = req.params.id;
  const existing = await getProjectById(id);
  if (!existing) return res.status(404).json({ message: 'Project not found' });

  // Req 7: Only Owner (or system admin) can delete
  if (req.user) {
    const userRole = getUserProjectRole(existing, req.user);
    if (userRole !== 'Owner' && req.user.role !== 'ROLE_ADMIN') {
      return res.status(403).json({ message: 'Forbidden: Only the Project Owner can delete this project' });
    }
  }

  // Cascade: remove all tasks, invitations, and notifications linked to this project
  const success = await cascadeDeleteProject(id);
  if (!success) return res.status(404).json({ message: 'Project not found' });
  return res.status(204).send();
}

/* Req 8: Project Invitations */
export async function createProjectInvitationHandler(req: AuthenticatedRequest, res: Response) {
  const projectId = req.params.id;
  const { emailOrUsername, role } = req.body;

  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
  if (!emailOrUsername || !emailOrUsername.trim()) {
    return res.status(400).json({ message: 'Recipient email or username is required' });
  }

  const projectRole: ProjectRole = ['Manager', 'Member', 'Viewer'].includes(role) ? role : 'Member';

  const project = await getProjectById(projectId);
  if (!project) return res.status(404).json({ message: 'Project not found' });

  // Permission check: Sender must be Owner or Manager
  const senderRole = getUserProjectRole(project, req.user);
  if (senderRole !== 'Owner' && senderRole !== 'Manager' && req.user.role !== 'ROLE_ADMIN') {
    return res.status(403).json({ message: 'Forbidden: Only Project Owners and Managers can invite members' });
  }

  // Find recipient user
  const term = emailOrUsername.trim().toLowerCase();
  const allUsers = await getAllUsers();
  const targetUser = allUsers.find(
    (u) => u.email.toLowerCase() === term || u.username.toLowerCase() === term || u.fullName.toLowerCase() === term
  );

  if (!targetUser) {
    return res.status(404).json({ message: `No registered user found matching "${emailOrUsername}"` });
  }

  // Prevent duplicate membership
  const isAlreadyMember = (project.members || []).some(
    (m) => m === targetUser.fullName || m.toLowerCase() === targetUser.username.toLowerCase()
  ) || (project.projectMembers || []).some(
    (pm) => pm.userId === targetUser.id || pm.username.toLowerCase() === targetUser.username.toLowerCase()
  );

  if (isAlreadyMember) {
    return res.status(400).json({ message: `"${targetUser.fullName}" is already a member of this project` });
  }

  // Prevent duplicate pending invitations
  const pendingInvites = await getInvitationsByProjectId(projectId);
  const alreadyInvited = pendingInvites.some(
    (inv) => inv.status === 'Pending' && (inv.invitedUserId === targetUser.id || inv.invitedUserEmail.toLowerCase() === targetUser.email.toLowerCase())
  );

  if (alreadyInvited) {
    return res.status(400).json({ message: `An active pending invitation has already been sent to "${targetUser.fullName}"` });
  }

  const invitation = await createProjectInvitation({
    projectId,
    projectName: project.name,
    invitedUserId: targetUser.id,
    invitedUserEmail: targetUser.email,
    invitedUserName: targetUser.username,
    invitedUserFullName: targetUser.fullName,
    inviterId: req.user.id,
    inviterName: req.user.fullName || req.user.username,
    role: projectRole,
    status: 'Pending',
  });

  // Notify recipient
  await createNotification({
    type: 'project_invitation',
    title: 'Project Invitation',
    message: `${req.user.fullName || req.user.username} invited you to join "${project.name}" as a ${projectRole}.`,
    userId: targetUser.id,
    projectId,
    invitationId: invitation.id,
  });

  return res.status(201).json(invitation);
}

export async function getProjectInvitationsHandler(req: AuthenticatedRequest, res: Response) {
  const projectId = req.params.id;
  const project = await getProjectById(projectId);
  if (!project) return res.status(404).json({ message: 'Project not found' });

  if (req.user) {
    const role = getUserProjectRole(project, req.user);
    if (role !== 'Owner' && role !== 'Manager' && req.user.role !== 'ROLE_ADMIN') {
      return res.status(403).json({ message: 'Forbidden' });
    }
  }

  const invitations = await getInvitationsByProjectId(projectId);
  return res.json(invitations);
}

export async function cancelProjectInvitationHandler(req: AuthenticatedRequest, res: Response) {
  const id = req.params.id;
  const invitation = await getInvitationById(id);
  if (!invitation) return res.status(404).json({ message: 'Invitation not found' });

  const project = await getProjectById(invitation.projectId);
  if (project && req.user) {
    const role = getUserProjectRole(project, req.user);
    if (role !== 'Owner' && role !== 'Manager' && req.user.role !== 'ROLE_ADMIN') {
      return res.status(403).json({ message: 'Forbidden: Cannot cancel this invitation' });
    }
  }

  await cancelProjectInvitation(id);
  return res.json({ success: true, message: 'Invitation cancelled' });
}

export async function getMyInvitationsHandler(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
  const invitations = await getInvitationsForUser(req.user.id, req.user.email, req.user.username);
  return res.json(invitations);
}

export async function respondToInvitationHandler(req: AuthenticatedRequest, res: Response) {
  const id = req.params.id;
  const { action } = req.body; // 'accept' | 'decline'

  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
  if (!['accept', 'decline'].includes(action)) {
    return res.status(400).json({ message: 'Action must be "accept" or "decline"' });
  }

  const invitation = await getInvitationById(id);
  if (!invitation) return res.status(404).json({ message: 'Invitation not found' });

  if (invitation.status !== 'Pending') {
    return res.status(400).json({ message: `Invitation is already ${invitation.status}` });
  }

  // Must be the invited user
  const isRecipient =
    invitation.invitedUserId === req.user.id ||
    invitation.invitedUserEmail.toLowerCase() === req.user.email.toLowerCase() ||
    invitation.invitedUserName.toLowerCase() === req.user.username.toLowerCase();

  if (!isRecipient && req.user.role !== 'ROLE_ADMIN') {
    return res.status(403).json({ message: 'Forbidden: This invitation was not addressed to you' });
  }

  if (action === 'accept') {
    await updateInvitationStatus(id, 'Accepted');

    // Add user to project
    await addProjectMember(invitation.projectId, {
      userId: req.user.id,
      username: req.user.username,
      fullName: req.user.fullName,
      role: invitation.role,
      joinedAt: new Date().toISOString(),
    });

    // Notify the inviter
    if (invitation.inviterId) {
      await createNotification({
        type: 'project_created',
        title: 'Invitation Accepted',
        message: `${req.user.fullName} accepted your invitation to join "${invitation.projectName}".`,
        userId: invitation.inviterId,
        projectId: invitation.projectId,
      });
    }

    const updatedProject = await getProjectById(invitation.projectId);
    return res.json({ success: true, message: 'Invitation accepted', project: updatedProject });
  } else {
    await updateInvitationStatus(id, 'Declined');
    return res.json({ success: true, message: 'Invitation declined' });
  }
}

/* Notifications */
export async function getNotificationsHandler(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
  const notifs = await getNotifications(req.user.id);
  return res.json(notifs);
}

export async function markNotificationReadHandler(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
  const id = req.params.id;
  // Verify ownership: only fetch notifications belonging to this user
  const userNotifs = await getNotifications(req.user.id);
  const owns = userNotifs.some((n) => n.id === id);
  if (!owns) return res.status(403).json({ message: 'Forbidden' });
  await markNotificationRead(id);
  return res.json({ success: true });
}

export async function deleteNotificationHandler(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
  const id = req.params.id;
  // Verify ownership: only fetch notifications belonging to this user
  const userNotifs = await getNotifications(req.user.id);
  const owns = userNotifs.some((n) => n.id === id);
  if (!owns) return res.status(403).json({ message: 'Forbidden' });
  await deleteNotification(id);
  return res.status(204).send();
}

export async function clearAllNotificationsHandler(req: AuthenticatedRequest, res: Response) {
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
  await clearAllNotifications(req.user.id);
  return res.json({ success: true });
}

export async function getAnalyticsDashboardHandler(_req: AuthenticatedRequest, res: Response) {
  const stats = await getDashboardStats();
  return res.json(stats);
}
