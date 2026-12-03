import React, { useState } from 'react';
import { CalendarPlus, Check, FilePlus2, ListPlus, Plus } from 'lucide-react';
import type { InboxItem } from '../../types/kanso';
import { Button, ButtonGroup, Card, EmptyState } from '../ui/Elements';

interface InboxModuleProps {
  items: InboxItem[];
  onAddCapture: (title: string, summary: string) => void;
  onConvertToTask: (id: string) => void;
  onConvertToNote: (id: string) => void;
  onConvertToEvent: (id: string) => void;
  onToggleProcessed: (id: string) => void;
}

export const InboxModule: React.FC<InboxModuleProps> = ({
  items,
  onAddCapture,
  onConvertToTask,
  onConvertToNote,
  onConvertToEvent,
  onToggleProcessed,
}) => {
  const [filter, setFilter] = useState<'pending' | 'processed' | 'all'>('pending');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');

  const filtered = items.filter((i) => {
    if (filter === 'pending') return !i.processed;
    if (filter === 'processed') return i.processed;
    return true;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddCapture(title.trim(), summary.trim() || 'Captured from Unified Inbox.');
    setTitle('');
    setSummary('');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold kanso-text">Unified Inbox</h1>
          <p className="text-xs kanso-muted mt-1 tabular-nums">
            {items.filter((i) => !i.processed).length} pending triage · {items.length} total items
          </p>
        </div>

        <ButtonGroup
          ariaLabel="Inbox filter"
          options={[
            { id: 'pending', label: 'Needs Triage' },
            { id: 'processed', label: 'Processed' },
            { id: 'all', label: 'All' },
          ]}
          value={filter}
          onChange={(v) => setFilter(v as 'pending' | 'processed' | 'all')}
        />
      </div>

      <Card padding="compact">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5">
            <label htmlFor="inbox-title" className="block text-xs font-medium kanso-muted mb-1">
              Incoming Thought or Message
            </label>
            <input
              id="inbox-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Capture a link, note, or request..."
              className="w-full px-3 py-2 text-sm kanso-surface-solid border kanso-border kanso-text focus:outline-none"
              style={{ borderRadius: 'var(--kanso-radius)' }}
            />
          </div>
          <div className="md:col-span-5">
            <label htmlFor="inbox-summary" className="block text-xs font-medium kanso-muted mb-1">
              Context Summary (Optional)
            </label>
            <input
              id="inbox-summary"
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Add detail or next action..."
              className="w-full px-3 py-2 text-sm kanso-surface-solid border kanso-border kanso-text focus:outline-none"
              style={{ borderRadius: 'var(--kanso-radius)' }}
            />
          </div>
          <div className="md:col-span-2">
            <Button type="submit" variant="primary" className="w-full" icon={<Plus className="w-4 h-4" />}>
              Capture
            </Button>
          </div>
        </form>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title="No inbox items in this view"
          description="Capture incoming thoughts above or switch filters to review processed items."
        />
      ) : (
        <Card padding="none">
          <div className="divide-y kanso-border">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="text-xs kanso-muted tabular-nums">
                    {item.source} · {item.receivedAt} · {item.processed ? 'Processed' : 'Pending'}
                  </div>
                  <h2 className="text-sm font-semibold kanso-text mt-1">{item.title}</h2>
                  <p className="text-xs kanso-muted mt-1">{item.summary}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<ListPlus className="w-3.5 h-3.5" />}
                    onClick={() => onConvertToTask(item.id)}
                  >
                    To Task
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<FilePlus2 className="w-3.5 h-3.5" />}
                    onClick={() => onConvertToNote(item.id)}
                  >
                    To Note
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<CalendarPlus className="w-3.5 h-3.5" />}
                    onClick={() => onConvertToEvent(item.id)}
                  >
                    Schedule
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Check className="w-3.5 h-3.5" />}
                    onClick={() => onToggleProcessed(item.id)}
                  >
                    {item.processed ? 'Reopen' : 'Done'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
