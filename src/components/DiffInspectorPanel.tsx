import React, { useState } from 'react';
import { AlertTriangle, Check, Edit3, ShieldAlert, X } from 'lucide-react';
import type { ProposedDiff } from '../types/kanso';
import { Button, IconButton } from './ui/Elements';

interface DiffInspectorPanelProps {
  diffs: ProposedDiff[];
  open: boolean;
  onClose: () => void;
  onApprove: (diffId: string, modifiedAfterText?: string) => void;
  onReject: (diffId: string) => void;
}

export const DiffInspectorPanel: React.FC<DiffInspectorPanelProps> = ({
  diffs,
  open,
  onClose,
  onApprove,
  onReject,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');

  if (!open) return null;

  const pending = diffs.filter((d) => d.status === 'pending');

  return (
    <aside
      aria-label="Proposed Changes Inspector"
      className="w-full lg:w-[400px] shrink-0 border-s kanso-border kanso-surface-solid flex flex-col h-full overflow-hidden"
    >
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b kanso-border">
        <div>
          <h2 className="text-sm font-semibold kanso-text">Change Review &amp; Diff Guard</h2>
          <p className="text-xs kanso-muted mt-0.5">
            {pending.length} pending proposal{pending.length === 1 ? '' : 's'} requiring approval
          </p>
        </div>
        <IconButton label="Close diff inspector" onClick={onClose}>
          <X className="w-4 h-4" />
        </IconButton>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {pending.length === 0 ? (
          <div className="text-xs kanso-muted py-8 text-center">
            No pending structural proposals. All agent and automation edits appear here before applying.
          </div>
        ) : (
          pending.map((diff) => {
            const isEditing = editingId === diff.id;
            const hasConflict = diff.lockedZoneConflicts.length > 0;
            return (
              <div
                key={diff.id}
                className="border kanso-border p-4 space-y-3"
                style={{ borderRadius: 'var(--kanso-radius)' }}
              >
                <div>
                  <div className="text-xs kanso-muted">
                    {diff.targetType.toUpperCase()} · Diff Preview
                  </div>
                  <h3 className="text-sm font-semibold kanso-text mt-0.5">{diff.title}</h3>
                  <p className="text-xs kanso-muted mt-1 leading-relaxed">{diff.explanation}</p>
                </div>

                {hasConflict && (
                  <div
                    className="p-3 border border-red-300 dark:border-red-800 bg-red-50/70 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300 flex items-start gap-2"
                    style={{ borderRadius: 'var(--kanso-radius)' }}
                  >
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <div className="font-semibold">Locked Zone Conflict Detected</div>
                      <p className="mt-0.5">
                        This proposal alters protected block(s): {diff.lockedZoneConflicts.join(', ')}. Approval is blocked while Locked Zone protection is active.
                      </p>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <div>
                    <div className="text-[11px] font-medium kanso-muted mb-1">Before</div>
                    <pre className="font-mono text-[11px] p-2.5 border kanso-border kanso-surface-alt overflow-x-auto whitespace-pre-wrap text-red-700 dark:text-red-300">
                      {diff.beforeText || '(empty)'}
                    </pre>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium kanso-muted mb-1">
                      Proposed After {isEditing ? '(Editing)' : ''}
                    </div>
                    {isEditing ? (
                      <textarea
                        aria-label="Modify proposed changes"
                        rows={5}
                        value={draftText}
                        onChange={(e) => setDraftText(e.target.value)}
                        className="w-full font-mono text-[11px] p-2.5 border kanso-border kanso-surface-solid kanso-text focus:outline-none"
                        style={{ borderRadius: '4px' }}
                      />
                    ) : (
                      <pre className="font-mono text-[11px] p-2.5 border kanso-border kanso-surface-alt overflow-x-auto whitespace-pre-wrap text-emerald-700 dark:text-emerald-300">
                        {diff.afterText}
                      </pre>
                    )}
                  </div>
                </div>

                {!hasConflict && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<Check className="w-3.5 h-3.5" />}
                      onClick={() => {
                        onApprove(diff.id, isEditing ? draftText : undefined);
                        setEditingId(null);
                      }}
                    >
                      Approve
                    </Button>
                    {!isEditing && diff.targetType === 'note' && (
                      <Button
                        variant="outline"
                        size="sm"
                        icon={<Edit3 className="w-3.5 h-3.5" />}
                        onClick={() => {
                          setEditingId(diff.id);
                          setDraftText(diff.afterText);
                        }}
                      >
                        Modify
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditingId(null);
                        onReject(diff.id);
                      }}
                    >
                      Reject
                    </Button>
                  </div>
                )}

                {hasConflict && (
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] kanso-muted flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                      Protected by guardrails
                    </span>
                    <Button variant="outline" size="sm" onClick={() => onReject(diff.id)}>
                      Dismiss Proposal
                    </Button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
