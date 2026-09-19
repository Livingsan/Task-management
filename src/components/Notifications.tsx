import React, { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Trash2,
  X,
  BellOff,
  UserCheck,
  Clock,
  AlertTriangle,
  FolderKanban,
  MessageSquare,
  CheckSquare,
  UserPlus,
} from 'lucide-react';
import { Notification, NotificationType } from '../types';

interface NotificationsProps {
  notifications: Notification[];
  onMarkRead: (id: string) => void;
  onDeleteNotification: (id: string) => void;
  onClearAll: () => void;
}

const NOTIF_META: Record<NotificationType, { icon: React.ReactNode; color: string }> = {
  task_assigned:    { icon: <UserCheck className="w-4 h-4" />,      color: 'text-purple-400 bg-purple-500/10' },
  task_completed:   { icon: <CheckCircle2 className="w-4 h-4" />,   color: 'text-emerald-400 bg-emerald-500/10' },
  deadline_tomorrow:{ icon: <Clock className="w-4 h-4" />,          color: 'text-amber-400 bg-amber-500/10' },
  deadline_overdue: { icon: <AlertTriangle className="w-4 h-4" />,  color: 'text-rose-400 bg-rose-500/10' },
  project_created:  { icon: <FolderKanban className="w-4 h-4" />,   color: 'text-indigo-400 bg-indigo-500/10' },
  comment_added:    { icon: <MessageSquare className="w-4 h-4" />,   color: 'text-blue-400 bg-blue-500/10' },
  project_invitation:{ icon: <UserPlus className="w-4 h-4" />,       color: 'text-violet-400 bg-violet-500/10' },
};

