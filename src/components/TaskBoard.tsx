import React, { useState, useMemo } from 'react';
import {
  Kanban,
  Search,
  Filter,
  Plus,
  Edit2,
  Trash2,
  GripVertical,
  Clock,
  ChevronDown,
  AlertCircle,
  Zap,
  CheckCircle2,
  Circle,
} from 'lucide-react';
import { Task, TaskStatus, TaskPriority } from '../types';

interface TaskBoardProps {
  tasks: Task[];
  onOpenCreateModalWithStatus: (status: TaskStatus) => void;
  onSelectTask: (task: Task) => void;
  onUpdateStatus: (taskId: string, status: TaskStatus) => void;
  onDeleteTask: (taskId: string) => void;
}

const COLUMNS: { id: TaskStatus; label: string; color: string; lightColor: string; icon: React.ReactNode }[] = [
  { id: 'BACKLOG',     label: 'Backlog',     color: 'text-slate-400',   lightColor: 'text-slate-500',   icon: <Circle className="w-3.5 h-3.5" /> },
  { id: 'TODO',        label: 'To Do',       color: 'text-blue-400',    lightColor: 'text-blue-600',    icon: <Circle className="w-3.5 h-3.5 text-blue-400" /> },
  { id: 'IN_PROGRESS', label: 'In Progress', color: 'text-teal-400',    lightColor: 'text-indigo-600',  icon: <Zap className="w-3.5 h-3.5 text-teal-400" /> },
  { id: 'IN_REVIEW',   label: 'In Review',   color: 'text-amber-400',   lightColor: 'text-amber-600',   icon: <AlertCircle className="w-3.5 h-3.5 text-amber-400" /> },
  { id: 'COMPLETED',   label: 'Completed',   color: 'text-emerald-400', lightColor: 'text-emerald-600', icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> },
];

