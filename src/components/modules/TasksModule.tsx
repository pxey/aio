import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronRight, Download, Plus, Trash2 } from 'lucide-react';
import type { TaskItem, TaskPriority, TaskStatus } from '../../types/kanso';
import { Button, ButtonGroup, Card, EmptyState, Modal } from '../ui/Elements';

interface TasksModuleProps {
  tasks: TaskItem[];
  onAddTask: (task: { title: string; project: string; priority: TaskPriority; dueDate: string }) => void;
  onUpdateStatus: (id: string, status: TaskStatus) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onAddSubtask: (taskId: string, title: string) => void;
  onDeleteTask: (id: string) => void;
  onFilterUsed: (priority: string) => void;
}

export const TasksModule: React.FC<TasksModuleProps> = ({
  tasks,
  onAddTask,
  onUpdateStatus,
  onToggleSubtask,
  onAddSubtask,
  onDeleteTask,
  onFilterUsed,
}) => {
  const [statusFilter, setStatusFilter] = useState<'active' | 'done' | 'all'>('active');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [subtaskDraft, setSubtaskDraft] = useState('');

  // Quick Add state
  const [newTitle, setNewTitle] = useState('');
  const [newProject, setNewProject] = useState('Operations');
  const [newPriority, setNewPriority] = useState<TaskPriority>('medium');
  const [newDueDate, setNewDueDate] = useState('2026-12-03');
  const [formError, setFormError] = useState<string | null>(null);

  // Export review modal
  const [exportOpen, setExportOpen] = useState(false);

  const projects = useMemo(
    () => Array.from(new Set(tasks.map((t) => t.project))).sort(),
    [tasks]
  );

  const filtered = tasks.filter((t) => {
    if (statusFilter === 'active' && t.status === 'done') return false;
    if (statusFilter === 'done' && t.status !== 'done') return false;
    if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
    if (projectFilter !== 'all' && t.project !== projectFilter) return false;
    return true;
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setFormError('Task title is required.');
      return;
    }
    setFormError(null);
    onAddTask({
      title: newTitle.trim(),
      project: newProject.trim() || 'General',
      priority: newPriority,
      dueDate: newDueDate || '2026-12-03',
    });
    setNewTitle('');
  };

  const csvPreview = useMemo(() => {
    const header = 'Title,Project,Priority,Status,DueDate';
    const rows = filtered.map(
      (t) => `"${t.title.replace(/"/g, '""')}","${t.project}",${t.priority},${t.status},${t.dueDate}`
    );
    return [header, ...rows].join('\n');
  }, [filtered]);

  const downloadCsv = () => {
    const blob = new Blob([csvPreview], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kanso-tasks.csv';
    a.click();
    URL.revokeObjectURL(url);
    setExportOpen(false);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold kanso-text">Tasks &amp; Projects</h1>
          <p className="text-xs kanso-muted mt-1 tabular-nums">
            {tasks.filter((t) => t.status !== 'done').length} open ·{' '}
            {tasks.filter((t) => t.status === 'done').length} completed
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ButtonGroup
            ariaLabel="Task status filter"
            options={[
              { id: 'active', label: 'Active' },
              { id: 'done', label: 'Completed' },
              { id: 'all', label: 'All' },
            ]}
            value={statusFilter}
            onChange={(v) => setStatusFilter(v as 'active' | 'done' | 'all')}
          />
          <Button
            variant="outline"
            size="sm"
            icon={<Download className="w-3.5 h-3.5" />}
            onClick={() => setExportOpen(true)}
          >
            Export
          </Button>
        </div>
      </div>

      {/* Level 1: Add Task Form */}
      <Card padding="compact">
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5">
            <label htmlFor="new-task-title" className="block text-xs font-medium kanso-muted mb-1">
              Task Title
            </label>
            <input
              id="new-task-title"
              type="text"
              value={newTitle}
              onChange={(e) => {
                setNewTitle(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="e.g. Finalize Q4 review"
              className="w-full px-3 py-2 text-sm kanso-surface-solid border kanso-border kanso-text focus:outline-none"
              style={{ borderRadius: 'var(--kanso-radius)' }}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="new-task-project" className="block text-xs font-medium kanso-muted mb-1">
              Project
            </label>
            <input
              id="new-task-project"
              type="text"
              value={newProject}
              onChange={(e) => setNewProject(e.target.value)}
              className="w-full px-3 py-2 text-sm kanso-surface-solid border kanso-border kanso-text focus:outline-none"
              style={{ borderRadius: 'var(--kanso-radius)' }}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="new-task-priority" className="block text-xs font-medium kanso-muted mb-1">
              Priority
            </label>
            <select
              id="new-task-priority"
              value={newPriority}
              onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
              className="w-full px-3 py-2 text-sm kanso-surface-solid border kanso-border kanso-text focus:outline-none"
              style={{ borderRadius: 'var(--kanso-radius)' }}
            >
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
          <div className="sm:col-span-3 flex gap-2 items-end">
            <div className="flex-1">
              <label htmlFor="new-task-due" className="block text-xs font-medium kanso-muted mb-1">
                Due Date
              </label>
              <input
                id="new-task-due"
                type="date"
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
                className="w-full px-2.5 py-2 text-xs kanso-surface-solid border kanso-border kanso-text tabular-nums focus:outline-none"
                style={{ borderRadius: 'var(--kanso-radius)' }}
              />
            </div>
            <Button type="submit" variant="primary" icon={<Plus className="w-4 h-4" />}>
              Add
            </Button>
          </div>
        </form>
        {formError && <p className="text-xs text-red-600 dark:text-red-400 mt-2">{formError}</p>}
      </Card>

      {/* Level 2 Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs kanso-muted">Priority:</span>
          <ButtonGroup
            ariaLabel="Filter by priority"
            options={[
              { id: 'all', label: 'All' },
              { id: 'high', label: 'High' },
              { id: 'medium', label: 'Medium' },
              { id: 'low', label: 'Low' },
            ]}
            value={priorityFilter}
            onChange={(v) => {
              setPriorityFilter(v as 'all' | TaskPriority);
              onFilterUsed(v);
            }}
          />
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="project-filter" className="text-xs kanso-muted">
            Project:
          </label>
          <select
            id="project-filter"
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="px-3 py-1.5 text-xs kanso-surface-solid border kanso-border kanso-text"
            style={{ borderRadius: 'var(--kanso-radius)' }}
          >
            <option value="all">All Projects</option>
            {projects.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Task List */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No tasks match the current filter"
          description="Adjust your filters or add a new task above."
        />
      ) : (
        <Card padding="none">
          <div className="divide-y kanso-border">
            {filtered.map((task) => {
              const isExpanded = expandedTaskId === task.id;
              return (
                <div key={task.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        aria-label={`Toggle completion for "${task.title}"`}
                        onClick={() =>
                          onUpdateStatus(task.id, task.status === 'done' ? 'todo' : 'done')
                        }
                        className={`mt-0.5 w-4 h-4 border kanso-border flex items-center justify-center shrink-0 cursor-pointer ${
                          task.status === 'done' ? 'kanso-accent-btn' : ''
                        }`}
                        style={{ borderRadius: '4px' }}
                      >
                        {task.status === 'done' && <Check className="w-3 h-3" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div
                          className={`text-sm font-medium ${
                            task.status === 'done' ? 'line-through kanso-muted' : 'kanso-text'
                          }`}
                        >
                          {task.title}
                        </div>
                        <div className="text-xs kanso-muted mt-0.5 tabular-nums">
                          {task.project} · {task.priority} · Due {task.dueDate}
                          {task.subtasks.length > 0
                            ? ` · ${task.subtasks.filter((s) => s.done).length}/${task.subtasks.length} subtasks`
                            : ''}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setExpandedTaskId(isExpanded ? null : task.id)}
                        icon={
                          isExpanded ? (
                            <ChevronDown className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5" />
                          )
                        }
                      >
                        Details
                      </Button>
                      <button
                        type="button"
                        aria-label={`Delete task "${task.title}"`}
                        onClick={() => onDeleteTask(task.id)}
                        className="p-2 kanso-muted hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Level 2: Subtasks & Notes Disclosure */}
                  {isExpanded && (
                    <div className="mt-3 pt-3 border-t kanso-border ps-7 space-y-3">
                      {task.notes && <p className="text-xs kanso-muted">{task.notes}</p>}
                      <div className="space-y-1.5">
                        {task.subtasks.map((st) => (
                          <label
                            key={st.id}
                            className="flex items-center gap-2 text-xs kanso-text cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={st.done}
                              onChange={() => onToggleSubtask(task.id, st.id)}
                            />
                            <span className={st.done ? 'line-through kanso-muted' : ''}>
                              {st.title}
                            </span>
                          </label>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          aria-label={`Add subtask to ${task.title}`}
                          value={subtaskDraft}
                          onChange={(e) => setSubtaskDraft(e.target.value)}
                          placeholder="Add subtask..."
                          className="flex-1 px-2.5 py-1.5 text-xs kanso-surface-solid border kanso-border kanso-text focus:outline-none"
                          style={{ borderRadius: '4px' }}
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            if (!subtaskDraft.trim()) return;
                            onAddSubtask(task.id, subtaskDraft.trim());
                            setSubtaskDraft('');
                          }}
                        >
                          Add Subtask
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Final Review Modal Before Export */}
      <Modal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        title="Review Before Export"
        subtitle={`${filtered.length} tasks queued for CSV export`}
      >
        <div className="space-y-4">
          <pre className="font-mono text-xs p-3 border kanso-border kanso-surface-alt overflow-x-auto max-h-60">
            {csvPreview}
          </pre>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setExportOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={downloadCsv} icon={<Download className="w-4 h-4" />}>
              Confirm &amp; Download CSV
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
