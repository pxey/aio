import type {
  ContextualMode,
  DensityMode,
  ModuleId,
  NavPosition,
  TextDirection,
} from '../types/kanso';

export interface CommandItem {
  id: string;
  title: string;
  category: 'Navigate' | 'Mode' | 'Layout' | 'Theme' | 'Action' | 'Guardrails';
  keywords: string[];
  shortcut?: string;
  commandString: string;
  execute: () => void;
}

export interface CommandContext {
  navigate: (m: ModuleId) => void;
  setMode: (mode: ContextualMode) => void;
  setNavPosition: (pos: NavPosition) => void;
  setDensity: (density: DensityMode) => void;
  setDirection: (dir: TextDirection) => void;
  applyTheme: (themeId: string) => void;
  undo: () => void;
  redo: () => void;
  runLint: () => void;
  quickCreateTask: (title: string) => void;
  quickCreateNote: (title: string) => void;
  toggleAdaptiveUx: () => void;
}

export function buildCommandRegistry(ctx: CommandContext): CommandItem[] {
  const navModules: { id: ModuleId; label: string; key?: string }[] = [
    { id: 'today', label: 'Today Dashboard', key: 'G T' },
    { id: 'inbox', label: 'Unified Inbox', key: 'G I' },
    { id: 'tasks', label: 'Tasks & Projects', key: 'G K' },
    { id: 'notes', label: 'Notes & Knowledge Base', key: 'G N' },
    { id: 'calendar', label: 'Calendar & Appointments', key: 'G C' },
    { id: 'files', label: 'Files & Media' },
    { id: 'search', label: 'Global Search', key: '/' },
    { id: 'workspaces', label: 'Workspaces' },
    { id: 'automation', label: 'Automation & Workflows' },
    { id: 'assistant', label: 'Assistant & Diff Guard' },
    { id: 'settings', label: 'Settings & Customization', key: 'G S' },
    { id: 'logs', label: 'Audit Logs & Rollback' },
  ];

  const items: CommandItem[] = navModules.map((m) => ({
    id: `nav-${m.id}`,
    title: `Go to ${m.label}`,
    category: 'Navigate',
    keywords: ['go', 'open', m.id, m.label.toLowerCase()],
    shortcut: m.key,
    commandString: `go ${m.id}`,
    execute: () => ctx.navigate(m.id),
  }));

  const modes: { id: ContextualMode; label: string }[] = [
    { id: 'productivity', label: 'Productivity' },
    { id: 'focus', label: 'Focus' },
    { id: 'review', label: 'Review' },
    { id: 'knowledge', label: 'Knowledge' },
    { id: 'business', label: 'Business' },
  ];

  modes.forEach((m) => {
    items.push({
      id: `mode-${m.id}`,
      title: `Switch to ${m.label} Mode`,
      category: 'Mode',
      keywords: ['mode', 'context', m.id],
      commandString: `mode ${m.id}`,
      execute: () => ctx.setMode(m.id),
    });
  });

  items.push(
    {
      id: 'layout-sidebar-left',
      title: 'Layout: Left Side Bar',
      category: 'Layout',
      keywords: ['sidebar', 'left', 'navigation'],
      commandString: 'nav left',
      execute: () => ctx.setNavPosition('sidebar-left'),
    },
    {
      id: 'layout-sidebar-right',
      title: 'Layout: Right Side Bar',
      category: 'Layout',
      keywords: ['sidebar', 'right', 'navigation'],
      commandString: 'nav right',
      execute: () => ctx.setNavPosition('sidebar-right'),
    },
    {
      id: 'layout-top',
      title: 'Layout: Top Nav Bar',
      category: 'Layout',
      keywords: ['topbar', 'top', 'header', 'navigation'],
      commandString: 'nav top',
      execute: () => ctx.setNavPosition('top'),
    },
    {
      id: 'density-compact',
      title: 'Density: Compact',
      category: 'Layout',
      keywords: ['density', 'compact'],
      commandString: 'density compact',
      execute: () => ctx.setDensity('compact'),
    },
    {
      id: 'density-comfortable',
      title: 'Density: Comfortable',
      category: 'Layout',
      keywords: ['density', 'comfortable'],
      commandString: 'density comfortable',
      execute: () => ctx.setDensity('comfortable'),
    },
    {
      id: 'density-focus',
      title: 'Density: Focus',
      category: 'Layout',
      keywords: ['density', 'focus'],
      commandString: 'density focus',
      execute: () => ctx.setDensity('focus'),
    },
    {
      id: 'dir-ltr',
      title: 'Text Direction: Left-to-Right (LTR)',
      category: 'Layout',
      keywords: ['ltr', 'direction', 'english'],
      commandString: 'dir ltr',
      execute: () => ctx.setDirection('ltr'),
    },
    {
      id: 'dir-rtl',
      title: 'Text Direction: Right-to-Left (RTL)',
      category: 'Layout',
      keywords: ['rtl', 'direction', 'arabic', 'hebrew'],
      commandString: 'dir rtl',
      execute: () => ctx.setDirection('rtl'),
    },
    {
      id: 'theme-paper',
      title: 'Theme: Minimalist Paper (Default)',
      category: 'Theme',
      keywords: ['theme', 'light', 'minimalist', 'paper'],
      commandString: 'theme minimalist-paper',
      execute: () => ctx.applyTheme('minimalist-paper'),
    },
    {
      id: 'theme-slate',
      title: 'Theme: Slate Ink (Dark)',
      category: 'Theme',
      keywords: ['theme', 'dark', 'slate'],
      commandString: 'theme slate-ink',
      execute: () => ctx.applyTheme('slate-ink'),
    },
    {
      id: 'theme-mist',
      title: 'Theme: Nordic Mist',
      category: 'Theme',
      keywords: ['theme', 'nordic', 'mist', 'image'],
      commandString: 'theme nordic-mist',
      execute: () => ctx.applyTheme('nordic-mist'),
    },
    {
      id: 'theme-stone',
      title: 'Theme: Travertine Studio',
      category: 'Theme',
      keywords: ['theme', 'travertine', 'stone'],
      commandString: 'theme travertine-studio',
      execute: () => ctx.applyTheme('travertine-studio'),
    },
    {
      id: 'action-undo',
      title: 'Undo Last Change',
      category: 'Action',
      keywords: ['undo', 'revert'],
      shortcut: 'Cmd+Z',
      commandString: 'undo',
      execute: () => ctx.undo(),
    },
    {
      id: 'action-redo',
      title: 'Redo Last Change',
      category: 'Action',
      keywords: ['redo'],
      shortcut: 'Cmd+Shift+Z',
      commandString: 'redo',
      execute: () => ctx.redo(),
    },
    {
      id: 'guard-lint',
      title: 'Run Design Lint & Guardrails Audit',
      category: 'Guardrails',
      keywords: ['lint', 'contrast', 'schema', 'audit'],
      commandString: 'lint',
      execute: () => ctx.runLint(),
    },
    {
      id: 'ux-toggle',
      title: 'Toggle Adaptive Behavioral UX',
      category: 'Action',
      keywords: ['adaptive', 'behavior', 'ux'],
      commandString: 'toggle adaptive',
      execute: () => ctx.toggleAdaptiveUx(),
    }
  );

  return items;
}

