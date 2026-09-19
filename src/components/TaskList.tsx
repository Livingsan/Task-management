import React, { useState, useMemo } from 'react';
import {
  ListTodo,
  Search,
  Plus,
  Edit2,
  Trash2,
  CheckSquare,
  Square,
  ChevronUp,
  ChevronDown,
  Download,
  FileSpreadsheet,
  Filter,
  ChevronLeft,
  ChevronRight,
  Archive,
  AlertTriangle,
} from 'lucide-react';
import { Task, TaskStatus, TaskPriority } from '../types';

interface TaskListProps {
  tasks: Task[];
  onSelectTask: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onUpdateStatus: (taskId: string, status: TaskStatus) => void;
  onOpenCreateModal: () => void;
  onBulkDelete: (ids: string[]) => void;
  onBulkUpdateStatus: (ids: string[], status: TaskStatus) => void;
}

type SortField = 'title' | 'priority' | 'status' | 'dueDate' | 'progress' | 'assignedTo';
type SortDir = 'asc' | 'desc';

const PRIORITY_ORDER: Record<TaskPriority, number> = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
const STATUS_ORDER: Record<TaskStatus, number> = { BACKLOG: 0, TODO: 1, IN_PROGRESS: 2, IN_REVIEW: 3, COMPLETED: 4 };

const PRIORITY_BADGE: Record<TaskPriority, string> = {
  URGENT: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  HIGH:   'bg-amber-500/15 text-amber-400 border-amber-500/30',
  MEDIUM: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
  LOW:    'bg-slate-500/15 text-slate-400 border-slate-500/30',
};

const STATUS_BADGE: Record<TaskStatus, string> = {
  BACKLOG:     'bg-slate-500/15 text-slate-400 border-slate-500/30',
  TODO:        'bg-blue-500/15 text-blue-400 border-blue-500/30',
  IN_PROGRESS: 'bg-teal-500/15 text-teal-400 border-teal-500/30',
  IN_REVIEW:   'bg-amber-500/15 text-amber-400 border-amber-500/30',
  COMPLETED:   'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
};

const ITEMS_PER_PAGE = 15;

