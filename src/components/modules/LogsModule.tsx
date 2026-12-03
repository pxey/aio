import React, { useState } from 'react';
import { History, RotateCcw } from 'lucide-react';
import type { AuditLogEntry } from '../../types/kanso';
import { Button, ButtonGroup, Card, EmptyState } from '../ui/Elements';

interface LogsModuleProps {
  logs: AuditLogEntry[];
  onRollbackToEntry: (entryId: string) => void;
}

export const LogsModule: React.FC<LogsModuleProps> = ({ logs, onRollbackToEntry }) => {
  const [actorFilter, setActorFilter] = useState<'all' | AuditLogEntry['actor']>('all');

  const filtered = logs.filter((l) => actorFilter === 'all' || l.actor === actorFilter);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold kanso-text">
            Audit Logs &amp; Rollback
          </h1>
          <p className="text-xs kanso-muted mt-1 tabular-nums">
            {logs.length} recorded workspace events · Safe version restore enabled
          </p>
        </div>

        <ButtonGroup
          ariaLabel="Filter logs by actor"
          options={[
            { id: 'all', label: 'All Actors' },
            { id: 'user', label: 'User' },
            { id: 'assistant', label: 'Assistant' },
            { id: 'automation', label: 'Automation' },
            { id: 'system', label: 'System' },
          ]}
          value={actorFilter}
          onChange={(v) => setActorFilter(v as typeof actorFilter)}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No log entries match this filter"
          description="Actions taken by you, workflows, or the Assistant appear here with rollback checkpoints."
        />
      ) : (
        <Card padding="none">
          <div className="divide-y kanso-border">
            {filtered.map((entry) => (
              <div
                key={entry.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <History className="w-4 h-4 kanso-muted mt-0.5 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-xs kanso-muted tabular-nums">
                      {new Date(entry.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}{' '}
                      · {entry.actor.toUpperCase()} · {entry.action}
                    </div>
                    <div className="text-sm kanso-text mt-0.5">{entry.summary}</div>
                  </div>
                </div>

                {entry.reversible && entry.beforeState && (
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<RotateCcw className="w-3.5 h-3.5" />}
                    onClick={() => onRollbackToEntry(entry.id)}
                  >
                    Rollback
                  </Button>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
