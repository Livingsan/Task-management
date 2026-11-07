import React, { useState, useEffect } from 'react';
import {
  FolderKanban,
  Plus,
  Users,
  Calendar,
  BarChart3,
  Edit2,
  Trash2,
  Archive,
  CheckCircle2,
  Clock,
  Layers,
  Activity,
  FileText,
  Settings as SettingsIcon,
  X,
  UserPlus,
  Palette,
  Target,
  Server,
  Smartphone,
  Globe,
  Shield,
  Zap,
  Database,
  Code,
  Layout,
  Box,
  Mail,
  Check,
  AlertTriangle,
  UserCheck,
} from 'lucide-react';
import { Project, Task, User, UserDirectoryEntry, ProjectRole, ProjectInvitation } from '../types';

interface ProjectsProps {
  user: User | null;
  projects: Project[];
  tasks: Task[];
  onCreateProject: (projectData: Partial<Project>) => void;
  onUpdateProject: (id: string, updates: Partial<Project>) => void;
  onDeleteProject: (id: string) => void;
  onSelectTask: (task: Task) => void;
}

const ICON_OPTIONS = [
  { name: 'FolderKanban', icon: FolderKanban },
  { name: 'Server', icon: Server },
  { name: 'Smartphone', icon: Smartphone },
  { name: 'Globe', icon: Globe },
  { name: 'Shield', icon: Shield },
  { name: 'Zap', icon: Zap },
  { name: 'Database', icon: Database },
  { name: 'Code', icon: Code },
  { name: 'Layout', icon: Layout },
  { name: 'Box', icon: Box },
  { name: 'Target', icon: Target },
  { name: 'Layers', icon: Layers },
];

const COLOR_OPTIONS = ['#7C3AED', '#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#EC4899', '#06B6D4', '#8B5CF6', '#14B8A6', '#F97316'];

const STATUS_OPTIONS: Array<{ value: Project['status']; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'on-hold', label: 'On Hold' },
  { value: 'completed', label: 'Completed' },
  { value: 'archived', label: 'Archived' },
];

function getIconComponent(iconName: string) {
  const found = ICON_OPTIONS.find((i) => i.name === iconName);
  return found ? found.icon : FolderKanban;
}

