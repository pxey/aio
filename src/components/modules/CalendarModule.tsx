import React, { useState } from 'react';
import { Calendar as CalendarIcon, Clock, MapPin, Plus, Trash2 } from 'lucide-react';
import type { CalendarEvent } from '../../types/kanso';
import { Button, ButtonGroup, Card, EmptyState } from '../ui/Elements';

interface CalendarModuleProps {
  events: CalendarEvent[];
  onAddEvent: (ev: Omit<CalendarEvent, 'id'>) => void;
  onDeleteEvent: (id: string) => void;
}

export const CalendarModule: React.FC<CalendarModuleProps> = ({
  events,
  onAddEvent,
  onDeleteEvent,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('2026-12-03');
  const [startTime, setStartTime] = useState('15:00');
  const [endTime, setEndTime] = useState('16:00');
  const [category, setCategory] = useState<CalendarEvent['category']>('Deep Work');
  const [location, setLocation] = useState('');

  const filtered = events
    .filter((e) => categoryFilter === 'all' || e.category === categoryFilter)
    .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddEvent({
      title: title.trim(),
      date,
      startTime,
      endTime,
      category,
      location: location.trim() || undefined,
    });
    setTitle('');
    setLocation('');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold kanso-text">
            Calendar &amp; Appointments
          </h1>
          <p className="text-xs kanso-muted mt-1 tabular-nums">
            {events.length} scheduled blocks · Thursday, Dec 3, 2026
          </p>
        </div>

        <ButtonGroup
          ariaLabel="Filter appointments by category"
          options={[
            { id: 'all', label: 'All' },
            { id: 'Deep Work', label: 'Deep Work' },
            { id: 'Meeting', label: 'Meetings' },
            { id: 'Review', label: 'Reviews' },
          ]}
          value={categoryFilter}
          onChange={setCategoryFilter}
        />
      </div>

      <Card padding="compact">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-4">
            <label htmlFor="ev-title" className="block text-xs font-medium kanso-muted mb-1">
              Appointment Title
            </label>
            <input
              id="ev-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Architecture Review"
              className="w-full px-3 py-2 text-sm kanso-surface-solid border kanso-border kanso-text focus:outline-none"
              style={{ borderRadius: 'var(--kanso-radius)' }}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="ev-date" className="block text-xs font-medium kanso-muted mb-1">
              Date
            </label>
            <input
              id="ev-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-2.5 py-2 text-xs kanso-surface-solid border kanso-border kanso-text tabular-nums"
              style={{ borderRadius: 'var(--kanso-radius)' }}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="ev-start" className="block text-xs font-medium kanso-muted mb-1">
              Start / End
            </label>
            <div className="flex gap-1">
              <input
                id="ev-start"
                type="time"
                aria-label="Start time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-1.5 py-2 text-xs kanso-surface-solid border kanso-border kanso-text tabular-nums"
                style={{ borderRadius: 'var(--kanso-radius)' }}
              />
              <input
                type="time"
                aria-label="End time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-1.5 py-2 text-xs kanso-surface-solid border kanso-border kanso-text tabular-nums"
                style={{ borderRadius: 'var(--kanso-radius)' }}
              />
            </div>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="ev-cat" className="block text-xs font-medium kanso-muted mb-1">
              Category
            </label>
            <select
              id="ev-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as CalendarEvent['category'])}
              className="w-full px-2.5 py-2 text-xs kanso-surface-solid border kanso-border kanso-text"
              style={{ borderRadius: 'var(--kanso-radius)' }}
            >
              <option value="Deep Work">Deep Work</option>
              <option value="Meeting">Meeting</option>
              <option value="Review">Review</option>
              <option value="Personal">Personal</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" variant="primary" className="w-full" icon={<Plus className="w-4 h-4" />}>
              Schedule
            </Button>
          </div>
        </form>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title="No appointments scheduled"
          description="Add a deep work block, review session, or meeting above."
        />
      ) : (
        <Card padding="none">
          <div className="divide-y kanso-border">
            {filtered.map((ev) => (
              <div key={ev.id} className="p-4 flex items-center justify-between gap-4">
                <div className="flex items-start gap-4 min-w-0">
                  <div className="font-mono text-xs kanso-muted tabular-nums w-28 shrink-0 pt-0.5">
                    <div>{ev.date}</div>
                    <div>
                      {ev.startTime}–{ev.endTime}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium kanso-text">{ev.title}</div>
                    <div className="text-xs kanso-muted mt-0.5 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1">
                        <CalendarIcon className="w-3 h-3" aria-hidden="true" />
                        {ev.category}
                      </span>
                      {ev.location && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3" aria-hidden="true" />
                            {ev.location}
                          </span>
                        </>
                      )}
                      {ev.linkedTaskId && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" aria-hidden="true" />
                            Linked to priority task
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  aria-label={`Remove appointment "${ev.title}"`}
                  onClick={() => onDeleteEvent(ev.id)}
                  className="p-2 kanso-muted hover:text-red-600 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
