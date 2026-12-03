import type { AppState } from '../types/kanso';
import { createInitialAppState } from './seedData';

const STORAGE_KEY = 'kanso_workspace_state_v1';

export function loadAppState(): AppState {
  if (typeof window === 'undefined') {
    return createInitialAppState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialAppState();
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || typeof parsed !== 'object' || !parsed.workspaces || !parsed.settings) {
      return createInitialAppState();
    }
    return parsed;
  } catch {
    return createInitialAppState();
  }
}

export function saveAppState(state: AppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues safely
  }
}

export function exportFullBackupJson(state: AppState): string {
  return JSON.stringify(
    {
      schema: 'kanso-backup-v1',
      exportedAt: new Date().toISOString(),
      state,
    },
    null,
    2
  );
}

export function importFullBackupJson(raw: string): {
  ok: boolean;
  state?: AppState;
  error?: string;
} {
  try {
    const parsed = JSON.parse(raw);
    const candidate = parsed?.state ?? parsed;
    if (
      !candidate ||
      typeof candidate !== 'object' ||
      !Array.isArray(candidate.workspaces) ||
      !candidate.workspaceData ||
      !candidate.settings
    ) {
      return { ok: false, error: 'Backup JSON does not match Kanso v1 schema.' };
    }
    return { ok: true, state: candidate as AppState };
  } catch {
    return { ok: false, error: 'Invalid JSON backup file.' };
  }
}
