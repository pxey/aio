import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, Search, Terminal } from 'lucide-react';
import type { CommandContext, CommandItem } from '../core/commandEngine';
import { parseAndExecuteTextCommand } from '../core/commandEngine';
import type { ModuleId, WorkspaceData } from '../types/kanso';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  commands: CommandItem[];
  commandContext: CommandContext;
  workspaceData: WorkspaceData;
  onNavigateRecord: (module: ModuleId, recordId?: string) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  commands,
  commandContext,
  workspaceData,
  onNavigateRecord,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      setFeedback(null);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const isTextCommand = query.trim().startsWith('>');

  const results = useMemo(() => {
    const clean = query.trim().replace(/^>\s*/, '').toLowerCase();
    const matchedCommands = commands.filter((c) => {
      if (!clean) return true;
      return (
        c.title.toLowerCase().includes(clean) ||
        c.commandString.toLowerCase().includes(clean) ||
        c.keywords.some((k) => k.includes(clean))
      );
    });

    if (isTextCommand || !clean) {
      return matchedCommands.slice(0, 12).map((c) => ({
        id: c.id,
        label: c.title,
        meta: `${c.category} · > ${c.commandString}`,
        shortcut: c.shortcut,
        run: () => {
          c.execute();
          onClose();
        },
      }));
    }

    const contentHits: {
      id: string;
      label: string;
      meta: string;
      shortcut?: string;
      run: () => void;
    }[] = [];

    workspaceData.tasks.forEach((t) => {
      if (t.title.toLowerCase().includes(clean) || t.project.toLowerCase().includes(clean)) {
        contentHits.push({
          id: `hit-task-${t.id}`,
          label: t.title,
          meta: `Task · ${t.project} · ${t.priority}`,
          run: () => {
            onNavigateRecord('tasks', t.id);
            onClose();
          },
        });
      }
    });

    workspaceData.notes.forEach((n) => {
      if (
        n.title.toLowerCase().includes(clean) ||
        n.blocks.some((b) => b.content.toLowerCase().includes(clean))
      ) {
        contentHits.push({
          id: `hit-note-${n.id}`,
          label: n.title,
          meta: `Note · ${n.category}`,
          run: () => {
            onNavigateRecord('notes', n.id);
            onClose();
          },
        });
      }
    });

    workspaceData.events.forEach((ev) => {
      if (ev.title.toLowerCase().includes(clean)) {
        contentHits.push({
          id: `hit-ev-${ev.id}`,
          label: ev.title,
          meta: `Calendar · ${ev.startTime}–${ev.endTime}`,
          run: () => {
            onNavigateRecord('calendar', ev.id);
            onClose();
          },
        });
      }
    });

    return [
      ...matchedCommands.slice(0, 6).map((c) => ({
        id: c.id,
        label: c.title,
        meta: `${c.category} · > ${c.commandString}`,
        shortcut: c.shortcut,
        run: () => {
          c.execute();
          onClose();
        },
      })),
      ...contentHits.slice(0, 6),
    ];
  }, [query, commands, isTextCommand, workspaceData, onClose, onNavigateRecord]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (results.length ? (prev - 1 + results.length) % results.length : 0));
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (isTextCommand) {
        const res = parseAndExecuteTextCommand(query, commands, commandContext);
        if (res.matched) {
          onClose();
        } else {
          setFeedback(res.message);
        }
        return;
      }
      const chosen = results[selectedIndex];
      if (chosen) {
        chosen.run();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-xl kanso-surface-solid border kanso-border shadow-2xl overflow-hidden"
        style={{ borderRadius: 'var(--kanso-radius)' }}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b kanso-border">
          {isTextCommand ? (
            <Terminal className="w-4 h-4 kanso-muted shrink-0" aria-hidden="true" />
          ) : (
            <Search className="w-4 h-4 kanso-muted shrink-0" aria-hidden="true" />
          )}
          <input
            ref={inputRef}
            type="text"
            aria-label="Search commands or workspace content"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setFeedback(null);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search anything, or type '>' for text commands (e.g. > new task Review Q4)"
            className="w-full bg-transparent text-sm kanso-text placeholder:kanso-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="text-xs kanso-muted hover:kanso-text px-2 py-1 border kanso-border cursor-pointer"
            style={{ borderRadius: '4px' }}
          >
            Esc
          </button>
        </div>

        {feedback && (
          <div className="px-4 py-2 text-xs text-amber-700 dark:text-amber-400 border-b kanso-border">
            {feedback}
          </div>
        )}

        <div className="max-h-80 overflow-y-auto divide-y kanso-border">
          {results.length === 0 ? (
            <div className="p-6 text-center text-xs kanso-muted">
              No matching commands or records. Try &ldquo;&gt; new task ...&rdquo; or &ldquo;mode focus&rdquo;.
            </div>
          ) : (
            results.map((item, idx) => {
              const active = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={item.run}
                  className={`w-full flex items-center justify-between gap-4 px-4 py-3 text-start transition-colors cursor-pointer ${
                    active ? 'kanso-surface-alt' : 'hover:kanso-surface-alt'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium kanso-text truncate">{item.label}</div>
                    <div className="text-xs kanso-muted truncate mt-0.5">{item.meta}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.shortcut && (
                      <span className="font-mono text-[11px] kanso-muted">{item.shortcut}</span>
                    )}
                    {active && <CornerDownLeft className="w-3.5 h-3.5 kanso-muted" aria-hidden="true" />}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2.5 border-t kanso-border kanso-surface-alt flex items-center justify-between text-[11px] kanso-muted">
          <span>Commands: go [module] · mode [name] · nav [left|right|top] · new task [title]</span>
          <span className="font-mono">Cmd+K</span>
        </div>
      </div>
    </div>
  );
};