export const Notifications: React.FC<NotificationsProps> = ({
  notifications,
  onMarkRead,
  onDeleteNotification,
  onClearAll,
}) => {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  const unreadCount = notifications.filter(n => !n.read).length;
  const displayed = filter === 'unread' ? notifications.filter(n => !n.read) : notifications;

  const formatTime = (iso: string) => {
    try {
      const d = new Date(iso);
      const diff = Date.now() - d.getTime();
      const mins = Math.floor(diff / 60000);
      if (mins < 1) return 'just now';
      if (mins < 60) return `${mins}m ago`;
      const hrs = Math.floor(mins / 60);
      if (hrs < 24) return `${hrs}h ago`;
      return `${Math.floor(hrs / 24)}d ago`;
    } catch { return ''; }
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight dark:text-slate-100 light:text-slate-900 flex items-center gap-2">
            <Bell className="w-6 h-6 dark:text-emerald-400 light:text-purple-500" />
            Notification Center
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 text-xs font-bold rounded-full dark:bg-emerald-500 dark:text-slate-950 light:bg-purple-600 light:text-white">
                {unreadCount} new
              </span>
            )}
          </h1>
          <p className="text-xs dark:text-slate-400 light:text-slate-500 mt-1">
            Stay on top of task assignments, deadlines, project updates, and team activity.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Filter toggle */}
          <div className="flex dark:bg-slate-900 light:bg-white border dark:border-slate-800 light:border-purple-200 rounded-xl p-1 text-xs">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                filter === 'all'
                  ? 'dark:bg-emerald-500 dark:text-slate-950 light:bg-purple-600 light:text-white'
                  : 'dark:text-slate-400 light:text-slate-600 hover:opacity-80'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={`px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                filter === 'unread'
                  ? 'dark:bg-emerald-500 dark:text-slate-950 light:bg-purple-600 light:text-white'
                  : 'dark:text-slate-400 light:text-slate-600 hover:opacity-80'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {notifications.length > 0 && (
            <button
              onClick={() => setConfirmClear(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold dark:bg-slate-800 light:bg-white dark:text-rose-400 light:text-rose-500 dark:border-slate-700 light:border-rose-200 border rounded-xl hover:opacity-80 transition cursor-pointer"
            >
              <BellOff className="w-3.5 h-3.5" />
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Notifications List */}
      <div className="dark:bg-slate-900 light:bg-white rounded-2xl border dark:border-slate-800 light:border-purple-100 shadow-sm overflow-hidden">
        {displayed.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-4">
            <div className="w-16 h-16 rounded-full dark:bg-slate-800 light:bg-purple-50 flex items-center justify-center">
              <BellOff className="w-8 h-8 dark:text-slate-600 light:text-purple-300" />
            </div>
            <div className="text-center">
              <p className="font-semibold dark:text-slate-400 light:text-slate-600">
                {filter === 'unread' ? 'All caught up!' : 'No notifications yet'}
              </p>
              <p className="text-xs dark:text-slate-600 light:text-slate-400 mt-1">
                {filter === 'unread'
                  ? 'You have no unread notifications.'
                  : 'Notifications will appear here when tasks are assigned or updated.'}
              </p>
            </div>
          </div>
        ) : (
          <ul className="divide-y dark:divide-slate-800 light:divide-purple-100">
            {displayed.map(notif => {
              const meta = NOTIF_META[notif.type] || NOTIF_META.comment_added;
              return (
                <li
                  key={notif.id}
                  className={`flex items-start gap-4 px-5 py-4 transition-colors ${
                    !notif.read
                      ? 'dark:bg-slate-800/30 light:bg-purple-50/60'
                      : 'dark:bg-transparent light:bg-transparent'
                  } hover:dark:bg-slate-800/40 hover:light:bg-purple-50/40`}
                >
                  {/* Icon */}
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${meta.color}`}>
                    {meta.icon}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className={`text-sm font-semibold dark:text-slate-100 light:text-slate-900 ${notif.read ? 'opacity-70' : ''}`}>
                          {notif.title}
                        </p>
                        <p className="text-xs dark:text-slate-400 light:text-slate-600 mt-0.5 line-clamp-2">
                          {notif.message}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0 mt-0.5">
                        {!notif.read && (
                          <button
                            onClick={() => onMarkRead(notif.id)}
                            title="Mark as read"
                            className="p-1.5 rounded-lg dark:text-slate-400 dark:hover:text-emerald-400 light:text-slate-400 light:hover:text-purple-600 dark:hover:bg-slate-700 light:hover:bg-purple-50 transition cursor-pointer"
                          >
                            <CheckSquare className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => onDeleteNotification(notif.id)}
                          title="Delete notification"
                          className="p-1.5 rounded-lg dark:text-slate-400 dark:hover:text-rose-400 light:text-slate-400 light:hover:text-rose-500 dark:hover:bg-slate-700 light:hover:bg-rose-50 transition cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 mt-2">
                      <span className="text-[10px] dark:text-slate-500 light:text-slate-400">
                        {formatTime(notif.createdAt)}
                      </span>
                      {!notif.read && (
                        <span className="flex items-center gap-1 text-[10px] font-bold dark:text-emerald-400 light:text-purple-600">
                          <span className="w-1.5 h-1.5 rounded-full dark:bg-emerald-400 light:bg-purple-600 animate-pulse" />
                          New
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Clear All Confirmation */}
      {confirmClear && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="dark:bg-slate-900 light:bg-white w-full max-w-sm p-6 rounded-2xl border dark:border-slate-800 light:border-purple-200 shadow-2xl space-y-4 animate-slide-in-up">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-rose-500/15 rounded-xl">
                <AlertTriangle className="w-5 h-5 text-rose-400" />
              </div>
              <h3 className="font-bold dark:text-slate-100 light:text-slate-900">Clear all notifications?</h3>
            </div>
            <p className="text-xs dark:text-slate-400 light:text-slate-600">
              All {notifications.length} notifications will be permanently deleted.
            </p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setConfirmClear(false)}
                className="px-4 py-2 text-xs font-semibold dark:bg-slate-800 light:bg-slate-100 dark:text-slate-300 light:text-slate-700 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => { onClearAll(); setConfirmClear(false); }}
                className="px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white rounded-xl cursor-pointer transition"
              >
                Clear All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
