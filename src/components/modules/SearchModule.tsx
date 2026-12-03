import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import type { ModuleId, WorkspaceData } from '../../types/kanso';
import { ButtonGroup, Card, EmptyState } from '../ui/Elements';

interface SearchModuleProps {
  data: WorkspaceData;
  onNavigate: (module: ModuleId) => void;
}

export const SearchModule: React.FC<SearchModuleProps> = ({ data, onNavigate }) => {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<'all' | 'tasks' | 'notes' | 'inbox' | 'calendar' | 'files'>('all');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const hits: { id: string; title: string; meta: string; snippet: string; target: ModuleId }[] = [];

    if (scope === 'all' || scope === 'tasks') {
      data.tasks.forEach((t) => {
        if (!q || t.title.toLowerCase().includes(q) || t.project.toLowerCase().includes(q)) {
          hits.push({
            id: t.id,
            title: t.title,
            meta: `Task · ${t.project} · ${t.priority} · Due ${t.dueDate}`,
            snippet: t.notes ?? `Status: ${t.status}`,
            target: 'tasks',
          });
        }
      });
    }

    if (scope === 'all' || scope === 'notes') {
      data.notes.forEach((n) => {
        const body = n.blocks.map((b) => b.content).join(' ');
        if (!q || n.title.toLowerCase().includes(q) || body.toLowerCase().includes(q)) {
          hits.push({
            id: n.id,
            title: n.title,
            meta: `Note · ${n.category} · ${n.blocks.length} blocks`,
            snippet: body.slice(0, 140),
            target: 'notes',
          });
        }
      });
    }

    if (scope === 'all' || scope === 'inbox') {
      data.inbox.forEach((i) => {
        if (!q || i.title.toLowerCase().includes(q) || i.summary.toLowerCase().includes(q)) {
          hits.push({
            id: i.id,
            title: i.title,
            meta: `Inbox · ${i.source} · ${i.receivedAt}`,
            snippet: i.summary,
            target: 'inbox',
          });
        }
      });
    }

    if (scope === 'all' || scope === 'calendar') {
      data.events.forEach((e) => {
        if (!q || e.title.toLowerCase().includes(q) || e.category.toLowerCase().includes(q)) {
          hits.push({
            id: e.id,
            title: e.title,
            meta: `Calendar · ${e.date} · ${e.startTime}–${e.endTime}`,
            snippet: e.location ? `Location: ${e.location}` : e.category,
            target: 'calendar',
          });
        }
      });
    }

    if (scope === 'all' || scope === 'files') {
      data.files.forEach((f) => {
        if (!q || f.name.toLowerCase().includes(q) || (f.previewText ?? '').toLowerCase().includes(q)) {
          hits.push({
            id: f.id,
            title: f.name,
            meta: `File · ${f.kind} · ${f.sizeLabel}`,
            snippet: f.previewText ?? f.updatedAt,
            target: 'files',
          });
        }
      });
    }

    return hits;
  }, [query, scope, data]);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold kanso-text">Global Search</h1>
        <p className="text-xs kanso-muted mt-1">
          Instant unified index across tasks, notes, inbox, calendar, and files
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 kanso-muted absolute start-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text"
            aria-label="Search across all workspace content"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type keywords to filter across all modules..."
            className="w-full ps-10 pe-4 py-2.5 text-sm kanso-surface-solid border kanso-border kanso-text focus:outline-none"
            style={{ borderRadius: 'var(--kanso-radius)' }}
          />
        </div>

        <ButtonGroup
          ariaLabel="Search module scope"
          options={[
            { id: 'all', label: 'All' },
            { id: 'tasks', label: 'Tasks' },
            { id: 'notes', label: 'Notes' },
            { id: 'inbox', label: 'Inbox' },
            { id: 'calendar', label: 'Calendar' },
            { id: 'files', label: 'Files' },
          ]}
          value={scope}
          onChange={(v) => setScope(v as typeof scope)}
        />
      </div>

      {results.length === 0 ? (
        <EmptyState
          title="No matching entries"
          description="Try another keyword or switch the module scope filter."
        />
      ) : (
        <Card padding="none">
          <div className="divide-y kanso-border">
            {results.map((hit) => (
              <button
                key={hit.id}
                type="button"
                onClick={() => onNavigate(hit.target)}
                className="w-full p-4 flex items-center justify-between gap-4 text-start hover:kanso-surface-alt transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs kanso-muted tabular-nums">{hit.meta}</div>
                  <div className="text-sm font-semibold kanso-text mt-0.5">{hit.title}</div>
                  <div className="text-xs kanso-muted mt-0.5 truncate">{hit.snippet}</div>
                </div>
                <ArrowRight className="w-4 h-4 kanso-muted shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
