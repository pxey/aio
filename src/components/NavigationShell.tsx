import React, { useState } from 'react';
import {
  Bot,
  Calendar,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Command,
  FileText,
  FolderOpen,
  History,
  Inbox,
  Layers,
  Menu,
  Redo2,
  Search,
  Settings,
  Sun,
  Undo2,
  Workflow,
  X,
} from 'lucide-react';
import type { AppSettings, ModuleId, WorkspaceProfile } from '../types/kanso';
import { Button, IconButton } from './ui/Elements';

export interface NavItemDef {
  id: ModuleId;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
  core: boolean;
}

export const NAV_ITEMS: NavItemDef[] = [
  { id: 'today', label: 'Today', shortLabel: 'Today', icon: <Sun className="w-4 h-4" />, core: true },
  { id: 'inbox', label: 'Inbox', shortLabel: 'Inbox', icon: <Inbox className="w-4 h-4" />, core: true },
  { id: 'tasks', label: 'Tasks', shortLabel: 'Tasks', icon: <CheckSquare className="w-4 h-4" />, core: true },
  { id: 'notes', label: 'Notes', shortLabel: 'Notes', icon: <FileText className="w-4 h-4" />, core: true },
  { id: 'calendar', label: 'Calendar', shortLabel: 'Calendar', icon: <Calendar className="w-4 h-4" />, core: true },
  { id: 'files', label: 'Files', shortLabel: 'Files', icon: <FolderOpen className="w-4 h-4" />, core: false },
  { id: 'search', label: 'Search', shortLabel: 'Search', icon: <Search className="w-4 h-4" />, core: true },
  { id: 'workspaces', label: 'Workspaces', shortLabel: 'Spaces', icon: <Layers className="w-4 h-4" />, core: false },
  { id: 'automation', label: 'Automation', shortLabel: 'Flows', icon: <Workflow className="w-4 h-4" />, core: false },
  { id: 'assistant', label: 'Assistant', shortLabel: 'Assistant', icon: <Bot className="w-4 h-4" />, core: true },
  { id: 'logs', label: 'Audit Logs', shortLabel: 'Logs', icon: <History className="w-4 h-4" />, core: false },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: <Settings className="w-4 h-4" />, core: true },
];

interface NavigationShellProps {
  activeModule: ModuleId;
  onSelectModule: (m: ModuleId) => void;
  settings: AppSettings;
  onToggleSidebarCollapse: () => void;
  activeWorkspace: WorkspaceProfile;
  unreadInboxCount: number;
  pendingDiffCount: number;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onOpenCommandPalette: () => void;
  onOpenDiffPanel: () => void;
  rightPanel?: React.ReactNode;
  children: React.ReactNode;
}