export const TaskList: React.FC<TaskListProps> = ({
  tasks,
  onSelectTask,
  onEditTask,
  onDeleteTask,
  onUpdateStatus,
  onOpenCreateModal,
  onBulkDelete,
  onBulkUpdateStatus,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'ALL'>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'ALL'>('ALL');
  const [sortField, setSortField] = useState<SortField>('dueDate');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const [bulkAction, setBulkAction] = useState<string>('');
  const [deleteConfirmIds, setDeleteConfirmIds] = useState<string[]>([]);

  const todayStr = new Date().toISOString().split('T')[0];

  const filtered = useMemo(() => {
    return tasks
      .filter(t => !t.archived)
      .filter(t => {
        const q = search.toLowerCase();
        return !q || t.title.toLowerCase().includes(q) || t.assignedTo?.toLowerCase().includes(q) || t.category?.toLowerCase().includes(q);
      })
      .filter(t => statusFilter === 'ALL' || t.status === statusFilter)
      .filter(t => priorityFilter === 'ALL' || t.priority === priorityFilter)
      .sort((a, b) => {
        let cmp = 0;
        if (sortField === 'title')      cmp = a.title.localeCompare(b.title);
        else if (sortField === 'priority')   cmp = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
        else if (sortField === 'status')     cmp = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
        else if (sortField === 'dueDate')    cmp = (a.dueDate || '').localeCompare(b.dueDate || '');
        else if (sortField === 'progress')   cmp = (a.progress || 0) - (b.progress || 0);
        else if (sortField === 'assignedTo') cmp = (a.assignedTo || '').localeCompare(b.assignedTo || '');
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [tasks, search, statusFilter, priorityFilter, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const page = Math.min(currentPage, totalPages);
  const pageItems = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  const allPageSelected = pageItems.length > 0 && pageItems.every(t => selectedIds.has(t.id));

  const handleSort = (field: SortField) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (allPageSelected) {
      setSelectedIds(prev => {
        const next = new Set(prev);
        pageItems.forEach(t => next.delete(t.id));
        return next;
      });
    } else {
      setSelectedIds(prev => {
        const next = new Set(prev);
        pageItems.forEach(t => next.add(t.id));
        return next;
      });
    }
  };

  const handleBulkAction = () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0 || !bulkAction) return;
    if (bulkAction === 'DELETE') {
      setDeleteConfirmIds(ids);
    } else {
      onBulkUpdateStatus(ids, bulkAction as TaskStatus);
      setSelectedIds(new Set());
      setBulkAction('');
    }
  };

  const exportCSV = () => {
    const headers = ['ID', 'Title', 'Status', 'Priority', 'Category', 'Assignee', 'Due Date', 'Progress %', 'Tags'];
    const rows = filtered.map(t => [
      t.id,
      `"${t.title.replace(/"/g, '""')}"`,
      t.status,
      t.priority,
      `"${t.category || ''}"`,
      `"${t.assignedTo || ''}"`,
      t.dueDate || '',
      t.progress || 0,
      `"${(t.tags || []).join('; ')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Liv_TaskFlow_Export_${todayStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportExcel = () => {
    // Generate TSV which Excel opens natively
    const headers = ['ID', 'Title', 'Status', 'Priority', 'Category', 'Assignee', 'Due Date', 'Progress %', 'Est. Hours', 'Logged Hours', 'Tags'];
    const rows = filtered.map(t => [
      t.id,
      t.title,
      t.status,
      t.priority,
      t.category || '',
      t.assignedTo || '',
      t.dueDate || '',
      t.progress || 0,
      t.estimatedHours || 0,
      t.spentHours || 0,
      (t.tags || []).join('; '),
    ]);
    const tsv = [headers.join('\t'), ...rows.map(r => r.join('\t'))].join('\n');
    const blob = new Blob(['\ufeff' + tsv], { type: 'text/tab-separated-values;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Liv_TaskFlow_Export_${todayStr}.xls`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const SortIcon: React.FC<{ field: SortField }> = ({ field }) => {
    if (sortField !== field) return <ChevronDown className="w-3 h-3 opacity-30" />;
    return sortDir === 'asc' ? <ChevronUp className="w-3 h-3 dark:text-emerald-400 light:text-purple-600" /> : <ChevronDown className="w-3 h-3 dark:text-emerald-400 light:text-purple-600" />;
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight dark:text-slate-100 light:text-slate-900 flex items-center gap-2">
            <ListTodo className="w-6 h-6 dark:text-emerald-400 light:text-purple-500" />
            Task List
          </h1>
          <p className="text-xs dark:text-slate-400 light:text-slate-500 mt-0.5">
            {filtered.length} tasks · sortable, filterable data table with bulk operations
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={exportCSV} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold dark:bg-slate-800 light:bg-white dark:text-slate-300 light:text-slate-700 dark:border-slate-700 light:border-purple-200 border rounded-lg hover:opacity-80 transition cursor-pointer">
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button onClick={exportExcel} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold dark:bg-slate-800 light:bg-white dark:text-slate-300 light:text-slate-700 dark:border-slate-700 light:border-purple-200 border rounded-lg hover:opacity-80 transition cursor-pointer">
            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
          </button>
          <button onClick={onOpenCreateModal} className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold dark:bg-emerald-500 dark:text-slate-950 light:bg-purple-600 light:text-white rounded-lg shadow-md transition cursor-pointer">
            <Plus className="w-3.5 h-3.5 stroke-[3]" /> New Task
          </button>
        </div>
      </div>

      {/* Filters Row */}
      <div className="flex flex-wrap gap-2 items-center dark:bg-slate-900 light:bg-white p-3 rounded-xl border dark:border-slate-800 light:border-purple-100">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 dark:text-slate-400 light:text-slate-400" />
          <input
            type="text"
            placeholder="Search tasks, assignee, category..."
            value={search}
            onChange={e => { setSearch(e.target.value); setCurrentPage(1); }}
            className="w-full pl-8 pr-3 py-1.5 text-xs dark:bg-slate-800 light:bg-purple-50/50 dark:text-slate-200 light:text-slate-800 dark:border-slate-700 light:border-purple-200 border rounded-lg focus:outline-none dark:focus:border-emerald-500 light:focus:border-purple-500"
          />
        </div>
        <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value as TaskStatus | 'ALL'); setCurrentPage(1); }}
          className="text-xs dark:bg-slate-800 light:bg-purple-50/50 dark:text-slate-200 light:text-slate-800 dark:border-slate-700 light:border-purple-200 border rounded-lg px-2 py-1.5 cursor-pointer focus:outline-none">
          <option value="ALL">All Statuses</option>
          <option value="BACKLOG">Backlog</option>
          <option value="TODO">To Do</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="IN_REVIEW">In Review</option>
          <option value="COMPLETED">Completed</option>
        </select>
        <select value={priorityFilter} onChange={e => { setPriorityFilter(e.target.value as TaskPriority | 'ALL'); setCurrentPage(1); }}
          className="text-xs dark:bg-slate-800 light:bg-purple-50/50 dark:text-slate-200 light:text-slate-800 dark:border-slate-700 light:border-purple-200 border rounded-lg px-2 py-1.5 cursor-pointer focus:outline-none">
          <option value="ALL">All Priorities</option>
          <option value="URGENT">Urgent</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>
      </div>

      {/* Bulk Actions Bar */}
      {selectedIds.size > 0 && (
        <div className="flex items-center gap-3 px-4 py-2.5 dark:bg-slate-800/80 light:bg-purple-50 rounded-xl border dark:border-slate-700 light:border-purple-200 text-xs animate-slide-in-up">
          <span className="font-bold dark:text-emerald-400 light:text-purple-600">{selectedIds.size} selected</span>
          <select value={bulkAction} onChange={e => setBulkAction(e.target.value)}
            className="text-xs dark:bg-slate-700 light:bg-white dark:text-slate-200 light:text-slate-800 border dark:border-slate-600 light:border-purple-200 rounded-lg px-2 py-1 cursor-pointer">
            <option value="">Bulk action...</option>
            <option value="TODO">→ Set To Do</option>
            <option value="IN_PROGRESS">→ Set In Progress</option>
            <option value="IN_REVIEW">→ Set In Review</option>
            <option value="COMPLETED">→ Mark Completed</option>
            <option value="DELETE">🗑 Delete Selected</option>
          </select>
          <button onClick={handleBulkAction} disabled={!bulkAction}
            className="px-3 py-1 dark:bg-emerald-500 dark:text-slate-950 light:bg-purple-600 light:text-white font-bold rounded-lg disabled:opacity-40 cursor-pointer">
            Apply
          </button>
          <button onClick={() => setSelectedIds(new Set())}
            className="ml-auto dark:text-slate-400 light:text-slate-500 hover:opacity-70 cursor-pointer">
            Clear selection
          </button>
        </div>
      )}

      {/* Table */}
      <div className="dark:bg-slate-900 light:bg-white rounded-2xl border dark:border-slate-800 light:border-purple-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left text-xs">
            <thead className="dark:bg-slate-800/60 light:bg-purple-50 dark:text-slate-400 light:text-purple-900 uppercase font-semibold tracking-wide">
              <tr>
                <th className="p-3 w-10">
                  <button onClick={toggleSelectAll} className="cursor-pointer">
                    {allPageSelected
                      ? <CheckSquare className="w-4 h-4 dark:text-emerald-400 light:text-purple-600" />
                      : <Square className="w-4 h-4 dark:text-slate-500 light:text-slate-400" />
                    }
                  </button>
                </th>
                {([
                  { field: 'title',      label: 'Title' },
                  { field: 'assignedTo', label: 'Assignee' },
                  { field: 'priority',   label: 'Priority' },
                  { field: 'status',     label: 'Status' },
                  { field: 'dueDate',    label: 'Due Date' },
                  { field: 'progress',   label: 'Progress' },
                ] as { field: SortField; label: string }[]).map(col => (
                  <th key={col.field} className="p-3 whitespace-nowrap">
                    <button onClick={() => handleSort(col.field)} className="flex items-center gap-1 cursor-pointer hover:opacity-70 transition">
                      {col.label}
                      <SortIcon field={col.field} />
                    </button>
                  </th>
                ))}
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y dark:divide-slate-800 light:divide-purple-100">
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center dark:text-slate-500 light:text-slate-400">
                    <ListTodo className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    <div className="font-semibold">No tasks match the current filters</div>
                    <div className="text-[11px] mt-1">Try adjusting your search or filters</div>
                  </td>
                </tr>
              ) : (
                pageItems.map(task => {
                  const isOverdue = task.status !== 'COMPLETED' && task.dueDate && task.dueDate < todayStr;
                  return (
                    <tr
                      key={task.id}
                      className={`dark:hover:bg-slate-800/40 light:hover:bg-purple-50/60 transition ${selectedIds.has(task.id) ? 'dark:bg-slate-800/30 light:bg-purple-50/40' : ''}`}
                    >
                      <td className="p-3">
                        <button onClick={() => toggleSelect(task.id)} className="cursor-pointer">
                          {selectedIds.has(task.id)
                            ? <CheckSquare className="w-4 h-4 dark:text-emerald-400 light:text-purple-600" />
                            : <Square className="w-4 h-4 dark:text-slate-600 light:text-slate-300" />
                          }
                        </button>
                      </td>
                      <td className="p-3 max-w-[220px]">
                        <button onClick={() => onSelectTask(task)} className="text-left cursor-pointer">
                          <div className="font-semibold dark:text-slate-100 light:text-slate-900 line-clamp-1 hover:dark:text-emerald-400 hover:light:text-purple-600 transition">
                            {task.title}
                          </div>
                          <div className="text-[10px] dark:text-slate-500 light:text-slate-400 truncate">{task.category}</div>
                        </button>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-1.5">
                          <div className="w-5 h-5 rounded-full dark:bg-emerald-500/20 light:bg-purple-500/20 flex items-center justify-center text-[9px] font-bold dark:text-emerald-400 light:text-purple-600">
                            {task.assignedTo?.charAt(0)?.toUpperCase() || '?'}
                          </div>
                          <span className="dark:text-slate-300 light:text-slate-700 truncate max-w-[90px]">{task.assignedTo?.split(' ')[0]}</span>
                        </div>
                      </td>
                      <td className="p-3">
                        <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold border ${PRIORITY_BADGE[task.priority]}`}>
                          {task.priority}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_BADGE[task.status]}`}>
                          {task.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className={`p-3 text-[11px] font-medium ${isOverdue ? 'text-rose-400' : 'dark:text-slate-400 light:text-slate-500'}`}>
                        {task.dueDate || '—'}
                        {isOverdue && <span className="ml-1 text-[9px] text-rose-400">OVERDUE</span>}
                      </td>
                      <td className="p-3 min-w-[100px]">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 dark:bg-slate-700 light:bg-purple-100 rounded-full h-1.5 overflow-hidden">
                            <div
                              className="dark:bg-emerald-400 light:bg-purple-500 h-full rounded-full progress-bar"
                              style={{ width: `${task.progress || 0}%` }}
                            />
                          </div>
                          <span className="text-[10px] font-medium dark:text-slate-400 light:text-slate-500 w-7 text-right">{task.progress || 0}%</span>
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => onEditTask(task)} title="Edit" className="p-1.5 rounded-lg dark:text-slate-400 dark:hover:text-purple-400 dark:hover:bg-slate-700 light:text-slate-400 light:hover:text-purple-600 light:hover:bg-purple-50 transition cursor-pointer">
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => setDeleteConfirmIds([task.id])} title="Delete" className="p-1.5 rounded-lg dark:text-slate-400 dark:hover:text-rose-400 dark:hover:bg-slate-700 light:text-slate-400 light:hover:text-rose-500 light:hover:bg-rose-50 transition cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t dark:border-slate-800 light:border-purple-100 text-xs dark:text-slate-400 light:text-slate-500">
            <span>Showing {(page - 1) * ITEMS_PER_PAGE + 1}–{Math.min(page * ITEMS_PER_PAGE, filtered.length)} of {filtered.length}</span>
            <div className="flex items-center gap-2">
              <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={page === 1}
                className="p-1 rounded dark:bg-slate-800 light:bg-purple-50 disabled:opacity-40 cursor-pointer">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span>Page {page} / {totalPages}</span>
              <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                className="p-1 rounded dark:bg-slate-800 light:bg-purple-50 disabled:opacity-40 cursor-pointer">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation */}
      {deleteConfirmIds.length > 0 && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="dark:bg-slate-900 light:bg-white w-full max-w-sm p-6 rounded-2xl border dark:border-slate-800 light:border-purple-200 shadow-2xl space-y-4 animate-slide-in-up">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-rose-500/15 rounded-xl">
                <AlertTriangle className="w-5 h-5 text-rose-400" />
              </div>
              <h3 className="font-bold dark:text-slate-100 light:text-slate-900">
                Delete {deleteConfirmIds.length > 1 ? `${deleteConfirmIds.length} tasks` : 'task'}?
              </h3>
            </div>
            <p className="text-xs dark:text-slate-400 light:text-slate-600">This is permanent and cannot be undone.</p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setDeleteConfirmIds([])}
                className="px-4 py-2 text-xs font-semibold dark:bg-slate-800 light:bg-slate-100 dark:text-slate-300 light:text-slate-700 rounded-xl cursor-pointer">
                Cancel
              </button>
              <button onClick={() => {
                onBulkDelete(deleteConfirmIds);
                setSelectedIds(new Set());
                setDeleteConfirmIds([]);
                setBulkAction('');
              }} className="px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white rounded-xl cursor-pointer transition">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
