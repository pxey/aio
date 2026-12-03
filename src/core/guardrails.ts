import type {
  AgentPermissionScope,
  AppSettings,
  BlockType,
  DesignLintIssue,
  NoteBlock,
  NoteDocument,
  ProposedDiff,
} from '../types/kanso';
import { validateThemeTokens } from './themes';

export interface NoteTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  blocks: Omit<NoteBlock, 'id'>[];
}

export const NOTE_TEMPLATES: NoteTemplate[] = [
  {
    id: 'daily-brief',
    name: 'Daily Cognitive Brief',
    category: 'Operations',
    description: 'Structured morning focus framing with a locked governance objective.',
    blocks: [
      { type: 'heading', content: 'Primary Outcome for Today', locked: true, order: 0, schemaVersion: 1 },
      { type: 'paragraph', content: 'Define the single non-negotiable outcome before opening messages.', locked: false, order: 1, schemaVersion: 1 },
      { type: 'checklist', content: 'Clear high-leverage task block', checked: false, locked: false, order: 2, schemaVersion: 1 },
      { type: 'callout', content: 'Constraint: Keep meetings under 90 minutes total.', locked: false, order: 3, schemaVersion: 1 },
    ],
  },
  {
    id: 'executive-review',
    name: 'Weekly Executive Review',
    category: 'Business',
    description: 'Standardized decision review table and carry-over checklist.',
    blocks: [
      { type: 'heading', content: 'Weekly Review & Decisions', locked: true, order: 0, schemaVersion: 1 },
      {
        type: 'table',
        content: 'Key Metrics Snapshot',
        rows: [
          ['Area', 'Status', 'Next Decision'],
          ['Product Delivery', 'On Track', 'Approve v2 scope'],
          ['Operations', 'Review Needed', 'Audit vendor SLA'],
        ],
        locked: false,
        order: 1,
        schemaVersion: 1,
      },
      { type: 'divider', content: '', locked: false, order: 2, schemaVersion: 1 },
      { type: 'checklist', content: 'Archive completed threads', checked: false, locked: false, order: 3, schemaVersion: 1 },
    ],
  },
  {
    id: 'technical-spec',
    name: 'Architecture Directive',
    category: 'Knowledge',
    description: 'Locked constraints section paired with editable implementation notes.',
    blocks: [
      { type: 'heading', content: 'System Invariants (Locked)', locked: true, order: 0, schemaVersion: 1 },
      { type: 'callout', content: 'All structural edits require diff preview and audit logging.', locked: true, order: 1, schemaVersion: 1 },
      { type: 'paragraph', content: 'Document design rationale and edge cases below.', locked: false, order: 2, schemaVersion: 1 },
    ],
  },
];

export interface SlashCommandDef {
  command: string;
  label: string;
  description: string;
  blockType?: BlockType;
  templateId?: string;
}

export const SLASH_COMMANDS: SlashCommandDef[] = [
  { command: '/heading', label: 'Section Heading', description: 'Convert block to structured heading', blockType: 'heading' },
  { command: '/text', label: 'Body Paragraph', description: 'Standard clean prose block', blockType: 'paragraph' },
  { command: '/checklist', label: 'Action Checklist', description: 'Trackable single-line task item', blockType: 'checklist' },
  { command: '/callout', label: 'Directive Callout', description: 'Highlighted constraint or note', blockType: 'callout' },
  { command: '/table', label: 'Structured Table', description: '2-column aligned data grid', blockType: 'table' },
  { command: '/divider', label: 'Hairline Divider', description: 'Minimal section separator', blockType: 'divider' },
  { command: '/template-brief', label: 'Template: Daily Brief', description: 'Insert Daily Cognitive Brief structure', templateId: 'daily-brief' },
  { command: '/template-review', label: 'Template: Weekly Review', description: 'Insert Weekly Executive Review structure', templateId: 'executive-review' },
];

export function validateNoteBlock(block: NoteBlock): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!block.id || typeof block.id !== 'string') errors.push('Missing block id.');
  if (block.schemaVersion !== 1) errors.push(`Unsupported schemaVersion on block ${block.id}.`);
  const allowedTypes: BlockType[] = ['paragraph', 'heading', 'checklist', 'callout', 'table', 'divider'];
  if (!allowedTypes.includes(block.type)) errors.push(`Invalid block type "${String(block.type)}".`);
  if (typeof block.content !== 'string') errors.push(`Block ${block.id} content must be a string.`);
  if (block.type === 'table' && (!Array.isArray(block.rows) || block.rows.length === 0)) {
    errors.push(`Table block ${block.id} must define at least one row.`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateNoteDocument(doc: NoteDocument): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!doc.title.trim()) errors.push('Document title cannot be empty.');
  const seenIds = new Set<string>();
  for (const b of doc.blocks) {
    if (seenIds.has(b.id)) errors.push(`Duplicate block ID detected: ${b.id}.`);
    seenIds.add(b.id);
    const check = validateNoteBlock(b);
    errors.push(...check.errors);
  }
  return { valid: errors.length === 0, errors };
}

