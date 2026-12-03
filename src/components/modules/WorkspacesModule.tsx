import React, { useState } from 'react';
import { Check, Download, Plus, Upload } from 'lucide-react';
import { exportFullBackupJson, importFullBackupJson } from '../../core/storage';
import type { AppState, WorkspaceProfile } from '../../types/kanso';
import { Button, Card } from '../ui/Elements';

interface WorkspacesModuleProps {
  state: AppState;
  onSwitchWorkspace: (id: string) => void;
  onCreateWorkspace: (profile: Omit<WorkspaceProfile, 'id'>) => void;
  onRestoreFullBackup: (nextState: AppState) => void;
}

export const WorkspacesModule: React.FC<WorkspacesModuleProps> = ({
  state,
  onSwitchWorkspace,
  onCreateWorkspace,
  onRestoreFullBackup,
}) => {
  const [name, setName] = useState('');
  const [role, setRole] = useState('Project Workspace');
  const [description, setDescription] = useState('');
  const [backupFeedback, setBackupFeedback] = useState<string | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreateWorkspace({
      name: name.trim(),
      role: role.trim() || 'Workspace',
      description: description.trim() || 'Dedicated isolated cognitive workspace.',
    });
    setName('');
    setDescription('');
  };

  const handleExportBackup = () => {
    const json = exportFullBackupJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kanso-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupFeedback('Full workspace backup exported safely.');
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = importFullBackupJson(String(reader.result ?? ''));
      if (result.ok && result.state) {
        onRestoreFullBackup(result.state);
        setBackupFeedback('Workspace backup validated and restored.');
      } else {
        setBackupFeedback(result.error ?? 'Failed to restore backup.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold kanso-text">Workspaces &amp; Backup</h1>
          <p className="text-xs kanso-muted mt-1">
            Isolated contexts for personal, business, and research operations
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" icon={<Download className="w-3.5 h-3.5" />} onClick={handleExportBackup}>
            Export Backup
          </Button>
          <label
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium border kanso-border kanso-surface-solid kanso-text cursor-pointer hover:kanso-surface-alt min-h-[32px]"
            style={{ borderRadius: 'var(--kanso-radius)' }}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import Backup</span>
            <input type="file" accept=".json,application/json" className="hidden" onChange={handleImportBackup} />
          </label>
        </div>
      </div>

      {backupFeedback && (
        <div className="p-3 border kanso-border kanso-surface-alt text-xs kanso-text">
          {backupFeedback}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {state.workspaces.map((ws) => {
          const active = ws.id === state.activeWorkspaceId;
          const wsData = state.workspaceData[ws.id];
          return (
            <Card key={ws.id} className="flex flex-col justify-between gap-4">
              <div>
                <div className="text-xs kanso-muted">
                  {ws.role} · {active ? 'Active' : 'Standby'}
                </div>
                <h2 className="text-base font-semibold kanso-text mt-1">{ws.name}</h2>
                <p className="text-xs kanso-muted mt-1">{ws.description}</p>
                {wsData && (
                  <div className="text-xs kanso-muted mt-3 tabular-nums">
                    {wsData.tasks.length} tasks · {wsData.notes.length} notes · {wsData.events.length} events
                  </div>
                )}
              </div>

              <div>
                {active ? (
                  <Button variant="secondary" size="sm" disabled icon={<Check className="w-3.5 h-3.5" />}>
                    Current Workspace
                  </Button>
                ) : (
                  <Button variant="primary" size="sm" onClick={() => onSwitchWorkspace(ws.id)}>
                    Switch to Workspace
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <Card padding="compact">
        <h2 className="text-sm font-semibold kanso-text mb-3">Create New Workspace</h2>
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-4">
            <label htmlFor="ws-name" className="block text-xs font-medium kanso-muted mb-1">
              Workspace Name
            </label>
            <input
              id="ws-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Research Lab"
              className="w-full px-3 py-2 text-sm kanso-surface-solid border kanso-border kanso-text focus:outline-none"
              style={{ borderRadius: 'var(--kanso-radius)' }}
            />
          </div>
          <div className="sm:col-span-3">
            <label htmlFor="ws-role" className="block text-xs font-medium kanso-muted mb-1">
              Role
            </label>
            <input
              id="ws-role"
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 text-sm kanso-surface-solid border kanso-border kanso-text focus:outline-none"
              style={{ borderRadius: 'var(--kanso-radius)' }}
            />
          </div>
          <div className="sm:col-span-3">
            <label htmlFor="ws-desc" className="block text-xs font-medium kanso-muted mb-1">
              Purpose
            </label>
            <input
              id="ws-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Scope and boundaries..."
              className="w-full px-3 py-2 text-sm kanso-surface-solid border kanso-border kanso-text focus:outline-none"
              style={{ borderRadius: 'var(--kanso-radius)' }}
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" variant="primary" className="w-full" icon={<Plus className="w-4 h-4" />}>
              Create
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};
