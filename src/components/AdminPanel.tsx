import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Users,
  FolderKanban,
  CheckCircle2,
  Trash2,
  UserPlus,
  Shield,
  AlertTriangle,
  Activity,
  Plus,
  X,
  Power,
  Archive,
} from 'lucide-react';
import { User, Project, Task } from '../types';

interface AdminPanelProps {
  currentUser: User | null;
  tasks: Task[];
  projects: Project[];
  onDeleteProject: (id: string) => void;
  onUpdateProject?: (id: string, updates: Partial<Project>) => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  currentUser,
  tasks,
  projects,
  onDeleteProject,
  onUpdateProject,
}) => {
  const [users, setUsers] = useState<User[]>([]);
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);

  // Add User Form State
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'ROLE_USER' | 'ROLE_ADMIN'>('ROLE_USER');
  const [msg, setMsg] = useState<string | null>(null);

  const token = localStorage.getItem('taskflow_jwt');

  const fetchUsers = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/v1/users', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    } catch (e) {
      setMsg('Failed to load users. Please refresh the page.');
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [token]);

  const handleAddUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !email || !password) return;

    try {
      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password, fullName, role }),
      });

      if (res.ok) {
        setMsg('User created successfully!');
        setIsAddUserModalOpen(false);
        setUsername('');
        setEmail('');
        setPassword('');
        setFullName('');
        fetchUsers();
      }
    } catch (e) {
      setMsg('Error creating user.');
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/v1/admin/users/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setUsers((prev) => prev.filter((u) => u.id !== id));
      } else {
        setMsg('Failed to delete user. Please try again.');
      }
    } catch (e) {
      setMsg('Failed to delete user. Please try again.');
    }
  };

  const handleToggleUserActive = async (user: User) => {
    if (!token) return;
    const newActiveState = !user.active;
    try {
      const res = await fetch(`/api/v1/admin/users/${user.id}/active`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ active: newActiveState }),
      });
      if (res.ok) {
        fetchUsers();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleRole = async (user: User) => {
    if (!token) return;
    const newRole = user.role === 'ROLE_ADMIN' ? 'ROLE_USER' : 'ROLE_ADMIN';
    try {
      const res = await fetch(`/api/v1/admin/users/${user.id}/role`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ role: newRole }),
      });
      if (res.ok) {
        fetchUsers();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const activeUsersCount = users.filter((u) => u.active !== false).length;

  // Access Control check
  if (!currentUser || currentUser.role !== 'ROLE_ADMIN') {
    return (
      <div className="bg-slate-900/80 dark:bg-slate-900/80 light:bg-white p-12 rounded-2xl border border-rose-500/30 text-center max-w-lg mx-auto space-y-4">
        <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="text-lg font-bold text-slate-100 dark:text-slate-100 light:text-slate-900">Access Restricted</h2>
        <p className="text-xs text-slate-400">The Admin Panel is reserved exclusively for system administrators (ROLE_ADMIN).</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-100 dark:text-slate-100 light:text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-rose-500" />
            Admin Governance Panel
          </h1>
          <p className="text-xs text-slate-400 dark:text-slate-400 light:text-slate-500 mt-1">
            System administration, user account activation, project governance, and global platform metrics.
          </p>
        </div>

        <button
          onClick={() => setIsAddUserModalOpen(true)}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs rounded-xl shadow-md transition cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          Add User
        </button>
      </div>

      {/* Analytics Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 dark:bg-slate-900 light:bg-white p-5 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-100 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Registered Users</span>
            <Users className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-bold text-slate-100 dark:text-slate-100 light:text-slate-900">{users.length}</div>
        </div>

        <div className="bg-slate-900 dark:bg-slate-900 light:bg-white p-5 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-100 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total System Projects</span>
            <FolderKanban className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-bold text-indigo-400">{projects.length}</div>
        </div>

        <div className="bg-slate-900 dark:bg-slate-900 light:bg-white p-5 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-100 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total System Tasks</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-400">{tasks.length}</div>
        </div>

        <div className="bg-slate-900 dark:bg-slate-900 light:bg-white p-5 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-100 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Active Users Count</span>
            <Activity className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-bold text-rose-400">{activeUsersCount}</div>
        </div>
      </div>

      {/* User Management Table */}
      <div className="bg-slate-900 dark:bg-slate-900 light:bg-white rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-100 shadow-sm overflow-hidden space-y-4 p-6">
        <h3 className="text-base font-bold text-slate-100 dark:text-slate-100 light:text-slate-900 flex items-center gap-2">
          <Users className="w-5 h-5 text-purple-500" />
          User Account Management
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300 dark:text-slate-300 light:text-slate-700">
            <thead className="bg-slate-800/60 dark:bg-slate-800/60 light:bg-purple-50 text-slate-400 dark:text-slate-400 light:text-purple-900 uppercase font-semibold">
              <tr>
                <th className="p-3">User</th>
                <th className="p-3">Email</th>
                <th className="p-3">Role</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 dark:divide-slate-800 light:divide-purple-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-800/40 dark:hover:bg-slate-800/40 light:hover:bg-purple-50/50">
                  <td className="p-3 flex items-center gap-2.5">
                    <img
                      src={u.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.username}`}
                      alt={u.fullName}
                      className="w-7 h-7 rounded-full border border-purple-500/40 object-cover"
                    />
                    <div>
                      <div className="font-semibold text-slate-100 dark:text-slate-100 light:text-slate-900">{u.fullName}</div>
                      <div className="text-[10px] text-slate-400">@{u.username}</div>
                    </div>
                  </td>
                  <td className="p-3">{u.email}</td>
                  <td className="p-3">
                    <button
                      onClick={() => handleToggleRole(u)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer ${
                        u.role === 'ROLE_ADMIN'
                          ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                          : 'bg-purple-500/15 text-purple-400 border-purple-500/30'
                      }`}
                    >
                      {u.role}
                    </button>
                  </td>
                  <td className="p-3">
                    <button
                      onClick={() => handleToggleUserActive(u)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer ${
                        u.active !== false
                          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                          : 'bg-slate-700 text-slate-400 border-slate-600'
                      }`}
                    >
                      {u.active !== false ? 'Active' : 'Deactivated'}
                    </button>
                  </td>
                  <td className="p-3 text-right">
                    {u.id !== currentUser.id && (
                      <button
                        onClick={() => handleDeleteUser(u.id)}
                        title="Delete User"
                        className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 dark:hover:bg-slate-800 light:hover:bg-rose-50 rounded-lg transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Project Governance Table */}
      <div className="bg-slate-900 dark:bg-slate-900 light:bg-white rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-100 shadow-sm overflow-hidden space-y-4 p-6">
        <h3 className="text-base font-bold text-slate-100 dark:text-slate-100 light:text-slate-900 flex items-center gap-2">
          <FolderKanban className="w-5 h-5 text-indigo-400" />
          Project Governance & Archiving
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300 dark:text-slate-300 light:text-slate-700">
            <thead className="bg-slate-800/60 dark:bg-slate-800/60 light:bg-purple-50 text-slate-400 dark:text-slate-400 light:text-purple-900 uppercase font-semibold">
              <tr>
                <th className="p-3">Project Name</th>
                <th className="p-3">Status</th>
                <th className="p-3">Progress</th>
                <th className="p-3">Members</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 dark:divide-slate-800 light:divide-purple-100">
              {projects.map((p) => (
                <tr key={p.id} className="hover:bg-slate-800/40 dark:hover:bg-slate-800/40 light:hover:bg-purple-50/50">
                  <td className="p-3 font-semibold text-slate-100 dark:text-slate-100 light:text-slate-900">{p.name}</td>
                  <td className="p-3 capitalize">{p.status}</td>
                  <td className="p-3 font-bold dark:text-emerald-400 light:text-purple-600">{p.progress}%</td>
                  <td className="p-3">{p.members?.length || 1} members</td>
                  <td className="p-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {onUpdateProject && (
                        <button
                          onClick={() => onUpdateProject(p.id, { status: p.status === 'archived' ? 'active' : 'archived' })}
                          title="Toggle Archive"
                          className="p-1.5 text-slate-400 hover:text-amber-400 hover:bg-slate-800 rounded-lg transition cursor-pointer"
                        >
                          <Archive className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => onDeleteProject(p.id)}
                        title="Delete Project"
                        className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add User Modal */}
      {isAddUserModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 dark:bg-slate-900 light:bg-white w-full max-w-md p-6 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-100 dark:text-slate-100 light:text-slate-900">Add New System User</h3>
              <button onClick={() => setIsAddUserModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddUserSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Username</label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Initial Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">System Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as User['role'])}
                  className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
                >
                  <option value="ROLE_USER">User (ROLE_USER)</option>
                  <option value="ROLE_ADMIN">Administrator (ROLE_ADMIN)</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddUserModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 text-white text-xs font-semibold rounded-xl shadow-md"
                >
                  Create Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