export function applySlashCommandToBlock(
  block: NoteBlock,
  rawCommand: string
): { ok: boolean; updatedBlock?: NoteBlock; error?: string } {
  if (block.locked) {
    return { ok: false, error: 'Cannot run slash command inside a Locked Zone. Unlock the block first.' };
  }
  const cmd = rawCommand.trim().toLowerCase();
  const match = SLASH_COMMANDS.find((c) => c.command === cmd && c.blockType);
  if (!match || !match.blockType) {
    return { ok: false, error: `Unknown formatting directive "${rawCommand}".` };
  }

  const cleanedContent = block.content.replace(new RegExp(`^${cmd}\\s*`, 'i'), '').trim();
  const next: NoteBlock = {
    ...block,
    type: match.blockType,
    content: match.blockType === 'divider' ? '' : cleanedContent || (match.blockType === 'heading' ? 'Untitled Section' : 'New entry'),
    checked: match.blockType === 'checklist' ? Boolean(block.checked) : undefined,
    rows:
      match.blockType === 'table'
        ? block.rows && block.rows.length > 0
          ? block.rows
          : [
              ['Item', 'Status'],
              ['Primary focus', 'Pending'],
            ]
        : undefined,
  };
  return { ok: true, updatedBlock: next };
}

export function runDesignLint(notes: NoteDocument[], settings: AppSettings): DesignLintIssue[] {
  const issues: DesignLintIssue[] = [];

  // 1. Theme Contrast & Token Lint
  const contrastReport = validateThemeTokens(settings.customTokens);
  contrastReport.warnings.forEach((warning, idx) => {
    issues.push({
      id: `lint-contrast-${idx}`,
      severity: 'error',
      category: 'contrast',
      message: warning,
      repairHint: 'Adjust token colors in Settings > Design Tokens or restore theme defaults.',
    });
  });

  // 2. Document Schema & Drift Lint
  for (const doc of notes) {
    const docCheck = validateNoteDocument(doc);
    docCheck.errors.forEach((err, idx) => {
      issues.push({
        id: `lint-schema-${doc.id}-${idx}`,
        severity: 'error',
        category: 'schema',
        message: `[${doc.title}] ${err}`,
        repairHint: 'Normalize block schema or remove malformed entry.',
      });
    });

    // Check consecutive dividers or excessive all-caps shouting
    for (let i = 0; i < doc.blocks.length; i++) {
      const b = doc.blocks[i];
      if (b.type === 'divider' && i > 0 && doc.blocks[i - 1].type === 'divider') {
        issues.push({
          id: `lint-dup-div-${b.id}`,
          severity: 'warning',
          category: 'duplication',
          message: `[${doc.title}] Redundant consecutive divider blocks detected.`,
          repairHint: 'Remove the duplicate divider to preserve visual rhythm.',
        });
      }
      if (b.type === 'heading' && b.content.length > 80) {
        issues.push({
          id: `lint-heading-len-${b.id}`,
          severity: 'warning',
          category: 'hierarchy',
          message: `[${doc.title}] Heading exceeds 80 characters ("${b.content.slice(0, 32)}...").`,
          repairHint: 'Convert verbose heading to a concise heading plus paragraph.',
        });
      }
    }
  }

  return issues;
}

export function createNoteDiffProposal(params: {
  note: NoteDocument;
  proposedBlocks: NoteBlock[];
  title: string;
  explanation: string;
  permissions: AgentPermissionScope;
}): { ok: boolean; diff?: ProposedDiff; error?: string } {
  const { note, proposedBlocks, title, explanation, permissions } = params;

  if (!permissions.canProposeNoteEdits) {
    return {
      ok: false,
      error: 'Agent permission boundary blocks note modifications. Enable "Propose Note Edits" in Settings.',
    };
  }

  const lockedConflicts: string[] = [];
  if (permissions.respectLockedZones) {
    for (const orig of note.blocks) {
      if (orig.locked) {
        const updated = proposedBlocks.find((b) => b.id === orig.id);
        if (!updated || updated.content !== orig.content || updated.type !== orig.type) {
          lockedConflicts.push(orig.id);
        }
      }
    }
  }

  const beforeText = note.blocks
    .map((b) => `[${b.type}${b.locked ? ' · LOCKED' : ''}] ${b.content || '(divider)'}`)
    .join('\n');
  const afterText = proposedBlocks
    .map((b) => `[${b.type}${b.locked ? ' · LOCKED' : ''}] ${b.content || '(divider)'}`)
    .join('\n');

  return {
    ok: true,
    diff: {
      id: `diff-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      explanation,
      targetType: 'note',
      targetId: note.id,
      beforeText,
      afterText,
      payload: proposedBlocks,
      lockedZoneConflicts: lockedConflicts,
      status: 'pending',
      createdAt: new Date().toISOString(),
    },
  };
}

export function applyDiffSafely(
  note: NoteDocument,
  diff: ProposedDiff,
  respectLockedZones: boolean
): { ok: boolean; updatedNote?: NoteDocument; error?: string } {
  if (respectLockedZones && diff.lockedZoneConflicts.length > 0) {
    return {
      ok: false,
      error: `Blocked by Locked Zone protection on block(s): ${diff.lockedZoneConflicts.join(', ')}.`,
    };
  }

  const proposed = diff.payload as NoteBlock[];
  const check = validateNoteDocument({ ...note, blocks: proposed });
  if (!check.valid) {
    return { ok: false, error: `Schema validation failed: ${check.errors.join(' ')}` };
  }

  return {
    ok: true,
    updatedNote: {
      ...note,
      blocks: proposed.map((b, index) => ({ ...b, order: index })),
      updatedAt: new Date().toISOString(),
    },
  };
}
