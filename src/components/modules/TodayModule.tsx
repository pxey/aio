import React, { useState } from 'react';
import { ArrowRight, Check, Clock, Eye, Plus, Sparkles } from 'lucide-react';
import type {
  AppSettings,
  BehaviorSuggestion,
  ContextualMode,
  ModuleId,
  WorkspaceData,
} from '../../types/kanso';
import { Button, ButtonGroup, Card, DisclosureSection } from '../ui/Elements';

interface TodayModuleProps {
  data: WorkspaceData;
  settings: AppSettings;
  suggestions: BehaviorSuggestion[];
  onChangeMode: (mode: ContextualMode) => void;
  onNavigate: (module: ModuleId) => void;
  onQuickAddTask: (title: string) => void;
  onToggleTaskDone: (taskId: string) => void;
  onRespondSuggestion: (id: string, action: 'accept' | 'postpone' | 'dismiss') => void;
}

const MODES: { id: ContextualMode; label: string }[] = [
  { id: 'productivity', label: 'Productivity' },
  { id: 'focus', label: 'Focus' },
  { id: 'review', label: 'Review' },
  { id: 'knowledge', label: 'Knowledge' },
  { id: 'business', label: 'Business' },
];

export const TodayModule: React.FC<TodayModuleProps> = ({
  data,
  settings,
  suggestions,
  onChangeMode,
  onNavigate,
  onQuickAddTask,
  onToggleTaskDone,
  onRespondSuggestion,
}) => {
  const [quickTitle, setQuickTitle] = useState('');
  const [previewSuggestionId, setPreviewSuggestionId] = useState<string | null>(null);

  const openTasks = data.tasks.filter((t) => t.status !== 'done');
  const highPriorityTasks = openTasks.filter((t) => t.priority === 'high');
  const visibleTasks =
    settings.activeMode === 'focus'
      ? highPriorityTasks.slice(0, 3)
      : openTasks.slice(0, 5);

  const pendingInbox = data.inbox.filter((i) => !i.processed);
  const pendingSuggestions = settings.adaptiveUxEnabled
    ? suggestions.filter((s) => s.status === 'pending')
    : [];

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    onQuickAddTask(quickTitle.trim());
    setQuickTitle('');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Level 1: Summary & Contextual Mode Control */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs kanso-muted tabular-nums">
            Thursday, December 3, 2026 · {openTasks.length} active tasks · {pendingInbox.length} inbox items
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight kanso-text mt-1 text-balance">
            {settings.activeMode === 'focus'
              ? 'Focus Execution View'
              : settings.activeMode === 'review'
                ? 'Daily Review & Audit'
                : settings.activeMode === 'knowledge'
                  ? 'Knowledge Synthesis'
                  : settings.activeMode === 'business'
                    ? 'Business Operations'
                    : 'Today Workspace'}
          </h1>
        </div>

        <ButtonGroup
          ariaLabel="Contextual cognitive mode"
          options={MODES}
          value={settings.activeMode}
          onChange={(m) => onChangeMode(m as ContextualMode)}
        />
      </div>

      {/* Explainable Behavioral Suggestion (Only shown when enabled and pending) */}
      {pendingSuggestions.length > 0 && (
        <Card padding="compact">
          {pendingSuggestions.slice(0, 1).map((sug) => {
            const showPreview = previewSuggestionId === sug.id;
            return (
              <div key={sug.id} className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs kanso-muted">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Explainable Behavioral Suggestion</span>
                    </div>
                    <p className="text-sm font-semibold kanso-text mt-1">{sug.title}</p>
                    <p className="text-xs kanso-muted mt-0.5">
                      Why: {sug.why}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      icon={<Eye className="w-3.5 h-3.5" />}
                      onClick={() => setPreviewSuggestionId(showPreview ? null : sug.id)}
                    >
                      {showPreview ? 'Hide Preview' : 'Preview'}
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => onRespondSuggestion(sug.id, 'accept')}
                    >
                      Apply
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onRespondSuggestion(sug.id, 'postpone')}
                    >
                      Later
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onRespondSuggestion(sug.id, 'dismiss')}
                    >
                      Dismiss
                    </Button>
                  </div>
                </div>
                {showPreview && (
                  <div
                    className="p-3 border kanso-border kanso-surface-alt text-xs kanso-text"
                    style={{ borderRadius: 'var(--kanso-radius)' }}
                  >
                    Preview impact: {sug.previewSummary}
                  </div>
                )}
              </div>
            );
          })}
        </Card>
      )}

      {/* Level 1 Primary Action: Quick Capture */}
      <form onSubmit={handleQuickSubmit} className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          aria-label="Quick add task for today"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder="Add a priority task for today..."
          className="flex-1 px-4 py-2.5 text-sm kanso-surface-solid border kanso-border kanso-text placeholder:kanso-muted focus:outline-none focus:ring-1 focus:ring-current"
          style={{ borderRadius: 'var(--kanso-radius)' }}
        />
        <Button type="submit" variant="primary" icon={<Plus className="w-4 h-4" />}>
          Add Task
        </Button>
      </form>

      {/* Primary 2-Column Cognitive Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Priorities Column */}
        <Card className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold kanso-text">
                {settings.activeMode === 'focus' ? 'Top Priorities Only' : 'Priority Execution'}
              </h2>
              <p className="text-xs kanso-muted mt-0.5 tabular-nums">
                Showing {visibleTasks.length} of {openTasks.length} open items
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('tasks')}>
              All Tasks <ArrowRight className="w-3.5 h-3.5 ms-1 inline" />
            </Button>
          </div>

          <div className="divide-y kanso-border">
            {visibleTasks.length === 0 ? (
              <p className="py-6 text-xs kanso-muted">
                All priority tasks are complete. Add a new task above or review your Inbox.
              </p>
            ) : (
              visibleTasks.map((task) => (
                <div key={task.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      aria-label={`Mark "${task.title}" complete`}
                      onClick={() => onToggleTaskDone(task.id)}
                      className="mt-0.5 w-4 h-4 border kanso-border flex items-center justify-center shrink-0 hover:border-current cursor-pointer"
                      style={{ borderRadius: '4px' }}
                    >
                      {task.status === 'done' && <Check className="w-3 h-3" />}
                    </button>
                    <div className="min-w-0">
                      <div className="text-sm font-medium kanso-text">{task.title}</div>
                      <div className="text-xs kanso-muted mt-0.5 tabular-nums">
                        {task.project} · {task.priority} priority · Due {task.dueDate}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Schedule Column */}
        <Card className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold kanso-text">Today&apos;s Schedule</h2>
              <p className="text-xs kanso-muted mt-0.5 tabular-nums">
                {data.events.length} time-blocked entries
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('calendar')}>
              Calendar <ArrowRight className="w-3.5 h-3.5 ms-1 inline" />
            </Button>
          </div>

          <div className="divide-y kanso-border">
            {data.events.map((ev) => (
              <div key={ev.id} className="py-3 flex items-start gap-3">
                <Clock className="w-4 h-4 kanso-muted mt-0.5 shrink-0" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium kanso-text">{ev.title}</div>
                  <div className="text-xs kanso-muted mt-0.5 tabular-nums">
                    {ev.startTime}–{ev.endTime} · {ev.category}
                    {ev.location ? ` · ${ev.location}` : ''}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Level 2 Progressive Disclosure: Context Details (Hidden in Focus mode by default) */}
      {settings.activeMode !== 'focus' && (
        <DisclosureSection
          levelLabel="Level 2 · Context & Triage"
          title="Recent Knowledge Notes & Inbox Queue"
          summary={`${data.notes.length} notes · ${pendingInbox.length} pending inbox items`}
          defaultOpen={settings.progressiveLevel >= 2 || settings.activeMode === 'review' || settings.activeMode === 'knowledge'}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold kanso-text">Recent Notes</h3>
                <Button variant="ghost" size="sm" onClick={() => onNavigate('notes')}>
                  Open Notes
                </Button>
              </div>
              {data.notes.slice(0, 3).map((note) => (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => onNavigate('notes')}
                  className="w-full text-start p-3 border kanso-border hover:kanso-surface-alt transition-colors cursor-pointer"
                  style={{ borderRadius: 'var(--kanso-radius)' }}
                >
                  <div className="text-sm font-medium kanso-text">{note.title}</div>
                  <div className="text-xs kanso-muted mt-0.5 tabular-nums">
                    {note.category} · {note.blocks.length} blocks ·{' '}
                    {note.blocks.filter((b) => b.locked).length} locked
                  </div>
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold kanso-text">Unified Inbox</h3>
                <Button variant="ghost" size="sm" onClick={() => onNavigate('inbox')}>
                  Triage Inbox
                </Button>
              </div>
              {pendingInbox.length === 0 ? (
                <p className="text-xs kanso-muted py-3">Inbox is clear.</p>
              ) : (
                pendingInbox.slice(0, 3).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate('inbox')}
                    className="w-full text-start p-3 border kanso-border hover:kanso-surface-alt transition-colors cursor-pointer"
                    style={{ borderRadius: 'var(--kanso-radius)' }}
                  >
                    <div className="text-sm font-medium kanso-text">{item.title}</div>
                    <div className="text-xs kanso-muted mt-0.5 tabular-nums">
                      {item.source} · {item.receivedAt}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </DisclosureSection>
      )}
    </div>
  );
};
