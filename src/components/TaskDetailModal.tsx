import React, { useState, useEffect } from 'react';
import {
  X,
  Edit2,
  Trash2,
  Clock,
  Calendar,
  User,
  Tag,
  CheckSquare,
  Plus,
  MessageSquare,
  FileText,
  Send,
  CheckCircle2,
  AlertCircle,
  Play,
  Sparkles,
  History,
} from 'lucide-react';
import { Task, TaskStatus, Subtask, Comment, TimeLog } from '../types';

interface TaskDetailModalProps {
  task: Task | null;
  onClose: () => void;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
  onUpdateSubtasks: (taskId: string, subtasks: Subtask[]) => void;
  onUpdateStatus: (taskId: string, status: TaskStatus) => void;
}

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({
  task,
  onClose,
  onEdit,
  onDelete,
  onUpdateSubtasks,
  onUpdateStatus,
}) => {
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [newCommentText, setNewCommentText] = useState('');
  const [comments, setComments] = useState<Comment[]>(task?.comments || []);
  const [subtasks, setSubtasks] = useState<Subtask[]>(task?.subtasks || []);
  const [spentHours, setSpentHours] = useState<number>(task?.spentHours || 0);
  const [timeLogs, setTimeLogs] = useState<TimeLog[]>(task?.timeLogs || []);
  const [logHours, setLogHours] = useState<string>('');
  const [logMinutes, setLogMinutes] = useState<string>('');
  const [logDescription, setLogDescription] = useState<string>('');
  const [logTimeLoading, setLogTimeLoading] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  useEffect(() => {
    if (task) {
      setComments(task.comments || []);
      setSubtasks(task.subtasks || []);
      setSpentHours(task.spentHours || 0);
      setTimeLogs(task.timeLogs || []);
    }
  }, [task]);

  // AI Breakdown states
  const [aiBreakdownLoading, setAiBreakdownLoading] = useState(false);
  const [aiSubtaskSuggestions, setAiSubtaskSuggestions] = useState<string[] | null>(null);
  const [selectedAiSubtasks, setSelectedAiSubtasks] = useState<Set<string>>(new Set());

  // AI Priority Analysis states
  const [aiPriorityLoading, setAiPriorityLoading] = useState(false);
  const [aiPriorityResult, setAiPriorityResult] = useState<{
    priority: string;
    effort: string;
    reason: string;
    recommendation: string;
  } | null>(null);

  if (!task) return null;

  const handleSubtaskToggle = (id: string) => {
    const updated = subtasks.map((s) => (s.id === id ? { ...s, completed: !s.completed } : s));
    setSubtasks(updated);
    onUpdateSubtasks(task.id, updated);
  };

  const handleAddSubtask = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newSubtaskTitle.trim()) return;
    const newSt: Subtask = {
      id: `st-${Date.now()}`,
      title: newSubtaskTitle.trim(),
      completed: false,
    };
    const updated = [...subtasks, newSt];
    setSubtasks(updated);
    onUpdateSubtasks(task.id, updated);
    setNewSubtaskTitle('');
  };

  const handleAiBreakdown = async () => {
    setAiBreakdownLoading(true);
    setAiSubtaskSuggestions(null);
    const token = localStorage.getItem('taskflow_jwt');

    try {
      const res = await fetch('/api/v1/ai/breakdown', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({ title: task.title, description: task.description }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(`AI Error: ${data.error || 'Failed to break down task'}`);
        return;
      }
      if (data.subtasks && Array.isArray(data.subtasks)) {
        setAiSubtaskSuggestions(data.subtasks);
        setSelectedAiSubtasks(new Set(data.subtasks));
      }
    } catch (err) {
      alert('Cannot reach AI service. Ensure Ollama is running: ollama serve');
      console.error(err);
    } finally {
      setAiBreakdownLoading(false);
    }
  };

  const handleAddSelectedAiSubtasks = () => {
    if (!aiSubtaskSuggestions) return;
    const newItems: Subtask[] = Array.from(selectedAiSubtasks).map((stText, idx) => ({
      id: `st-ai-${Date.now()}-${idx}`,
      title: stText,
      completed: false,
    }));
    const updated = [...subtasks, ...newItems];
    setSubtasks(updated);
    onUpdateSubtasks(task.id, updated);
    setAiSubtaskSuggestions(null);
  };

  const handleAiPriority = async () => {
    setAiPriorityLoading(true);
    setAiPriorityResult(null);
    const token = localStorage.getItem('taskflow_jwt');

    try {
      const res = await fetch('/api/v1/ai/priority', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({
          title: task.title,
          description: task.description,
          dueDate: task.dueDate,
          subtaskCount: subtasks.length,
          estimatedHours: task.estimatedHours,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(`AI Error: ${data.error || 'Failed to analyze priority'}`);
        return;
      }
      if (data.priority) {
        setAiPriorityResult(data);
      }
    } catch (err) {
      alert('Cannot reach AI service. Ensure Ollama is running: ollama serve');
      console.error(err);
    } finally {
      setAiPriorityLoading(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommentText.trim()) return;

    const token = localStorage.getItem('taskflow_jwt');
    if (!token) return;

    try {
      const res = await fetch(`/api/v1/tasks/${task.id}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ text: newCommentText.trim() }),
      });

      if (res.ok) {
        const data = await res.json();
        setComments(data.comments || []);
        setNewCommentText('');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogTime = async (e: React.FormEvent) => {
    e.preventDefault();
    const h = Number(logHours) || 0;
    const m = Number(logMinutes) || 0;
    if (h <= 0 && m <= 0) {
      alert('Please enter hours or minutes worked');
      return;
    }

    const token = localStorage.getItem('taskflow_jwt');
    if (!token) return;

    setLogTimeLoading(true);
    try {
      const res = await fetch(`/api/v1/tasks/${task.id}/log-time`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          hours: h,
          minutes: m,
          description: logDescription.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(`Error logging time: ${data.message || 'Failed'}`);
        return;
      }

      setSpentHours(data.spentHours);
      setTimeLogs(data.timeLogs || []);
      setLogHours('');
      setLogMinutes('');
      setLogDescription('');
    } catch (err) {
      console.error(err);
    } finally {
      setLogTimeLoading(false);
    }
  };

  const completedSubtasksCount = subtasks.filter((s) => s.completed).length;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 dark:bg-slate-900 light:bg-white w-full max-w-3xl rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-200 shadow-2xl overflow-hidden my-8 space-y-0">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-800 dark:border-slate-800 light:border-purple-100 flex items-start justify-between gap-4">
          <div className="space-y-2 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full dark:bg-purple-500/20 dark:text-purple-300 light:bg-purple-100 light:text-purple-700 border border-purple-500/20 uppercase">
                {task.priority} Priority
              </span>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300">
                {task.category}
              </span>
              <button
                onClick={handleAiPriority}
                disabled={aiPriorityLoading}
                className="flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full bg-purple-600/30 text-purple-300 hover:bg-purple-600/50 transition font-bold cursor-pointer disabled:opacity-40"
              >
                <Sparkles className="w-3 h-3" />
                {aiPriorityLoading ? 'Analyzing...' : '✨ Analyze with AI'}
              </button>
            </div>
            <h2 className="text-xl font-bold text-slate-100 dark:text-slate-100 light:text-slate-900">{task.title}</h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onEdit(task)}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition cursor-pointer"
              title="Edit Task"
            >
              <Edit2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setDeleteConfirm(true)}
              className="p-2 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white rounded-xl transition cursor-pointer"
              title="Delete Task"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button onClick={onClose} className="p-2 text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
          
          {/* AI Priority Result Box */}
          {aiPriorityResult && (
            <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/30 space-y-2 text-xs animate-slide-in-up">
              <div className="flex items-center justify-between font-bold text-purple-400">
                <span>✨ AI Recommendation</span>
                <span className="px-2.5 py-0.5 rounded-full bg-purple-600/30 text-purple-200 border border-purple-400/40">
                  Priority: {aiPriorityResult.priority}
                </span>
              </div>
              <div className="text-slate-200 font-semibold">Estimated Effort: {aiPriorityResult.effort}</div>
              <p className="text-slate-300"><strong>Reason:</strong> {aiPriorityResult.reason}</p>
              {aiPriorityResult.recommendation && <p className="text-slate-400"><strong>Recommendation:</strong> {aiPriorityResult.recommendation}</p>}
              <div className="flex justify-end pt-1">
                <button onClick={() => setAiPriorityResult(null)} className="px-3 py-1 bg-slate-800 text-slate-300 font-semibold rounded-lg">Dismiss</button>
              </div>
            </div>
          )}

          {/* Status Quick Changer & Progress */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-slate-800/40 dark:bg-slate-800/40 light:bg-purple-50 rounded-2xl border border-slate-700/50">
            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-1">Status</label>
              <select
                value={task.status}
                onChange={(e) => onUpdateStatus(task.id, e.target.value as TaskStatus)}
                className="w-full bg-slate-800 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2 rounded-xl border border-slate-700 focus:outline-none cursor-pointer"
              >
                <option value="BACKLOG">Backlog</option>
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="IN_REVIEW">In Review</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-400 mb-1">
                <span>Progress</span>
                <span className="dark:text-emerald-400 light:text-purple-600 font-bold">{task.progress || 0}%</span>
              </div>
              <div className="w-full bg-slate-700 rounded-full h-2.5 overflow-hidden mt-2">
                <div className="dark:bg-emerald-400 light:bg-purple-600 h-full rounded-full" style={{ width: `${task.progress || 0}%` }} />
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Description</h4>
            <p className="text-xs text-slate-300 dark:text-slate-300 light:text-slate-700 leading-relaxed whitespace-pre-wrap">
              {task.description || 'No detailed description provided.'}
            </p>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-800 dark:border-slate-800 light:border-purple-100 text-xs">
            <div>
              <span className="text-slate-500 block text-[10px]">Assignee</span>
              <span className="font-semibold text-slate-200 dark:text-slate-200 light:text-slate-800">{task.assignedTo}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px]">Reporter</span>
              <span className="font-semibold text-slate-200 dark:text-slate-200 light:text-slate-800">{task.reporter || 'System Admin'}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px]">Due Date</span>
              <span className="font-semibold text-slate-200 dark:text-slate-200 light:text-slate-800">{task.dueDate || 'N/A'}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px]">Logged / Estimated</span>
              <span className="font-semibold text-slate-200 dark:text-slate-200 light:text-slate-800">
                <span className="text-emerald-400 font-bold">{spentHours}h logged</span> / {task.estimatedHours || 4}h est.
              </span>
            </div>
          </div>

          {/* Time Tracking & Log Time Section */}
          <div className="space-y-3 pt-4 border-t border-slate-800 dark:border-slate-800 light:border-purple-100">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-400" />
                Time Tracking & Work Logs
              </h4>
              <span className="text-[11px] text-slate-400">
                Total Worked: <strong className="text-emerald-400">{spentHours} hrs</strong>
              </span>
            </div>

            {/* Log Time Form */}
            <form onSubmit={handleLogTime} className="p-3.5 bg-slate-800/40 dark:bg-slate-800/40 light:bg-purple-50 rounded-xl space-y-2.5">
              <div className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700">
                Log Working Time
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Hours</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    placeholder="e.g. 1"
                    value={logHours}
                    onChange={(e) => setLogHours(e.target.value)}
                    className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2 rounded-lg border border-slate-700 focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Minutes</label>
                  <input
                    type="number"
                    min="0"
                    max="59"
                    step="5"
                    placeholder="e.g. 30"
                    value={logMinutes}
                    onChange={(e) => setLogMinutes(e.target.value)}
                    className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2 rounded-lg border border-slate-700 focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Work Description (Optional)</label>
                  <input
                    type="text"
                    placeholder="What did you work on?"
                    value={logDescription}
                    onChange={(e) => setLogDescription(e.target.value)}
                    className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2 rounded-lg border border-slate-700 focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={logTimeLoading || (!logHours && !logMinutes)}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg shadow transition cursor-pointer disabled:opacity-40"
                >
                  {logTimeLoading ? 'Logging...' : 'Save Logged Time'}
                </button>
              </div>
            </form>

            {/* Time Logs History */}
            {timeLogs.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <span className="text-[11px] text-slate-400 font-semibold flex items-center gap-1">
                  <History className="w-3 h-3 text-slate-400" /> Recent Work Logs:
                </span>
                <div className="max-h-28 overflow-y-auto space-y-1 custom-scrollbar">
                  {timeLogs.slice().reverse().map((tl) => (
                    <div key={tl.id} className="p-2 bg-slate-800/30 rounded-lg text-[11px] flex items-center justify-between text-slate-300">
                      <div>
                        <span className="font-bold text-emerald-400">{tl.hours}h {tl.minutes ? `${tl.minutes}m` : ''}</span>
                        {tl.description && <span className="ml-2 text-slate-300">— {tl.description}</span>}
                      </div>
                      <span className="text-[10px] text-slate-500">by {tl.userName}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Subtasks Checklist */}
          <div className="space-y-3 pt-4 border-t border-slate-800 dark:border-slate-800 light:border-purple-100">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-purple-500" />
                Subtasks ({completedSubtasksCount}/{subtasks.length})
              </h4>

              <button
                type="button"
                onClick={handleAiBreakdown}
                disabled={aiBreakdownLoading}
                className="flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-xs font-bold rounded-xl shadow hover:opacity-90 disabled:opacity-40 transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {aiBreakdownLoading ? 'Breaking down...' : '✨ Break Down with AI'}
              </button>
            </div>

            {/* AI Subtask Suggestions Box */}
            {aiSubtaskSuggestions && (
              <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/30 space-y-3 animate-slide-in-up">
                <div className="flex items-center justify-between text-xs font-bold text-purple-400">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" /> AI Suggested Subtasks
                  </span>
                  <button type="button" onClick={() => setAiSubtaskSuggestions(null)} className="text-slate-400 hover:text-white">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  {aiSubtaskSuggestions.map((stText) => (
                    <label key={stText} className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedAiSubtasks.has(stText)}
                        onChange={(e) => {
                          const next = new Set(selectedAiSubtasks);
                          if (e.target.checked) next.add(stText);
                          else next.delete(stText);
                          setSelectedAiSubtasks(next);
                        }}
                        className="w-4 h-4 accent-purple-600"
                      />
                      <span>{stText}</span>
                    </label>
                  ))}
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleAddSelectedAiSubtasks}
                    className="px-3 py-1.5 bg-purple-600 text-white font-bold text-xs rounded-lg shadow"
                  >
                    Add Selected Subtasks
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {subtasks.map((st) => (
                <div
                  key={st.id}
                  onClick={() => handleSubtaskToggle(st.id)}
                  className="flex items-center gap-3 p-2.5 bg-slate-800/40 dark:bg-slate-800/40 light:bg-purple-50 rounded-xl text-xs cursor-pointer hover:bg-slate-800/80 transition"
                >
                  <input
                    type="checkbox"
                    checked={st.completed}
                    onChange={() => {}}
                    className="w-4 h-4 accent-purple-600 cursor-pointer"
                  />
                  <span className={st.completed ? 'line-through text-slate-500' : 'text-slate-200 dark:text-slate-200 light:text-slate-800 font-medium'}>
                    {st.title}
                  </span>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddSubtask} className="flex gap-2">
              <input
                type="text"
                placeholder="Add a new subtask..."
                value={newSubtaskTitle}
                onChange={(e) => setNewSubtaskTitle(e.target.value)}
                className="flex-1 bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
              />
              <button
                type="submit"
                className="px-3.5 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                Add
              </button>
            </form>
          </div>

          {/* Comments Section */}
          <div className="space-y-3 pt-4 border-t border-slate-800 dark:border-slate-800 light:border-purple-100">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-indigo-500" />
              Activity Comments
            </h4>

            <div className="space-y-3">
              {comments.map((c) => (
                <div key={c.id} className="p-3 bg-slate-800/40 dark:bg-slate-800/40 light:bg-purple-50 rounded-xl text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-200 dark:text-slate-200 light:text-slate-800">{c.authorName}</span>
                    <span className="text-[10px] text-slate-500">{new Date(c.createdAt).toLocaleTimeString()}</span>
                  </div>
                  <p className="text-slate-300 dark:text-slate-300 light:text-slate-700">{c.text}</p>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddComment} className="flex gap-2">
              <input
                type="text"
                placeholder="Write a comment..."
                value={newCommentText}
                onChange={(e) => setNewCommentText(e.target.value)}
                className="flex-1 bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
              />
              <button
                type="submit"
                className="px-3.5 py-2 dark:bg-emerald-500 dark:text-slate-950 light:bg-purple-600 light:text-white font-bold text-xs rounded-xl shadow cursor-pointer"
              >
                Post
              </button>
            </form>
          </div>

        </div>

        {/* Delete Confirmation Overlay */}
        {deleteConfirm && (
          <div className="p-4 bg-rose-500/10 border-t border-rose-500/30 flex items-center justify-between text-xs">
            <span className="text-rose-400 font-bold">Confirm deleting this task permanently?</span>
            <div className="flex gap-2">
              <button
                onClick={() => setDeleteConfirm(false)}
                className="px-3 py-1.5 bg-slate-800 text-slate-300 font-semibold rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onDelete(task.id);
                  onClose();
                }}
                className="px-3 py-1.5 bg-rose-600 text-white font-bold rounded-lg shadow"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
