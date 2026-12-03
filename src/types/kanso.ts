export type ModuleId =
  | 'today'
  | 'inbox'
  | 'tasks'
  | 'notes'
  | 'calendar'
  | 'files'
  | 'search'
  | 'workspaces'
  | 'automation'
  | 'assistant'
  | 'settings'
  | 'logs';

export type ContextualMode = 'productivity' | 'focus' | 'review' | 'knowledge' | 'business';

export type NavPosition = 'sidebar-left' | 'sidebar-right' | 'top';

export type DensityMode = 'compact' | 'comfortable' | 'focus';

export type TextDirection = 'ltr' | 'rtl';

export type BackgroundType = 'solid' | 'gradient' | 'image' | 'pattern' | 'video' | 'canvas' | 'svg';

export interface DesignTokens {
  bg: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  border: string;
  accent: string;
  accentText: string;
  success: string;
  warning: string;
  error: string;
  fontDisplay: string;
  fontBody: string;
  fontMono: string;
  radius: number;
  spacingScale: number;
  shadowLevel: 'none' | 'subtle' | 'elevated';
  motionEnabled: boolean;
}

export interface BackgroundConfig {
  type: BackgroundType;
  color: string;
  gradient: string;
  imageUrl: string;
  pattern: 'dots' | 'grid' | 'diagonal';
  videoUrl: string;
  canvasPreset: 'calm-waves' | 'constellation' | 'minimal-grid';
  svgPreset: 'topographic' | 'arch-lines' | 'horizon';
  opacity: number; // 0.1 to 1
  blur: number; // 0 to 24 px
  contrastOverlay: number; // 0 to 0.7
}

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  isDark: boolean;
  tokens: DesignTokens;
  background: Partial<BackgroundConfig>;
}

export type BlockType = 'paragraph' | 'heading' | 'checklist' | 'callout' | 'table' | 'divider';

export interface NoteBlock {
  id: string;
  type: BlockType;
  content: string;
  checked?: boolean;
  rows?: string[][];
  locked: boolean;
  order: number;
  schemaVersion: 1;
}

export interface NoteDocument {
  id: string;
  title: string;
  category: string;
  updatedAt: string;
  templateId?: string;
  blocks: NoteBlock[];
}

export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'todo' | 'in_progress' | 'done';

export interface TaskItem {
  id: string;
  title: string;
  project: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string;
  notes?: string;
  subtasks: { id: string; title: string; done: boolean }[];
  createdAt: string;
}

export interface InboxItem {
  id: string;
  title: string;
  source: 'Email' | 'Capture' | 'Calendar' | 'System';
  summary: string;
  receivedAt: string;
  processed: boolean;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  category: 'Deep Work' | 'Meeting' | 'Review' | 'Personal';
  location?: string;
  linkedTaskId?: string;
}

export interface FileAsset {
  id: string;
  name: string;
  kind: 'Document' | 'Image' | 'Spreadsheet' | 'Brief';
  sizeLabel: string;
  updatedAt: string;
  previewText?: string;
  imageUrl?: string;
  linkedNoteId?: string;
}

export interface AutomationRule {
  id: string;
  name: string;
  trigger: 'task_completed' | 'inbox_received' | 'mode_focus_entered' | 'daily_review';
  conditionLabel: string;
  actionType: 'create_task' | 'log_summary' | 'switch_mode' | 'flag_review';
  actionPayload: string;
  enabled: boolean;
  requireApproval: boolean;
  lastRunAt?: string;
  runCount: number;
}

export interface WorkspaceProfile {
  id: string;
  name: string;
  role: string;
  description: string;
}

export interface WorkspaceData {
  tasks: TaskItem[];
  notes: NoteDocument[];
  inbox: InboxItem[];
  events: CalendarEvent[];
  files: FileAsset[];
  automations: AutomationRule[];
}

export interface BehaviorSignal {
  id: string;
  type: 'module_visit' | 'filter_used' | 'command_run' | 'mode_change' | 'task_created';
  target: string;
  timestamp: string;
}

export interface BehaviorSuggestion {
  id: string;
  patternKey: string;
  title: string;
  why: string;
  previewSummary: string;
  actionType: 'set_mode' | 'set_density' | 'pin_shortcut' | 'set_nav_position';
  actionValue: string;
  status: 'pending' | 'accepted' | 'postponed' | 'dismissed';
  createdAt: string;
}

export interface AgentPermissionScope {
  canReadWorkspace: boolean;
  canProposeNoteEdits: boolean;
  canProposeTaskChanges: boolean;
  canProposeThemeChanges: boolean;
  respectLockedZones: boolean;
  requireDiffApproval: boolean;
}

export interface ProposedDiff {
  id: string;
  title: string;
  explanation: string;
  targetType: 'note' | 'task' | 'settings';
  targetId: string;
  beforeText: string;
  afterText: string;
  payload: unknown;
  lockedZoneConflicts: string[];
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: 'user' | 'assistant' | 'automation' | 'system';
  action: string;
  summary: string;
  reversible: boolean;
  beforeState?: {
    workspaceId: string;
    workspaceData: WorkspaceData;
    settings: AppSettings;
  };
}

export interface SavedSettingsProfile {
  id: string;
  name: string;
  savedAt: string;
  settings: AppSettings;
}

export interface AppSettings {
  navPosition: NavPosition;
  navCollapsed: boolean;
  hiddenModules: ModuleId[];
  density: DensityMode;
  direction: TextDirection;
  activeThemeId: string;
  customTokens: DesignTokens;
  background: BackgroundConfig;
  adaptiveUxEnabled: boolean;
  activeMode: ContextualMode;
  progressiveLevel: 1 | 2 | 3;
  agentPermissions: AgentPermissionScope;
}

export interface DesignLintIssue {
  id: string;
  severity: 'error' | 'warning';
  category: 'contrast' | 'schema' | 'locked-zone' | 'duplication' | 'hierarchy';
  message: string;
  repairHint: string;
}

export interface AppState {
  activeModule: ModuleId;
  activeWorkspaceId: string;
  workspaces: WorkspaceProfile[];
  workspaceData: Record<string, WorkspaceData>;
  settings: AppSettings;
  savedProfiles: SavedSettingsProfile[];
  signals: BehaviorSignal[];
  suggestions: BehaviorSuggestion[];
  pendingDiffs: ProposedDiff[];
  auditLog: AuditLogEntry[];
}
