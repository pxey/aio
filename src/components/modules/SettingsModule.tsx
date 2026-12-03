import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Download,
  RotateCcw,
  Save,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  THEME_PRESETS,
  exportThemeJson,
  parseAndValidateThemeJson,
  validateThemeTokens,
} from '../../core/themes';
import type {
  AppSettings,
  BackgroundType,
  DensityMode,
  ModuleId,
  NavPosition,
  SavedSettingsProfile,
  TextDirection,
} from '../../types/kanso';
import { NAV_ITEMS } from '../NavigationShell';
import { Button, ButtonGroup, Card, DisclosureSection, Modal } from '../ui/Elements';

interface SettingsModuleProps {
  settings: AppSettings;
  savedProfiles: SavedSettingsProfile[];
  onUpdateSettings: (next: AppSettings, summary: string) => void;
  onApplyTheme: (themeId: string) => void;
  onRestoreDefaults: () => void;
  onSaveProfile: (name: string) => void;
  onLoadProfile: (id: string) => void;
  onDeleteProfile: (id: string) => void;
  onPreviewSettings: (preview: AppSettings | null) => void;
}

export const SettingsModule: React.FC<SettingsModuleProps> = ({
  settings,
  savedProfiles,
  onUpdateSettings,
  onApplyTheme,
  onRestoreDefaults,
  onSaveProfile,
  onLoadProfile,
  onDeleteProfile,
  onPreviewSettings,
}) => {
  const [filterQuery, setFilterQuery] = useState('');
  const [profileName, setProfileName] = useState('');
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [demoBtnState, setDemoBtnState] = useState<'default' | 'loading' | 'success' | 'error'>('default');

  const contrastReport = useMemo(
    () => validateThemeTokens(settings.customTokens),
    [settings.customTokens]
  );

  const q = filterQuery.trim().toLowerCase();
  const matches = (keywords: string[]) =>
    !q || keywords.some((k) => k.toLowerCase().includes(q));

  const updatePartial = (patch: Partial<AppSettings>, summary: string) => {
    onUpdateSettings({ ...settings, ...patch }, summary);
  };

  const toggleModuleVisibility = (id: ModuleId) => {
    const exists = settings.hiddenModules.includes(id);
    const nextHidden = exists
      ? settings.hiddenModules.filter((m) => m !== id)
      : [...settings.hiddenModules, id];
    updatePartial({ hiddenModules: nextHidden }, `Toggle navigation visibility for ${id}`);
  };

  const handleExportTheme = () => {
    const preset = {
      id: settings.activeThemeId,
      name: `${settings.activeThemeId}-custom`,
      description: 'Exported Kanso theme configuration.',
      isDark:
        THEME_PRESETS.find((t) => t.id === settings.activeThemeId)?.isDark ?? false,
      tokens: settings.customTokens,
      background: settings.background,
    };
    const json = exportThemeJson(preset);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${preset.id}.kanso-theme.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportTheme = () => {
    const parsed = parseAndValidateThemeJson(importText);
    if (!parsed.ok || !parsed.theme) {
      setImportError(parsed.error ?? 'Invalid theme JSON.');
      return;
    }
    const report = validateThemeTokens(parsed.theme.tokens);
    if (!report.valid) {
      setImportError(report.warnings[0]);
      return;
    }
    onUpdateSettings(
      {
        ...settings,
        activeThemeId: parsed.theme.id,
        customTokens: parsed.theme.tokens,
        background: { ...settings.background, ...parsed.theme.background },
      },
      `Import theme "${parsed.theme.name}"`
    );
    setImportError(null);
    setImportText('');
    setImportModalOpen(false);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold kanso-text">
            Settings &amp; Customization
          </h1>
          <p className="text-xs kanso-muted mt-1">
            Progressive customization · Central Design Tokens · Live Theme Preview · Contrast Guardrails
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 kanso-muted absolute start-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              aria-label="Search settings"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Search settings..."
              className="ps-8 pe-3 py-1.5 text-xs kanso-surface-solid border kanso-border kanso-text focus:outline-none"
              style={{ borderRadius: 'var(--kanso-radius)' }}
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            icon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={onRestoreDefaults}
          >
            Restore Defaults
          </Button>
        </div>
      </div>

      {/* Guardrail Warning Banner if Contrast is Low */}
      {!contrastReport.valid && (
        <Card padding="compact" className="border-amber-400 dark:border-amber-700">
          <div className="flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="font-semibold">Accessibility &amp; Contrast Guardrail Warning</div>
              <ul className="mt-1 space-y-0.5">
                {contrastReport.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          </div>
        </Card>
      )}

      {/* LEVEL 1: Layout, Density, Direction & Theme */}
      {matches(['layout', 'navigation', 'sidebar', 'topbar', 'density', 'rtl', 'ltr', 'theme', 'dark', 'light']) && (
        <Card className="space-y-6">
          <div>
            <div className="text-xs kanso-muted">Level 1 · Core Ergonomics</div>
            <h2 className="text-base font-semibold kanso-text mt-0.5">
              Navigation Layout, Density &amp; Themes
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <div className="text-xs font-medium kanso-muted">Navigation Position</div>
              <ButtonGroup
                ariaLabel="Navigation layout position"
                options={[
                  { id: 'sidebar-left', label: 'Left Sidebar' },
                  { id: 'sidebar-right', label: 'Right Sidebar' },
                  { id: 'top', label: 'Top Nav Bar' },
                ]}
                value={settings.navPosition}
                onChange={(v) =>
                  updatePartial({ navPosition: v as NavPosition }, `Change navigation to ${v}`)
                }
              />
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium kanso-muted">Interface Density</div>
              <ButtonGroup
                ariaLabel="Interface density"
                options={[
                  { id: 'compact', label: 'Compact' },
                  { id: 'comfortable', label: 'Comfortable' },
                  { id: 'focus', label: 'Focus' },
                ]}
                value={settings.density}
                onChange={(v) =>
                  updatePartial({ density: v as DensityMode }, `Change density to ${v}`)
                }
              />
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium kanso-muted">Reading Direction (RTL / LTR)</div>
              <ButtonGroup
                ariaLabel="Text direction"
                options={[
                  { id: 'ltr', label: 'Left-to-Right (LTR)' },
                  { id: 'rtl', label: 'Right-to-Left (RTL)' },
                ]}
                value={settings.direction}
                onChange={(v) =>
                  updatePartial({ direction: v as TextDirection }, `Set direction to ${v.toUpperCase()}`)
                }
              />
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium kanso-muted">Default Progressive Disclosure</div>
              <ButtonGroup
                ariaLabel="Progressive disclosure level"
                options={[
                  { id: '1', label: 'L1 · Essential' },
                  { id: '2', label: 'L2 · Context' },
                  { id: '3', label: 'L3 · Advanced' },
                ]}
                value={String(settings.progressiveLevel)}
                onChange={(v) =>
                  updatePartial(
                    { progressiveLevel: Number(v) as 1 | 2 | 3 },
                    `Set disclosure level ${v}`
                  )
                }
              />
            </div>
          </div>

          <div className="pt-2 border-t kanso-border space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold kanso-text">Themes &amp; Live Preview</h3>
                <p className="text-xs kanso-muted">
                  Hover or focus &ldquo;Preview&rdquo; before applying · Export or import JSON themes
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" icon={<Download className="w-3.5 h-3.5" />} onClick={handleExportTheme}>
                  Export Theme
                </Button>
                <Button variant="outline" size="sm" icon={<Upload className="w-3.5 h-3.5" />} onClick={() => setImportModalOpen(true)}>
                  Import Theme
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {THEME_PRESETS.map((preset) => {
                const active = settings.activeThemeId === preset.id;
                const previewState: AppSettings = {
                  ...settings,
                  activeThemeId: preset.id,
                  customTokens: { ...preset.tokens },
                  background: { ...settings.background, ...preset.background },
                };
                return (
                  <div
                    key={preset.id}
                    onMouseEnter={() => onPreviewSettings(previewState)}
                    onMouseLeave={() => onPreviewSettings(null)}
                    className={`p-3.5 border transition-colors flex flex-col justify-between gap-3 ${
                      active ? 'border-current kanso-surface-alt' : 'kanso-border'
                    }`}
                    style={{ borderRadius: 'var(--kanso-radius)' }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold kanso-text">{preset.name}</span>
                        <div className="flex items-center gap-1" aria-hidden="true">
                          <span
                            className="w-3 h-3 border border-black/15"
                            style={{ backgroundColor: preset.tokens.bg, borderRadius: '2px' }}
                          />
                          <span
                            className="w-3 h-3 border border-black/15"
                            style={{ backgroundColor: preset.tokens.accent, borderRadius: '2px' }}
                          />
                        </div>
                      </div>
                      <p className="text-xs kanso-muted mt-1">{preset.description}</p>
                    </div>
                    <Button
                      size="sm"
                      variant={active ? 'secondary' : 'outline'}
                      aria-label={active ? `${preset.name} active theme` : `Apply theme ${preset.name}`}
                      onClick={() => {
                        onPreviewSettings(null);
                        onApplyTheme(preset.id);
                      }}
                    >
                      {active ? 'Active Theme' : 'Apply Theme'}
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      )}

      {/* LEVEL 2: Background Customization, Nav Visibility, Behavioral UX & Agent Permissions */}
      {matches(['background', 'image', 'canvas', 'svg', 'gradient', 'pattern', 'blur', 'opacity', 'behavior', 'adaptive', 'agent', 'permission', 'modules']) && (
        <DisclosureSection
          levelLabel="Level 2 · Environment & Controls"
          title="Background Engine, Module Visibility, Behavioral UX & Agent Permissions"
          summary={`${settings.background.type} backdrop · adaptive UX ${settings.adaptiveUxEnabled ? 'on' : 'off'}`}
          defaultOpen={Boolean(q) || settings.progressiveLevel >= 2}
        >
          <div className="space-y-6 pt-3">
            {/* Background Type */}
            <div className="space-y-3">
              <div className="text-xs font-semibold kanso-text">Workspace Background</div>
              <ButtonGroup
                ariaLabel="Background type"
                options={[
                  { id: 'solid', label: 'Solid' },
                  { id: 'gradient', label: 'Gradient' },
                  { id: 'image', label: 'Image' },
                  { id: 'pattern', label: 'Pattern' },
                  { id: 'canvas', label: 'Canvas' },
                  { id: 'svg', label: 'SVG' },
                  { id: 'video', label: 'Video' },
                ]}
                value={settings.background.type}
                onChange={(v) =>
                  updatePartial(
                    { background: { ...settings.background, type: v as BackgroundType } },
                    `Set background type to ${v}`
                  )
                }
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                {settings.background.type === 'image' && (
                  <div>
                    <label htmlFor="bg-img-select" className="block text-xs kanso-muted mb-1">
                      Image Preset
                    </label>
                    <select
                      id="bg-img-select"
                      value={settings.background.imageUrl}
                      onChange={(e) =>
                        updatePartial(
                          { background: { ...settings.background, imageUrl: e.target.value } },
                          'Change background image'
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs kanso-surface-solid border kanso-border kanso-text"
                      style={{ borderRadius: 'var(--kanso-radius)' }}
                    >
                      <option value="/src/assets/images/bg_architectural_stone_1796310061707.jpg">
                        Architectural Travertine
                      </option>
                      <option value="/src/assets/images/bg_nordic_horizon_1796310060362.jpg">
                        Nordic Mist Horizon
                      </option>
                    </select>
                  </div>
                )}

                {settings.background.type === 'pattern' && (
                  <div>
                    <label htmlFor="bg-pat-select" className="block text-xs kanso-muted mb-1">
                      Pattern Style
                    </label>
                    <select
                      id="bg-pat-select"
                      value={settings.background.pattern}
                      onChange={(e) =>
                        updatePartial(
                          {
                            background: {
                              ...settings.background,
                              pattern: e.target.value as 'dots' | 'grid' | 'diagonal',
                            },
                          },
                          'Change background pattern'
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs kanso-surface-solid border kanso-border kanso-text"
                      style={{ borderRadius: 'var(--kanso-radius)' }}
                    >
                      <option value="dots">Subtle Dots</option>
                      <option value="grid">Architectural Grid</option>
                      <option value="diagonal">Diagonal Hairline</option>
                    </select>
                  </div>
                )}

                {settings.background.type === 'canvas' && (
                  <div>
                    <label htmlFor="bg-canvas-select" className="block text-xs kanso-muted mb-1">
                      Canvas Scene
                    </label>
                    <select
                      id="bg-canvas-select"
                      value={settings.background.canvasPreset}
                      onChange={(e) =>
                        updatePartial(
                          {
                            background: {
                              ...settings.background,
                              canvasPreset: e.target.value as 'calm-waves' | 'constellation' | 'minimal-grid',
                            },
                          },
                          'Change canvas preset'
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs kanso-surface-solid border kanso-border kanso-text"
                      style={{ borderRadius: 'var(--kanso-radius)' }}
                    >
                      <option value="calm-waves">Calm Waves</option>
                      <option value="constellation">Drift Dots</option>
                      <option value="minimal-grid">Precision Grid</option>
                    </select>
                  </div>
                )}

                {settings.background.type === 'svg' && (
                  <div>
                    <label htmlFor="bg-svg-select" className="block text-xs kanso-muted mb-1">
                      SVG Vector Backdrop
                    </label>
                    <select
                      id="bg-svg-select"
                      value={settings.background.svgPreset}
                      onChange={(e) =>
                        updatePartial(
                          {
                            background: {
                              ...settings.background,
                              svgPreset: e.target.value as 'topographic' | 'arch-lines' | 'horizon',
                            },
                          },
                          'Change SVG backdrop'
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs kanso-surface-solid border kanso-border kanso-text"
                      style={{ borderRadius: 'var(--kanso-radius)' }}
                    >
                      <option value="topographic">Topographic Lines</option>
                      <option value="arch-lines">Architectural Arcs</option>
                      <option value="horizon">Horizon Rules</option>
                    </select>
                  </div>
                )}

                {settings.background.type === 'video' && (
                  <div>
                    <label htmlFor="bg-video-url" className="block text-xs kanso-muted mb-1">
                      Ambient Video URL (.mp4/.webm)
                    </label>
                    <input
                      id="bg-video-url"
                      type="url"
                      value={settings.background.videoUrl}
                      onChange={(e) =>
                        updatePartial(
                          { background: { ...settings.background, videoUrl: e.target.value } },
                          'Update video background URL'
                        )
                      }
                      placeholder="https://..."
                      className="w-full px-2.5 py-1.5 text-xs kanso-surface-solid border kanso-border kanso-text"
                      style={{ borderRadius: 'var(--kanso-radius)' }}
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="bg-opacity" className="block text-xs kanso-muted mb-1 tabular-nums">
                    Surface Opacity ({Math.round(settings.background.opacity * 100)}%)
                  </label>
                  <input
                    id="bg-opacity"
                    type="range"
                    min={0.5}
                    max={1}
                    step={0.02}
                    value={settings.background.opacity}
                    onChange={(e) =>
                      updatePartial(
                        {
                          background: {
                            ...settings.background,
                            opacity: Number(e.target.value),
                          },
                        },
                        'Adjust surface opacity'
                      )
                    }
                    className="w-full"
                  />
                </div>

                <div>
                  <label htmlFor="bg-blur" className="block text-xs kanso-muted mb-1 tabular-nums">
                    Backdrop Blur ({settings.background.blur}px)
                  </label>
                  <input
                    id="bg-blur"
                    type="range"
                    min={0}
                    max={24}
                    step={1}
                    value={settings.background.blur}
                    onChange={(e) =>
                      updatePartial(
                        {
                          background: {
                            ...settings.background,
                            blur: Number(e.target.value),
                          },
                        },
                        'Adjust backdrop blur'
                      )
                    }
                    className="w-full"
                  />
                </div>
              </div>
            </div>

            {/* Navigation Visibility */}
            <div className="pt-4 border-t kanso-border space-y-2">
              <div className="text-xs font-semibold kanso-text">Visible Navigation Modules</div>
              <div className="flex flex-wrap gap-2">
                {NAV_ITEMS.filter((i) => i.id !== 'settings').map((item) => {
                  const visible = !settings.hiddenModules.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleModuleVisibility(item.id)}
                      className={`px-3 py-1.5 text-xs border transition-colors cursor-pointer ${
                        visible
                          ? 'kanso-accent-btn border-transparent'
                          : 'kanso-border kanso-muted'
                      }`}
                      style={{ borderRadius: 'var(--kanso-radius)' }}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Adaptive UX & Agent Permissions */}
            <div className="pt-4 border-t kanso-border grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <div className="text-xs font-semibold kanso-text">Intelligent Behavioral UX</div>
                <label className="flex items-start gap-2.5 text-xs kanso-text cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.adaptiveUxEnabled}
                    onChange={(e) =>
                      updatePartial(
                        { adaptiveUxEnabled: e.target.checked },
                        `${e.target.checked ? 'Enable' : 'Disable'} adaptive behavioral UX`
                      )
                    }
                    className="mt-0.5"
                  />
                  <span>
                    Detect repeated patterns and suggest contextual modes (explainable, never automatic)
                  </span>
                </label>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold kanso-text">Assistant Permission Boundaries</div>
                <div className="space-y-1.5 text-xs kanso-text">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.agentPermissions.canProposeNoteEdits}
                      onChange={(e) =>
                        updatePartial(
                          {
                            agentPermissions: {
                              ...settings.agentPermissions,
                              canProposeNoteEdits: e.target.checked,
                            },
                          },
                          'Update note edit permission'
                        )
                      }
                    />
                    Allow proposing Note edits (via Diff)
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.agentPermissions.canProposeTaskChanges}
                      onChange={(e) =>
                        updatePartial(
                          {
                            agentPermissions: {
                              ...settings.agentPermissions,
                              canProposeTaskChanges: e.target.checked,
                            },
                          },
                          'Update task edit permission'
                        )
                      }
                    />
                    Allow proposing Task additions
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.agentPermissions.respectLockedZones}
                      onChange={(e) =>
                        updatePartial(
                          {
                            agentPermissions: {
                              ...settings.agentPermissions,
                              respectLockedZones: e.target.checked,
                            },
                          },
                          'Toggle Locked Zone enforcement'
                        )
                      }
                    />
                    Strictly block edits to Locked Zones
                  </label>
                </div>
              </div>
            </div>
          </div>
        </DisclosureSection>
      )}

      {/* LEVEL 3: Central Design Tokens, Saved Profiles & Component Showcase */}
      {matches(['tokens', 'color', 'font', 'radius', 'motion', 'profile', 'elements', 'buttons']) && (
        <DisclosureSection
          levelLabel="Level 3 · Design System & Profiles"
          title="Central Design Tokens, Saved Profiles & Built-in Elements"
          summary={`Contrast ${contrastReport.textOnSurfaceRatio ?? '?'}:1 · ${savedProfiles.length} saved profile(s)`}
          defaultOpen={Boolean(q) || settings.progressiveLevel === 3}
        >
          <div className="space-y-6 pt-3">
            {/* Token Editors */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {(
                [
                  { key: 'bg', label: 'Canvas Bg' },
                  { key: 'surface', label: 'Surface' },
                  { key: 'text', label: 'Primary Text' },
                  { key: 'accent', label: 'Accent' },
                ] as const
              ).map((tok) => (
                <div key={tok.key}>
                  <label htmlFor={`tok-${tok.key}`} className="block text-xs kanso-muted mb-1">
                    {tok.label}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id={`tok-${tok.key}`}
                      type="color"
                      value={settings.customTokens[tok.key]}
                      onChange={(e) =>
                        updatePartial(
                          {
                            customTokens: {
                              ...settings.customTokens,
                              [tok.key]: e.target.value,
                            },
                          },
                          `Customize token ${tok.key}`
                        )
                      }
                      className="w-8 h-8 border kanso-border cursor-pointer"
                    />
                    <span className="font-mono text-xs kanso-text">
                      {settings.customTokens[tok.key]}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="tok-radius" className="block text-xs kanso-muted mb-1 tabular-nums">
                  Corner Radius ({settings.customTokens.radius}px)
                </label>
                <input
                  id="tok-radius"
                  type="range"
                  min={0}
                  max={16}
                  step={2}
                  value={settings.customTokens.radius}
                  onChange={(e) =>
                    updatePartial(
                      {
                        customTokens: {
                          ...settings.customTokens,
                          radius: Number(e.target.value),
                        },
                      },
                      'Adjust border radius'
                    )
                  }
                  className="w-full"
                />
              </div>

              <div>
                <label htmlFor="tok-font" className="block text-xs kanso-muted mb-1">
                  Display Typography
                </label>
                <select
                  id="tok-font"
                  value={settings.customTokens.fontDisplay}
                  onChange={(e) =>
                    updatePartial(
                      {
                        customTokens: {
                          ...settings.customTokens,
                          fontDisplay: e.target.value,
                        },
                      },
                      'Change display font'
                    )
                  }
                  className="w-full px-2.5 py-1.5 text-xs kanso-surface-solid border kanso-border kanso-text"
                  style={{ borderRadius: 'var(--kanso-radius)' }}
                >
                  <option value='"Plus Jakarta Sans", -apple-system, sans-serif'>
                    Plus Jakarta Sans
                  </option>
                  <option value='"Manrope", -apple-system, sans-serif'>Manrope</option>
                  <option value='"Source Serif 4", Georgia, serif'>Source Serif 4</option>
                </select>
              </div>

              <div className="flex items-end">
                <label className="flex items-center gap-2 text-xs kanso-text cursor-pointer pb-1.5">
                  <input
                    type="checkbox"
                    checked={settings.customTokens.motionEnabled}
                    onChange={(e) =>
                      updatePartial(
                        {
                          customTokens: {
                            ...settings.customTokens,
                            motionEnabled: e.target.checked,
                          },
                        },
                        'Toggle interface motion'
                      )
                    }
                  />
                  Enable Subtle Transitions
                </label>
              </div>
            </div>

            {/* Saved Settings Profiles */}
            <div className="pt-4 border-t kanso-border space-y-3">
              <div className="text-xs font-semibold kanso-text">Personal Settings Profiles</div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  aria-label="New settings profile name"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  placeholder="Profile name (e.g. Morning Studio)"
                  className="px-3 py-1.5 text-xs kanso-surface-solid border kanso-border kanso-text focus:outline-none"
                  style={{ borderRadius: 'var(--kanso-radius)' }}
                />
                <Button
                  size="sm"
                  variant="outline"
                  icon={<Save className="w-3.5 h-3.5" />}
                  onClick={() => {
                    if (!profileName.trim()) return;
                    onSaveProfile(profileName.trim());
                    setProfileName('');
                  }}
                >
                  Save Current Profile
                </Button>
              </div>

              <div className="flex flex-wrap gap-2">
                {savedProfiles.map((prof) => (
                  <div
                    key={prof.id}
                    className="inline-flex items-center gap-2 px-3 py-1.5 border kanso-border text-xs"
                    style={{ borderRadius: 'var(--kanso-radius)' }}
                  >
                    <button
                      type="button"
                      onClick={() => onLoadProfile(prof.id)}
                      className="font-medium kanso-text hover:underline cursor-pointer"
                    >
                      {prof.name}
                    </button>
                    {prof.id !== 'prof-default' && (
                      <button
                        type="button"
                        aria-label={`Delete profile ${prof.name}`}
                        onClick={() => onDeleteProfile(prof.id)}
                        className="kanso-muted hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Elements & Button States Showcase */}
            <div className="pt-4 border-t kanso-border space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-semibold kanso-text">
                  Built-in Elements &amp; State Matrix
                </div>
                <ButtonGroup
                  ariaLabel="Preview button state"
                  options={[
                    { id: 'default', label: 'Default' },
                    { id: 'loading', label: 'Loading' },
                    { id: 'success', label: 'Success' },
                    { id: 'error', label: 'Error' },
                  ]}
                  value={demoBtnState}
                  onChange={(v) => setDemoBtnState(v as typeof demoBtnState)}
                />
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <Button variant="primary" state={demoBtnState}>
                  Primary Action
                </Button>
                <Button variant="secondary" state={demoBtnState}>
                  Secondary
                </Button>
                <Button variant="outline" state={demoBtnState}>
                  Outline
                </Button>
                <Button variant="ghost" state={demoBtnState}>
                  Ghost
                </Button>
                <Button variant="secondary" disabled>
                  Disabled
                </Button>
              </div>
            </div>
          </div>
        </DisclosureSection>
      )}

      {/* Theme JSON Import Modal */}
      <Modal
        open={importModalOpen}
        onClose={() => {
          setImportModalOpen(false);
          setImportError(null);
        }}
        title="Import Theme JSON"
        subtitle="Themes are validated for schema integrity and WCAG AA contrast before applying."
      >
        <div className="space-y-4">
          <textarea
            aria-label="Paste theme JSON"
            rows={10}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder='{"name": "Custom Theme", "isDark": false, "tokens": { ... }}'
            className="w-full font-mono text-xs p-3 border kanso-border kanso-surface-alt kanso-text focus:outline-none"
            style={{ borderRadius: 'var(--kanso-radius)' }}
          />
          {importError && <p className="text-xs text-red-600 dark:text-red-400">{importError}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setImportModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" icon={<Check className="w-4 h-4" />} onClick={handleImportTheme}>
              Validate &amp; Apply Theme
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
