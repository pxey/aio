import type {
  AppSettings,
  BehaviorSignal,
  BehaviorSuggestion,
  ModuleId,
} from '../types/kanso';

export function recordBehaviorSignal(
  signals: BehaviorSignal[],
  type: BehaviorSignal['type'],
  target: string
): BehaviorSignal[] {
  const next: BehaviorSignal = {
    id: `sig-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    target,
    timestamp: new Date().toISOString(),
  };
  return [next, ...signals].slice(0, 60);
}

export function getModuleUsageCounts(signals: BehaviorSignal[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const s of signals) {
    if (s.type === 'module_visit') {
      counts[s.target] = (counts[s.target] ?? 0) + 1;
    }
  }
  return counts;
}

export function detectBehaviorPatterns(
  signals: BehaviorSignal[],
  existingSuggestions: BehaviorSuggestion[],
  settings: AppSettings
): BehaviorSuggestion[] {
  if (!settings.adaptiveUxEnabled) {
    return existingSuggestions;
  }

  const alreadyKnown = new Set(existingSuggestions.map((s) => s.patternKey));
  const additions: BehaviorSuggestion[] = [];
  const recent = signals.slice(0, 15);

  // Pattern 1: Repeated switching between Tasks and Notes -> suggest Productivity or Knowledge mode
  const tasksVisits = recent.filter((s) => s.type === 'module_visit' && s.target === 'tasks').length;
  const notesVisits = recent.filter((s) => s.type === 'module_visit' && s.target === 'notes').length;
  if (tasksVisits >= 2 && notesVisits >= 2 && !alreadyKnown.has('tasks-notes-cycle') && settings.activeMode !== 'productivity') {
    additions.push({
      id: `sug-${Date.now()}-1`,
      patternKey: 'tasks-notes-cycle',
      title: 'Switch to Productivity Mode',
      why: `Observed ${tasksVisits} visits to Tasks and ${notesVisits} visits to Notes in your recent session.`,
      previewSummary: 'Highlights active priorities and execution shortcuts while keeping advanced settings tucked away.',
      actionType: 'set_mode',
      actionValue: 'productivity',
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
  }

  // Pattern 2: High-priority filter or deep work focus -> suggest Focus density/mode
  const highPriorityFilters = recent.filter(
    (s) => s.type === 'filter_used' && s.target === 'high'
  ).length;
  if (highPriorityFilters >= 2 && !alreadyKnown.has('high-priority-focus') && settings.activeMode !== 'focus') {
    additions.push({
      id: `sug-${Date.now()}-2`,
      patternKey: 'high-priority-focus',
      title: 'Enable Focus Mode for Deep Execution',
      why: `You filtered for High Priority items ${highPriorityFilters} times recently.`,
      previewSummary: 'Reduces visual noise to Level 1 essentials and surfaces only critical tasks.',
      actionType: 'set_mode',
      actionValue: 'focus',
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
  }

  // Pattern 3: Frequent navigation across 5+ modules -> suggest Compact density or Top Bar
  const uniqueModules = new Set(recent.filter((s) => s.type === 'module_visit').map((s) => s.target));
  if (uniqueModules.size >= 4 && !alreadyKnown.has('multi-module-compact') && settings.density !== 'compact') {
    additions.push({
      id: `sug-${Date.now()}-3`,
      patternKey: 'multi-module-compact',
      title: 'Try Compact Workspace Density',
      why: `You navigated across ${uniqueModules.size} distinct modules during this session.`,
      previewSummary: 'Tightens vertical rhythm so more lists, notes, and schedule slots fit in one viewport.',
      actionType: 'set_density',
      actionValue: 'compact',
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
  }

  return [...additions, ...existingSuggestions];
}

export function getSuggestedModulesToHide(
  signals: BehaviorSignal[],
  allModules: ModuleId[]
): ModuleId[] {
  const counts = getModuleUsageCounts(signals);
  const protectedModules = new Set<ModuleId>(['today', 'tasks', 'notes', 'settings', 'search']);
  return allModules.filter((m) => !protectedModules.has(m) && (counts[m] ?? 0) === 0);
}
