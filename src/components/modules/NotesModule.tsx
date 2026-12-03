import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Lock,
  Plus,
  ShieldCheck,
  Slash,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  NOTE_TEMPLATES,
  SLASH_COMMANDS,
  applySlashCommandToBlock,
  runDesignLint,
} from '../../core/guardrails';
import type { AppSettings, NoteBlock, NoteDocument } from '../../types/kanso';
import { Button, Card, DisclosureSection, Modal } from '../ui/Elements';

interface NotesModuleProps {
  notes: NoteDocument[];
  settings: AppSettings;
  onSelectNote?: (id: string) => void;
  onCreateNote: (title: string, category: string, templateId?: string) => void;
  onUpdateNoteBlocks: (noteId: string, blocks: NoteBlock[], actionLabel: string) => void;
  onUpdateNoteTitle: (noteId: string, title: string) => void;
}

export const NotesModule: React.FC<NotesModuleProps> = ({
  notes,
  settings,
  onCreateNote,
  onUpdateNoteBlocks,
  onUpdateNoteTitle,
}) => {
  const [selectedId, setSelectedId] = useState<string>(notes[0]?.id ?? '');
  const [slashTargetBlockId, setSlashTargetBlockId] = useState<string | null>(null);
  const [slashQuery, setSlashQuery] = useState('');
  const [commandError, setCommandError] = useState<string | null>(null);
  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [lintOpen, setLintOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const activeNote = notes.find((n) => n.id === selectedId) ?? notes[0] ?? null;

  const lintIssues = useMemo(
    () => runDesignLint(notes, settings),
    [notes, settings]
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteTitle.trim()) return;
    onCreateNote(newNoteTitle.trim(), 'Knowledge', selectedTemplateId || undefined);
    setNewNoteTitle('');
  };

  const handleBlockChange = (blockId: string, value: string) => {
    if (!activeNote) return;
    const block = activeNote.blocks.find((b) => b.id === blockId);
    if (!block || block.locked) return;

    if (value.startsWith('/')) {
      setSlashTargetBlockId(blockId);
      setSlashQuery(value);
    } else if (slashTargetBlockId === blockId) {
      setSlashTargetBlockId(null);
      setSlashQuery('');
    }

    const updated = activeNote.blocks.map((b) =>
      b.id === blockId ? { ...b, content: value } : b
    );
    onUpdateNoteBlocks(activeNote.id, updated, 'Edit note block');
  };

  const handleRunSlashCommand = (blockId: string, commandStr: string) => {
    if (!activeNote) return;
    setCommandError(null);

    // Check if template slash command
    const tplMatch = SLASH_COMMANDS.find((c) => c.command === commandStr && c.templateId);
    if (tplMatch?.templateId) {
      const tpl = NOTE_TEMPLATES.find((t) => t.id === tplMatch.templateId);
      if (tpl) {
        const appended: NoteBlock[] = tpl.blocks.map((b, i) => ({
          ...b,
          id: `blk-${Date.now()}-${i}`,
          order: activeNote.blocks.length + i,
        }));
        onUpdateNoteBlocks(
          activeNote.id,
          [...activeNote.blocks.filter((b) => b.id !== blockId), ...appended],
          `Insert template ${tpl.name}`
        );
        setSlashTargetBlockId(null);
        return;
      }
    }

    const target = activeNote.blocks.find((b) => b.id === blockId);
    if (!target) return;
    const result = applySlashCommandToBlock(target, commandStr);
    if (!result.ok || !result.updatedBlock) {
      setCommandError(result.error ?? 'Command rejected.');
      return;
    }

    const updated = activeNote.blocks.map((b) =>
      b.id === blockId ? result.updatedBlock! : b
    );
    onUpdateNoteBlocks(activeNote.id, updated, `Slash command ${commandStr}`);
    setSlashTargetBlockId(null);
    setSlashQuery('');
  };

  const toggleBlockLock = (blockId: string) => {
    if (!activeNote) return;
    const updated = activeNote.blocks.map((b) =>
      b.id === blockId ? { ...b, locked: !b.locked } : b
    );
    onUpdateNoteBlocks(activeNote.id, updated, 'Toggle Locked Zone');
  };

  const addBlock = () => {
    if (!activeNote) return;
    const newBlk: NoteBlock = {
      id: `blk-${Date.now()}`,
      type: 'paragraph',
      content: '',
      locked: false,
      order: activeNote.blocks.length,
      schemaVersion: 1,
    };
    onUpdateNoteBlocks(activeNote.id, [...activeNote.blocks, newBlk], 'Add block');
  };

  const deleteBlock = (blockId: string) => {
    if (!activeNote) return;
    const blk = activeNote.blocks.find((b) => b.id === blockId);
    if (blk?.locked) {
      setCommandError('Cannot delete a Locked Zone block. Unlock it first.');
      return;
    }
    onUpdateNoteBlocks(
      activeNote.id,
      activeNote.blocks.filter((b) => b.id !== blockId),
      'Remove block'
    );
  };

  const toggleChecklist = (blockId: string) => {
    if (!activeNote) return;
    const updated = activeNote.blocks.map((b) =>
      b.id === blockId && !b.locked ? { ...b, checked: !b.checked } : b
    );
    onUpdateNoteBlocks(activeNote.id, updated, 'Toggle checklist item');
  };

  const markdownExport = useMemo(() => {
    if (!activeNote) return '';
    const lines = [`# ${activeNote.title}`, `Category: ${activeNote.category}`, ''];
    for (const b of activeNote.blocks) {
      if (b.type === 'heading') lines.push(`## ${b.content}`);
      else if (b.type === 'checklist') lines.push(`- [${b.checked ? 'x' : ' '}] ${b.content}`);
      else if (b.type === 'callout') lines.push(`> ${b.content}`);
      else if (b.type === 'divider') lines.push('---');
      else if (b.type === 'table' && b.rows) {
        b.rows.forEach((r, i) => {
          lines.push(`| ${r.join(' | ')} |`);
          if (i === 0) lines.push(`| ${r.map(() => '---').join(' | ')} |`);
        });
      } else lines.push(b.content);
      lines.push('');
    }
    return lines.join('\n');
  }, [activeNote]);

  const downloadMarkdown = () => {
    if (!activeNote) return;
    const blob = new Blob([markdownExport], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeNote.title.toLowerCase().replace(/\s+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
    setExportOpen(false);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold kanso-text">
            Notes &amp; Knowledge Base
          </h1>
          <p className="text-xs kanso-muted mt-1">
            Structured blocks · Slash commands (/heading, /checklist, /callout, /table) · Locked Zones
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={
              lintIssues.length === 0 ? (
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              )
            }
            onClick={() => setLintOpen((v) => !v)}
          >
            Design Lint ({lintIssues.length})
          </Button>
          {activeNote && (
            <Button
              variant="outline"
              size="sm"
              icon={<Download className="w-3.5 h-3.5" />}
              onClick={() => setExportOpen(true)}
            >
              Export Review
            </Button>
          )}
        </div>
      </div>

      {lintOpen && (
        <Card padding="compact">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold kanso-text">Design Lint &amp; Schema Audit</h2>
            <Button variant="ghost" size="sm" onClick={() => setLintOpen(false)}>
              Close
            </Button>
          </div>
          {lintIssues.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>All note blocks, schema versions, and contrast tokens pass Design Lint.</span>
            </div>
          ) : (
            <div className="space-y-2">
              {lintIssues.map((issue) => (
                <div
                  key={issue.id}
                  className="p-2.5 border kanso-border kanso-surface-alt text-xs"
                  style={{ borderRadius: 'var(--kanso-radius)' }}
                >
                  <div className="font-medium kanso-text">
                    [{issue.severity.toUpperCase()} · {issue.category}] {issue.message}
                  </div>
                  <div className="kanso-muted mt-0.5">Repair: {issue.repairHint}</div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Note Directory */}
        <Card className="lg:col-span-4 space-y-4" padding="compact">
          <form onSubmit={handleCreate} className="space-y-2">
            <input
              type="text"
              aria-label="New note title"
              value={newNoteTitle}
              onChange={(e) => setNewNoteTitle(e.target.value)}
              placeholder="New note title..."
              className="w-full px-3 py-2 text-sm kanso-surface-solid border kanso-border kanso-text focus:outline-none"
              style={{ borderRadius: 'var(--kanso-radius)' }}
            />
            <div className="flex gap-2">
              <select
                aria-label="Choose fixed template"
                value={selectedTemplateId}
                onChange={(e) => setSelectedTemplateId(e.target.value)}
                className="flex-1 px-2.5 py-1.5 text-xs kanso-surface-solid border kanso-border kanso-text"
                style={{ borderRadius: 'var(--kanso-radius)' }}
              >
                <option value="">Blank Structure</option>
                {NOTE_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    Template: {t.name}
                  </option>
                ))}
              </select>
              <Button type="submit" variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />}>
                Create
              </Button>
            </div>
          </form>

          <div className="divide-y kanso-border">
            {notes.map((n) => {
              const selected = activeNote?.id === n.id;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setSelectedId(n.id)}
                  className={`w-full text-start py-3 px-2.5 transition-colors cursor-pointer ${
                    selected ? 'kanso-surface-alt font-medium' : 'hover:kanso-surface-alt'
                  }`}
                  style={{ borderRadius: 'var(--kanso-radius)' }}
                >
                  <div className="text-sm kanso-text truncate">{n.title}</div>
                  <div className="text-xs kanso-muted mt-0.5 tabular-nums">
                    {n.category} · {n.blocks.length} blocks ·{' '}
                    {n.blocks.filter((b) => b.locked).length} locked
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Block Editor */}
        <div className="lg:col-span-8 space-y-4">
          {activeNote ? (
            <Card className="space-y-4">
              <div className="border-b kanso-border pb-3">
                <input
                  type="text"
                  aria-label="Document title"
                  value={activeNote.title}
                  onChange={(e) => onUpdateNoteTitle(activeNote.id, e.target.value)}
                  className="w-full font-display text-xl font-semibold bg-transparent kanso-text focus:outline-none"
                />
                <div className="text-xs kanso-muted mt-1 tabular-nums">
                  {activeNote.category} · Schema v1 · Type &ldquo;/&rdquo; in an unlocked block for formatting directives
                </div>
              </div>

              {commandError && (
                <div className="p-2.5 border border-amber-300 dark:border-amber-800 text-xs text-amber-700 dark:text-amber-300">
                  {commandError}
                </div>
              )}

              <div className="space-y-3">
                {activeNote.blocks.map((block) => {
                  const showSlashMenu = slashTargetBlockId === block.id && !block.locked;
                  const slashToken = slashQuery.trim().split(/\s+/)[0].toLowerCase();
                  const matchingCommands = SLASH_COMMANDS.filter((c) =>
                    c.command.includes(slashToken) ||
                    c.label.toLowerCase().includes(slashToken.replace('/', ''))
                  );

                  return (
                    <div
                      key={block.id}
                      className={`p-3 border transition-colors ${
                        block.locked
                          ? 'kanso-surface-alt border-dashed kanso-border'
                          : 'kanso-border'
                      }`}
                      style={{ borderRadius: 'var(--kanso-radius)' }}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="font-mono text-[11px] kanso-muted">
                          {block.type} {block.locked ? '· LOCKED ZONE' : ''}
                        </span>
                        <div className="flex items-center gap-1">
                          {!block.locked && (
                            <button
                              type="button"
                              aria-label={`Insert slash command on block ${block.id}`}
                              onClick={() => {
                                setSlashTargetBlockId(showSlashMenu ? null : block.id);
                                setSlashQuery('/');
                              }}
                              className="p-1 text-xs kanso-muted hover:kanso-text cursor-pointer"
                              title="Slash Commands"
                            >
                              <Slash className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={block.locked ? `Unlock block ${block.id}` : `Lock block ${block.id}`}
                            onClick={() => toggleBlockLock(block.id)}
                            className="p-1 text-xs kanso-muted hover:kanso-text cursor-pointer"
                            title={block.locked ? 'Unlock Zone' : 'Lock Zone'}
                          >
                            {block.locked ? (
                              <Lock className="w-3.5 h-3.5" />
                            ) : (
                              <Unlock className="w-3.5 h-3.5" />
                            )}
                          </button>
                          {!block.locked && (
                            <button
                              type="button"
                              aria-label={`Delete block ${block.id}`}
                              onClick={() => deleteBlock(block.id)}
                              className="p-1 text-xs kanso-muted hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {block.type === 'divider' ? (
                        <hr className="kanso-border my-2" />
                      ) : block.type === 'table' && block.rows ? (
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs border-collapse">
                            <tbody>
                              {block.rows.map((row, rIdx) => (
                                <tr key={rIdx} className="border-b kanso-border">
                                  {row.map((cell, cIdx) => (
                                    <td
                                      key={cIdx}
                                      className={`py-2 px-2.5 ${
                                        rIdx === 0 ? 'font-semibold kanso-text' : 'kanso-muted'
                                      }`}
                                    >
                                      {cell}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="flex items-start gap-2.5">
                          {block.type === 'checklist' && (
                            <input
                              type="checkbox"
                              aria-label={`Check "${block.content}"`}
                              checked={Boolean(block.checked)}
                              disabled={block.locked}
                              onChange={() => toggleChecklist(block.id)}
                              className="mt-1.5"
                            />
                          )}
                          <textarea
                            aria-label={`Block ${block.type} content`}
                            rows={block.type === 'heading' ? 1 : 2}
                            readOnly={block.locked}
                            value={block.content}
                            onChange={(e) => handleBlockChange(block.id, e.target.value)}
                            placeholder="Write prose or type '/' for formatting commands..."
                            className={`w-full bg-transparent resize-none focus:outline-none ${
                              block.type === 'heading'
                                ? 'font-display text-lg font-semibold kanso-text'
                                : block.type === 'callout'
                                  ? 'text-sm font-medium kanso-text'
                                  : block.checked
                                    ? 'text-sm line-through kanso-muted'
                                    : 'text-sm kanso-text'
                            }`}
                          />
                        </div>
                      )}

                      {showSlashMenu && (
                        <div
                          className="mt-2 p-2 border kanso-border kanso-surface-solid shadow-lg space-y-1"
                          style={{ borderRadius: 'var(--kanso-radius)' }}
                        >
                          <div className="text-[11px] font-medium kanso-muted px-2 py-1">
                            Formatting Directives (Schema-Guarded)
                          </div>
                          {matchingCommands.map((cmd) => (
                            <button
                              key={cmd.command}
                              type="button"
                              onClick={() => handleRunSlashCommand(block.id, cmd.command)}
                              className="w-full flex items-center justify-between px-2.5 py-1.5 text-start text-xs hover:kanso-surface-alt cursor-pointer"
                              style={{ borderRadius: '4px' }}
                            >
                              <span className="font-medium kanso-text">{cmd.label}</span>
                              <span className="font-mono kanso-muted">{cmd.command}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <Button variant="outline" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={addBlock}>
                Add Block
              </Button>
            </Card>
          ) : null}

          <DisclosureSection
            levelLabel="Level 3 · Templates & Directives"
            title="Fixed Formatting Rules & Templates"
            summary="Predefined schemas separate content from layout"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              {NOTE_TEMPLATES.map((tpl) => (
                <div
                  key={tpl.id}
                  className="p-3 border kanso-border space-y-2"
                  style={{ borderRadius: 'var(--kanso-radius)' }}
                >
                  <div className="text-xs font-semibold kanso-text">{tpl.name}</div>
                  <p className="text-[11px] kanso-muted">{tpl.description}</p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onCreateNote(tpl.name, tpl.category, tpl.id)}
                  >
                    Use Template
                  </Button>
                </div>
              ))}
            </div>
          </DisclosureSection>
        </div>
      </div>

      {/* Final Review Modal Before Export */}
      <Modal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        title="Final Review Before Export"
        subtitle={activeNote ? `${activeNote.title} · Markdown Format` : ''}
      >
        <div className="space-y-4">
          <div className="text-xs kanso-muted">
            Design Lint check: {lintIssues.length === 0 ? 'Passed (0 issues)' : `${lintIssues.length} issue(s) flagged`}.
          </div>
          <pre className="font-mono text-xs p-3 border kanso-border kanso-surface-alt overflow-x-auto max-h-64 whitespace-pre-wrap">
            {markdownExport}
          </pre>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setExportOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={downloadMarkdown} icon={<Download className="w-4 h-4" />}>
              Approve &amp; Export Markdown
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
