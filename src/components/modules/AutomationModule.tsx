import React, { useState } from 'react';
import { Play, Plus, Power, Shield, Trash2 } from 'lucide-react';
import type { AutomationRule } from '../../types/kanso';
import { Button, Card, EmptyState } from '../ui/Elements';

interface AutomationModuleProps {
  rules: AutomationRule[];
  onAddRule: (rule: Omit<AutomationRule, 'id' | 'runCount'>) => void;
  onToggleRule: (id: string) => void;
  onRunRule: (id: string) => void;
  onDeleteRule: (id: string) => void;
}

export const AutomationModule: React.FC<AutomationModuleProps> = ({
  rules,
  onAddRule,
  onToggleRule,
  onRunRule,
  onDeleteRule,
}) => {
  const [name, setName] = useState('');
  const [trigger, setTrigger] = useState<AutomationRule['trigger']>('daily_review');
  const [conditionLabel, setConditionLabel] = useState('');
  const [actionType, setActionType] = useState<AutomationRule['actionType']>('create_task');
  const [actionPayload, setActionPayload] = useState('');
  const [requireApproval, setRequireApproval] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !actionPayload.trim()) return;
    onAddRule({
      name: name.trim(),
      trigger,
      conditionLabel: conditionLabel.trim() || 'Always when triggered',
      actionType,
      actionPayload: actionPayload.trim(),
      enabled: true,
      requireApproval,
    });
    setName('');
    setConditionLabel('');
    setActionPayload('');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold kanso-text">
          Automation &amp; Workflows
        </h1>
        <p className="text-xs kanso-muted mt-1">
          Deterministic rules guarded by approval checkpoints and audit logging
        </p>
      </div>

      <Card padding="compact">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-3">
            <label htmlFor="aut-name" className="block text-xs font-medium kanso-muted mb-1">
              Workflow Name
            </label>
            <input
              id="aut-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Friday Digest Task"
              className="w-full px-3 py-2 text-sm kanso-surface-solid border kanso-border kanso-text focus:outline-none"
              style={{ borderRadius: 'var(--kanso-radius)' }}
            />
          </div>
          <div className="sm:col-span-3">
            <label htmlFor="aut-trigger" className="block text-xs font-medium kanso-muted mb-1">
              Trigger
            </label>
            <select
              id="aut-trigger"
              value={trigger}
              onChange={(e) => setTrigger(e.target.value as AutomationRule['trigger'])}
              className="w-full px-2.5 py-2 text-xs kanso-surface-solid border kanso-border kanso-text"
              style={{ borderRadius: 'var(--kanso-radius)' }}
            >
              <option value="daily_review">Daily Review Activated</option>
              <option value="task_completed">Task Completed</option>
              <option value="inbox_received">Inbox Item Received</option>
              <option value="mode_focus_entered">Focus Mode Entered</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="aut-action" className="block text-xs font-medium kanso-muted mb-1">
              Action
            </label>
            <select
              id="aut-action"
              value={actionType}
              onChange={(e) => setActionType(e.target.value as AutomationRule['actionType'])}
              className="w-full px-2.5 py-2 text-xs kanso-surface-solid border kanso-border kanso-text"
              style={{ borderRadius: 'var(--kanso-radius)' }}
            >
              <option value="create_task">Create Task</option>
              <option value="log_summary">Log Summary</option>
              <option value="switch_mode">Switch Mode</option>
              <option value="flag_review">Flag for Review</option>
            </select>
          </div>
          <div className="sm:col-span-4 flex gap-2 items-end">
            <div className="flex-1">
              <label htmlFor="aut-payload" className="block text-xs font-medium kanso-muted mb-1">
                Action Detail
              </label>
              <input
                id="aut-payload"
                type="text"
                value={actionPayload}
                onChange={(e) => setActionPayload(e.target.value)}
                placeholder="Task title or summary..."
                className="w-full px-3 py-2 text-sm kanso-surface-solid border kanso-border kanso-text focus:outline-none"
                style={{ borderRadius: 'var(--kanso-radius)' }}
              />
            </div>
            <Button type="submit" variant="primary" icon={<Plus className="w-4 h-4" />}>
              Add
            </Button>
          </div>
          <div className="sm:col-span-12 flex flex-wrap items-center justify-between gap-2 pt-1">
            <input
              type="text"
              aria-label="Condition description"
              value={conditionLabel}
              onChange={(e) => setConditionLabel(e.target.value)}
              placeholder="Optional condition note (e.g. Only on business workspaces)"
              className="flex-1 min-w-[240px] px-3 py-1.5 text-xs kanso-surface-solid border kanso-border kanso-text focus:outline-none"
              style={{ borderRadius: 'var(--kanso-radius)' }}
            />
            <label className="inline-flex items-center gap-2 text-xs kanso-muted cursor-pointer">
              <input
                type="checkbox"
                checked={requireApproval}
                onChange={(e) => setRequireApproval(e.target.checked)}
              />
              Require Diff approval before mutating workspace
            </label>
          </div>
        </form>
      </Card>

      {rules.length === 0 ? (
        <EmptyState
          title="No automation workflows configured"
          description="Create a workflow above to automate repetitive daily steps safely."
        />
      ) : (
        <Card padding="none">
          <div className="divide-y kanso-border">
            {rules.map((rule) => (
              <div
                key={rule.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="text-xs kanso-muted tabular-nums">
                    {rule.enabled ? 'Enabled' : 'Paused'} · {rule.trigger} · {rule.runCount} runs
                    {rule.requireApproval ? ' · Approval Guarded' : ''}
                  </div>
                  <div className="text-sm font-semibold kanso-text mt-0.5">{rule.name}</div>
                  <div className="text-xs kanso-muted mt-0.5">
                    {rule.conditionLabel} → {rule.actionPayload}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!rule.enabled}
                    icon={<Play className="w-3.5 h-3.5" />}
                    onClick={() => onRunRule(rule.id)}
                  >
                    Run Now
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Power className="w-3.5 h-3.5" />}
                    onClick={() => onToggleRule(rule.id)}
                  >
                    {rule.enabled ? 'Pause' : 'Enable'}
                  </Button>
                  <button
                    type="button"
                    aria-label={`Delete workflow "${rule.name}"`}
                    onClick={() => onDeleteRule(rule.id)}
                    className="p-2 kanso-muted hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="flex items-center gap-2 text-xs kanso-muted">
        <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>
          Every workflow execution is recorded in Audit Logs and never deletes or overwrites Locked Zones.
        </span>
      </div>
    </div>
  );
};
