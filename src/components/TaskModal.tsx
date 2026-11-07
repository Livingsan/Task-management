import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Sparkles, CheckCircle2, Clock, Calendar, AlertCircle } from 'lucide-react';
import { Task, TaskStatus, TaskPriority, TaskInput, UserDirectoryEntry, Project } from '../types';

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (taskData: TaskInput) => void;
  initialTask?: Task | null;
  defaultStatus?: TaskStatus;
  defaultDate?: string;
  projects?: Project[];
}

export const TaskModal: React.FC<TaskModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialTask,
  defaultStatus = 'TODO',
  defaultDate,
  projects = [],
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>(defaultStatus);
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM');
  const [category, setCategory] = useState('Frontend Engineering');
  const [projectId, setProjectId] = useState<string>('');
  const [dueDate, setDueDate] = useState(defaultDate || '');
  const [startDate, setStartDate] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [estimatedHours, setEstimatedHours] = useState<number>(4);
  const [subtasks, setSubtasks] = useState<{ id: string; title: string; completed: boolean }[]>([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  // AI Breakdown states
  const [aiBreakdownLoading, setAiBreakdownLoading] = useState(false);
  const [aiSubtaskSuggestions, setAiSubtaskSuggestions] = useState<string[] | null>(null);
  const [selectedAiSubtasks, setSelectedAiSubtasks] = useState<Set<string>>(new Set());

  // AI Priority Analysis states
  const [aiPriorityLoading, setAiPriorityLoading] = useState(false);
  const [aiPriorityResult, setAiPriorityResult] = useState<{
    priority: TaskPriority;
    effort: string;
    reason: string;
    recommendation: string;
    ai_generated?: boolean;
  } | null>(null);

  const [availableUsers, setAvailableUsers] = useState<UserDirectoryEntry[]>([]);

  useEffect(() => {
    const fetchUsers = async () => {
      const token = localStorage.getItem('taskflow_jwt');
      if (!token) return;
      try {
        const res = await fetch('/api/v1/users/directory', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setAvailableUsers(data);
        }
      } catch (e) {
        console.error(e);
      }
    };

    if (isOpen) fetchUsers();
  }, [isOpen]);

  useEffect(() => {
    if (initialTask) {
      const activeProjId = initialTask.projectId || (projects[0]?.id || '');
      setTitle(initialTask.title || '');
      setDescription(initialTask.description || '');
      setStatus(initialTask.status || 'TODO');
      setPriority(initialTask.priority || 'MEDIUM');
      setCategory(initialTask.category || 'General');
      setProjectId(activeProjId);
      setDueDate(initialTask.dueDate || '');
      setStartDate(initialTask.startDate || '');
      setAssignedTo(initialTask.assignedTo || '');
      setTagsInput(initialTask.tags ? initialTask.tags.join(', ') : '');
      setEstimatedHours(initialTask.estimatedHours || 4);
      setSubtasks(initialTask.subtasks || []);
    } else {
      const defaultProj = projects[0];
      const defaultProjId = defaultProj?.id || '';
      const initialMember = defaultProj?.members?.[0] || 'Demo Admin';

      setTitle('');
      setDescription('');
      setStatus(defaultStatus);
      setPriority('MEDIUM');
      setCategory('Frontend Engineering');
      setProjectId(defaultProjId);
      setDueDate(defaultDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
      setStartDate(new Date().toISOString().split('T')[0]);
      setAssignedTo(initialMember);
      setTagsInput('React, UX');
      setEstimatedHours(4);
      setSubtasks([
        { id: 'st-1', title: 'Verify specifications and acceptance criteria', completed: false },
      ]);
    }

    setAiSubtaskSuggestions(null);
    setAiPriorityResult(null);
  }, [initialTask, defaultStatus, defaultDate, isOpen, projects]);

  // Keep assignedTo valid when projectId changes
  const handleProjectChange = (newProjId: string) => {
    setProjectId(newProjId);
    const proj = projects.find((p) => p.id === newProjId);
    if (proj && proj.members && proj.members.length > 0) {
      if (!proj.members.includes(assignedTo)) {
        setAssignedTo(proj.members[0]);
      }
    }
  };

  if (!isOpen) return null;

  // AI Breakdown Trigger
  const handleAiBreakdown = async () => {
    if (!title.trim()) return;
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
        body: JSON.stringify({ title, description }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(`AI Error: ${data.error || 'Failed to break down task'}`);
        setAiBreakdownLoading(false);
        return;
      }
      if (data.subtasks && Array.isArray(data.subtasks)) {
        setAiSubtaskSuggestions(data.subtasks);
        setSelectedAiSubtasks(new Set(data.subtasks));
      }
    } catch (e) {
      alert('Cannot reach AI service. Ensure Ollama is running: ollama serve');
      console.error(e);
    } finally {
      setAiBreakdownLoading(false);
    }
  };

  const handleAddSelectedAiSubtasks = () => {
    if (!aiSubtaskSuggestions) return;
    const newItems = Array.from(selectedAiSubtasks).map((stText, idx) => ({
      id: `st-ai-${Date.now()}-${idx}`,
      title: stText,
      completed: false,
    }));
    setSubtasks((prev) => [...prev, ...newItems]);
    setAiSubtaskSuggestions(null);
  };

  // AI Priority Trigger
  const handleAiPriority = async () => {
    if (!title.trim()) return;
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
          title,
          description,
          dueDate,
          subtaskCount: subtasks.length,
          estimatedHours,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(`AI Error: ${data.error || 'Failed to analyze priority'}`);
        setAiPriorityLoading(false);
        return;
      }
      if (data.priority) {
        setAiPriorityResult(data);
      }
    } catch (e) {
      alert('Cannot reach AI service. Ensure Ollama is running: ollama serve');
      console.error(e);
    } finally {
      setAiPriorityLoading(false);
    }
  };

  const handleApplyPriorityRecommendation = () => {
    if (!aiPriorityResult) return;
    setPriority(aiPriorityResult.priority);
    if (aiPriorityResult.effort) {
      const match = aiPriorityResult.effort.match(/(\d+)/);
      if (match) {
        setEstimatedHours(parseInt(match[1], 10));
      }
    }
    setAiPriorityResult(null);
  };

  const handleAddSubtask = () => {
    if (!newSubtaskTitle.trim()) return;
    setSubtasks((prev) => [...prev, { id: `st-${Date.now()}`, title: newSubtaskTitle.trim(), completed: false }]);
    setNewSubtaskTitle('');
  };

  const handleRemoveSubtask = (id: string) => {
    setSubtasks((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const tagsArr = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    onSubmit({
      title: title.trim(),
      description,
      status,
      priority,
      category,
      projectId,
      dueDate,
      startDate,
      assignedTo,
      tags: tagsArr,
      estimatedHours: Number(estimatedHours) || 4,
      subtasks,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 dark:bg-slate-900 light:bg-white w-full max-w-2xl p-6 rounded-2xl border border-slate-800 dark:border-slate-800 light:border-purple-200 shadow-2xl space-y-4 my-8 max-h-[90vh] overflow-y-auto custom-scrollbar">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 dark:border-slate-800 light:border-purple-100">
          <h3 className="text-lg font-bold text-slate-100 dark:text-slate-100 light:text-slate-900">
            {initialTask ? 'Edit Task Specifications' : 'Create Enterprise Task'}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Task Title *</label>
            <input
              type="text"
              required
              placeholder="e.g., Build Responsive Design System Tokens"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
            />
          </div>

          {/* Description & AI Breakdown */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700">Description</label>
              <button
                type="button"
                onClick={handleAiBreakdown}
                disabled={aiBreakdownLoading || !title.trim()}
                className="flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-xs font-bold rounded-lg shadow hover:opacity-90 disabled:opacity-40 transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {aiBreakdownLoading ? 'Analyzing Task...' : '✨ AI Break Down Task'}
              </button>
            </div>
            <textarea
              rows={3}
              placeholder="Detailed description of task objectives..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
            />
          </div>

          {/* AI Breakdown Result Box */}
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

          {/* Priority & AI Analysis */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500 cursor-pointer"
              >
                <option value="BACKLOG">Backlog</option>
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="IN_REVIEW">In Review</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700">Priority</label>
                <button
                  type="button"
                  onClick={handleAiPriority}
                  disabled={aiPriorityLoading || !title.trim()}
                  className="flex items-center gap-1 text-[11px] text-purple-400 hover:text-purple-300 font-bold cursor-pointer disabled:opacity-40"
                >
                  <Sparkles className="w-3 h-3" />
                  {aiPriorityLoading ? 'Analyzing...' : '✨ Analyze with AI'}
                </button>
              </div>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500 cursor-pointer"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          {/* AI Priority Result Box */}
          {aiPriorityResult && (
            <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/30 space-y-2 animate-slide-in-up text-xs">
              <div className="flex items-center justify-between font-bold text-purple-400">
                <span>✨ AI Recommendation</span>
                <span className="px-2.5 py-0.5 rounded-full bg-purple-600/30 text-purple-200 border border-purple-400/40">
                  Priority: {aiPriorityResult.priority}
                </span>
              </div>
              <div className="text-slate-200 font-semibold">Estimated Effort: {aiPriorityResult.effort}</div>
              <p className="text-slate-300"><strong>Reason:</strong> {aiPriorityResult.reason}</p>
              {aiPriorityResult.recommendation && <p className="text-slate-400"><strong>Recommendation:</strong> {aiPriorityResult.recommendation}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAiPriorityResult(null)}
                  className="px-3 py-1.5 bg-slate-800 text-slate-300 font-semibold text-xs rounded-xl cursor-pointer hover:bg-slate-700 transition"
                >
                  Keep Current
                </button>
                <button
                  type="button"
                  onClick={handleApplyPriorityRecommendation}
                  className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl shadow cursor-pointer transition"
                >
                  Apply Recommendation
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Project *</label>
              <select
                value={projectId}
                onChange={(e) => handleProjectChange(e.target.value)}
                required
                className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500 cursor-pointer"
              >
                {projects.length > 0 ? (
                  projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))
                ) : (
                  <option value="">No Projects Available</option>
                )}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">
                Assignee *
                <span className="text-[10px] text-purple-400 font-normal ml-1">(Project Members)</span>
              </label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                required
                className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500 cursor-pointer"
              >
                {(() => {
                  const currentProject = projects.find((p) => p.id === projectId);
                  const memberList = currentProject?.members || [];
                  const matchedUsers = availableUsers.filter(
                    (u) => memberList.includes(u.fullName) || memberList.includes(u.username)
                  );

                  if (matchedUsers.length > 0) {
                    return (
                      <>
                        {memberList.includes(assignedTo)
                          && !matchedUsers.some((user) => user.username === assignedTo)
                          && <option value={assignedTo}>{assignedTo}</option>}
                        {matchedUsers.map((user) => (
                          <option key={user.id} value={user.username}>
                            {user.fullName}
                          </option>
                        ))}
                      </>
                    );
                  }

                  if (memberList.length > 0) {
                    return memberList.map((member) => (
                      <option key={member} value={member}>{member}</option>
                    ));
                  }

                  return <option value="">No members in project</option>;
                })()}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block mb-1">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          {/* Subtasks */}
          <div className="space-y-2 pt-2 border-t border-slate-800 dark:border-slate-800 light:border-purple-100">
            <label className="text-xs font-semibold text-slate-300 dark:text-slate-300 light:text-slate-700 block">Subtasks Checklist</label>

            <div className="space-y-1.5">
              {subtasks.map((s) => (
                <div key={s.id} className="flex items-center justify-between p-2 bg-slate-800/40 dark:bg-slate-800/40 light:bg-purple-50 rounded-lg text-xs">
                  <span>{s.title}</span>
                  <button type="button" onClick={() => handleRemoveSubtask(s.id)} className="text-slate-400 hover:text-rose-400">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add new subtask item..."
                value={newSubtaskTitle}
                onChange={(e) => setNewSubtaskTitle(e.target.value)}
                className="flex-1 bg-slate-800 dark:bg-slate-800 light:bg-purple-50/50 text-slate-200 dark:text-slate-200 light:text-slate-900 text-xs p-2 rounded-xl border border-slate-700 focus:outline-none focus:border-purple-500"
              />
              <button
                type="button"
                onClick={handleAddSubtask}
                className="px-3 py-2 bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs rounded-xl cursor-pointer"
              >
                Add
              </button>
            </div>
          </div>

          {/* Footer Submit */}
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-800 dark:border-slate-800 light:border-purple-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-semibold rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs rounded-xl shadow-md cursor-pointer"
            >
              {initialTask ? 'Update Task' : 'Create Task'}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
