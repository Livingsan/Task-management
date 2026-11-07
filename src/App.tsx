import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { MyTasks } from './components/MyTasks';
import { TaskBoard } from './components/TaskBoard';
import { TaskList } from './components/TaskList';
import { TaskCalendar } from './components/TaskCalendar';
import { Projects } from './components/Projects';
import { Reports } from './components/Reports';
import { Notifications } from './components/Notifications';
import { Profile } from './components/Profile';
import { Settings } from './components/Settings';
import { AdminPanel } from './components/AdminPanel';

import { TaskModal } from './components/TaskModal';
import { TaskDetailModal } from './components/TaskDetailModal';
import { AuthModal } from './components/AuthModal';

import { Task, TaskInput, TaskStatus, TaskPriority, DashboardStats, User, AuthResponse, AppView, Project, Notification, Subtask } from './types';
import { CheckCircle2 } from 'lucide-react';

export default function App() {
  const [currentView, setCurrentView] = useState<AppView>('dashboard');
  
  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [jwtToken, setJwtToken] = useState<string | null>(localStorage.getItem('taskflow_jwt'));
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Filter & Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<TaskStatus | 'ALL'>('ALL');
  const [selectedPriority, setSelectedPriority] = useState<TaskPriority | 'ALL'>('ALL');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  // Tasks, Projects, Notifications, Stats state
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(false);

  // Modal states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [inspectingTask, setInspectingTask] = useState<Task | null>(null);
  const [createModalDefaultStatus, setCreateModalDefaultStatus] = useState<TaskStatus>('TODO');
  const [createModalDefaultDate, setCreateModalDefaultDate] = useState<string | undefined>(undefined);
  const [authModalInitialView, setAuthModalInitialView] = useState<'login' | 'signup'>('login');

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Perform session verification on initial load & token change (NO auto-login)
  useEffect(() => {
    const verifySession = async () => {
      if (jwtToken) {
        try {
          const res = await fetch('/api/v1/auth/me', {
            headers: { Authorization: `Bearer ${jwtToken}` },
          });
          if (res.ok) {
            const data = await res.json();
            setUser(data.user);
          } else {
            localStorage.removeItem('taskflow_jwt');
            setJwtToken(null);
            setUser(null);
            setAuthModalInitialView('login');
            setIsAuthModalOpen(true);
          }
        } catch (err) {
          console.error('Session error:', err);
          localStorage.removeItem('taskflow_jwt');
          setJwtToken(null);
          setUser(null);
          setAuthModalInitialView('login');
          setIsAuthModalOpen(true);
        }
      } else {
        setUser(null);
        setAuthModalInitialView('login');
        setIsAuthModalOpen(true);
      }
    };

    verifySession();
  }, [jwtToken]);

  // Fetch Data from REST API
  const fetchAllData = useCallback(async () => {
    if (!jwtToken) return;
    setLoading(true);

    try {
      const queryParams = new URLSearchParams();
      if (searchQuery) queryParams.append('search', searchQuery);
      if (selectedStatus !== 'ALL') queryParams.append('status', selectedStatus);
      if (selectedPriority !== 'ALL') queryParams.append('priority', selectedPriority);
      if (selectedCategory !== 'ALL') queryParams.append('category', selectedCategory);

      const [tasksRes, projectsRes, notifsRes, statsRes] = await Promise.all([
        fetch(`/api/v1/tasks?${queryParams.toString()}`, {
          headers: { Authorization: `Bearer ${jwtToken}` },
        }),
        fetch('/api/v1/projects', {
          headers: { Authorization: `Bearer ${jwtToken}` },
        }),
        fetch('/api/v1/notifications', {
          headers: { Authorization: `Bearer ${jwtToken}` },
        }),
        fetch('/api/v1/analytics/dashboard', {
          headers: { Authorization: `Bearer ${jwtToken}` },
        }),
      ]);

      if (tasksRes.ok) {
        const taskData = await tasksRes.json();
        setTasks(taskData.content || []);
      }

      if (projectsRes.ok) {
        const projData = await projectsRes.json();
        setProjects(projData || []);
      }

      if (notifsRes.ok) {
        const notifData = await notifsRes.json();
        setNotifications(notifData || []);
      }

      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData);
      }
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
    }
  }, [jwtToken, searchQuery, selectedStatus, selectedPriority, selectedCategory]);

  useEffect(() => {
    if (jwtToken) {
      fetchAllData();
    }
    const handleRefresh = () => {
      if (jwtToken) fetchAllData();
    };
    window.addEventListener('taskflow:refresh', handleRefresh);
    return () => window.removeEventListener('taskflow:refresh', handleRefresh);
  }, [jwtToken, fetchAllData]);

  // Auth Handlers
  const handleOpenAuthModal = (view: 'login' | 'signup' = 'login') => {
    setAuthModalInitialView(view);
    setIsAuthModalOpen(true);
  };

  const handleLoginSuccess = (authData: AuthResponse) => {
    setJwtToken(authData.token);
    setUser(authData.user);
    localStorage.setItem('taskflow_jwt', authData.token);
    setIsAuthModalOpen(false);
    showToast(`Welcome back, ${authData.user.fullName}!`);
  };

  const handleLogout = () => {
    setUser(null);
    setJwtToken(null);
    localStorage.removeItem('taskflow_jwt');
    try {
      sessionStorage.clear();
      document.cookie.split(';').forEach((c) => {
        document.cookie = c.replace(/^ +/, '').replace(/=.*/, '=;expires=' + new Date().toUTCString() + ';path=/');
      });
    } catch (e) {
      console.error(e);
    }
    setTasks([]);
    setProjects([]);
    setNotifications([]);
    setStats(null);
    setAuthModalInitialView('login');
    setIsAuthModalOpen(true);
    showToast('Logged out successfully. Please sign in to continue.');
  };

  // Task Mutation Handlers
  const handleCreateOrUpdateTask = async (taskPayload: TaskInput) => {
    if (!jwtToken) {
      setIsAuthModalOpen(true);
      return;
    }

    try {
      if (editingTask) {
        const res = await fetch(`/api/v1/tasks/${editingTask.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify(taskPayload),
        });

        if (res.ok) {
          const updatedTask = await res.json();
          setTasks((prev) => prev.map((t) => (t.id === updatedTask.id ? updatedTask : t)));
          showToast('Task updated successfully.');
          setEditingTask(null);
          fetchAllData();
        } else {
          const errData = await res.json().catch(() => ({}));
          showToast(errData.message || 'Failed to update task');
        }
      } else {
        const res = await fetch('/api/v1/tasks', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify(taskPayload),
        });

        if (res.ok) {
          const newTask = await res.json();
          setTasks((prev) => [newTask, ...prev]);
          showToast('New task created.');
          setInspectingTask(newTask);
          fetchAllData();
        } else {
          const errData = await res.json().catch(() => ({}));
          showToast(errData.message || 'Failed to create task');
        }
      }
    } catch (err) {
      showToast('Error saving task');
    }
  };

  const handleDuplicateTask = async (task: Task) => {
    if (!jwtToken) return;
    const duplicatePayload: TaskInput = {
      title: `${task.title} (Copy)`,
      description: task.description,
      status: 'TODO',
      priority: task.priority,
      category: task.category,
      dueDate: task.dueDate,
      assignedTo: task.assignedTo,
      tags: task.tags,
      estimatedHours: task.estimatedHours,
      subtasks: task.subtasks,
    };
    handleCreateOrUpdateTask(duplicatePayload);
  };

  const handleUpdateTaskStatus = async (taskId: string, newStatus: TaskStatus) => {
    if (!jwtToken) return;

    try {
      const res = await fetch(`/api/v1/tasks/${taskId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        showToast(`Task status updated to ${newStatus}`);
        fetchAllData();
        if (inspectingTask && inspectingTask.id === taskId) {
          setInspectingTask((prev) => (prev ? { ...prev, status: newStatus } : null));
        }
      }
    } catch (err) {
      showToast('Failed to update task status');
    }
  };

  const handleUpdateSubtasks = async (taskId: string, updatedSubtasks: Subtask[]) => {
    if (!jwtToken) return;

    try {
      const res = await fetch(`/api/v1/tasks/${taskId}/subtasks`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ subtasks: updatedSubtasks }),
      });

      if (res.ok) {
        fetchAllData();
        if (inspectingTask && inspectingTask.id === taskId) {
          setInspectingTask((prev) => (prev ? { ...prev, subtasks: updatedSubtasks } : null));
        }
      }
    } catch (err) {
      console.error('Failed to update subtasks:', err);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!jwtToken) return;

    try {
      const res = await fetch(`/api/v1/tasks/${taskId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${jwtToken}` },
      });

      if (res.ok || res.status === 204) {
        showToast('Task deleted successfully.');
        fetchAllData();
      }
    } catch (err) {
      showToast('Error deleting task');
    }
  };

  const handleArchiveTask = async (taskId: string) => {
    if (!jwtToken) return;
    try {
      const res = await fetch(`/api/v1/tasks/${taskId}/archive`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${jwtToken}` },
      });
      if (res.ok) {
        showToast('Task archived.');
        fetchAllData();
      }
    } catch (e) {
      showToast('Error archiving task');
    }
  };

  const handleRestoreTask = async (taskId: string) => {
    if (!jwtToken) return;
    try {
      const res = await fetch(`/api/v1/tasks/${taskId}/restore`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${jwtToken}` },
      });
      if (res.ok) {
        showToast('Task restored.');
        fetchAllData();
      }
    } catch (e) {
      showToast('Error restoring task');
    }
  };

  const handleBulkDelete = async (ids: string[]) => {
    if (!jwtToken || ids.length === 0) return;
    try {
      const res = await fetch('/api/v1/tasks/bulk-delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ ids }),
      });
      if (res.ok) {
        showToast(`${ids.length} tasks deleted.`);
        fetchAllData();
      }
    } catch (e) {
      showToast('Bulk delete failed');
    }
  };

  const handleBulkUpdateStatus = async (ids: string[], status: TaskStatus) => {
    if (!jwtToken || ids.length === 0) return;
    try {
      const res = await fetch('/api/v1/tasks/bulk-status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ ids, status }),
      });
      if (res.ok) {
        showToast(`${ids.length} tasks set to ${status}.`);
        fetchAllData();
      }
    } catch (e) {
      showToast('Bulk status update failed');
    }
  };

  /* Project Handlers */
  const handleCreateProject = async (projectData: Partial<Project>) => {
    if (!jwtToken) return;
    try {
      const res = await fetch('/api/v1/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify(projectData),
      });
      if (res.ok) {
        const newProj = await res.json();
        setProjects((prev) => [newProj, ...prev]);
        showToast('New project created!');
        fetchAllData();
      }
    } catch (e) {
      showToast('Failed to create project');
    }
  };

  const handleUpdateProject = async (id: string, updates: Partial<Project>) => {
    if (!jwtToken) return;
    try {
      const res = await fetch(`/api/v1/projects/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify(updates),
      });
      if (res.ok) {
        const updatedProj = await res.json();
        setProjects((prev) => prev.map((p) => (p.id === updatedProj.id ? updatedProj : p)));
        showToast('Project updated!');
        fetchAllData();
      }
    } catch (e) {
      showToast('Failed to update project');
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!jwtToken) return;
    try {
      const res = await fetch(`/api/v1/projects/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${jwtToken}` },
      });
      if (res.ok || res.status === 204) {
        showToast('Project deleted.');
        fetchAllData();
      }
    } catch (e) {
      showToast('Failed to delete project');
    }
  };

  /* Notifications Handlers */
  const handleMarkNotificationRead = async (id: string) => {
    if (!jwtToken) return;
    try {
      await fetch(`/api/v1/notifications/${id}/read`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${jwtToken}` },
      });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteNotification = async (id: string) => {
    if (!jwtToken) return;
    try {
      await fetch(`/api/v1/notifications/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${jwtToken}` },
      });
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } catch (e) {
      console.error(e);
    }
  };

  const handleClearAllNotifications = async () => {
    if (!jwtToken) return;
    try {
      await fetch('/api/v1/notifications', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${jwtToken}` },
      });
      setNotifications([]);
      showToast('Notifications cleared');
    } catch (e) {
      console.error(e);
    }
  };

  /* Profile Handlers */
  const handleUpdateProfile = async (updates: { fullName?: string; phone?: string; avatarUrl?: string }) => {
    if (!jwtToken) return;
    try {
      const res = await fetch('/api/v1/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify(updates),
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        showToast('Profile updated!');
      }
    } catch (e) {
      showToast('Failed to update profile');
    }
  };

  const handleChangePassword = async (currentPassword: string, newPassword: string): Promise<boolean> => {
    if (!jwtToken) return false;
    try {
      const res = await fetch('/api/v1/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      return res.ok;
    } catch (e) {
      return false;
    }
  };

  const categoriesList = Array.from(new Set(tasks.map((t) => t.category))).filter(Boolean);
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen bg-slate-950 dark:bg-slate-950 light:bg-[#F5F3FF] text-slate-100 dark:text-slate-100 light:text-slate-900 flex flex-col font-sans selection:bg-purple-600 selection:text-white transition-colors">
      
      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 dark:bg-emerald-500 dark:text-slate-950 light:bg-purple-600 light:text-white px-4 py-2.5 rounded-xl font-bold text-xs shadow-2xl flex items-center gap-2 animate-bounce">
          <CheckCircle2 className="w-4 h-4 stroke-[3]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Navbar */}
      <Navbar
        user={user}
        currentView={currentView}
        setCurrentView={setCurrentView}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onOpenCreateModal={() => {
          if (!user) { handleOpenAuthModal('login'); return; }
          setEditingTask(null);
          setCreateModalDefaultStatus('TODO');
          setIsCreateModalOpen(true);
        }}
        onLogout={handleLogout}
        onOpenAuthModal={handleOpenAuthModal}
        unreadNotificationCount={unreadCount}
      />

      {/* Main Container */}
      <div className="flex flex-1 max-w-7xl w-full mx-auto">
        
        {/* Left Sidebar */}
        <Sidebar
          currentView={currentView}
          setCurrentView={setCurrentView}
          selectedStatus={selectedStatus}
          setSelectedStatus={setSelectedStatus}
          selectedPriority={selectedPriority}
          setSelectedPriority={setSelectedPriority}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          categories={categoriesList}
          user={user}
          unreadNotificationCount={unreadCount}
        />

        {/* Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {!user ? (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 space-y-6 bg-slate-900/60 dark:bg-slate-900/60 light:bg-white rounded-3xl border border-slate-800 dark:border-slate-800 light:border-purple-100 shadow-xl my-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-emerald-500 flex items-center justify-center text-white shadow-xl animate-pulse">
                <CheckCircle2 className="w-9 h-9 stroke-[2.5]" />
              </div>
              <div className="space-y-2 max-w-md">
                <h2 className="text-2xl font-bold text-slate-100 dark:text-slate-100 light:text-slate-900">Authentication Required</h2>
                <p className="text-xs text-slate-400 dark:text-slate-400 light:text-slate-600">
                  Please sign in to access your enterprise workspace, projects, tasks, Kanban boards, and local AI tools.
                </p>
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => handleOpenAuthModal('login')}
                  className="px-6 py-2.5 bg-slate-800 dark:bg-slate-800 light:bg-purple-100 text-slate-200 dark:text-slate-200 light:text-purple-800 hover:bg-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  Log In
                </button>
                <button
                  onClick={() => handleOpenAuthModal('signup')}
                  className="px-6 py-2.5 dark:bg-emerald-500 dark:text-slate-950 light:bg-purple-600 light:text-white font-bold text-xs rounded-xl shadow-lg transition cursor-pointer hover:opacity-90"
                >
                  Sign Up (Create Account)
                </button>
              </div>
            </div>
          ) : (
            <>
              {currentView === 'dashboard' && (
                <Dashboard
                  stats={stats}
                  recentTasks={tasks}
                  onOpenCreateModal={() => {
                    setEditingTask(null);
                    setCreateModalDefaultStatus('TODO');
                    setIsCreateModalOpen(true);
                  }}
                  onSelectTask={(task) => setInspectingTask(task)}
                  onNavigateToView={(v) => setCurrentView(v)}
                />
              )}

              {currentView === 'mytasks' && (
                <MyTasks
                  user={user}
                  tasks={tasks}
                  onSelectTask={(task) => setInspectingTask(task)}
                  onEditTask={(task) => {
                    setEditingTask(task);
                    setIsCreateModalOpen(true);
                  }}
                  onDeleteTask={handleDeleteTask}
                  onUpdateStatus={handleUpdateTaskStatus}
                  onOpenCreateModal={() => {
                    setEditingTask(null);
                    setCreateModalDefaultStatus('TODO');
                    setIsCreateModalOpen(true);
                  }}
                  onDuplicateTask={handleDuplicateTask}
                  onArchiveTask={handleArchiveTask}
                  onRestoreTask={handleRestoreTask}
                />
              )}

              {currentView === 'kanban' && (
                <TaskBoard
                  tasks={tasks}
                  onOpenCreateModalWithStatus={(st) => {
                    setEditingTask(null);
                    setCreateModalDefaultStatus(st);
                    setIsCreateModalOpen(true);
                  }}
                  onSelectTask={(task) => setInspectingTask(task)}
                  onUpdateStatus={handleUpdateTaskStatus}
                  onDeleteTask={handleDeleteTask}
                />
              )}

              {currentView === 'list' && (
                <TaskList
                  tasks={tasks}
                  onSelectTask={(task) => setInspectingTask(task)}
                  onEditTask={(task) => {
                    setEditingTask(task);
                    setIsCreateModalOpen(true);
                  }}
                  onDeleteTask={handleDeleteTask}
                  onUpdateStatus={handleUpdateTaskStatus}
                  onOpenCreateModal={() => {
                    setEditingTask(null);
                    setCreateModalDefaultStatus('TODO');
                    setIsCreateModalOpen(true);
                  }}
                  onBulkDelete={handleBulkDelete}
                  onBulkUpdateStatus={handleBulkUpdateStatus}
                />
              )}

              {currentView === 'calendar' && (
                <TaskCalendar
                  tasks={tasks}
                  onSelectTask={(task) => setInspectingTask(task)}
                  onOpenCreateModalWithDate={(dateStr) => {
                    setEditingTask(null);
                    setCreateModalDefaultDate(dateStr);
                    setIsCreateModalOpen(true);
                  }}
                />
              )}

              {currentView === 'projects' && (
                <Projects
                  user={user}
                  projects={projects}
                  tasks={tasks}
                  onCreateProject={handleCreateProject}
                  onUpdateProject={handleUpdateProject}
                  onDeleteProject={handleDeleteProject}
                  onSelectTask={(task) => setInspectingTask(task)}
                />
              )}

              {currentView === 'reports' && (
                <Reports
                  stats={stats}
                  tasks={tasks}
                  projects={projects}
                />
              )}

              {currentView === 'notifications' && (
                <Notifications
                  notifications={notifications}
                  onMarkRead={handleMarkNotificationRead}
                  onDeleteNotification={handleDeleteNotification}
                  onClearAll={handleClearAllNotifications}
                />
              )}

              {currentView === 'profile' && (
                <Profile
                  user={user}
                  onUpdateProfile={handleUpdateProfile}
                  onChangePassword={handleChangePassword}
                />
              )}

              {currentView === 'settings' && (
                <Settings />
              )}

              {currentView === 'admin' && (
                user.role === 'ROLE_ADMIN' ? (
                  <AdminPanel
                    currentUser={user}
                    tasks={tasks}
                    projects={projects}
                    onDeleteProject={handleDeleteProject}
                    onUpdateProject={handleUpdateProject}
                  />
                ) : (
                  <div className="p-8 text-center bg-rose-500/10 border border-rose-500/30 rounded-2xl text-rose-400 font-bold text-sm">
                    Access Denied. Administrator privileges (ROLE_ADMIN) are required to view this panel.
                  </div>
                )
              )}
            </>
          )}
        </main>

      </div>

      {/* Modals */}
      <TaskModal
        isOpen={isCreateModalOpen}
        onClose={() => {
          setIsCreateModalOpen(false);
          setEditingTask(null);
          setCreateModalDefaultDate(undefined);
        }}
        onSubmit={handleCreateOrUpdateTask}
        initialTask={editingTask}
        defaultStatus={createModalDefaultStatus}
        projects={projects}
      />

      <TaskDetailModal
        task={inspectingTask}
        onClose={() => setInspectingTask(null)}
        onEdit={(task) => {
          setInspectingTask(null);
          setEditingTask(task);
          setIsCreateModalOpen(true);
        }}
        onDelete={(taskId) => {
          handleDeleteTask(taskId);
          setInspectingTask(null);
        }}
        onUpdateSubtasks={handleUpdateSubtasks}
        onUpdateStatus={handleUpdateTaskStatus}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => {
          if (user) setIsAuthModalOpen(false);
        }}
        onLoginSuccess={handleLoginSuccess}
        initialView={authModalInitialView}
      />

    </div>
  );
}
