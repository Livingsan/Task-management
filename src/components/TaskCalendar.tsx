import React, { useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { Task, TaskStatus } from '../types';

interface TaskCalendarProps {
  tasks: Task[];
  onSelectTask: (task: Task) => void;
  onOpenCreateModalWithDate?: (dateStr: string) => void;
}

type ViewMode = 'month' | 'week' | 'day';

const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];
const DAY_LABELS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

const PRIORITY_COLORS: Record<string, string> = {
  URGENT:  'bg-rose-500/80 text-white',
  HIGH:    'bg-amber-500/80 text-white',
  MEDIUM:  'dark:bg-teal-500/80 light:bg-purple-500/80 text-white',
  LOW:     'bg-slate-500/70 text-white',
};

export const TaskCalendar: React.FC<TaskCalendarProps> = ({
  tasks,
  onSelectTask,
  onOpenCreateModalWithDate,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [currentDate, setCurrentDate] = useState(new Date());

  const year  = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-indexed

  const todayStr = new Date().toISOString().split('T')[0];
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const prev = () => {
    if (viewMode === 'month')  setCurrentDate(new Date(year, month - 1, 1));
    else if (viewMode === 'week') setCurrentDate(new Date(currentDate.getTime() - 7 * 86400000));
    else setCurrentDate(new Date(currentDate.getTime() - 86400000));
  };

  const next = () => {
    if (viewMode === 'month')  setCurrentDate(new Date(year, month + 1, 1));
    else if (viewMode === 'week') setCurrentDate(new Date(currentDate.getTime() + 7 * 86400000));
    else setCurrentDate(new Date(currentDate.getTime() + 86400000));
  };

  const getTasksForDay = (dateStr: string) =>
    tasks.filter(t => !t.archived && t.dueDate === dateStr);

  const headerLabel = viewMode === 'month'
    ? `${MONTH_NAMES[month]} ${year}`
    : viewMode === 'week'
    ? `Week of ${currentDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
    : currentDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  // Week view: get 7 days starting from Sunday of current week
  const getWeekDays = () => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() - d.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const day = new Date(d);
      day.setDate(d.getDate() + i);
      return day;
    });
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight dark:text-slate-100 light:text-slate-900 flex items-center gap-2">
            <CalendarDays className="w-6 h-6 dark:text-emerald-400 light:text-purple-500" />
            Calendar
          </h1>
          <p className="text-xs dark:text-slate-400 light:text-slate-500 mt-0.5">
            Visualize deadlines — click any day to create a task with that due date
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex dark:bg-slate-900 light:bg-white border dark:border-slate-800 light:border-purple-200 rounded-xl p-1 text-xs">
            {(['day', 'week', 'month'] as ViewMode[]).map(v => (
              <button
                key={v}
                onClick={() => setViewMode(v)}
                className={`px-3 py-1 rounded-lg font-semibold capitalize transition cursor-pointer ${
                  viewMode === v
                    ? 'dark:bg-emerald-500 dark:text-slate-950 light:bg-purple-600 light:text-white'
                    : 'dark:text-slate-400 light:text-slate-500 hover:opacity-80'
                }`}
              >
                {v}
              </button>
            ))}
          </div>

          {/* Nav */}
          <div className="flex items-center dark:bg-slate-900 light:bg-white border dark:border-slate-800 light:border-purple-200 rounded-xl overflow-hidden">
            <button onClick={prev} className="p-2 dark:text-slate-400 light:text-slate-500 dark:hover:bg-slate-800 light:hover:bg-purple-50 transition cursor-pointer">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-4 text-xs font-bold dark:text-slate-200 light:text-slate-800 whitespace-nowrap">
              {headerLabel}
            </span>
            <button onClick={next} className="p-2 dark:text-slate-400 light:text-slate-500 dark:hover:bg-slate-800 light:hover:bg-purple-50 transition cursor-pointer">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() => setCurrentDate(new Date())}
            className="px-3 py-1.5 text-xs font-semibold dark:bg-slate-800 light:bg-white dark:text-slate-300 light:text-slate-700 border dark:border-slate-700 light:border-purple-200 rounded-xl hover:opacity-80 transition cursor-pointer"
          >
            Today
          </button>
        </div>
      </div>

      {/* Month View */}
      {viewMode === 'month' && (
        <div className="dark:bg-slate-900 light:bg-white rounded-2xl border dark:border-slate-800 light:border-purple-100 shadow-sm overflow-hidden">
          {/* Day-of-week headers */}
          <div className="grid grid-cols-7 border-b dark:border-slate-800 light:border-purple-100">
            {DAY_LABELS.map(d => (
              <div key={d} className="py-3 text-center text-[11px] font-bold uppercase dark:text-slate-500 light:text-slate-400 tracking-wide">
                {d}
              </div>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7">
            {/* Empty prefix cells */}
            {Array.from({ length: firstDayOfMonth }).map((_, i) => (
              <div key={`pre-${i}`} className="h-28 dark:bg-slate-950/20 light:bg-purple-50/30 border-r dark:border-slate-800 light:border-purple-100" />
            ))}

            {/* Day cells */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const dateStr = `${year}-${String(month + 1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
              const dayTasks = getTasksForDay(dateStr);
              const isToday = dateStr === todayStr;

              return (
                <div
                  key={day}
                  onClick={() => onOpenCreateModalWithDate?.(dateStr)}
                  className={`h-28 p-1.5 border-r border-b dark:border-slate-800 light:border-purple-100 transition cursor-pointer hover:dark:bg-slate-800/40 hover:light:bg-purple-50/60 ${
                    isToday ? 'dark:bg-emerald-950/20 light:bg-purple-100/60' : ''
                  }`}
                >
                  {/* Day number */}
                  <div className={`w-6 h-6 flex items-center justify-center text-xs font-bold rounded-full mb-1 ${
                    isToday
                      ? 'dark:bg-emerald-500 dark:text-slate-950 light:bg-purple-600 light:text-white'
                      : 'dark:text-slate-400 light:text-slate-600'
                  }`}>
                    {day}
                  </div>

                  {/* Task chips */}
                  <div className="space-y-0.5 overflow-hidden">
                    {dayTasks.slice(0, 3).map(task => {
                      const isOverdue = task.status !== 'COMPLETED' && dateStr < todayStr;
                      const colorClass = isOverdue
                        ? 'bg-rose-500/80 text-white'
                        : PRIORITY_COLORS[task.priority] || 'dark:bg-slate-600 light:bg-purple-400 text-white';
                      return (
                        <div
                          key={task.id}
                          onClick={e => { e.stopPropagation(); onSelectTask(task); }}
                          className={`${colorClass} text-[9px] font-semibold px-1.5 py-0.5 rounded truncate cursor-pointer hover:opacity-90`}
                          title={task.title}
                        >
                          {task.title}
                        </div>
                      );
                    })}
                    {dayTasks.length > 3 && (
                      <div className="text-[9px] dark:text-slate-500 light:text-slate-400 px-1">
                        +{dayTasks.length - 3} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Week View */}
      {viewMode === 'week' && (
        <div className="dark:bg-slate-900 light:bg-white rounded-2xl border dark:border-slate-800 light:border-purple-100 shadow-sm overflow-hidden">
          <div className="grid grid-cols-7 border-b dark:border-slate-800 light:border-purple-100">
            {getWeekDays().map(day => {
              const ds = day.toISOString().split('T')[0];
              const isToday = ds === todayStr;
              return (
                <div key={ds} className={`py-3 text-center border-r dark:border-slate-800 light:border-purple-100 cursor-pointer ${isToday ? 'dark:bg-emerald-950/20 light:bg-purple-100/60' : ''}`}
                  onClick={() => onOpenCreateModalWithDate?.(ds)}>
                  <div className="text-[10px] font-semibold uppercase dark:text-slate-500 light:text-slate-400">
                    {DAY_LABELS[day.getDay()]}
                  </div>
                  <div className={`text-base font-bold mt-0.5 ${isToday ? 'dark:text-emerald-400 light:text-purple-600' : 'dark:text-slate-200 light:text-slate-800'}`}>
                    {day.getDate()}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="grid grid-cols-7 min-h-[400px]">
            {getWeekDays().map(day => {
              const ds = day.toISOString().split('T')[0];
              const dayTasks = getTasksForDay(ds);
              return (
                <div key={ds} className="p-2 border-r dark:border-slate-800 light:border-purple-100 space-y-1 cursor-pointer hover:dark:bg-slate-800/20 hover:light:bg-purple-50/40"
                  onClick={() => onOpenCreateModalWithDate?.(ds)}>
                  {dayTasks.map(task => {
                    const isOverdue = task.status !== 'COMPLETED' && ds < todayStr;
                    return (
                      <div key={task.id}
                        onClick={e => { e.stopPropagation(); onSelectTask(task); }}
                        className={`${isOverdue ? 'bg-rose-500/15 border-rose-500/30 text-rose-400' : 'dark:bg-slate-800 light:bg-purple-50 dark:border-slate-700 light:border-purple-200 dark:text-slate-200 light:text-slate-800'} border text-[10px] font-semibold px-2 py-1 rounded-lg truncate cursor-pointer hover:opacity-80 transition`}>
                        {task.title}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Day View */}
      {viewMode === 'day' && (() => {
        const ds = currentDate.toISOString().split('T')[0];
        const dayTasks = getTasksForDay(ds);
        return (
          <div className="dark:bg-slate-900 light:bg-white rounded-2xl border dark:border-slate-800 light:border-purple-100 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold dark:text-slate-100 light:text-slate-900">
                {currentDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
              </h3>
              <button
                onClick={() => onOpenCreateModalWithDate?.(ds)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold dark:bg-emerald-500 dark:text-slate-950 light:bg-purple-600 light:text-white rounded-xl cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                Add Task
              </button>
            </div>

            {dayTasks.length === 0 ? (
              <div className="text-center py-12 dark:text-slate-500 light:text-slate-400 text-sm">
                <CalendarDays className="w-10 h-10 mx-auto mb-2 opacity-30" />
                No tasks due on this day
              </div>
            ) : (
              <div className="space-y-2">
                {dayTasks.map(task => {
                  const isOverdue = task.status !== 'COMPLETED' && ds < todayStr;
                  return (
                    <div
                      key={task.id}
                      onClick={() => onSelectTask(task)}
                      className="flex items-center justify-between p-4 dark:bg-slate-800/40 light:bg-purple-50 rounded-xl border dark:border-slate-700 light:border-purple-100 cursor-pointer hover:opacity-90 transition"
                    >
                      <div className="space-y-1">
                        <h4 className="text-sm font-semibold dark:text-slate-100 light:text-slate-900">{task.title}</h4>
                        <div className="flex items-center gap-2 text-[11px] dark:text-slate-400 light:text-slate-500">
                          <span>{task.category}</span>
                          <span>•</span>
                          <span>{task.assignedTo}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${PRIORITY_COLORS[task.priority] || ''}`}>
                          {task.priority}
                        </span>
                        {isOverdue && (
                          <span className="flex items-center gap-1 text-[10px] text-rose-400 font-semibold">
                            <AlertTriangle className="w-3 h-3" /> Overdue
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* Legend */}
      <div className="flex items-center gap-4 text-[10px] dark:text-slate-500 light:text-slate-400 flex-wrap">
        <span className="font-semibold uppercase tracking-wide">Priority:</span>
        {[['URGENT','bg-rose-500'],['HIGH','bg-amber-500'],['MEDIUM','bg-purple-500'],['LOW','bg-slate-500']].map(([p,c]) => (
          <span key={p} className="flex items-center gap-1">
            <span className={`w-2.5 h-2.5 rounded-full ${c}`} />
            {p}
          </span>
        ))}
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
          OVERDUE
        </span>
      </div>
    </div>
  );
};