export const NavigationShell: React.FC<NavigationShellProps> = ({
  activeModule,
  onSelectModule,
  settings,
  onToggleSidebarCollapse,
  activeWorkspace,
  unreadInboxCount,
  pendingDiffCount,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onOpenCommandPalette,
  onOpenDiffPanel,
  rightPanel,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const visibleItems = NAV_ITEMS.filter((item) => {
    if (settings.hiddenModules.includes(item.id) && item.id !== activeModule && item.id !== 'settings') {
      return false;
    }
    if (settings.density === 'focus' && !item.core && item.id !== activeModule) {
      return false;
    }
    return true;
  });

  const activeNav = NAV_ITEMS.find((n) => n.id === activeModule);
  const isTopNav = settings.navPosition === 'top';
  const isRightSidebar = settings.navPosition === 'sidebar-right';

  const densityPadding =
    settings.density === 'compact'
      ? 'p-4 md:p-5'
      : settings.density === 'focus'
        ? 'p-6 md:p-10 max-w-4xl mx-auto'
        : 'p-5 md:p-8';

  const renderSidebar = () => (
    <aside
      aria-label="Primary Workspace Navigation"
      className={`hidden md:flex flex-col shrink-0 kanso-surface border-e kanso-border transition-all duration-150 ${
        isRightSidebar ? 'border-e-0 border-s order-2' : ''
      } ${settings.navCollapsed ? 'w-16' : 'w-60'}`}
    >
      <div className="h-14 px-4 flex items-center justify-between border-b kanso-border">
        {!settings.navCollapsed && (
          <span className="font-display text-base font-semibold tracking-tight kanso-text whitespace-nowrap">
            Kanso
          </span>
        )}
        <IconButton
          label={settings.navCollapsed ? 'Expand navigation' : 'Collapse navigation'}
          onClick={onToggleSidebarCollapse}
        >
          {settings.navCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </IconButton>
      </div>

      {!settings.navCollapsed && (
        <div className="px-4 py-3 border-b kanso-border flex items-center gap-3">
          <img
            src="/src/assets/images/avatar_workspace_user_1796310061326.jpg"
            alt={activeWorkspace.name}
            referrerPolicy="no-referrer"
            className="w-8 h-8 object-cover shrink-0 border kanso-border"
            style={{ borderRadius: 'var(--kanso-radius)' }}
          />
          <div className="min-w-0">
            <div className="text-xs font-semibold kanso-text truncate">{activeWorkspace.name}</div>
            <div className="text-[11px] kanso-muted truncate">{settings.activeMode} mode</div>
          </div>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto p-2.5 space-y-0.5">
        {visibleItems.map((item) => {
          const active = item.id === activeModule;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectModule(item.id)}
              aria-current={active ? 'page' : undefined}
              title={settings.navCollapsed ? item.label : undefined}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 text-sm transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'kanso-accent-btn font-medium'
                  : 'kanso-muted hover:kanso-text hover:bg-black/5 dark:hover:bg-white/5'
              }`}
              style={{ borderRadius: 'var(--kanso-radius)' }}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className="shrink-0">{item.icon}</span>
                {!settings.navCollapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!settings.navCollapsed && item.id === 'inbox' && unreadInboxCount > 0 && (
                <span className="font-mono text-[11px] opacity-80 tabular-nums">
                  {unreadInboxCount}
                </span>
              )}
              {!settings.navCollapsed && item.id === 'assistant' && pendingDiffCount > 0 && (
                <span className="font-mono text-[11px] opacity-80 tabular-nums">
                  {pendingDiffCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </aside>
  );

  return (
    <div
      dir={settings.direction}
      className="min-h-screen w-full flex flex-col"
      style={{
        fontFamily: 'var(--kanso-font-body)',
      }}
    >
      {/* Top Navigation Bar (when navPosition === 'top' or as clean workspace header) */}
      <header className="h-14 shrink-0 kanso-surface border-b kanso-border px-4 md:px-6 flex items-center justify-between gap-6 sticky top-0 z-30">
        {/* Zone 1: Brand or Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            aria-label="Open navigation menu"
            onClick={() => setMobileMenuOpen(true)}
            className="md:hidden inline-flex items-center justify-center p-2 -ms-2 kanso-text cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>

          {isTopNav ? (
            <button
              type="button"
              onClick={() => onSelectModule('today')}
              className="font-display text-base font-bold tracking-tight kanso-text whitespace-nowrap shrink-0 cursor-pointer"
            >
              Kanso
            </button>
          ) : (
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="md:hidden font-display font-bold kanso-text whitespace-nowrap">
                Kanso
              </span>
              <span className="hidden md:inline kanso-muted whitespace-nowrap">
                {activeWorkspace.name}
              </span>
              <span className="kanso-muted" aria-hidden="true">
                /
              </span>
              <span className="font-medium kanso-text truncate">
                {activeNav?.label ?? 'Workspace'}
              </span>
            </div>
          )}
        </div>

        {/* Zone 2: Horizontal Links (strictly when navPosition === 'top') */}
        {isTopNav && (
          <nav
            aria-label="Top Navigation"
            className="hidden md:flex items-center gap-5 overflow-x-auto"
          >
            {visibleItems.slice(0, 7).map((item) => {
              const active = item.id === activeModule;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectModule(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`text-sm whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                    active
                      ? 'kanso-text font-semibold border-b-2 border-current'
                      : 'kanso-muted hover:kanso-text'
                  }`}
                >
                  {item.shortLabel}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => onSelectModule('settings')}
              aria-current={activeModule === 'settings' ? 'page' : undefined}
              className={`text-sm whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                activeModule === 'settings'
                  ? 'kanso-text font-semibold border-b-2 border-current'
                  : 'kanso-muted hover:kanso-text'
              }`}
            >
              Settings
            </button>
          </nav>
        )}

        {/* Zone 3: Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {pendingDiffCount > 0 && (
            <Button variant="outline" size="sm" onClick={onOpenDiffPanel}>
              Review Diffs ({pendingDiffCount})
            </Button>
          )}
          <div className="hidden sm:flex items-center gap-1">
            <IconButton label="Undo last action" disabled={!canUndo} onClick={onUndo}>
              <Undo2 className="w-4 h-4" />
            </IconButton>
            <IconButton label="Redo last action" disabled={!canRedo} onClick={onRedo}>
              <Redo2 className="w-4 h-4" />
            </IconButton>
          </div>
          <Button
            variant="primary"
            size="sm"
            icon={<Command className="w-3.5 h-3.5" />}
            onClick={onOpenCommandPalette}
          >
            Command
          </Button>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex bg-black/45"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="w-72 max-w-[85vw] kanso-surface-solid h-full border-e kanso-border flex flex-col">
            <div className="h-14 px-4 flex items-center justify-between border-b kanso-border">
              <span className="font-display font-bold kanso-text">Kanso</span>
              <IconButton label="Close menu" onClick={() => setMobileMenuOpen(false)}>
                <X className="w-4 h-4" />
              </IconButton>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {visibleItems.map((item) => {
                const active = item.id === activeModule;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectModule(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm cursor-pointer ${
                      active ? 'kanso-accent-btn font-medium' : 'kanso-muted hover:kanso-text'
                    }`}
                    style={{ borderRadius: 'var(--kanso-radius)' }}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content Area + Optional Sidebars & Contextual Inspector */}
      <div className="flex-1 flex min-h-0">
        {!isTopNav && renderSidebar()}
        <main className={`flex-1 min-w-0 overflow-y-auto ${isRightSidebar ? 'order-1' : ''}`}>
          <div className={densityPadding}>{children}</div>
        </main>
        {rightPanel && <div className="order-3 hidden lg:flex">{rightPanel}</div>}
      </div>
    </div>
  );
};
