import React from 'react';
import {
  CheckCircle2,
  Plus,
  Search,
  LogOut,
  Bell,
  Sun,
  Moon,
  LayoutDashboard,
  Kanban,
  ListTodo,
  CalendarDays,
} from 'lucide-react';
import { User, AppView } from '../types';
import { useTheme } from '../contexts/ThemeContext';

interface NavbarProps {
  user: User | null;
  currentView: AppView;
  setCurrentView: (view: AppView) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  onOpenCreateModal: () => void;
  onLogout: () => void;
  onOpenAuthModal: (view?: 'login' | 'signup') => void;
  unreadNotificationCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  currentView,
  setCurrentView,
  searchQuery,
  setSearchQuery,
  onOpenCreateModal,
  onLogout,
  onOpenAuthModal,
  unreadNotificationCount = 0,
}) => {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-40 bg-slate-900/95 dark:bg-slate-900/95 light:bg-white/90 backdrop-blur border-b border-slate-800 dark:border-slate-800 light:border-purple-100 text-slate-100 dark:text-slate-100 light:text-slate-800 transition-colors shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => setCurrentView('dashboard')}>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr dark:from-emerald-500 dark:via-teal-500 dark:to-indigo-600 light:from-purple-600 light:via-indigo-600 light:to-purple-500 flex items-center justify-center text-white shadow-lg dark:shadow-emerald-500/20 light:shadow-purple-500/20">
                <CheckCircle2 className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div>
                <span className="text-lg font-bold tracking-tight bg-gradient-to-r dark:from-white dark:via-slate-200 dark:to-slate-400 light:from-purple-600 light:via-indigo-600 light:to-purple-800 bg-clip-text text-transparent">
                  Liv TaskFlow
                </span>
              </div>
            </div>
          </div>

          {/* Search Bar */}
          <div className="flex-1 max-w-md hidden md:block">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search tasks, projects, assignees..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-800/80 dark:bg-slate-800/80 light:bg-purple-50/60 text-slate-200 dark:text-slate-200 light:text-slate-800 text-sm pl-9 pr-4 py-1.5 rounded-lg border border-slate-700/60 dark:border-slate-700/60 light:border-purple-200/80 focus:outline-none dark:focus:border-emerald-500 light:focus:border-purple-500 placeholder-slate-400 transition"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-white"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Actions & Toggles */}
          <div className="flex items-center gap-2">
            
            {/* View Quick Toggles */}
            <div className="hidden lg:flex items-center bg-slate-800/80 dark:bg-slate-800/80 light:bg-purple-100/60 p-1 rounded-lg border border-slate-700/60 dark:border-slate-700/60 light:border-purple-200/60 text-xs">
              <button
                onClick={() => setCurrentView('dashboard')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition font-medium cursor-pointer ${
                  currentView === 'dashboard'
                    ? 'dark:bg-emerald-500 dark:text-slate-950 light:bg-purple-600 light:text-white font-semibold shadow-sm'
                    : 'text-slate-300 dark:text-slate-300 light:text-slate-600 hover:text-white'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                Dashboard
              </button>
              <button
                onClick={() => setCurrentView('kanban')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition font-medium cursor-pointer ${
                  currentView === 'kanban'
                    ? 'dark:bg-emerald-500 dark:text-slate-950 light:bg-purple-600 light:text-white font-semibold shadow-sm'
                    : 'text-slate-300 dark:text-slate-300 light:text-slate-600 hover:text-white'
                }`}
              >
                <Kanban className="w-3.5 h-3.5" />
                Kanban
              </button>
              <button
                onClick={() => setCurrentView('list')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition font-medium cursor-pointer ${
                  currentView === 'list'
                    ? 'dark:bg-emerald-500 dark:text-slate-950 light:bg-purple-600 light:text-white font-semibold shadow-sm'
                    : 'text-slate-300 dark:text-slate-300 light:text-slate-600 hover:text-white'
                }`}
              >
                <ListTodo className="w-3.5 h-3.5" />
                List
              </button>
              <button
                onClick={() => setCurrentView('calendar')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition font-medium cursor-pointer ${
                  currentView === 'calendar'
                    ? 'dark:bg-emerald-500 dark:text-slate-950 light:bg-purple-600 light:text-white font-semibold shadow-sm'
                    : 'text-slate-300 dark:text-slate-300 light:text-slate-600 hover:text-white'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5" />
                Calendar
              </button>
            </div>

            {/* Light / Dark Mode Switcher */}
            <button
              onClick={toggleTheme}
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
              className="p-2 rounded-lg bg-slate-800/60 dark:bg-slate-800/60 light:bg-purple-100/60 text-slate-300 dark:text-slate-300 light:text-purple-700 hover:bg-slate-700 dark:hover:bg-slate-700 light:hover:bg-purple-200 transition border border-slate-700/60 dark:border-slate-700/60 light:border-purple-200 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-purple-700" />}
            </button>

            {/* Notifications Shortcut */}
            <button
              onClick={() => setCurrentView('notifications')}
              title="Notifications"
              className="relative p-2 rounded-lg bg-slate-800/60 dark:bg-slate-800/60 light:bg-purple-100/60 text-slate-300 dark:text-slate-300 light:text-purple-700 hover:bg-slate-700 dark:hover:bg-slate-700 light:hover:bg-purple-200 transition border border-slate-700/60 dark:border-slate-700/60 light:border-purple-200 cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadNotificationCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full dark:bg-emerald-500 light:bg-purple-600 text-slate-950 dark:text-slate-950 light:text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
                  {unreadNotificationCount}
                </span>
              )}
            </button>

            {/* Create Task Button */}
            <button
              onClick={onOpenCreateModal}
              className="flex items-center gap-1.5 px-3.5 py-1.5 dark:bg-gradient-to-r dark:from-emerald-500 dark:to-teal-600 dark:hover:from-emerald-400 dark:hover:to-teal-500 dark:text-slate-950 light:bg-gradient-to-r light:from-purple-600 light:to-indigo-600 light:hover:from-purple-500 light:hover:to-indigo-500 light:text-white font-bold text-xs sm:text-sm rounded-lg shadow-md transition active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span className="hidden sm:inline">Create Task</span>
            </button>

            {/* User Profile / Auth Action Buttons */}
            {user ? (
              <div className="flex items-center gap-2 pl-2 border-l border-slate-800 dark:border-slate-800 light:border-purple-200">
                <img
                  src={user.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`}
                  alt={user.fullName}
                  onClick={() => setCurrentView('profile')}
                  className="w-8 h-8 rounded-full border-2 dark:border-emerald-500/60 light:border-purple-500/60 object-cover cursor-pointer hover:scale-105 transition"
                />
                <div className="hidden xl:block text-left cursor-pointer" onClick={() => setCurrentView('profile')}>
                  <div className="text-xs font-semibold text-slate-200 dark:text-slate-200 light:text-slate-800 leading-tight">{user.fullName}</div>
                  <div className="text-[10px] dark:text-emerald-400 light:text-purple-600 font-mono font-medium">{user.role}</div>
                </div>
                <button
                  onClick={onLogout}
                  title="Logout Session"
                  className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-slate-800 dark:hover:bg-slate-800 light:hover:bg-purple-100 rounded-lg transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onOpenAuthModal('login')}
                  className="px-3.5 py-1.5 bg-slate-800 dark:bg-slate-800 light:bg-purple-100 text-slate-200 dark:text-slate-200 light:text-purple-800 hover:bg-slate-700 text-xs font-bold rounded-lg transition cursor-pointer"
                >
                  Log In
                </button>
                <button
                  onClick={() => onOpenAuthModal('signup')}
                  className="px-3.5 py-1.5 dark:bg-emerald-500 dark:text-slate-950 light:bg-purple-600 light:text-white text-xs font-bold rounded-lg shadow transition cursor-pointer hover:opacity-90"
                >
                  Sign Up
                </button>
              </div>
            )}

          </div>

        </div>
      </div>
    </header>
  );
};
