import React, { useState } from 'react';
import {
  User as UserIcon,
  Mail,
  Phone,
  Shield,
  Key,
  Calendar,
  Save,
  CheckCircle2,
  Camera,
  Activity,
} from 'lucide-react';
import { User } from '../types';

interface ProfileProps {
  user: User | null;
  onUpdateProfile: (updates: { fullName?: string; phone?: string; avatarUrl?: string }) => void;
  onChangePassword: (currentPass: string, newPass: string) => Promise<boolean>;
}

export const Profile: React.FC<ProfileProps> = ({ user, onUpdateProfile, onChangePassword }) => {
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passMsg, setPassMsg] = useState<string | null>(null);

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({ fullName, phone, avatarUrl });
  };

  const handlePassSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) return;
    const ok = await onChangePassword(currentPassword, newPassword);
    if (ok) {
      setPassMsg('Password updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
    } else {
      setPassMsg('Incorrect current password.');
    }
  };

  const userActivity = [
    { id: 1, action: 'Updated task status to COMPLETED', time: '2 hours ago' },
    { id: 2, action: 'Logged 4.5 hours on Enterprise Platform Redesign', time: 'Yesterday' },
    { id: 3, action: 'Added comment on Kanban Drag & Drop task', time: '2 days ago' },
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-100 dark:text-slate-100 light:text-slate-900 flex items-center gap-2">
          <UserIcon className="w-6 h-6 dark:text-emerald-400 light:text-purple-500" />
          User Profile
        </h1>
        <p className="text-xs text-slate-400 dark:text-slate-400 light:text-slate-500 mt-1">
          Manage your account details, avatar photo, phone contact, and security credentials.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* User Card */}
        <div className="bg-slate-900 dark:bg-slate-900 light:bg-white p-6 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-100 shadow-sm text-center space-y-4">
          <div className="relative w-24 h-24 mx-auto">
            <img
              src={avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.username || 'admin'}`}
              alt={user?.fullName}
              className="w-24 h-24 rounded-full border-4 dark:border-emerald-500/40 light:border-purple-500/40 object-cover shadow-lg mx-auto"
            />
          </div>

          <div>
            <h3 className="text-lg font-bold text-slate-100 dark:text-slate-100 light:text-slate-900">{user?.fullName || 'Alexander Vance'}</h3>
            <p className="text-xs dark:text-emerald-400 light:text-purple-600 font-mono font-medium">@{user?.username || 'admin'}</p>
          </div>

          <div className="pt-2 border-t border-slate-800/80 dark:border-slate-800/80 light:border-purple-100 flex items-center justify-center gap-2 text-xs">
            <Shield className="w-4 h-4 dark:text-emerald-400 light:text-purple-500" />
            <span className="font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700">{user?.role}</span>
          </div>

          {/* User Activity Feed */}
          <div className="pt-3 border-t border-slate-800/80 dark:border-slate-800/80 light:border-purple-100 text-left space-y-2">
            <div className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
              <Activity className="w-3.5 h-3.5" />
              Recent Activity
            </div>
            {userActivity.map((act) => (
              <div key={act.id} className="text-[10px] space-y-0.5 p-2 bg-slate-800/40 dark:bg-slate-800/40 light:bg-purple-50 rounded-lg">
                <div className="text-slate-200 dark:text-slate-200 light:text-slate-800 font-medium">{act.action}</div>
                <div className="text-slate-500">{act.time}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Edit Form & Password Section */}
        <div className="md:col-span-2 space-y-6">
          
          {/* General Information */}
          <div className="bg-slate-900 dark:bg-slate-900 light:bg-white p-6 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-100 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-100 dark:text-slate-100 light:text-slate-900">Personal Information</h3>

            <form onSubmit={handleProfileSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Username</label>
                  <input
                    type="text"
                    disabled
                    value={user?.username || ''}
                    className="w-full bg-slate-800/50 dark:bg-slate-800/50 light:bg-slate-100 text-slate-400 text-xs p-2.5 rounded-xl border border-slate-700/50 cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Email Address</label>
                  <input
                    type="email"
                    disabled
                    value={user?.email || ''}
                    className="w-full bg-slate-800/50 dark:bg-slate-800/50 light:bg-slate-100 text-slate-400 text-xs p-2.5 rounded-xl border border-slate-700/50 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="+1 (555) 234-5678"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Avatar Image URL</label>
                <input
                  type="text"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
                />
              </div>

              <button
                type="submit"
                className="flex items-center gap-2 px-4 py-2 dark:bg-emerald-500 dark:text-slate-950 light:bg-purple-600 light:text-white font-bold text-xs rounded-xl shadow-md cursor-pointer transition"
              >
                <Save className="w-4 h-4" />
                Save Profile Changes
              </button>
            </form>
          </div>

          {/* Change Password */}
          <div className="bg-slate-900 dark:bg-slate-900 light:bg-white p-6 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-100 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-100 dark:text-slate-100 light:text-slate-900 flex items-center gap-2">
              <Key className="w-4 h-4 text-purple-500" />
              Security & Password
            </h3>

            {passMsg && (
              <div className="p-3 rounded-xl bg-purple-500/10 text-purple-400 text-xs font-semibold">
                {passMsg}
              </div>
            )}

            <form onSubmit={handlePassSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Current Password</label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
                />
              </div>

              <button
                type="submit"
                className="px-4 py-2 bg-slate-800 dark:bg-slate-800 light:bg-purple-100 text-purple-400 light:text-purple-700 hover:bg-purple-600 hover:text-white font-semibold text-xs rounded-xl border border-purple-500/30 transition cursor-pointer"
              >
                Change Password
              </button>
            </form>
          </div>

        </div>

      </div>

    </div>
  );
};
