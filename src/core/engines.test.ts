import test from 'node:test';
import assert from 'node:assert/strict';
import {
  THEME_PRESETS,
  exportThemeJson,
  getContrastRatio,
  parseAndValidateThemeJson,
  validateThemeTokens,
} from './themes';
import {
  applyDiffSafely,
  applySlashCommandToBlock,
  createNoteDiffProposal,
  runDesignLint,
  validateNoteDocument,
} from './guardrails';
import { detectBehaviorPatterns, recordBehaviorSignal } from './behaviorEngine';
import { buildCommandRegistry, parseAndExecuteTextCommand } from './commandEngine';
import { DEFAULT_SETTINGS, createInitialAppState } from './seedData';
import { exportFullBackupJson, importFullBackupJson } from './storage';
import type { NoteBlock, NoteDocument } from '../types/kanso';

test('WCAG contrast calculation catches low-contrast tokens and validates presets', () => {
  const ratio = getContrastRatio('#000000', '#ffffff');
  assert.equal(ratio, 21);

  for (const preset of THEME_PRESETS) {
    const report = validateThemeTokens(preset.tokens);
    assert.equal(report.valid, true, `Preset ${preset.name} should pass contrast guardrails`);
  }

  const badTokens = {
    ...THEME_PRESETS[0].tokens,
    text: '#e5e7eb',
    surface: '#ffffff',
  };
  const badReport = validateThemeTokens(badTokens);
  assert.equal(badReport.valid, false);
  assert.ok(badReport.warnings.length >= 1);
});

test('Theme JSON export and import round-trip validates schema', () => {
  const exported = exportThemeJson(THEME_PRESETS[1]);
  const parsed = parseAndValidateThemeJson(exported);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.theme?.name, THEME_PRESETS[1].name);

  const invalid = parseAndValidateThemeJson('{"name": "", "tokens": {}}');
  assert.equal(invalid.ok, false);
});

test('Locked Zone blocks reject slash commands and diff mutations', () => {
  const lockedBlock: NoteBlock = {
    id: 'blk-lock',
    type: 'callout',
    content: 'Immutable directive',
    locked: true,
    order: 0,
    schemaVersion: 1,
  };
  const editableBlock: NoteBlock = {
    id: 'blk-edit',
    type: 'paragraph',
    content: '/checklist Review vendor SLA',
    locked: false,
    order: 1,
    schemaVersion: 1,
  };

  const blockedSlash = applySlashCommandToBlock(lockedBlock, '/heading');
  assert.equal(blockedSlash.ok, false);

  const okSlash = applySlashCommandToBlock(editableBlock, '/checklist');
  assert.equal(okSlash.ok, true);
  assert.equal(okSlash.updatedBlock?.type, 'checklist');
  assert.equal(okSlash.updatedBlock?.content, 'Review vendor SLA');

  const doc: NoteDocument = {
    id: 'doc-1',
    title: 'Directive Doc',
    category: 'Business',
    updatedAt: '2026-12-03T00:00:00Z',
    blocks: [lockedBlock, editableBlock],
  };

  // Attempt diff that alters lockedBlock
  const badProposal = createNoteDiffProposal({
    note: doc,
    proposedBlocks: [{ ...lockedBlock, content: 'Overwritten!' }, editableBlock],
    title: 'Bad edit',
    explanation: 'Should detect locked zone conflict',
    permissions: DEFAULT_SETTINGS.agentPermissions,
  });
  assert.equal(badProposal.ok, true);
  assert.deepEqual(badProposal.diff?.lockedZoneConflicts, ['blk-lock']);

  const applyBlocked = applyDiffSafely(doc, badProposal.diff!, true);
  assert.equal(applyBlocked.ok, false);

  // Valid diff only changes unlocked block
  const goodProposal = createNoteDiffProposal({
    note: doc,
    proposedBlocks: [lockedBlock, { ...editableBlock, content: 'Updated prose' }],
    title: 'Safe edit',
    explanation: 'Only touches unlocked block',
    permissions: DEFAULT_SETTINGS.agentPermissions,
  });
  assert.equal(goodProposal.diff?.lockedZoneConflicts.length, 0);
  const applyGood = applyDiffSafely(doc, goodProposal.diff!, true);
  assert.equal(applyGood.ok, true);
  assert.equal(applyGood.updatedNote?.blocks[1].content, 'Updated prose');
});

test('Design Lint detects duplicate dividers and schema errors', () => {
  const doc: NoteDocument = {
    id: 'doc-lint',
    title: 'Test Lint',
    category: 'General',
    updatedAt: '2026-12-03T00:00:00Z',
    blocks: [
      { id: 'b1', type: 'divider', content: '', locked: false, order: 0, schemaVersion: 1 },
      { id: 'b2', type: 'divider', content: '', locked: false, order: 1, schemaVersion: 1 },
    ],
  };
  assert.equal(validateNoteDocument(doc).valid, true);
  const issues = runDesignLint([doc], DEFAULT_SETTINGS);
  assert.ok(issues.some((i) => i.category === 'duplication'));
});

test('Behavioral UX Engine detects repeated tasks/notes pattern and suggests Productivity mode', () => {
  let signals = recordBehaviorSignal([], 'module_visit', 'tasks');
  signals = recordBehaviorSignal(signals, 'module_visit', 'notes');
  signals = recordBehaviorSignal(signals, 'module_visit', 'tasks');
  signals = recordBehaviorSignal(signals, 'module_visit', 'notes');

  const reviewSettings = { ...DEFAULT_SETTINGS, activeMode: 'review' as const };
  const suggestions = detectBehaviorPatterns(signals, [], reviewSettings);
  assert.ok(suggestions.some((s) => s.patternKey === 'tasks-notes-cycle'));
});

test('Command Engine executes text commands deterministically', () => {
  let activeModule = 'today';
  let createdTask = '';
  const ctx = {
    navigate: (m: string) => {
      activeModule = m;
    },
    setMode: () => {},
    setNavPosition: () => {},
    setDensity: () => {},
    setDirection: () => {},
    applyTheme: () => {},
    undo: () => {},
    redo: () => {},
    runLint: () => {},
    quickCreateTask: (t: string) => {
      createdTask = t;
    },
    quickCreateNote: () => {},
    toggleAdaptiveUx: () => {},
  };

  const registry = buildCommandRegistry(ctx);
  const navRes = parseAndExecuteTextCommand('> go notes', registry, ctx);
  assert.equal(navRes.matched, true);
  assert.equal(activeModule, 'notes');

  const taskRes = parseAndExecuteTextCommand('> new task Audit Q4 numbers', registry, ctx);
  assert.equal(taskRes.matched, true);
  assert.equal(createdTask, 'Audit Q4 numbers');
});

test('Full workspace backup export/import preserves workspaces and settings', () => {
  const initial = createInitialAppState();
  const backup = exportFullBackupJson(initial);
  const restored = importFullBackupJson(backup);
  assert.equal(restored.ok, true);
  assert.equal(restored.state?.workspaces.length, initial.workspaces.length);
});
