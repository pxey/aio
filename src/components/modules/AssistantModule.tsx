import React, { useState } from 'react';
import { AlertCircle, Bot, Check, FileDiff, Lock, Send, ShieldCheck } from 'lucide-react';
import { createNoteDiffProposal } from '../../core/guardrails';
import type {
  AppSettings,
  NoteBlock,
  NoteDocument,
  ProposedDiff,
  WorkspaceData,
} from '../../types/kanso';
import { Button, Card, DisclosureSection } from '../ui/Elements';

interface AssistantModuleProps {
  data: WorkspaceData;
  settings: AppSettings;
  pendingDiffs: ProposedDiff[];
  onProposeDiff: (diff: ProposedDiff) => void;
  onApproveDiff: (diffId: string, modifiedAfterText?: string) => void;
  onRejectDiff: (diffId: string) => void;
  onOpenDiffDrawer: () => void;
}

export const AssistantModule: React.FC<AssistantModuleProps> = ({
  data,
  settings,
  pendingDiffs,
  onProposeDiff,
  onApproveDiff,
  onRejectDiff,
  onOpenDiffDrawer,
}) => {
  const [selectedNoteId, setSelectedNoteId] = useState<string>(data.notes[0]?.id ?? '');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [adviceResponse, setAdviceResponse] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeNote: NoteDocument | undefined =
    data.notes.find((n) => n.id === selectedNoteId) ?? data.notes[0];

  const handleProposeAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    setAdviceResponse(null);

    try {
      const res = await fetch('/api/assistant/propose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          contextSummary: `Active mode: ${settings.activeMode}. Tasks: ${data.tasks.length}. Notes: ${data.notes.length}.`,
          activeNote: activeNote ?? null,
          permissions: settings.agentPermissions,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'Assistant request failed.');
        return;
      }

      const proposal = json.proposal;
      if (proposal.targetType === 'note' && activeNote && Array.isArray(proposal.proposedBlocks)) {
        const sanitizedBlocks: NoteBlock[] = proposal.proposedBlocks.map(
          (b: Partial<NoteBlock>, idx: number) => ({
            id: typeof b.id === 'string' && b.id ? b.id : `blk-prop-${Date.now()}-${idx}`,
            type:
              b.type === 'heading' ||
              b.type === 'checklist' ||
              b.type === 'callout' ||
              b.type === 'table' ||
              b.type === 'divider'
                ? b.type
                : 'paragraph',
            content: typeof b.content === 'string' ? b.content : '',
            checked: typeof b.checked === 'boolean' ? b.checked : undefined,
            rows: Array.isArray(b.rows) ? b.rows : undefined,
            locked: Boolean(b.locked),
            order: idx,
            schemaVersion: 1,
          })
        );

        const diffRes = createNoteDiffProposal({
          note: activeNote,
          proposedBlocks: sanitizedBlocks,
          title: proposal.proposalTitle || `Refine "${activeNote.title}"`,
          explanation: proposal.explanation || 'Structured update proposed by Assistant.',
          permissions: settings.agentPermissions,
        });

        if (!diffRes.ok || !diffRes.diff) {
          setErrorMsg(diffRes.error ?? 'Blocked by permission guardrails.');
          return;
        }
        onProposeDiff(diffRes.diff);
        onOpenDiffDrawer();
        setPrompt('');
      } else if (proposal.targetType === 'task' && proposal.proposedTaskTitle) {
        if (!settings.agentPermissions.canProposeTaskChanges) {
          setErrorMsg('Permission boundary blocks task proposals. Enable it in Settings.');
          return;
        }
        const taskDiff: ProposedDiff = {
          id: `diff-task-${Date.now()}`,
          title: proposal.proposalTitle || 'Add Suggested Task',
          explanation: proposal.explanation || 'Proposed task from Assistant.',
          targetType: 'task',
          targetId: 'new-task',
          beforeText: '(No task created yet)',
          afterText: `Title: ${proposal.proposedTaskTitle}\nPriority: ${proposal.proposedTaskPriority || 'medium'}`,
          payload: {
            title: proposal.proposedTaskTitle,
            priority: proposal.proposedTaskPriority || 'medium',
          },
          lockedZoneConflicts: [],
          status: 'pending',
          createdAt: new Date().toISOString(),
        };
        onProposeDiff(taskDiff);
        onOpenDiffDrawer();
        setPrompt('');
      } else {
        setAdviceResponse(proposal.explanation || 'No structural change proposed.');
      }
    } catch {
      setErrorMsg('Network error reaching the Assistant server endpoint.');
    } finally {
      setLoading(false);
    }
  };

  // Deterministic local diff generator (works offline & respects Locked Zones)
  const handleProposeLocalChecklist = () => {
    if (!activeNote) return;
    setErrorMsg(null);
    const updatedBlocks = activeNote.blocks.map((b) => {
      if (b.locked || b.type !== 'paragraph') return b;
      return {
        ...b,
        type: 'checklist' as const,
        checked: false,
      };
    });

    const diffRes = createNoteDiffProposal({
      note: activeNote,
      proposedBlocks: updatedBlocks,
      title: `Convert unlocked paragraphs to checklist in "${activeNote.title}"`,
      explanation:
        'Converts unlocked prose blocks into trackable checklist items while leaving all Locked Zones untouched.',
      permissions: settings.agentPermissions,
    });

    if (!diffRes.ok || !diffRes.diff) {
      setErrorMsg(diffRes.error ?? 'Permission denied.');
      return;
    }
    onProposeDiff(diffRes.diff);
  };

  const handleSimulateLockedZoneViolation = () => {
    if (!activeNote) return;
    setErrorMsg(null);
    const locked = activeNote.blocks.find((b) => b.locked);
    if (!locked) {
      setErrorMsg('Lock at least one block in Notes first to test Locked Zone protection.');
      return;
    }
    const mutated = activeNote.blocks.map((b) =>
      b.id === locked.id ? { ...b, content: 'Attempted unauthorized overwrite of locked block.' } : b
    );
    const diffRes = createNoteDiffProposal({
      note: activeNote,
      proposedBlocks: mutated,
      title: 'Test Locked Zone Guardrail',
      explanation: 'Demonstrates that proposals touching Locked Zones are flagged and blocked.',
      permissions: settings.agentPermissions,
    });
    if (diffRes.ok && diffRes.diff) {
      onProposeDiff(diffRes.diff);
    }
  };

  const pending = pendingDiffs.filter((d) => d.status === 'pending');

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold kanso-text">
            Controllable Assistant
          </h1>
          <p className="text-xs kanso-muted mt-1">
            Suggests structured diffs · Explains rationale · Never alters Locked Zones without permission
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs kanso-muted">
          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            Diff Approval: {settings.agentPermissions.requireDiffApproval ? 'Required' : 'Optional'} · Locked Zones:{' '}
            {settings.agentPermissions.respectLockedZones ? 'Protected' : 'Unprotected'}
          </span>
        </div>
      </div>

      <Card className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
          <div className="flex items-center gap-2">
            <Bot className="w-4 h-4 kanso-muted" aria-hidden="true" />
            <span className="text-sm font-semibold kanso-text">Propose Workspace Action</span>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="asst-note" className="text-xs kanso-muted">
              Context Note:
            </label>
            <select
              id="asst-note"
              value={activeNote?.id ?? ''}
              onChange={(e) => setSelectedNoteId(e.target.value)}
              className="px-2.5 py-1.5 text-xs kanso-surface-solid border kanso-border kanso-text"
              style={{ borderRadius: 'var(--kanso-radius)' }}
            >
              {data.notes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <form onSubmit={handleProposeAction} className="space-y-3">
          <textarea
            aria-label="Instruction for Assistant"
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe a change or ask for a structured proposal (e.g. 'Turn unlocked action items in this note into a concise checklist without altering locked blocks')..."
            className="w-full p-3 text-sm kanso-surface-solid border kanso-border kanso-text placeholder:kanso-muted focus:outline-none"
            style={{ borderRadius: 'var(--kanso-radius)' }}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={<FileDiff className="w-3.5 h-3.5" />}
                onClick={handleProposeLocalChecklist}
              >
                Propose Checklist Diff
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                icon={<Lock className="w-3.5 h-3.5" />}
                onClick={handleSimulateLockedZoneViolation}
              >
                Test Locked Zone Guard
              </Button>
            </div>
            <Button
              type="submit"
              variant="primary"
              state={loading ? 'loading' : 'default'}
              icon={<Send className="w-3.5 h-3.5" />}
            >
              Request Proposal
            </Button>
          </div>
        </form>

        {errorMsg && (
          <div
            className="p-3 border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2"
            style={{ borderRadius: 'var(--kanso-radius)' }}
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {adviceResponse && (
          <div
            className="p-4 border kanso-border kanso-surface-alt text-sm kanso-text leading-relaxed"
            style={{ borderRadius: 'var(--kanso-radius)' }}
          >
            {adviceResponse}
          </div>
        )}
      </Card>

      {/* Inline Pending Proposals Queue */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold kanso-text">
            Pending Diff Proposals ({pending.length})
          </h2>
          {pending.length > 0 && (
            <Button variant="ghost" size="sm" onClick={onOpenDiffDrawer}>
              Open Inspector Drawer
            </Button>
          )}
        </div>

        {pending.length === 0 ? (
          <Card padding="compact">
            <p className="text-xs kanso-muted">
              No pending proposals. Use &ldquo;Request Proposal&rdquo; or &ldquo;Propose Checklist Diff&rdquo; above to preview changes before applying.
            </p>
          </Card>
        ) : (
          pending.map((diff) => {
            const hasConflict = diff.lockedZoneConflicts.length > 0;
            return (
              <Card key={diff.id} className="space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs kanso-muted">{diff.targetType.toUpperCase()} · Diff Preview</div>
                    <h3 className="text-sm font-semibold kanso-text mt-0.5">{diff.title}</h3>
                    <p className="text-xs kanso-muted mt-1">{diff.explanation}</p>
                  </div>
                  {!hasConflict ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="primary"
                        size="sm"
                        icon={<Check className="w-3.5 h-3.5" />}
                        onClick={() => onApproveDiff(diff.id)}
                      >
                        Approve
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => onRejectDiff(diff.id)}>
                        Reject
                      </Button>
                    </div>
                  ) : (
                    <Button variant="outline" size="sm" onClick={() => onRejectDiff(diff.id)}>
                      Dismiss Blocked Diff
                    </Button>
                  )}
                </div>

                {hasConflict && (
                  <div className="p-2.5 border border-red-300 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
                    Blocked: Touches Locked Zone block(s) {diff.lockedZoneConflicts.join(', ')}.
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <div className="text-[11px] kanso-muted mb-1">Before</div>
                    <pre className="font-mono text-[11px] p-2.5 border kanso-border kanso-surface-alt whitespace-pre-wrap">
                      {diff.beforeText}
                    </pre>
                  </div>
                  <div>
                    <div className="text-[11px] kanso-muted mb-1">Proposed After</div>
                    <pre className="font-mono text-[11px] p-2.5 border kanso-border kanso-surface-alt whitespace-pre-wrap">
                      {diff.afterText}
                    </pre>
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>

      <DisclosureSection
        levelLabel="Level 2 · Permission Boundaries"
        title="Active Assistant Scope"
        summary="Configured in Settings"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs kanso-muted pt-2">
          <div>Read Workspace: {settings.agentPermissions.canReadWorkspace ? 'Allowed' : 'Blocked'}</div>
          <div>Propose Note Edits: {settings.agentPermissions.canProposeNoteEdits ? 'Allowed' : 'Blocked'}</div>
          <div>Propose Task Changes: {settings.agentPermissions.canProposeTaskChanges ? 'Allowed' : 'Blocked'}</div>
          <div>Propose Theme Changes: {settings.agentPermissions.canProposeThemeChanges ? 'Allowed' : 'Blocked'}</div>
        </div>
      </DisclosureSection>
    </div>
  );
};