export const Projects: React.FC<ProjectsProps> = ({
  user,
  projects,
  tasks,
  onCreateProject,
  onUpdateProject,
  onDeleteProject,
  onSelectTask,
}) => {
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'tasks' | 'members' | 'files' | 'activity' | 'settings'>('overview');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  // Invitations State (Req 8)
  const [projectInvitations, setProjectInvitations] = useState<ProjectInvitation[]>([]);
  const [myInvitations, setMyInvitations] = useState<ProjectInvitation[]>([]);
  const [inviteUserEmail, setInviteUserEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<ProjectRole>('Member');
  const [inviteLoading, setInviteLoading] = useState(false);
  const [systemUsers, setSystemUsers] = useState<UserDirectoryEntry[]>([]);

  // Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState<Project['status']>('active');
  const [color, setColor] = useState('#7C3AED');
  const [icon, setIcon] = useState('FolderKanban');

  // Keep selectedProject in sync with fresh data from props
  useEffect(() => {
    if (selectedProject) {
      const fresh = projects.find((p) => p.id === selectedProject.id);
      if (fresh) setSelectedProject(fresh);
      else setSelectedProject(null);
    }
  }, [projects]);

  // Load system users for invitation dropdown
  useEffect(() => {
    const fetchUsers = async () => {
      const token = localStorage.getItem('taskflow_jwt');
      if (!token) return;
      try {
        const res = await fetch('/api/v1/users/directory', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setSystemUsers(data);
        }
      } catch {
        // Non-fatal: user list is for invitation dropdown only
      }
    };
    fetchUsers();
  }, []);

  // Fetch current user's invitations
  const fetchMyInvitations = async () => {
    const token = localStorage.getItem('taskflow_jwt');
    if (!token) return;
    try {
      const res = await fetch('/api/v1/invitations/my', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setMyInvitations(data);
      }
    } catch {
      // Non-fatal: invitations badge will just be empty
    }
  };

  useEffect(() => {
    fetchMyInvitations();
  }, [user]);

  // Fetch project invitations when a project is selected
  useEffect(() => {
    const fetchProjInvites = async (projId: string) => {
      const token = localStorage.getItem('taskflow_jwt');
      if (!token) return;
      try {
        const res = await fetch(`/api/v1/projects/${projId}/invitations`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setProjectInvitations(data);
        }
      } catch {
        // Non-fatal: invitation list will be empty
      }
    };

    if (selectedProject) {
      fetchProjInvites(selectedProject.id);
    } else {
      setProjectInvitations([]);
    }
  }, [selectedProject?.id]);

  // Req 7: Get user's role in a project
  const getUserRoleInProject = (proj: Project): ProjectRole => {
    if (!user) return 'Viewer';
    if (user.role === 'ROLE_ADMIN') return 'Owner';
    if (proj.createdBy === user.username || proj.createdBy === user.id) return 'Owner';
    const pm = proj.projectMembers?.find(
      (m) => (m.userId && m.userId === user.id) || m.username === user.username || m.fullName === user.fullName
    );
    if (pm) return pm.role;
    if (proj.members?.includes(user.fullName) || proj.members?.includes(user.username)) {
      return 'Member';
    }
    return 'Viewer';
  };

  const currentProjectRole: ProjectRole = selectedProject ? getUserRoleInProject(selectedProject) : 'Viewer';
  const isOwner = currentProjectRole === 'Owner';
  const isManagerOrOwner = currentProjectRole === 'Owner' || currentProjectRole === 'Manager';

  // Req 6: Calculate project progress from its tasks
  const getProjectProgress = (projId: string): number => {
    const pTasks = tasks.filter((t) => t.projectId === projId && !t.archived);
    if (pTasks.length === 0) return 0;
    const completed = pTasks.filter((t) => t.status === 'COMPLETED').length;
    return Math.round((completed / pTasks.length) * 100);
  };

  const resetForm = () => {
    setName('');
    setDescription('');
    setStartDate('');
    setEndDate('');
    setStatus('active');
    setColor('#7C3AED');
    setIcon('FolderKanban');
  };

  const loadFormFromProject = (p: Project) => {
    setName(p.name);
    setDescription(p.description || '');
    setStartDate(p.startDate || '');
    setEndDate(p.endDate || '');
    setStatus(p.status);
    setColor(p.color || '#7C3AED');
    setIcon(p.icon || 'FolderKanban');
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onCreateProject({
      name: name.trim(),
      description,
      startDate: startDate || new Date().toISOString().split('T')[0],
      endDate: endDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      status,
      color,
      icon,
    });

    resetForm();
    setIsCreateModalOpen(false);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !name.trim()) return;

    onUpdateProject(selectedProject.id, {
      name: name.trim(),
      description,
      startDate,
      endDate,
      status,
      color,
      icon,
    });

    setIsEditModalOpen(false);
  };

  // Req 8: Send Invitation
  const handleSendInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !inviteUserEmail.trim()) return;

    const token = localStorage.getItem('taskflow_jwt');
    if (!token) return;

    setInviteLoading(true);
    try {
      const res = await fetch(`/api/v1/projects/${selectedProject.id}/invitations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          emailOrUsername: inviteUserEmail.trim(),
          role: inviteRole,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.message || 'Failed to send invitation');
        return;
      }

      setProjectInvitations((prev) => [data, ...prev]);
      setIsInviteModalOpen(false);
      setInviteUserEmail('');
      alert(`Invitation successfully sent to ${data.invitedUserFullName || inviteUserEmail}!`);
    } catch {
      alert('Error sending invitation');
    } finally {
      setInviteLoading(false);
    }
  };

  // Cancel invitation
  const handleCancelInvitation = async (inviteId: string) => {
    const token = localStorage.getItem('taskflow_jwt');
    if (!token) return;
    try {
      const res = await fetch(`/api/v1/projects/invitations/${inviteId}/cancel`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setProjectInvitations((prev) => prev.filter((i) => i.id !== inviteId));
      } else {
        alert('Failed to cancel invitation. Please try again.');
      }
    } catch {
      alert('Failed to cancel invitation. Please try again.');
    }
  };

  // Respond to invitation (Accept / Decline)
  const handleRespondInvitation = async (inviteId: string, action: 'accept' | 'decline') => {
    const token = localStorage.getItem('taskflow_jwt');
    if (!token) return;
    try {
      const res = await fetch(`/api/v1/invitations/${inviteId}/respond`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action }),
      });

      if (res.ok) {
        setMyInvitations((prev) => prev.filter((i) => i.id !== inviteId));
        alert(`Invitation ${action === 'accept' ? 'accepted' : 'declined'} successfully!`);
        window.location.reload();
      } else {
        const err = await res.json();
        alert(err.message || 'Action failed');
      }
    } catch {
      alert('Failed to respond to invitation. Please try again.');
    }
  };

  const handleArchiveProject = (id: string) => {
    onUpdateProject(id, { status: 'archived' });
  };

  const handleConfirmDelete = (id: string) => {
    onDeleteProject(id);
    setDeleteConfirm(null);
    if (selectedProject?.id === id) setSelectedProject(null);
  };

  const projectTasks = selectedProject
    ? tasks.filter((t) => t.projectId === selectedProject.id && !t.archived)
    : [];

  const calculatedProgress = selectedProject ? getProjectProgress(selectedProject.id) : 0;

  const statusColor = (s: Project['status']) => {
    switch (s) {
      case 'active':
        return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
      case 'completed':
        return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
      case 'archived':
        return 'text-slate-400 bg-slate-500/10 border-slate-500/20';
      case 'on-hold':
        return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
      default:
        return 'text-purple-400 bg-purple-500/10 border-purple-500/20';
    }
  };

  const roleBadgeColor = (r: ProjectRole) => {
    switch (r) {
      case 'Owner':
        return 'bg-purple-500/20 text-purple-300 border-purple-500/40';
      case 'Manager':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/40';
      case 'Member':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
      case 'Viewer':
        return 'bg-slate-500/20 text-slate-300 border-slate-500/40';
      default:
        return 'bg-slate-800 text-slate-400';
    }
  };

  // Render Project Form
  const renderProjectForm = (isEdit: boolean) => (
    <form onSubmit={isEdit ? handleEditSubmit : handleCreateSubmit} className="space-y-4">
      <div>
        <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Project Name *</label>
        <input
          type="text"
          required
          placeholder="e.g., Mobile App V2 Release"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 dark:border-slate-700 light:border-purple-200 focus:outline-none focus:border-purple-500"
        />
      </div>

      <div>
        <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Description</label>
        <textarea
          rows={3}
          placeholder="Brief summary of project goals..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 dark:border-slate-700 light:border-purple-200 focus:outline-none focus:border-purple-500"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Start Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2 rounded-xl border border-slate-700 dark:border-slate-700 light:border-purple-200 focus:outline-none focus:border-purple-500"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">End Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2 rounded-xl border border-slate-700 dark:border-slate-700 light:border-purple-200 focus:outline-none focus:border-purple-500"
          />
        </div>
      </div>

      <div>
        <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Project Status</label>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as Project['status'])}
          className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2 rounded-xl border border-slate-700 dark:border-slate-700 light:border-purple-200 focus:outline-none focus:border-purple-500"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Color Picker */}
      <div>
        <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1.5 flex items-center gap-1.5">
          <Palette className="w-3.5 h-3.5" /> Project Color
        </label>
        <div className="flex gap-2 flex-wrap">
          {COLOR_OPTIONS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              className={`w-6 h-6 rounded-lg transition-transform ${color === c ? 'scale-125 ring-2 ring-white' : 'hover:scale-110'}`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2 border-t border-slate-800 dark:border-slate-800 light:border-purple-100">
        <button
          type="button"
          onClick={() => {
            if (isEdit) setIsEditModalOpen(false);
            else setIsCreateModalOpen(false);
          }}
          className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-semibold rounded-xl cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-xl shadow cursor-pointer"
        >
          {isEdit ? 'Save Changes' : 'Create Project'}
        </button>
      </div>
    </form>
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight dark:text-slate-100 light:text-slate-900 flex items-center gap-2">
            <FolderKanban className="w-6 h-6 dark:text-emerald-400 light:text-purple-500" />
            Project Hub
          </h1>
          <p className="text-xs dark:text-slate-400 light:text-slate-500 mt-1">
            Organize high-level enterprise initiatives, govern team access, and track milestones.
          </p>
        </div>

        <button
          onClick={() => {
            resetForm();
            setIsCreateModalOpen(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold shadow-lg transition cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Create Project
        </button>
      </div>

      {/* Req 8: My Pending Invitations Banner */}
      {myInvitations.length > 0 && (
        <div className="p-4 bg-purple-500/10 border border-purple-500/30 rounded-2xl space-y-3">
          <div className="flex items-center gap-2 font-bold text-xs text-purple-400">
            <Mail className="w-4 h-4" />
            <span>Pending Project Invitations ({myInvitations.length})</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {myInvitations.map((inv) => (
              <div key={inv.id} className="p-3 bg-slate-900/80 dark:bg-slate-900/80 light:bg-white rounded-xl border border-purple-500/20 flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-slate-100 dark:text-slate-100 light:text-slate-800">{inv.projectName}</div>
                  <div className="text-[11px] text-slate-400">
                    Invited by <strong className="text-slate-300">{inv.inviterName}</strong> as{' '}
                    <span className="text-purple-400 font-bold">{inv.role}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleRespondInvitation(inv.id, 'decline')}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    Decline
                  </button>
                  <button
                    onClick={() => handleRespondInvitation(inv.id, 'accept')}
                    className="px-2.5 py-1 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-bold shadow cursor-pointer flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" /> Accept
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main View: Project Detail or Grid */}
      {selectedProject ? (
        <div className="space-y-6 animate-fade-in">
          {/* Top Bar with Back Button */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSelectedProject(null)}
              className="text-xs font-semibold text-purple-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              ← Back to All Projects
            </button>

            {/* Req 7: User's Project Role Badge */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">Your Project Role:</span>
              <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border uppercase ${roleBadgeColor(currentProjectRole)}`}>
                {currentProjectRole}
              </span>
            </div>
          </div>

          {/* Project Header Card */}
          <div className="bg-slate-900 dark:bg-slate-900 light:bg-white p-6 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-100 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-white" style={{ backgroundColor: selectedProject.color }}>
                  {React.createElement(getIconComponent(selectedProject.icon), { className: 'w-6 h-6' })}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-100 dark:text-slate-100 light:text-slate-900">
                    {selectedProject.name}
                  </h2>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border capitalize ${statusColor(selectedProject.status)}`}>
                    {selectedProject.status}
                  </span>
                </div>
              </div>

              {/* Action Buttons (Req 7: Enforce Permissions) */}
              <div className="flex items-center gap-2">
                {isManagerOrOwner && (
                  <button
                    onClick={() => {
                      loadFormFromProject(selectedProject);
                      setIsEditModalOpen(true);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Edit
                  </button>
                )}
                {isOwner && (
                  <button
                    onClick={() => setDeleteConfirm(selectedProject.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white text-xs font-semibold rounded-xl transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                )}
              </div>
            </div>

            <p className="text-xs text-slate-400 dark:text-slate-400 light:text-slate-600">
              {selectedProject.description || 'No description provided.'}
            </p>

            {/* Sub-tabs */}
            <div className="flex border-b border-slate-800 dark:border-slate-800 light:border-purple-100 text-xs font-medium gap-4 pt-2 overflow-x-auto">
              {(['overview', 'tasks', 'members', 'files', 'activity', 'settings'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`pb-2 capitalize transition border-b-2 cursor-pointer ${
                    activeTab === tab
                      ? 'dark:border-emerald-400 dark:text-emerald-400 light:border-purple-600 light:text-purple-700 font-bold'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {/* Sub-tab Contents */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-slate-900 dark:bg-slate-900 light:bg-white p-5 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-100 space-y-2">
                <div className="text-xs text-slate-400">Total Project Tasks</div>
                <div className="text-2xl font-bold text-slate-100 dark:text-slate-100 light:text-slate-900">{projectTasks.length}</div>
              </div>
              <div className="bg-slate-900 dark:bg-slate-900 light:bg-white p-5 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-100 space-y-2">
                <div className="text-xs text-slate-400">Completion Progress (Req 6)</div>
                <div className="text-2xl font-bold dark:text-emerald-400 light:text-purple-600">{calculatedProgress}%</div>
                <div className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-100 rounded-full h-2 overflow-hidden">
                  <div className="dark:bg-emerald-400 light:bg-purple-600 h-full rounded-full transition-all" style={{ width: `${calculatedProgress}%` }} />
                </div>
              </div>
              <div className="bg-slate-900 dark:bg-slate-900 light:bg-white p-5 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-100 space-y-2">
                <div className="text-xs text-slate-400">Active Members</div>
                <div className="text-2xl font-bold text-indigo-400">{selectedProject.members?.length || 0}</div>
              </div>

              {/* Tasks by status breakdown */}
              <div className="md:col-span-3 bg-slate-900 dark:bg-slate-900 light:bg-white p-5 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-100 space-y-3">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Tasks by Status</h4>
                <div className="grid grid-cols-5 gap-2 text-center text-xs">
                  {(['BACKLOG', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETED'] as const).map((s) => (
                    <div key={s} className="p-3 bg-slate-800/50 dark:bg-slate-800/50 light:bg-purple-50 rounded-xl">
                      <div className="text-lg font-bold text-slate-100 dark:text-slate-100 light:text-slate-900">
                        {projectTasks.filter((t) => t.status === s).length}
                      </div>
                      <div className="text-[10px] text-slate-400 capitalize">{s.replace('_', ' ')}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'tasks' && (
            <div className="space-y-3">
              {projectTasks.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No tasks assigned to this project yet. Create a task with this project selected.
                </div>
              ) : (
                projectTasks.map((t) => (
                  <div
                    key={t.id}
                    onClick={() => onSelectTask(t)}
                    className="bg-slate-900 dark:bg-slate-900 light:bg-white p-4 rounded-xl border border-slate-800 dark:border-slate-800 light:border-purple-100 flex items-center justify-between cursor-pointer hover:border-purple-500/40 transition"
                  >
                    <div>
                      <h4 className="text-sm font-semibold text-slate-200 dark:text-slate-200 light:text-slate-800">{t.title}</h4>
                      <span className="text-[10px] text-slate-400">
                        Assigned to: {t.assignedTo} • Priority: {t.priority} • Progress: {t.progress || 0}%
                      </span>
                    </div>
                    <span className="text-xs font-bold dark:text-emerald-400 light:text-purple-600">{t.status}</span>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'members' && (
            <div className="space-y-6">
              {/* Members List */}
              <div className="bg-slate-900 dark:bg-slate-900 light:bg-white p-5 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-100 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-200 dark:text-slate-200 light:text-slate-800">
                      Project Team Members ({selectedProject.members?.length || 0})
                    </h3>
                    <p className="text-[11px] text-slate-400">Members of this project can be assigned tasks.</p>
                  </div>

                  {/* Req 7 & 8: Only Owners and Managers can invite members */}
                  {isManagerOrOwner ? (
                    <button
                      onClick={() => setIsInviteModalOpen(true)}
                      className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-xl shadow cursor-pointer flex items-center gap-1"
                    >
                      <UserPlus className="w-3.5 h-3.5" /> + Invite Member
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-500 italic">Only Owners/Managers can invite members</span>
                  )}
                </div>

                <div className="space-y-2 pt-2">
                  {(selectedProject.members || []).map((m, i) => {
                    const memberObj = selectedProject.projectMembers?.find(
                      (pm) => pm.fullName === m || pm.username === m
                    );
                    const role: ProjectRole = memberObj ? memberObj.role : i === 0 ? 'Owner' : 'Member';

                    return (
                      <div key={i} className="flex items-center justify-between p-3 bg-slate-800/40 dark:bg-slate-800/40 light:bg-purple-50 rounded-xl text-xs font-medium">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-purple-600 text-white flex items-center justify-center font-bold">
                            {m.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <span className="text-slate-200 dark:text-slate-200 light:text-slate-800 font-semibold">{m}</span>
                            {memberObj?.username && <span className="text-[10px] text-slate-500 block">@{memberObj.username}</span>}
                          </div>
                        </div>
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border uppercase ${roleBadgeColor(role)}`}>
                          {role}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Req 8: Pending Invitations for this project */}
              {projectInvitations.length > 0 && (
                <div className="bg-slate-900 dark:bg-slate-900 light:bg-white p-5 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-100 space-y-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                    <Mail className="w-4 h-4 text-purple-400" /> Pending Project Invitations
                  </h4>
                  <div className="space-y-2">
                    {projectInvitations.map((inv) => (
                      <div key={inv.id} className="flex items-center justify-between p-3 bg-slate-800/20 rounded-xl text-xs">
                        <div>
                          <span className="font-semibold text-slate-200">{inv.invitedUserFullName}</span>
                          <span className="text-slate-500 text-[11px] block">Role: {inv.role} • Status: <strong className="text-amber-400">{inv.status}</strong></span>
                        </div>
                        {isManagerOrOwner && inv.status === 'Pending' && (
                          <button
                            onClick={() => handleCancelInvitation(inv.id)}
                            className="px-2.5 py-1 bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white rounded-lg text-xs font-semibold cursor-pointer transition"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'files' && (
            <div className="bg-slate-900 dark:bg-slate-900 light:bg-white p-5 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-100 space-y-3">
              <h3 className="text-sm font-bold text-slate-200 dark:text-slate-200 light:text-slate-800">Project Files & Attachments</h3>
              <div className="space-y-2">
                {(selectedProject.files || []).map((f) => (
                  <div key={f.id} className="flex items-center justify-between p-3 bg-slate-800/40 dark:bg-slate-800/40 light:bg-purple-50 rounded-xl text-xs">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-purple-500" />
                      <span className="font-semibold text-slate-200 dark:text-slate-200 light:text-slate-800">{f.name}</span>
                      <span className="text-[10px] text-slate-400">({f.size})</span>
                    </div>
                    <span className="text-[10px] text-slate-400">Uploaded by {f.uploadedBy}</span>
                  </div>
                ))}
                {(!selectedProject.files || selectedProject.files.length === 0) && (
                  <div className="text-xs text-slate-500 p-3">No files uploaded yet.</div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'activity' && (
            <div className="bg-slate-900 dark:bg-slate-900 light:bg-white p-5 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-100 space-y-3">
              <h3 className="text-sm font-bold text-slate-200 dark:text-slate-200 light:text-slate-800">Audit & Activity History</h3>
              <div className="space-y-2">
                {(selectedProject.activity || []).map((act) => (
                  <div key={act.id} className="p-3 bg-slate-800/40 dark:bg-slate-800/40 light:bg-purple-50 rounded-xl text-xs flex justify-between">
                    <span>
                      <strong>{act.user}</strong> {act.action} <em>{act.target}</em>
                    </span>
                    <span className="text-[10px] text-slate-400">{new Date(act.timestamp).toLocaleString()}</span>
                  </div>
                ))}
                {(!selectedProject.activity || selectedProject.activity.length === 0) && (
                  <div className="text-xs text-slate-500 p-3">No activity recorded yet.</div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="bg-slate-900 dark:bg-slate-900 light:bg-white p-5 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-100 space-y-4">
              <h3 className="text-sm font-bold text-slate-200 dark:text-slate-200 light:text-slate-800">
                Project Settings & Governance
              </h3>

              {!isManagerOrOwner ? (
                <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-400 text-xs font-semibold">
                  You have "{currentProjectRole}" access. Only Project Owners and Managers can modify settings.
                </div>
              ) : (
                <div className="flex gap-2 flex-wrap">
                  <button
                    onClick={() => {
                      loadFormFromProject(selectedProject);
                      setIsEditModalOpen(true);
                    }}
                    className="px-4 py-2 bg-purple-600 text-white text-xs font-bold rounded-xl cursor-pointer"
                  >
                    Edit Project Details
                  </button>
                  {isOwner && (
                    <>
                      <button
                        onClick={() => handleArchiveProject(selectedProject.id)}
                        className="px-4 py-2 bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs font-bold rounded-xl cursor-pointer"
                      >
                        Archive Project
                      </button>
                      <button
                        onClick={() => setDeleteConfirm(selectedProject.id)}
                        className="px-4 py-2 bg-rose-500 text-white text-xs font-bold rounded-xl cursor-pointer"
                      >
                        Delete Project
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Projects Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.length === 0 && (
            <div className="col-span-full text-center p-12 text-slate-500 text-sm">
              No projects yet. Click <strong>Create Project</strong> to get started.
            </div>
          )}
          {projects.map((p) => {
            const IconComp = getIconComponent(p.icon);
            const liveProgress = getProjectProgress(p.id);

            return (
              <div
                key={p.id}
                onClick={() => setSelectedProject(p)}
                className="bg-slate-900 dark:bg-slate-900 light:bg-white p-5 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-100/80 hover:border-purple-500/40 transition shadow-sm space-y-4 cursor-pointer group"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ backgroundColor: p.color + '20' }}>
                      <IconComp className="w-4.5 h-4.5" style={{ color: p.color }} />
                    </div>
                    <h3 className="text-base font-bold text-slate-100 dark:text-slate-100 light:text-slate-900 dark:group-hover:text-emerald-400 light:group-hover:text-purple-600 transition">
                      {p.name}
                    </h3>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border capitalize ${statusColor(p.status)}`}>
                    {p.status}
                  </span>
                </div>

                <p className="text-xs text-slate-400 dark:text-slate-400 light:text-slate-600 line-clamp-2">
                  {p.description || 'No project description.'}
                </p>

                {/* Progress Bar (Req 6) */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-medium text-slate-400">
                    <span>Progress</span>
                    <span className="dark:text-emerald-400 light:text-purple-600 font-bold">{liveProgress}%</span>
                  </div>
                  <div className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-100 rounded-full h-2 overflow-hidden">
                    <div className="dark:bg-emerald-400 light:bg-purple-600 h-full rounded-full transition-all" style={{ width: `${liveProgress}%` }} />
                  </div>
                </div>

                {/* Footer Meta */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 dark:border-slate-800/80 light:border-purple-100 text-[11px] text-slate-400">
                  <div className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    <span>{p.members?.length || 0} Members</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Due {p.endDate}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Overlay */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 dark:bg-slate-900 light:bg-white w-full max-w-sm p-6 rounded-2xl border border-rose-500/30 shadow-2xl space-y-4 text-center">
            <h3 className="text-sm font-bold text-rose-400">Delete this project permanently?</h3>
            <p className="text-xs text-slate-400">This action cannot be undone.</p>
            <div className="flex justify-center gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-semibold rounded-xl cursor-pointer">
                Cancel
              </button>
              <button onClick={() => handleConfirmDelete(deleteConfirm)} className="px-4 py-2 bg-rose-600 text-white text-xs font-bold rounded-xl cursor-pointer">
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Req 8: Proper Member Invitation Modal */}
      {isInviteModalOpen && selectedProject && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 dark:bg-slate-900 light:bg-white w-full max-w-md p-6 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-100 dark:text-slate-100 light:text-slate-900">
                Invite Member to "{selectedProject.name}"
              </h3>
              <button onClick={() => setIsInviteModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSendInvitation} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">
                  Select Registered User
                </label>
                <select
                  value={inviteUserEmail}
                  onChange={(e) => setInviteUserEmail(e.target.value)}
                  required
                  className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500 cursor-pointer"
                >
                  <option value="">-- Choose User --</option>
                  {systemUsers
                    .filter((u) => !(selectedProject.members || []).includes(u.fullName) && !(selectedProject.members || []).includes(u.username))
                    .map((u) => (
                      <option key={u.id} value={u.username}>
                        {u.fullName} (@{u.username})
                      </option>
                    ))}
                </select>
                <span className="text-[10px] text-slate-500 block mt-1">
                  Only non-members are listed. Or type email directly below.
                </span>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">
                  Or Enter Email / Username
                </label>
                <input
                  type="text"
                  placeholder="username or email"
                  value={inviteUserEmail}
                  onChange={(e) => setInviteUserEmail(e.target.value)}
                  className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">
                  Project Role
                </label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as ProjectRole)}
                  className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500 cursor-pointer"
                >
                  <option value="Manager">Manager (Can manage tasks & invite members)</option>
                  <option value="Member">Member (Can work on assigned tasks)</option>
                  <option value="Viewer">Viewer (Read-only access)</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsInviteModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-semibold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inviteLoading || !inviteUserEmail.trim()}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-xl shadow cursor-pointer disabled:opacity-40"
                >
                  {inviteLoading ? 'Sending...' : 'Send Invitation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Project Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 dark:bg-slate-900 light:bg-white w-full max-w-lg p-6 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-200 shadow-2xl space-y-4 my-8 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-100 dark:text-slate-100 light:text-slate-900">Create New Project</h3>
              <button
                onClick={() => {
                  setIsCreateModalOpen(false);
                  resetForm();
                }}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderProjectForm(false)}
          </div>
        </div>
      )}

      {/* Edit Project Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 dark:bg-slate-900 light:bg-white w-full max-w-lg p-6 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-200 shadow-2xl space-y-4 my-8 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-100 dark:text-slate-100 light:text-slate-900">Edit Project</h3>
              <button onClick={() => setIsEditModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderProjectForm(true)}
          </div>
        </div>
      )}
    </div>
  );
};
