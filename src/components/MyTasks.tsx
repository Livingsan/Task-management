import React, { useState, useMemo } from 'react';
import {
  CheckSquare,
  Search,
  Plus,
  Trash2,
  Edit2,
  Copy,
  CheckCircle2,
  Clock,
  Archive,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
} from 'lucide-react';
import { Task, TaskStatus, TaskPriority, User } from '../types';

interface MyTasksProps {
  user: User | null;
  tasks: Task[];
  onSelectTask: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onUpdateStatus: (taskId: string, status: TaskStatus) => void;
  onOpenCreateModal: () => void;
  onDuplicateTask: (task: Task) => void;
  onArchiveTask?: (taskId: string) => void;
  onRestoreTask?: (taskId: string) => void;
}

type BulkActionType = `status:${TaskStatus}` | `priority:${TaskPriority}` | 'delete' | '';

export const MyTasks: React.FC<MyTasksProps> = ({
  user,
  tasks,
  onSelectTask,
  onEditTask,
  onDeleteTask,
  onUpdateStatus,
  onOpenCreateModal,
  onDuplicateTask,
  onArchiveTask,
  onRestoreTask,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'ALL'>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'ALL'>('ALL');
  const [showArchived, setShowArchived] = useState(false);
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [bulkAction, setBulkAction] = useState<BulkActionType>('');
  const [deleteConfirmIds, setDeleteConfirmIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Filter tasks assigned to current user
  const myTasks = useMemo(() => {
    return tasks.filter((t) => {
      const matchArchived = showArchived ? t.archived === true : t.archived !== true;
      const matchUser = user ? t.assignedTo?.toLowerCase().includes(user.fullName.toLowerCase()) || t.assignedTo?.toLowerCase().includes(user.username.toLowerCase()) : true;
      const matchSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase()) || t.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchStatus = statusFilter === 'ALL' || t.status === statusFilter;
      const matchPriority = priorityFilter === 'ALL' || t.priority === priorityFilter;
      return matchArchived && matchUser && matchSearch && matchStatus && matchPriority;
    });
  }, [tasks, user, searchQuery, statusFilter, priorityFilter, showArchived]);

  const totalPages = Math.ceil(myTasks.length / itemsPerPage) || 1;
  const paginatedTasks = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return myTasks.slice(start, start + itemsPerPage);
  }, [myTasks, currentPage]);

  const toggleSelectTask = (id: string) => {
    setSelectedTaskIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    const pageIds = paginatedTasks.map(t => t.id);
    const allSelected = pageIds.every(id => selectedTaskIds.includes(id));
    if (allSelected) {
      setSelectedTaskIds(prev => prev.filter(id => !pageIds.includes(id)));
    } else {
      setSelectedTaskIds(prev => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const applyBulkAction = () => {
    if (!bulkAction || selectedTaskIds.length === 0) return;
    if (bulkAction === 'delete') {
      setDeleteConfirmIds([...selectedTaskIds]);
    } else if (bulkAction.startsWith('status:')) {
      const newStatus = bulkAction.replace('status:', '') as TaskStatus;
      selectedTaskIds.forEach(id => onUpdateStatus(id, newStatus));
      setSelectedTaskIds([]);
      setBulkAction('');
    } else if (bulkAction.startsWith('priority:')) {
      const token = localStorage.getItem('taskflow_jwt');
      const newPriority = bulkAction.replace('priority:', '') as TaskPriority;
      Promise.all(
        selectedTaskIds.map(id =>
          fetch(`/api/v1/tasks/${id}/priority`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ priority: newPriority }),
          })
        )
      ).finally(() => {
        setSelectedTaskIds([]);
        setBulkAction('');
        window.dispatchEvent(new Event('taskflow:refresh'));
      });
    }
  };

  const getPriorityBadge = (priority: TaskPriority) => {
    switch (priority) {
      case 'URGENT':
        return 'bg-rose-500/15 text-rose-400 light:bg-rose-100 light:text-rose-700 border-rose-500/20';
      case 'HIGH':
        return 'bg-amber-500/15 text-amber-400 light:bg-amber-100 light:text-amber-700 border-amber-500/20';
      case 'MEDIUM':
        return 'dark:bg-emerald-500/15 dark:text-emerald-400 light:bg-purple-500/15 light:text-purple-700 border-purple-500/20';
      default:
        return 'bg-slate-500/15 text-slate-400 light:bg-slate-100 light:text-slate-700 border-slate-500/20';
    }
  };

  return (
    <div className="space-y-6">

      {/* Delete Confirmation Dialog */}
      {deleteConfirmIds.length > 0 && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="dark:bg-slate-900 light:bg-white w-full max-w-sm p-6 rounded-2xl border dark:border-slate-800 light:border-purple-200 shadow-2xl space-y-4 animate-slide-in-up">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-rose-500/15 rounded-xl"><AlertTriangle className="w-5 h-5 text-rose-400" /></div>
              <h3 className="font-bold dark:text-slate-100 light:text-slate-900">Delete {deleteConfirmIds.length} task{deleteConfirmIds.length > 1 ? 's' : ''}?</h3>
            </div>
            <p className="text-xs dark:text-slate-400 light:text-slate-600">This is permanent and cannot be undone.</p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setDeleteConfirmIds([])} className="px-4 py-2 text-xs font-semibold dark:bg-slate-800 light:bg-slate-100 dark:text-slate-300 light:text-slate-700 rounded-xl cursor-pointer">Cancel</button>
              <button onClick={() => {
                deleteConfirmIds.forEach(id => onDeleteTask(id));
                setSelectedTaskIds([]);
                setDeleteConfirmIds([]);
                setBulkAction('');
              }} className="px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white rounded-xl cursor-pointer transition">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight dark:text-slate-100 light:text-slate-900 flex items-center gap-2">
            <CheckSquare className="w-6 h-6 dark:text-emerald-400 light:text-purple-500" />
            My Tasks
          </h1>
          <p className="text-xs dark:text-slate-400 light:text-slate-500 mt-1">
            {myTasks.length} tasks assigned to you — with progress tracking, subtask checklists, and bulk operations.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowArchived(!showArchived)}
            className={`px-3 py-2 text-xs font-semibold rounded-xl border transition cursor-pointer flex items-center gap-1.5 ${
              showArchived ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 light:bg-white light:text-slate-700 light:border-purple-200'
            }`}>
            <Archive className="w-4 h-4" />
            {showArchived ? 'Active Tasks' : 'Archived'}
          </button>
          <button onClick={onOpenCreateModal}
            className="flex items-center gap-2 px-4 py-2 dark:bg-emerald-500 dark:text-slate-950 light:bg-purple-600 light:text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer">
            <Plus className="w-4 h-4 stroke-[3]" /> Create Task
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="dark:bg-slate-900 light:bg-white p-4 rounded-2xl border dark:border-slate-800 light:border-purple-100 shadow-sm flex flex-col md:flex-row gap-3 items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Search tasks, descriptions..."
            value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full dark:bg-slate-800 light:bg-purple-50/50 dark:text-slate-200 light:text-slate-800 text-xs pl-9 pr-4 py-2 rounded-xl border dark:border-slate-700 light:border-purple-200 focus:outline-none focus:border-purple-500"
          />
        </div>
        <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as TaskStatus | 'ALL')}
            className="dark:bg-slate-800 light:bg-purple-50/50 dark:text-slate-200 light:text-slate-800 text-xs px-3 py-2 rounded-xl border dark:border-slate-700 light:border-purple-200 focus:outline-none cursor-pointer">
            <option value="ALL">All Statuses</option>
            <option value="BACKLOG">Backlog</option>
            <option value="TODO">To Do</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="IN_REVIEW">In Review</option>
            <option value="COMPLETED">Completed</option>
          </select>
          <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | 'ALL')}
            className="dark:bg-slate-800 light:bg-purple-50/50 dark:text-slate-200 light:text-slate-800 text-xs px-3 py-2 rounded-xl border dark:border-slate-700 light:border-purple-200 focus:outline-none cursor-pointer">
            <option value="ALL">All Priorities</option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>
      </div>

      {/* Bulk Actions Bar */}
      {selectedTaskIds.length > 0 && (
        <div className="flex items-center gap-3 px-4 py-2.5 dark:bg-slate-800/80 light:bg-purple-50 rounded-xl border dark:border-slate-700 light:border-purple-200 text-xs animate-slide-in-up flex-wrap">
          <span className="font-bold dark:text-emerald-400 light:text-purple-600">{selectedTaskIds.length} selected</span>
          <select value={bulkAction} onChange={e => setBulkAction(e.target.value as BulkActionType)}
            className="text-xs dark:bg-slate-700 light:bg-white dark:text-slate-200 light:text-slate-800 border dark:border-slate-600 light:border-purple-200 rounded-lg px-2 py-1 cursor-pointer">
            <option value="">Bulk action...</option>
            <optgroup label="— Set Status">
              <option value="status:TODO">→ To Do</option>
              <option value="status:IN_PROGRESS">→ In Progress</option>
              <option value="status:IN_REVIEW">→ In Review</option>
              <option value="status:COMPLETED">→ Completed</option>
            </optgroup>
            <optgroup label="— Set Priority">
              <option value="priority:URGENT">🔴 Urgent</option>
              <option value="priority:HIGH">🟠 High</option>
              <option value="priority:MEDIUM">🟡 Medium</option>
              <option value="priority:LOW">⚪ Low</option>
            </optgroup>
            <option value="delete">🗑 Delete Selected</option>
          </select>
          <button onClick={applyBulkAction} disabled={!bulkAction}
            className="px-3 py-1 dark:bg-emerald-500 dark:text-slate-950 light:bg-purple-600 light:text-white font-bold rounded-lg disabled:opacity-40 cursor-pointer">
            Apply
          </button>
          <button onClick={() => setSelectedTaskIds([])} className="ml-auto dark:text-slate-400 light:text-slate-500 hover:opacity-70 cursor-pointer">Clear</button>
        </div>
      )}

      {/* Task Cards */}
      <div className="space-y-3">
        {paginatedTasks.length > 0 && (
          <div className="flex items-center gap-2 px-1 pb-1">
            <button onClick={toggleSelectAll} className="flex items-center gap-2 text-xs dark:text-slate-400 light:text-slate-500 hover:opacity-80 cursor-pointer">
              <div className={`w-4 h-4 rounded border flex items-center justify-center transition ${
                paginatedTasks.every(t => selectedTaskIds.includes(t.id))
                  ? 'dark:bg-emerald-500 dark:border-emerald-500 light:bg-purple-600 light:border-purple-600 text-white'
                  : 'dark:border-slate-600 light:border-purple-300'
              }`}>
                {paginatedTasks.every(t => selectedTaskIds.includes(t.id)) && <CheckCircle2 className="w-3 h-3" />}
              </div>
              Select page ({paginatedTasks.length})
            </button>
          </div>
        )}
        {paginatedTasks.length === 0 ? (
          <div className="dark:bg-slate-900/60 light:bg-white p-12 rounded-2xl border border-dashed dark:border-slate-800 light:border-purple-200 text-center">
            <CheckSquare className="w-10 h-10 dark:text-slate-600 light:text-purple-300 mx-auto mb-3" />
            <h3 className="text-base font-bold dark:text-slate-300 light:text-slate-700">No tasks found</h3>
            <p className="text-xs dark:text-slate-500 light:text-slate-500 mt-1">Get started by creating a new task or clearing search filters.</p>
          </div>
        ) : (
          paginatedTasks.map((t) => {
            const isCompleted = t.status === 'COMPLETED';
            const isSelected = selectedTaskIds.includes(t.id);
            return (
              <div
                key={t.id}
                className={`dark:bg-slate-900 light:bg-white p-4 rounded-2xl border transition shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
                  isSelected ? 'dark:border-emerald-500/50 light:border-purple-400' : 'dark:border-slate-800 light:border-purple-100/80 hover:dark:border-slate-700 hover:light:border-purple-200'
                } ${ isCompleted ? 'opacity-75' : '' }`}
              >
                <div className="flex items-start gap-3.5 flex-1 min-w-0">
                  <button
                    onClick={(e) => { e.stopPropagation(); toggleSelectTask(t.id); }}
                    className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center transition cursor-pointer shrink-0 ${
                      isSelected
                        ? 'dark:bg-emerald-500 dark:border-emerald-500 light:bg-purple-600 light:border-purple-600 text-white'
                        : 'dark:border-slate-600 light:border-purple-300 hover:border-purple-400'
                    }`}
                  >
                    {isSelected && <CheckCircle2 className="w-3.5 h-3.5" />}
                  </button>

                  <div className="flex items-start gap-3.5 flex-1 min-w-0 cursor-pointer" onClick={() => onSelectTask(t)}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdateStatus(t.id, isCompleted ? 'TODO' : 'COMPLETED');
                      }}
                      className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center transition cursor-pointer shrink-0 ${
                        isCompleted
                          ? 'dark:bg-emerald-500 dark:border-emerald-500 light:bg-purple-600 light:border-purple-600 text-white'
                          : 'dark:border-slate-600 light:border-purple-300 hover:border-purple-500'
                      }`}
                    >
                      {isCompleted && <CheckCircle2 className="w-3.5 h-3.5" />}
                    </button>

                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className={`text-sm font-semibold ${isCompleted ? 'line-through text-slate-400' : 'dark:text-slate-100 light:text-slate-900'}`}>
                          {t.title}
                        </h4>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getPriorityBadge(t.priority)}`}>
                          {t.priority}
                        </span>
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full dark:bg-slate-800 light:bg-purple-50 dark:text-slate-400 light:text-purple-700">
                          {t.category}
                        </span>
                      </div>

                      <p className="text-xs dark:text-slate-400 light:text-slate-600 line-clamp-1">
                        {t.description || 'No description provided.'}
                      </p>

                      <div className="flex items-center gap-4 text-[10px] dark:text-slate-400 light:text-slate-500 pt-1 flex-wrap">
                        <span>Logged: {t.spentHours || 0} / {t.estimatedHours || 4} hrs</span>
                        <span>Progress: {t.progress || 0}%</span>
                        {t.subtasks && t.subtasks.length > 0 && (
                          <span>Subtasks: {t.subtasks.filter((s) => s.completed).length}/{t.subtasks.length}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-2 md:pt-0 dark:border-slate-800/60 light:border-purple-100 shrink-0">
                  <div className="text-right">
                    <div className="text-[11px] font-medium dark:text-slate-400 light:text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Due {t.dueDate || 'No date'}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => onDuplicateTask(t)}
                      title="Duplicate Task"
                      className="p-1.5 dark:text-slate-400 light:text-slate-500 hover:text-purple-400 hover:dark:bg-slate-800 hover:light:bg-purple-100 rounded-lg transition cursor-pointer"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onEditTask(t)}
                      title="Edit Task"
                      className="p-1.5 dark:text-slate-400 light:text-slate-500 hover:text-purple-400 hover:dark:bg-slate-800 hover:light:bg-purple-100 rounded-lg transition cursor-pointer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    {onArchiveTask && (
                      <button
                        onClick={() => onArchiveTask(t.id)}
                        title="Archive Task"
                        className="p-1.5 dark:text-slate-400 light:text-slate-500 hover:text-amber-400 hover:dark:bg-slate-800 hover:light:bg-purple-100 rounded-lg transition cursor-pointer"
                      >
                        <Archive className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => onDeleteTask(t.id)}
                      title="Delete Task"
                      className="p-1.5 dark:text-slate-400 light:text-slate-500 hover:text-rose-400 hover:dark:bg-slate-800 hover:light:bg-purple-100 rounded-lg transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 text-xs dark:text-slate-400 light:text-slate-500">
          <div>
            Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, myTasks.length)} of {myTasks.length} tasks
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg dark:bg-slate-900 light:bg-white border dark:border-slate-800 light:border-purple-200 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span>Page {currentPage} of {totalPages}</span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg dark:bg-slate-900 light:bg-white border dark:border-slate-800 light:border-purple-200 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