export function parseAndExecuteTextCommand(
  rawInput: string,
  commands: CommandItem[],
  ctx: CommandContext
): { matched: boolean; message: string } {
  const trimmed = rawInput.trim().replace(/^>\s*/, '');
  if (!trimmed) return { matched: false, message: 'Empty command.' };

  const lower = trimmed.toLowerCase();
  if (lower.startsWith('new task ')) {
    const title = trimmed.slice(9).trim();
    if (!title) return { matched: false, message: 'Provide a task title after "new task".' };
    ctx.quickCreateTask(title);
    return { matched: true, message: `Created task "${title}".` };
  }
  if (lower.startsWith('new note ')) {
    const title = trimmed.slice(9).trim();
    if (!title) return { matched: false, message: 'Provide a note title after "new note".' };
    ctx.quickCreateNote(title);
    return { matched: true, message: `Created note "${title}".` };
  }

  const exact = commands.find(
    (c) => c.commandString.toLowerCase() === lower || c.title.toLowerCase() === lower
  );
  if (exact) {
    exact.execute();
    return { matched: true, message: `Executed: ${exact.title}` };
  }

  const fuzzy = commands.find(
    (c) =>
      c.title.toLowerCase().includes(lower) ||
      c.commandString.toLowerCase().includes(lower) ||
      c.keywords.some((k) => k.includes(lower))
  );
  if (fuzzy) {
    fuzzy.execute();
    return { matched: true, message: `Executed: ${fuzzy.title}` };
  }

  return { matched: false, message: `No command matched "${trimmed}".` };
}
