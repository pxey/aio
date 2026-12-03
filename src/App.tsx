import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BackgroundLayer } from './components/BackgroundLayer';
import { CommandPalette } from './components/CommandPalette';
import { DiffInspectorPanel } from './components/DiffInspectorPanel';
import { NavigationShell } from './components/NavigationShell';
import { AssistantModule } from './components/modules/AssistantModule';
import { AutomationModule } from './components/modules/AutomationModule';
import { CalendarModule } from './components/modules/CalendarModule';
import { FilesModule } from './components/modules/FilesModule';
import { InboxModule } from './components/modules/InboxModule';
import { LogsModule } from './components/modules/LogsModule';
import { NotesModule } from './components/modules/NotesModule';
import { SearchModule } from './components/modules/SearchModule';
import { SettingsModule } from './components/modules/SettingsModule';
import { TasksModule } from './components/modules/TasksModule';
import { TodayModule } from './components/modules/TodayModule';
import { WorkspacesModule } from './components/modules/WorkspacesModule';
import { detectBehaviorPatterns, recordBehaviorSignal } from './core/behaviorEngine';
import { buildCommandRegistry, type CommandContext } from './core/commandEngine';
import { NOTE_TEMPLATES, applyDiffSafely, runDesignLint } from './core/guardrails';
import { DEFAULT_SETTINGS, createInitialAppState } from './core/seedData';
import { loadAppState, saveAppState } from './core/storage';
import { THEME_PRESETS, relativeLuminance } from './core/themes';
import type {
  AppSettings,
  AppState,
  AuditLogEntry,
  BehaviorSignal,
  ContextualMode,
  ModuleId,
  NoteBlock,
  NoteDocument,
  ProposedDiff,
  TaskPriority,
  TaskStatus,
  WorkspaceData,
} from './types/kanso';

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [past, setPast] = useState<AppState[]>([]);
  const [future, setFuture] = useState<AppState[]>([]);
  const [previewSettings, setPreviewSettings] = useState<AppSettings | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const [diffPanelOpen, setDiffPanelOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const effectiveSettings = previewSettings ?? state.settings;
  const activeWorkspace =
    state.workspaces.find((w) => w.id === state.activeWorkspaceId) ?? state.workspaces[0];
  const activeData: WorkspaceData = state.workspaceData[state.activeWorkspaceId] ?? {
    tasks: [],
    notes: [],
    inbox: [],
    events: [],
    files: [],
    automations: [],
  };

  // Persist state to localStorage
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Apply Central Design Tokens & dark class to documentElement
  useEffect(() => {
    const root = document.documentElement;
    const t = effectiveSettings.customTokens;
    const bgLum = relativeLuminance(t.bg);
    const isDark = bgLum !== null ? bgLum < 0.25 : false;

    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');

    root.style.setProperty('--kanso-bg', t.bg);
    root.style.setProperty('--kanso-surface', t.surface);
    root.style.setProperty('--kanso-surface-alt', t.surfaceAlt);
    root.style.setProperty('--kanso-text', t.text);
    root.style.setProperty('--kanso-text-muted', t.textMuted);
    root.style.setProperty('--kanso-border', t.border);
    root.style.setProperty('--kanso-accent', t.accent);
    root.style.setProperty('--kanso-accent-text', t.accentText);
    root.style.setProperty('--kanso-success', t.success);
    root.style.setProperty('--kanso-warning', t.warning);
    root.style.setProperty('--kanso-error', t.error);
    root.style.setProperty('--kanso-radius', `${t.radius}px`);
    root.style.setProperty('--kanso-font-display', t.fontDisplay);
    root.style.setProperty('--kanso-font-body', t.fontBody);
    root.style.setProperty('--kanso-font-mono', t.fontMono);
    root.style.setProperty('--kanso-surface-alpha', String(effectiveSettings.background.opacity));
    root.style.setProperty('--kanso-blur', `${effectiveSettings.background.blur}px`);
    root.style.setProperty(
      '--kanso-shadow',
      t.shadowLevel === 'none'
        ? 'none'
        : t.shadowLevel === 'elevated'
          ? '0 4px 14px rgba(0,0,0,0.08)'
          : '0 1px 2px rgba(0,0,0,0.04)'
    );
  }, [effectiveSettings]);

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  // Core state mutation helper with Undo/Redo & Audit Log
  const commitMutation = useCallback(
    (
      updater: (prev: AppState) => AppState,
      auditMeta?: { actor: AuditLogEntry['actor']; action: string; summary: string; reversible?: boolean }
    ) => {
      setState((prev) => {
        setPast((p) => [prev, ...p].slice(0, 25));
        setFuture([]);
        const next = updater(prev);
        if (!auditMeta) return next;
        const entry: AuditLogEntry = {
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toISOString(),
          actor: auditMeta.actor,
          action: auditMeta.action,
          summary: auditMeta.summary,
          reversible: auditMeta.reversible !== false,
          beforeState:
            auditMeta.reversible !== false
              ? {
                  workspaceId: prev.activeWorkspaceId,
                  workspaceData: structuredClone(prev.workspaceData[prev.activeWorkspaceId]),
                  settings: structuredClone(prev.settings),
                }
              : undefined,
        };
        return {
          ...next,
          auditLog: [entry, ...next.auditLog].slice(0, 100),
        };
      });
    },
    []
  );

  const updateActiveWorkspaceData = useCallback(
    (
      fn: (data: WorkspaceData) => WorkspaceData,
      auditMeta?: { actor: AuditLogEntry['actor']; action: string; summary: string }
    ) => {
      commitMutation(
        (prev) => ({
          ...prev,
          workspaceData: {
            ...prev.workspaceData,
            [prev.activeWorkspaceId]: fn(prev.workspaceData[prev.activeWorkspaceId]),
          },
        }),
        auditMeta
      );
    },
    [commitMutation]
  );

  const trackSignal = useCallback((type: BehaviorSignal['type'], target: string) => {
    setState((prev) => {
      const nextSignals = recordBehaviorSignal(prev.signals, type, target);
      const nextSuggestions = detectBehaviorPatterns(nextSignals, prev.suggestions, prev.settings);
      return {
        ...prev,
        signals: nextSignals,
        suggestions: nextSuggestions,
      };
    });
  }, []);

  const handleUndo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const [latest, ...rest] = prevPast;
      setFuture((f) => [state, ...f].slice(0, 25));
      setState(latest);
      showNotice('Reverted last change.');
      return rest;
    });
  }, [state, showNotice]);

  const handleRedo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const [nextState, ...rest] = prevFuture;
      setPast((p) => [state, ...p].slice(0, 25));
      setState(nextState);
      showNotice('Restored undone change.');
      return rest;
    });
  }, [state, showNotice]);

  // Global keyboard shortcuts (Cmd+K, Cmd+Z, Cmd+Shift+Z)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((o) => !o);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        const activeEl = document.activeElement?.tagName;
        if (activeEl === 'INPUT' || activeEl === 'TEXTAREA') return;
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const navigate = useCallback(
    (m: ModuleId) => {
      setState((prev) => ({ ...prev, activeModule: m }));
      trackSignal('module_visit', m);
    },
    [trackSignal]
  );

  const applyTheme = useCallback(
    (themeId: string) => {
      const preset = THEME_PRESETS.find((t) => t.id === themeId);
      if (!preset) return;
      commitMutation(
        (prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            activeThemeId: preset.id,
            customTokens: { ...preset.tokens },
            background: { ...prev.settings.background, ...preset.background },
          },
        }),
        { actor: 'user', action: 'THEME_APPLY', summary: `Applied theme "${preset.name}"` }
      );
      showNotice(`Applied ${preset.name} theme.`);
    },
    [commitMutation, showNotice]
  );

  const setMode = useCallback(
    (mode: ContextualMode) => {
      commitMutation(
        (prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            activeMode: mode,
            density: mode === 'focus' ? 'focus' : prev.settings.density === 'focus' ? 'comfortable' : prev.settings.density,
          },
        }),
        { actor: 'user', action: 'MODE_CHANGE', summary: `Switched cognitive mode to ${mode}` }
      );
      trackSignal('mode_change', mode);
    },
    [commitMutation, trackSignal]
  );

  const quickCreateTask = useCallback(
    (title: string, priority: TaskPriority = 'medium') => {
      updateActiveWorkspaceData(
        (d) => ({
          ...d,
          tasks: [
            {
              id: `tsk-${Date.now()}`,
              title,
              project: 'General',
              priority,
              status: 'todo',
              dueDate: '2026-12-03',
              subtasks: [],
              createdAt: new Date().toISOString(),
            },
            ...d.tasks,
          ],
        }),
        { actor: 'user', action: 'TASK_CREATE', summary: `Added task "${title}"` }
      );
      trackSignal('task_created', title);
      showNotice(`Added task "${title}".`);
    },
    [updateActiveWorkspaceData, trackSignal, showNotice]
  );

  const quickCreateNote = useCallback(
    (title: string, category = 'Knowledge', templateId?: string) => {
      const tpl = templateId ? NOTE_TEMPLATES.find((t) => t.id === templateId) : null;
      const blocks: NoteBlock[] = tpl
        ? tpl.blocks.map((b, idx) => ({ ...b, id: `blk-${Date.now()}-${idx}` }))
        : [
            {
              id: `blk-${Date.now()}`,
              type: 'paragraph',
              content: '',
              locked: false,
              order: 0,
              schemaVersion: 1,
            },
          ];

      const newNote: NoteDocument = {
        id: `note-${Date.now()}`,
        title,
        category,
        updatedAt: new Date().toISOString(),
        templateId,
        blocks,
      };
      updateActiveWorkspaceData(
        (d) => ({ ...d, notes: [newNote, ...d.notes] }),
        { actor: 'user', action: 'NOTE_CREATE', summary: `Created note "${title}"` }
      );
      showNotice(`Created note "${title}".`);
    },
    [updateActiveWorkspaceData, showNotice]
  );

  const commandContext: CommandContext = useMemo(
    () => ({
      navigate,
      setMode,
      setNavPosition: (pos) =>
        commitMutation(
          (p) => ({ ...p, settings: { ...p.settings, navPosition: pos } }),
          { actor: 'user', action: 'LAYOUT_CHANGE', summary: `Set navigation to ${pos}` }
        ),
      setDensity: (density) =>
        commitMutation(
          (p) => ({ ...p, settings: { ...p.settings, density } }),
          { actor: 'user', action: 'DENSITY_CHANGE', summary: `Set density to ${density}` }
        ),
      setDirection: (direction) =>
        commitMutation(
          (p) => ({ ...p, settings: { ...p.settings, direction } }),
          { actor: 'user', action: 'DIRECTION_CHANGE', summary: `Set direction to ${direction.toUpperCase()}` }
        ),
      applyTheme,
      undo: handleUndo,
      redo: handleRedo,
      runLint: () => {
        const issues = runDesignLint(activeData.notes, state.settings);
        showNotice(
          issues.length === 0
            ? 'Design Lint passed with 0 issues.'
            : `Design Lint flagged ${issues.length} issue(s). Review in Notes or Settings.`
        );
      },
      quickCreateTask: (title) => quickCreateTask(title),
      quickCreateNote: (title) => quickCreateNote(title),
      toggleAdaptiveUx: () =>
        commitMutation(
          (p) => ({
            ...p,
            settings: { ...p.settings, adaptiveUxEnabled: !p.settings.adaptiveUxEnabled },
          }),
          { actor: 'user', action: 'ADAPTIVE_UX_TOGGLE', summary: 'Toggled Adaptive Behavioral UX' }
        ),
    }),
    [
      navigate,
      setMode,
      commitMutation,
      applyTheme,
      handleUndo,
      handleRedo,
      activeData.notes,
      state.settings,
      showNotice,
      quickCreateTask,
      quickCreateNote,
    ]
  );

  const commands = useMemo(() => buildCommandRegistry(commandContext), [commandContext]);

  const handleApproveDiff = (diffId: string, modifiedAfterText?: string) => {
    const diff = state.pendingDiffs.find((d) => d.id === diffId);
    if (!diff) return;

    if (diff.targetType === 'note') {
      const targetNote = activeData.notes.find((n) => n.id === diff.targetId);
      if (!targetNote) return;

      let effectiveDiff = diff;
      if (modifiedAfterText !== undefined) {
        // Parse modified lines safely while keeping locked blocks intact
        const lines = modifiedAfterText.split('\n');
        const rebuilt: NoteBlock[] = targetNote.blocks.map((orig, idx) => {
          if (orig.locked) return orig;
          const line = lines[idx]?.replace(/^\[[^\]]+\]\s*/, '') ?? orig.content;
          return { ...orig, content: line };
        });
        effectiveDiff = { ...diff, payload: rebuilt, afterText: modifiedAfterText };
      }

      const applied = applyDiffSafely(
        targetNote,
        effectiveDiff,
        state.settings.agentPermissions.respectLockedZones
      );
      if (!applied.ok || !applied.updatedNote) {
        showNotice(applied.error ?? 'Diff blocked by guardrails.');
        return;
      }

      commitMutation(
        (prev) => ({
          ...prev,
          pendingDiffs: prev.pendingDiffs.map((d) =>
            d.id === diffId ? { ...d, status: 'approved' } : d
          ),
          workspaceData: {
            ...prev.workspaceData,
            [prev.activeWorkspaceId]: {
              ...prev.workspaceData[prev.activeWorkspaceId],
              notes: prev.workspaceData[prev.activeWorkspaceId].notes.map((n) =>
                n.id === applied.updatedNote!.id ? applied.updatedNote! : n
              ),
            },
          },
        }),
        {
          actor: 'assistant',
          action: 'DIFF_APPROVED',
          summary: `Approved & applied proposal: ${diff.title}`,
        }
      );
      showNotice('Proposal approved and applied cleanly.');
    } else if (diff.targetType === 'task') {
      const payload = diff.payload as { title: string; priority: TaskPriority };
      commitMutation(
        (prev) => ({
          ...prev,
          pendingDiffs: prev.pendingDiffs.map((d) =>
            d.id === diffId ? { ...d, status: 'approved' } : d
          ),
          workspaceData: {
            ...prev.workspaceData,
            [prev.activeWorkspaceId]: {
              ...prev.workspaceData[prev.activeWorkspaceId],
              tasks: [
                {
                  id: `tsk-${Date.now()}`,
                  title: payload.title,
                  project: 'Assistant',
                  priority: payload.priority || 'medium',
                  status: 'todo',
                  dueDate: '2026-12-03',
                  subtasks: [],
                  createdAt: new Date().toISOString(),
                },
                ...prev.workspaceData[prev.activeWorkspaceId].tasks,
              ],
            },
          },
        }),
        {
          actor: 'assistant',
          action: 'TASK_DIFF_APPROVED',
          summary: `Approved & created task "${payload.title}"`,
        }
      );
      showNotice('Task proposal approved.');
    }
  };

  const handleRejectDiff = (diffId: string) => {
    commitMutation(
      (prev) => ({
        ...prev,
        pendingDiffs: prev.pendingDiffs.map((d) =>
          d.id === diffId ? { ...d, status: 'rejected' } : d
        ),
      }),
      { actor: 'user', action: 'DIFF_REJECTED', summary: 'Rejected proposed change' }
    );
    showNotice('Proposal rejected.');
  };

  const handleRespondSuggestion = (id: string, action: 'accept' | 'postpone' | 'dismiss') => {
    const sug = state.suggestions.find((s) => s.id === id);
    if (!sug) return;

    if (action === 'accept') {
      commitMutation(
        (prev) => {
          let nextSettings = prev.settings;
          if (sug.actionType === 'set_mode') {
            nextSettings = {
              ...nextSettings,
              activeMode: sug.actionValue as ContextualMode,
              density: sug.actionValue === 'focus' ? 'focus' : nextSettings.density,
            };
          } else if (sug.actionType === 'set_density') {
            nextSettings = { ...nextSettings, density: sug.actionValue as AppSettings['density'] };
          }
          return {
            ...prev,
            settings: nextSettings,
            suggestions: prev.suggestions.map((s) =>
              s.id === id ? { ...s, status: 'accepted' } : s
            ),
          };
        },
        {
          actor: 'user',
          action: 'BEHAVIOR_SUGGESTION_ACCEPTED',
          summary: `Accepted suggestion: ${sug.title}`,
        }
      );
      showNotice(`Applied suggestion: ${sug.title}`);
    } else {
      setState((prev) => ({
        ...prev,
        suggestions: prev.suggestions.map((s) =>
          s.id === id ? { ...s, status: action === 'postpone' ? 'postponed' : 'dismissed' } : s
        ),
      }));
    }
  };

  const handleRollbackToEntry = (entryId: string) => {
    const entry = state.auditLog.find((l) => l.id === entryId);
    if (!entry || !entry.beforeState) return;
    const snap = entry.beforeState;
    commitMutation(
      (prev) => ({
        ...prev,
        activeWorkspaceId: snap.workspaceId,
        settings: structuredClone(snap.settings),
        workspaceData: {
          ...prev.workspaceData,
          [snap.workspaceId]: structuredClone(snap.workspaceData),
        },
      }),
      {
        actor: 'user',
        action: 'SAFE_ROLLBACK',
        summary: `Rolled back workspace to state before "${entry.action}"`,
        reversible: false,
      }
    );
    showNotice(`Rolled back to checkpoint prior to ${entry.action}.`);
  };

  const pendingDiffCount = state.pendingDiffs.filter((d) => d.status === 'pending').length;
  const unreadInboxCount = activeData.inbox.filter((i) => !i.processed).length;
  const isDark = (relativeLuminance(effectiveSettings.customTokens.bg) ?? 1) < 0.25;

  return (
    <div className="relative min-h-screen">
      <BackgroundLayer
        background={effectiveSettings.background}
        isDark={isDark}
        motionEnabled={effectiveSettings.customTokens.motionEnabled}
      />

      <NavigationShell
        activeModule={state.activeModule}
        onSelectModule={navigate}
        settings={effectiveSettings}
        onToggleSidebarCollapse={() =>
          setState((prev) => ({
            ...prev,
            settings: { ...prev.settings, navCollapsed: !prev.settings.navCollapsed },
          }))
        }
        activeWorkspace={activeWorkspace}
        unreadInboxCount={unreadInboxCount}
        pendingDiffCount={pendingDiffCount}
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onOpenCommandPalette={() => setCommandOpen(true)}
        onOpenDiffPanel={() => setDiffPanelOpen((v) => !v)}
        rightPanel={
          diffPanelOpen ? (
            <DiffInspectorPanel
              diffs={state.pendingDiffs}
              open={diffPanelOpen}
              onClose={() => setDiffPanelOpen(false)}
              onApprove={handleApproveDiff}
              onReject={handleRejectDiff}
            />
          ) : undefined
        }
      >
        {state.activeModule === 'today' && (
          <TodayModule
            data={activeData}
            settings={effectiveSettings}
            suggestions={state.suggestions}
            onChangeMode={setMode}
            onNavigate={navigate}
            onQuickAddTask={(title) => quickCreateTask(title, 'high')}
            onToggleTaskDone={(taskId) =>
              updateActiveWorkspaceData(
                (d) => ({
                  ...d,
                  tasks: d.tasks.map((t) =>
                    t.id === taskId ? { ...t, status: t.status === 'done' ? 'todo' : 'done' } : t
                  ),
                }),
                { actor: 'user', action: 'TASK_TOGGLE', summary: 'Toggled task completion from Today' }
              )
            }
            onRespondSuggestion={handleRespondSuggestion}
          />
        )}

        {state.activeModule === 'inbox' && (
          <InboxModule
            items={activeData.inbox}
            onAddCapture={(title, summary) =>
              updateActiveWorkspaceData(
                (d) => ({
                  ...d,
                  inbox: [
                    {
                      id: `inb-${Date.now()}`,
                      title,
                      summary,
                      source: 'Capture',
                      receivedAt: 'Just now',
                      processed: false,
                    },
                    ...d.inbox,
                  ],
                }),
                { actor: 'user', action: 'INBOX_CAPTURE', summary: `Captured "${title}" to Inbox` }
              )
            }
            onConvertToTask={(id) => {
              const item = activeData.inbox.find((i) => i.id === id);
              if (!item) return;
              updateActiveWorkspaceData(
                (d) => ({
                  ...d,
                  inbox: d.inbox.map((i) => (i.id === id ? { ...i, processed: true } : i)),
                  tasks: [
                    {
                      id: `tsk-${Date.now()}`,
                      title: item.title,
                      project: 'Inbox Triage',
                      priority: 'medium',
                      status: 'todo',
                      dueDate: '2026-12-03',
                      notes: item.summary,
                      subtasks: [],
                      createdAt: new Date().toISOString(),
                    },
                    ...d.tasks,
                  ],
                }),
                { actor: 'user', action: 'INBOX_TO_TASK', summary: `Converted "${item.title}" to Task` }
              );
              showNotice('Converted Inbox item to Task.');
            }}
            onConvertToNote={(id) => {
              const item = activeData.inbox.find((i) => i.id === id);
              if (!item) return;
              updateActiveWorkspaceData(
                (d) => ({
                  ...d,
                  inbox: d.inbox.map((i) => (i.id === id ? { ...i, processed: true } : i)),
                  notes: [
                    {
                      id: `note-${Date.now()}`,
                      title: item.title,
                      category: 'Inbox',
                      updatedAt: new Date().toISOString(),
                      blocks: [
                        {
                          id: `blk-${Date.now()}`,
                          type: 'paragraph',
                          content: item.summary,
                          locked: false,
                          order: 0,
                          schemaVersion: 1,
                        },
                      ],
                    },
                    ...d.notes,
                  ],
                }),
                { actor: 'user', action: 'INBOX_TO_NOTE', summary: `Converted "${item.title}" to Note` }
              );
              showNotice('Converted Inbox item to Note.');
            }}
            onConvertToEvent={(id) => {
              const item = activeData.inbox.find((i) => i.id === id);
              if (!item) return;
              updateActiveWorkspaceData(
                (d) => ({
                  ...d,
                  inbox: d.inbox.map((i) => (i.id === id ? { ...i, processed: true } : i)),
                  events: [
                    ...d.events,
                    {
                      id: `evt-${Date.now()}`,
                      title: item.title,
                      date: '2026-12-03',
                      startTime: '16:00',
                      endTime: '16:30',
                      category: 'Review',
                    },
                  ],
                }),
                { actor: 'user', action: 'INBOX_TO_EVENT', summary: `Scheduled "${item.title}"` }
              );
              showNotice('Scheduled Inbox item on Calendar.');
            }}
            onToggleProcessed={(id) =>
              updateActiveWorkspaceData(
                (d) => ({
                  ...d,
                  inbox: d.inbox.map((i) => (i.id === id ? { ...i, processed: !i.processed } : i)),
                }),
                { actor: 'user', action: 'INBOX_TOGGLE', summary: 'Updated Inbox item status' }
              )
            }
          />
        )}

        {state.activeModule === 'tasks' && (
          <TasksModule
            tasks={activeData.tasks}
            onAddTask={({ title, project, priority, dueDate }) =>
              updateActiveWorkspaceData(
                (d) => ({
                  ...d,
                  tasks: [
                    {
                      id: `tsk-${Date.now()}`,
                      title,
                      project,
                      priority,
                      status: 'todo',
                      dueDate,
                      subtasks: [],
                      createdAt: new Date().toISOString(),
                    },
                    ...d.tasks,
                  ],
                }),
                { actor: 'user', action: 'TASK_CREATE', summary: `Created task "${title}"` }
              )
            }
            onUpdateStatus={(id, status: TaskStatus) =>
              updateActiveWorkspaceData(
                (d) => ({
                  ...d,
                  tasks: d.tasks.map((t) => (t.id === id ? { ...t, status } : t)),
                }),
                { actor: 'user', action: 'TASK_STATUS', summary: `Updated task status to ${status}` }
              )
            }
            onToggleSubtask={(taskId, subtaskId) =>
              updateActiveWorkspaceData(
                (d) => ({
                  ...d,
                  tasks: d.tasks.map((t) =>
                    t.id === taskId
                      ? {
                          ...t,
                          subtasks: t.subtasks.map((s) =>
                            s.id === subtaskId ? { ...s, done: !s.done } : s
                          ),
                        }
                      : t
                  ),
                }),
                { actor: 'user', action: 'SUBTASK_TOGGLE', summary: 'Toggled subtask' }
              )
            }
            onAddSubtask={(taskId, title) =>
              updateActiveWorkspaceData(
                (d) => ({
                  ...d,
                  tasks: d.tasks.map((t) =>
                    t.id === taskId
                      ? {
                          ...t,
                          subtasks: [
                            ...t.subtasks,
                            { id: `st-${Date.now()}`, title, done: false },
                          ],
                        }
                      : t
                  ),
                }),
                { actor: 'user', action: 'SUBTASK_ADD', summary: `Added subtask "${title}"` }
              )
            }
            onDeleteTask={(id) =>
              updateActiveWorkspaceData(
                (d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== id) }),
                { actor: 'user', action: 'TASK_DELETE', summary: 'Deleted task' }
              )
            }
            onFilterUsed={(priority) => trackSignal('filter_used', priority)}
          />
        )}

        {state.activeModule === 'notes' && (
          <NotesModule
            notes={activeData.notes}
            settings={effectiveSettings}
            onCreateNote={quickCreateNote}
            onUpdateNoteBlocks={(noteId, blocks, actionLabel) =>
              updateActiveWorkspaceData(
                (d) => ({
                  ...d,
                  notes: d.notes.map((n) =>
                    n.id === noteId ? { ...n, blocks, updatedAt: new Date().toISOString() } : n
                  ),
                }),
                { actor: 'user', action: 'NOTE_EDIT', summary: actionLabel }
              )
            }
            onUpdateNoteTitle={(noteId, title) =>
              updateActiveWorkspaceData(
                (d) => ({
                  ...d,
                  notes: d.notes.map((n) => (n.id === noteId ? { ...n, title } : n)),
                }),
                { actor: 'user', action: 'NOTE_RENAME', summary: `Renamed note to "${title}"` }
              )
            }
          />
        )}

        {state.activeModule === 'calendar' && (
          <CalendarModule
            events={activeData.events}
            onAddEvent={(ev) =>
              updateActiveWorkspaceData(
                (d) => ({
                  ...d,
                  events: [...d.events, { ...ev, id: `evt-${Date.now()}` }],
                }),
                { actor: 'user', action: 'EVENT_CREATE', summary: `Scheduled "${ev.title}"` }
              )
            }
            onDeleteEvent={(id) =>
              updateActiveWorkspaceData(
                (d) => ({ ...d, events: d.events.filter((e) => e.id !== id) }),
                { actor: 'user', action: 'EVENT_DELETE', summary: 'Removed calendar event' }
              )
            }
          />
        )}

        {state.activeModule === 'files' && (
          <FilesModule
            files={activeData.files}
            onAddFile={(file) =>
              updateActiveWorkspaceData(
                (d) => ({ ...d, files: [{ ...file, id: `fil-${Date.now()}` }, ...d.files] }),
                { actor: 'user', action: 'FILE_INDEX', summary: `Indexed file "${file.name}"` }
              )
            }
            onDeleteFile={(id) =>
              updateActiveWorkspaceData(
                (d) => ({ ...d, files: d.files.filter((f) => f.id !== id) }),
                { actor: 'user', action: 'FILE_REMOVE', summary: 'Removed file entry' }
              )
            }
          />
        )}

        {state.activeModule === 'search' && (
          <SearchModule data={activeData} onNavigate={navigate} />
        )}

        {state.activeModule === 'workspaces' && (
          <WorkspacesModule
            state={state}
            onSwitchWorkspace={(id) => {
              setState((prev) => ({ ...prev, activeWorkspaceId: id, activeModule: 'today' }));
              showNotice('Switched active workspace.');
            }}
            onCreateWorkspace={(profile) => {
              const id = `ws-${Date.now()}`;
              commitMutation(
                (prev) => ({
                  ...prev,
                  workspaces: [...prev.workspaces, { ...profile, id }],
                  workspaceData: {
                    ...prev.workspaceData,
                    [id]: {
                      tasks: [],
                      notes: [],
                      inbox: [],
                      events: [],
                      files: [],
                      automations: [],
                    },
                  },
                  activeWorkspaceId: id,
                }),
                {
                  actor: 'user',
                  action: 'WORKSPACE_CREATE',
                  summary: `Created workspace "${profile.name}"`,
                }
              );
              showNotice(`Created and switched to "${profile.name}".`);
            }}
            onRestoreFullBackup={(nextState) => {
              setState(nextState);
              showNotice('Restored workspace backup.');
            }}
          />
        )}

        {state.activeModule === 'automation' && (
          <AutomationModule
            rules={activeData.automations}
            onAddRule={(rule) =>
              updateActiveWorkspaceData(
                (d) => ({
                  ...d,
                  automations: [{ ...rule, id: `aut-${Date.now()}`, runCount: 0 }, ...d.automations],
                }),
                { actor: 'user', action: 'AUTOMATION_ADD', summary: `Added workflow "${rule.name}"` }
              )
            }
            onToggleRule={(id) =>
              updateActiveWorkspaceData(
                (d) => ({
                  ...d,
                  automations: d.automations.map((r) =>
                    r.id === id ? { ...r, enabled: !r.enabled } : r
                  ),
                }),
                { actor: 'user', action: 'AUTOMATION_TOGGLE', summary: 'Toggled workflow status' }
              )
            }
            onRunRule={(id) => {
              const rule = activeData.automations.find((r) => r.id === id);
              if (!rule) return;
              if (rule.requireApproval && rule.actionType === 'create_task') {
                const diff: ProposedDiff = {
                  id: `diff-aut-${Date.now()}`,
                  title: `Workflow: ${rule.name}`,
                  explanation: `Triggered by "${rule.name}". Requires approval before creating task.`,
                  targetType: 'task',
                  targetId: 'new-task',
                  beforeText: '(No task created)',
                  afterText: `Task: ${rule.actionPayload}`,
                  payload: { title: rule.actionPayload, priority: 'medium' },
                  lockedZoneConflicts: [],
                  status: 'pending',
                  createdAt: new Date().toISOString(),
                };
                setState((prev) => ({
                  ...prev,
                  pendingDiffs: [diff, ...prev.pendingDiffs],
                }));
                setDiffPanelOpen(true);
                showNotice('Workflow proposed a Diff for your approval.');
                return;
              }
              updateActiveWorkspaceData(
                (d) => ({
                  ...d,
                  automations: d.automations.map((r) =>
                    r.id === id
                      ? { ...r, runCount: r.runCount + 1, lastRunAt: new Date().toISOString() }
                      : r
                  ),
                  tasks:
                    rule.actionType === 'create_task'
                      ? [
                          {
                            id: `tsk-${Date.now()}`,
                            title: rule.actionPayload,
                            project: 'Automation',
                            priority: 'medium',
                            status: 'todo',
                            dueDate: '2026-12-03',
                            subtasks: [],
                            createdAt: new Date().toISOString(),
                          },
                          ...d.tasks,
                        ]
                      : d.tasks,
                }),
                {
                  actor: 'automation',
                  action: 'AUTOMATION_RUN',
                  summary: `Executed workflow "${rule.name}": ${rule.actionPayload}`,
                }
              );
              showNotice(`Executed "${rule.name}".`);
            }}
            onDeleteRule={(id) =>
              updateActiveWorkspaceData(
                (d) => ({ ...d, automations: d.automations.filter((r) => r.id !== id) }),
                { actor: 'user', action: 'AUTOMATION_DELETE', summary: 'Deleted workflow' }
              )
            }
          />
        )}

        {state.activeModule === 'assistant' && (
          <AssistantModule
            data={activeData}
            settings={effectiveSettings}
            pendingDiffs={state.pendingDiffs}
            onProposeDiff={(diff) => {
              setState((prev) => ({ ...prev, pendingDiffs: [diff, ...prev.pendingDiffs] }));
              showNotice(`Created Diff Proposal: ${diff.title}`);
            }}
            onApproveDiff={handleApproveDiff}
            onRejectDiff={handleRejectDiff}
            onOpenDiffDrawer={() => setDiffPanelOpen(true)}
          />
        )}

        {state.activeModule === 'settings' && (
          <SettingsModule
            settings={effectiveSettings}
            savedProfiles={state.savedProfiles}
            onUpdateSettings={(next, summary) =>
              commitMutation((prev) => ({ ...prev, settings: next }), {
                actor: 'user',
                action: 'SETTINGS_UPDATE',
                summary,
              })
            }
            onApplyTheme={applyTheme}
            onRestoreDefaults={() => {
              const fresh = createInitialAppState();
              commitMutation(
                (prev) => ({ ...prev, settings: structuredClone(DEFAULT_SETTINGS) }),
                {
                  actor: 'user',
                  action: 'SETTINGS_RESTORE',
                  summary: 'Restored default Minimalist Paper settings',
                }
              );
              if (fresh) showNotice('Restored default minimalist settings.');
            }}
            onSaveProfile={(name) => {
              commitMutation(
                (prev) => ({
                  ...prev,
                  savedProfiles: [
                    ...prev.savedProfiles,
                    {
                      id: `prof-${Date.now()}`,
                      name,
                      savedAt: new Date().toISOString(),
                      settings: structuredClone(prev.settings),
                    },
                  ],
                }),
                { actor: 'user', action: 'PROFILE_SAVE', summary: `Saved settings profile "${name}"` }
              );
              showNotice(`Saved profile "${name}".`);
            }}
            onLoadProfile={(id) => {
              const prof = state.savedProfiles.find((p) => p.id === id);
              if (!prof) return;
              commitMutation(
                (prev) => ({ ...prev, settings: structuredClone(prof.settings) }),
                {
                  actor: 'user',
                  action: 'PROFILE_LOAD',
                  summary: `Loaded settings profile "${prof.name}"`,
                }
              );
              showNotice(`Loaded profile "${prof.name}".`);
            }}
            onDeleteProfile={(id) =>
              setState((prev) => ({
                ...prev,
                savedProfiles: prev.savedProfiles.filter((p) => p.id !== id),
              }))
            }
            onPreviewSettings={setPreviewSettings}
          />
        )}

        {state.activeModule === 'logs' && (
          <LogsModule logs={state.auditLog} onRollbackToEntry={handleRollbackToEntry} />
        )}
      </NavigationShell>

      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        commands={commands}
        commandContext={commandContext}
        workspaceData={activeData}
        onNavigateRecord={(mod) => navigate(mod)}
      />

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 end-4 z-40 px-4 py-2.5 text-xs font-medium kanso-accent-btn shadow-lg"
          style={{ borderRadius: 'var(--kanso-radius)' }}
        >
          {notice}
        </div>
      )}
    </div>
  );
}