const PRIORITY_STYLES: Record<TaskPriority, { border: string; badge: string }> = {
  URGENT:  { border: 'border-l-rose-500',   badge: 'bg-rose-500/15 text-rose-400 border-rose-500/30' },
  HIGH:    { border: 'border-l-amber-500',  badge: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  MEDIUM:  { border: 'border-l-purple-500', badge: 'bg-purple-500/15 text-purple-400 border-purple-500/30' },
  LOW:     { border: 'border-l-slate-500',  badge: 'bg-slate-500/15 text-slate-400 border-slate-500/30' },
};

export const TaskBoard: React.FC<TaskBoardProps> = ({
  tasks,
  onOpenCreateModalWithStatus,
  onSelectTask,
  onUpdateStatus,
  onDeleteTask,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'ALL'>('ALL');
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const filteredTasks = useMemo(() => {
    return tasks.filter(t => {
      if (t.archived) return false;
      const matchSearch = !searchQuery ||
        t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.assignedTo.toLowerCase().includes(searchQuery.toLowerCase());
      const matchPriority = priorityFilter === 'ALL' || t.priority === priorityFilter;
      return matchSearch && matchPriority;
    });
  }, [tasks, searchQuery, priorityFilter]);

  const getColumnTasks = (status: TaskStatus) =>
    filteredTasks.filter(t => t.status === status);

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, status: TaskStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverColumn(status);
  };

  const handleDrop = (e: React.DragEvent, status: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain');
    if (taskId) {
      onUpdateStatus(taskId, status);
    }
    setDragOverColumn(null);
  };

  const handleDragLeave = () => setDragOverColumn(null);

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight dark:text-slate-100 light:text-slate-900 flex items-center gap-2">
            <Kanban className="w-6 h-6 dark:text-emerald-400 light:text-purple-500" />
            Kanban Board
          </h1>
          <p className="text-xs dark:text-slate-400 light:text-slate-500 mt-0.5">
            Drag & drop tasks across columns — {filteredTasks.length} tasks visible
          </p>
        </div>

        {/* Search & Filter */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 dark:text-slate-400 light:text-slate-400" />
            <input
              type="text"
              placeholder="Search tasks..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 text-xs dark:bg-slate-800 light:bg-white dark:text-slate-200 light:text-slate-800 dark:border-slate-700 light:border-purple-200 border rounded-lg focus:outline-none dark:focus:border-emerald-500 light:focus:border-purple-500 w-40"
            />
          </div>
          <select
            value={priorityFilter}
            onChange={e => setPriorityFilter(e.target.value as TaskPriority | 'ALL')}
            className="text-xs dark:bg-slate-800 light:bg-white dark:text-slate-200 light:text-slate-800 dark:border-slate-700 light:border-purple-200 border rounded-lg px-2 py-1.5 focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Priorities</option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>
      </div>

      {/* Kanban Columns */}
      <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar">
        {COLUMNS.map(col => {
          const colTasks = getColumnTasks(col.id);
          const isDragOver = dragOverColumn === col.id;

          return (
            <div
              key={col.id}
              className={`flex-shrink-0 w-72 flex flex-col rounded-2xl transition-all duration-200 ${
                isDragOver
                  ? 'dark:bg-slate-800/80 light:bg-purple-100/80 ring-2 dark:ring-emerald-500/50 light:ring-purple-500/50'
                  : 'dark:bg-slate-900/60 light:bg-white/80'
              } border dark:border-slate-800 light:border-purple-100 shadow-sm`}
              onDragOver={e => handleDragOver(e, col.id)}
              onDrop={e => handleDrop(e, col.id)}
              onDragLeave={handleDragLeave}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b dark:border-slate-800 light:border-purple-100">
                <div className="flex items-center gap-2">
                  <span className={`dark:${col.color} light:${col.lightColor}`}>{col.icon}</span>
                  <span className="text-xs font-bold dark:text-slate-200 light:text-slate-800">{col.label}</span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full dark:bg-slate-800 light:bg-purple-100 dark:text-slate-400 light:text-purple-700">
                    {colTasks.length}
                  </span>
                </div>
                <button
                  onClick={() => onOpenCreateModalWithStatus(col.id)}
                  className="p-1 rounded-md dark:text-slate-500 light:text-slate-400 dark:hover:text-emerald-400 light:hover:text-purple-600 dark:hover:bg-slate-800 light:hover:bg-purple-50 transition cursor-pointer"
                  title={`Add to ${col.label}`}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Task Cards */}
              <div className="flex-1 p-2 space-y-2 min-h-[200px] overflow-y-auto custom-scrollbar max-h-[calc(100vh-260px)]">
                {colTasks.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <div className="w-8 h-8 rounded-full dark:bg-slate-800 light:bg-purple-50 flex items-center justify-center mb-2">
                      <Plus className="w-4 h-4 dark:text-slate-600 light:text-purple-300" />
                    </div>
                    <p className="text-[11px] dark:text-slate-600 light:text-slate-400">
                      Drop tasks here or click + to add
                    </p>
                  </div>
                ) : (
                  colTasks.map(task => {
                    const priority = PRIORITY_STYLES[task.priority];
                    const isOverdue = task.status !== 'COMPLETED' && task.dueDate && task.dueDate < todayStr;
                    const subtasksDone = task.subtasks?.filter(s => s.completed).length || 0;
                    const subtasksTotal = task.subtasks?.length || 0;

                    return (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={e => handleDragStart(e, task.id)}
                        onClick={() => onSelectTask(task)}
                        className={`group relative dark:bg-slate-800 light:bg-white p-3 rounded-xl border-l-4 ${priority.border} dark:border-t dark:border-r dark:border-b dark:border-slate-700 light:border-t light:border-r light:border-b light:border-purple-100 cursor-pointer hover:shadow-md dark:hover:shadow-slate-950/50 light:hover:shadow-purple-100/80 transition-all duration-150 select-none`}
                      >
                        {/* Drag handle */}
                        <div className="absolute left-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <GripVertical className="w-3 h-3 dark:text-slate-600 light:text-slate-300" />
                        </div>

                        {/* Priority + Actions row */}
                        <div className="flex items-start justify-between mb-2">
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full border ${priority.badge}`}>
                            {task.priority}
                          </span>
                          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={e => { e.stopPropagation(); onSelectTask(task); }}
                              className="p-1 rounded dark:text-slate-400 dark:hover:text-purple-400 light:text-slate-400 light:hover:text-purple-600 dark:hover:bg-slate-700 light:hover:bg-purple-50 transition cursor-pointer"
                              title="Edit"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                            <button
                              onClick={e => { e.stopPropagation(); setDeleteConfirmId(task.id); }}
                              className="p-1 rounded dark:text-slate-400 dark:hover:text-rose-400 light:text-slate-400 light:hover:text-rose-500 dark:hover:bg-slate-700 light:hover:bg-rose-50 transition cursor-pointer"
                              title="Delete"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        {/* Title */}
                        <h4 className="text-xs font-semibold dark:text-slate-100 light:text-slate-900 leading-snug line-clamp-2 mb-2">
                          {task.title}
                        </h4>

                        {/* Category tag */}
                        <div className="text-[10px] dark:text-slate-500 light:text-slate-400 mb-2 truncate">
                          {task.category}
                        </div>

                        {/* Subtasks progress */}
                        {subtasksTotal > 0 && (
                          <div className="mb-2">
                            <div className="flex justify-between text-[9px] dark:text-slate-500 light:text-slate-400 mb-0.5">
                              <span>Subtasks</span>
                              <span>{subtasksDone}/{subtasksTotal}</span>
                            </div>
                            <div className="w-full dark:bg-slate-700 light:bg-purple-100 rounded-full h-1 overflow-hidden">
                              <div
                                className="dark:bg-emerald-400 light:bg-purple-500 h-full rounded-full transition-all"
                                style={{ width: `${(subtasksDone / subtasksTotal) * 100}%` }}
                              />
                            </div>
                          </div>
                        )}

                        {/* Footer: assignee + due date */}
                        <div className="flex items-center justify-between mt-2 pt-2 border-t dark:border-slate-700 light:border-purple-100">
                          <div className="flex items-center gap-1.5">
                            <div className="w-5 h-5 rounded-full dark:bg-emerald-500/20 light:bg-purple-500/20 flex items-center justify-center text-[9px] font-bold dark:text-emerald-400 light:text-purple-600">
                              {task.assignedTo?.charAt(0)?.toUpperCase() || '?'}
                            </div>
                            <span className="text-[10px] dark:text-slate-400 light:text-slate-500 truncate max-w-[70px]">
                              {task.assignedTo?.split(' ')[0]}
                            </span>
                          </div>
                          {task.dueDate && (
                            <div className={`flex items-center gap-1 text-[10px] ${
                              isOverdue
                                ? 'text-rose-400'
                                : 'dark:text-slate-500 light:text-slate-400'
                            }`}>
                              <Clock className="w-3 h-3" />
                              {task.dueDate}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Delete Confirmation Dialog */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="dark:bg-slate-900 light:bg-white w-full max-w-sm p-6 rounded-2xl border dark:border-slate-800 light:border-purple-200 shadow-2xl space-y-4">
            <h3 className="text-base font-bold dark:text-slate-100 light:text-slate-900">Delete Task?</h3>
            <p className="text-xs dark:text-slate-400 light:text-slate-600">
              This action is permanent and cannot be undone. The task and all its data will be removed.
            </p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 text-xs font-semibold dark:bg-slate-800 light:bg-slate-100 dark:text-slate-300 light:text-slate-700 rounded-xl cursor-pointer hover:opacity-80 transition"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (deleteConfirmId) onDeleteTask(deleteConfirmId);
                  setDeleteConfirmId(null);
                }}
                className="px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white rounded-xl cursor-pointer transition"
              >
                Delete Task
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
