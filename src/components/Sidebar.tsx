import React from 'react';
import {
  LayoutDashboard,
  CheckSquare,
  Kanban,
  ListTodo,
  CalendarDays,
  FolderKanban,
  BarChart3,
  Bell,
  User as UserIcon,
  Settings as SettingsIcon,
  ShieldCheck,
  Filter,
  Clock,
  AlertCircle,
  CheckCircle2,
  Zap,
  Tag,
  type LucideIcon,
} from 'lucide-react';
import { TaskStatus, TaskPriority, AppView, User } from '../types';

interface SidebarProps {
  currentView: AppView;
  setCurrentView: (view: AppView) => void;
  selectedStatus: TaskStatus | 'ALL';
  setSelectedStatus: (s: TaskStatus | 'ALL') => void;
  selectedPriority: TaskPriority | 'ALL';
  setSelectedPriority: (p: TaskPriority | 'ALL') => void;
  selectedCategory: string;
  setSelectedCategory: (c: string) => void;
  categories: string[];
  user: User | null;
  unreadNotificationCount?: number;
}

interface ModuleItem {
  id: AppView;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  setCurrentView,
  selectedStatus,
  setSelectedStatus,
  selectedPriority,
  setSelectedPriority,
  selectedCategory,
  setSelectedCategory,
  categories,
  user,
  unreadNotificationCount = 0,
}) => {
  const mainModules: ModuleItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'mytasks', label: 'My Tasks', icon: CheckSquare },
    { id: 'kanban', label: 'Kanban Board', icon: Kanban },
    { id: 'list', label: 'Task List', icon: ListTodo },
    { id: 'calendar', label: 'Calendar', icon: CalendarDays },
    { id: 'projects', label: 'Projects', icon: FolderKanban },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotificationCount },
    { id: 'profile', label: 'Profile', icon: UserIcon },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  const isAdmin = user?.role === 'ROLE_ADMIN';

  const statuses: { id: TaskStatus | 'ALL'; label: string; icon: LucideIcon }[] = [
    { id: 'ALL', label: 'All Statuses', icon: Filter },
    { id: 'BACKLOG', label: 'Backlog', icon: Clock },
    { id: 'TODO', label: 'To Do', icon: FolderKanban },
    { id: 'IN_PROGRESS', label: 'In Progress', icon: Zap },
    { id: 'IN_REVIEW', label: 'In Review', icon: AlertCircle },
    { id: 'COMPLETED', label: 'Completed', icon: CheckCircle2 },
  ];

  const priorities: { id: TaskPriority | 'ALL'; label: string; color: string }[] = [
    { id: 'ALL', label: 'All Priorities', color: 'bg-slate-500' },
    { id: 'URGENT', label: 'Urgent', color: 'bg-rose-500' },
    { id: 'HIGH', label: 'High', color: 'bg-amber-500' },
    { id: 'MEDIUM', label: 'Medium', color: 'dark:bg-blue-500 light:bg-purple-500' },
    { id: 'LOW', label: 'Low', color: 'bg-slate-400' },
  ];

  return (
    <aside className="w-64 bg-slate-900 dark:bg-slate-900 light:bg-white border-r border-slate-800 dark:border-slate-800 light:border-purple-100 text-slate-300 dark:text-slate-300 light:text-slate-700 flex flex-col h-[calc(100vh-4rem)] sticky top-16 hidden md:flex shrink-0 transition-colors shadow-sm">
      <div className="p-4 space-y-6 overflow-y-auto flex-1 custom-scrollbar">
        
        {/* Navigation Modules */}
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-500 light:text-slate-400 px-2 mb-2">
            Modules
          </div>
          <nav className="space-y-1">
            {mainModules.map((m) => {
              const Icon = m.icon;
              const isActive = currentView === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setCurrentView(m.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${
                    isActive
                      ? 'dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-l-3 dark:border-emerald-500 light:bg-purple-100 light:text-purple-700 font-semibold light:border-l-3 light:border-purple-600'
                      : 'hover:bg-slate-800/80 dark:hover:bg-slate-800/80 light:hover:bg-purple-50 hover:text-slate-100 light:hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${isActive ? 'dark:text-emerald-400 light:text-purple-700' : 'text-slate-400 light:text-slate-500'}`} />
                    <span>{m.label}</span>
                  </div>
                  {m.badge && m.badge > 0 ? (
                    <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full dark:bg-emerald-500 dark:text-slate-950 light:bg-purple-600 light:text-white">
                      {m.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}

            {/* Admin Panel (Admin Only) */}
            {isAdmin && (
              <button
                onClick={() => setCurrentView('admin')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition cursor-pointer mt-2 ${
                  currentView === 'admin'
                    ? 'bg-rose-500/15 text-rose-400 light:bg-rose-100 light:text-rose-700 font-semibold border-l-3 border-rose-600'
                    : 'text-amber-400 hover:bg-slate-800/80 dark:hover:bg-slate-800/80 light:hover:bg-rose-50'
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                <span>Admin Panel</span>
              </button>
            )}
          </nav>
        </div>

        {/* Task Filters */}
        <div className="pt-4 border-t border-slate-800/80 dark:border-slate-800/80 light:border-purple-100">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-500 light:text-slate-400 px-2 mb-2 flex items-center justify-between">
            <span>Filter By Status</span>
            {(selectedStatus !== 'ALL' || selectedPriority !== 'ALL' || selectedCategory !== 'ALL') && (
              <button
                onClick={() => {
                  setSelectedStatus('ALL');
                  setSelectedPriority('ALL');
                  setSelectedCategory('ALL');
                }}
                className="text-[10px] dark:text-emerald-400 light:text-purple-600 hover:underline lowercase font-normal cursor-pointer"
              >
                reset
              </button>
            )}
          </div>
          <div className="space-y-1">
            {statuses.map((s) => {
              const Icon = s.icon;
              const isSelected = selectedStatus === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => setSelectedStatus(s.id)}
                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs transition cursor-pointer ${
                    isSelected
                      ? 'bg-slate-800 dark:bg-slate-800 light:bg-purple-100 dark:text-emerald-400 light:text-purple-800 font-semibold dark:border-l-2 dark:border-emerald-400'
                      : 'text-slate-400 dark:text-slate-400 light:text-slate-600 hover:bg-slate-800/50 light:hover:bg-purple-50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 text-slate-400" />
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Priority Filter */}
        <div className="pt-4 border-t border-slate-800/80 dark:border-slate-800/80 light:border-purple-100">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-500 light:text-slate-400 px-2 mb-2">
            Priority
          </div>
          <div className="space-y-1">
            {priorities.map((p) => {
              const isSelected = selectedPriority === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => setSelectedPriority(p.id)}
                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs transition cursor-pointer ${
                    isSelected
                      ? 'bg-slate-800 dark:bg-slate-800 light:bg-purple-100 dark:text-emerald-400 light:text-purple-800 font-semibold'
                      : 'text-slate-400 dark:text-slate-400 light:text-slate-600 hover:bg-slate-800/50 light:hover:bg-purple-50'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${p.color}`} />
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Category List */}
        {categories.length > 0 && (
          <div className="pt-4 border-t border-slate-800/80 dark:border-slate-800/80 light:border-purple-100">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-500 light:text-slate-400 px-2 mb-2">
              Categories
            </div>
            <div className="space-y-1">
              <button
                onClick={() => setSelectedCategory('ALL')}
                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs transition cursor-pointer ${
                  selectedCategory === 'ALL'
                    ? 'bg-slate-800 dark:bg-slate-800 light:bg-purple-100 dark:text-emerald-400 light:text-purple-800 font-semibold'
                    : 'text-slate-400 dark:text-slate-400 light:text-slate-600 hover:bg-slate-800/50 light:hover:bg-purple-50'
                }`}
              >
                <Tag className="w-3.5 h-3.5 text-slate-400" />
                All Categories
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs transition truncate cursor-pointer ${
                    selectedCategory.toLowerCase() === cat.toLowerCase()
                      ? 'bg-slate-800 dark:bg-slate-800 light:bg-purple-100 dark:text-emerald-400 light:text-purple-800 font-semibold'
                      : 'text-slate-400 dark:text-slate-400 light:text-slate-600 hover:bg-slate-800/50 light:hover:bg-purple-50'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full dark:bg-emerald-400 light:bg-purple-500" />
                  <span className="truncate">{cat}</span>
                </button>
              ))}
            </div>
          </div>
        )}

      </div>
    </aside>
  );
};
