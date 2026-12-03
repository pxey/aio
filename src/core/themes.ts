import type { BackgroundConfig, DesignTokens, ThemePreset } from '../types/kanso';

export const DEFAULT_BACKGROUND: BackgroundConfig = {
  type: 'solid',
  color: '#fafafa',
  gradient: 'linear-gradient(135deg, #fafafa 0%, #f1f5f9 100%)',
  imageUrl: '/src/assets/images/bg_architectural_stone_1796310061707.jpg',
  pattern: 'dots',
  videoUrl: '',
  canvasPreset: 'calm-waves',
  svgPreset: 'topographic',
  opacity: 0.96,
  blur: 10,
  contrastOverlay: 0.08,
};

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'minimalist-paper',
    name: 'Minimalist Paper',
    description: 'Clean architectural off-white default with crisp hairline borders.',
    isDark: false,
    tokens: {
      bg: '#fafafa',
      surface: '#ffffff',
      surfaceAlt: '#f4f4f5',
      text: '#111315',
      textMuted: '#525866',
      border: '#e4e7ec',
      accent: '#18181b',
      accentText: '#ffffff',
      success: '#16a34a',
      warning: '#d97706',
      error: '#dc2626',
      fontDisplay: '"Plus Jakarta Sans", -apple-system, sans-serif',
      fontBody: '"Public Sans", -apple-system, sans-serif',
      fontMono: '"JetBrains Mono", monospace',
      radius: 8,
      spacingScale: 1,
      shadowLevel: 'subtle',
      motionEnabled: true,
    },
    background: {
      type: 'solid',
      color: '#fafafa',
      opacity: 0.98,
    },
  },
  {
    id: 'slate-ink',
    name: 'Slate Ink',
    description: 'Low-glare deep slate canvas calibrated for extended evening focus.',
    isDark: true,
    tokens: {
      bg: '#0f141b',
      surface: '#161c24',
      surfaceAlt: '#1e2631',
      text: '#f1f5f9',
      textMuted: '#94a3b8',
      border: '#26303d',
      accent: '#e2e8f0',
      accentText: '#0f141b',
      success: '#22c55e',
      warning: '#f59e0b',
      error: '#ef4444',
      fontDisplay: '"Plus Jakarta Sans", -apple-system, sans-serif',
      fontBody: '"Public Sans", -apple-system, sans-serif',
      fontMono: '"JetBrains Mono", monospace',
      radius: 8,
      spacingScale: 1,
      shadowLevel: 'subtle',
      motionEnabled: true,
    },
    background: {
      type: 'solid',
      color: '#0f141b',
      opacity: 0.96,
    },
  },
  {
    id: 'nordic-mist',
    name: 'Nordic Mist',
    description: 'Soft misty horizon photography layered beneath translucent frosted panels.',
    isDark: false,
    tokens: {
      bg: '#eef2f5',
      surface: '#ffffff',
      surfaceAlt: '#e6ecf1',
      text: '#0f172a',
      textMuted: '#475569',
      border: '#d5dde5',
      accent: '#0f172a',
      accentText: '#ffffff',
      success: '#15803d',
      warning: '#b45309',
      error: '#b91c1c',
      fontDisplay: '"Manrope", -apple-system, sans-serif',
      fontBody: '"Public Sans", -apple-system, sans-serif',
      fontMono: '"IBM Plex Mono", monospace',
      radius: 10,
      spacingScale: 1,
      shadowLevel: 'subtle',
      motionEnabled: true,
    },
    background: {
      type: 'image',
      imageUrl: '/src/assets/images/bg_nordic_horizon_1796310060362.jpg',
      opacity: 0.88,
      blur: 14,
      contrastOverlay: 0.16,
    },
  },
  {
    id: 'travertine-studio',
    name: 'Travertine Studio',
    description: 'Daylight architectural stone backdrop with warm graphite typography.',
    isDark: false,
    tokens: {
      bg: '#f5f4f0',
      surface: '#ffffff',
      surfaceAlt: '#eceae4',
      text: '#1c1b18',
      textMuted: '#57534e',
      border: '#dedbd2',
      accent: '#1f4e3d',
      accentText: '#ffffff',
      success: '#15803d',
      warning: '#b45309',
      error: '#dc2626',
      fontDisplay: '"Plus Jakarta Sans", -apple-system, sans-serif',
      fontBody: '"Public Sans", -apple-system, sans-serif',
      fontMono: '"JetBrains Mono", monospace',
      radius: 6,
      spacingScale: 1,
      shadowLevel: 'subtle',
      motionEnabled: true,
    },
    background: {
      type: 'image',
      imageUrl: '/src/assets/images/bg_architectural_stone_1796310061707.jpg',
      opacity: 0.92,
      blur: 12,
      contrastOverlay: 0.12,
    },
  },
  {
    id: 'high-contrast',
    name: 'High Contrast Editorial',
    description: 'Maximum legibility monochrome palette exceeding WCAG AAA targets.',
    isDark: false,
    tokens: {
      bg: '#ffffff',
      surface: '#ffffff',
      surfaceAlt: '#f1f5f9',
      text: '#000000',
      textMuted: '#334155',
      border: '#0f172a',
      accent: '#0b57d0',
      accentText: '#ffffff',
      success: '#14532d',
      warning: '#92400e',
      error: '#991b1b',
      fontDisplay: '"Manrope", -apple-system, sans-serif',
      fontBody: '"Public Sans", -apple-system, sans-serif',
      fontMono: '"JetBrains Mono", monospace',
      radius: 4,
      spacingScale: 1,
      shadowLevel: 'none',
      motionEnabled: false,
    },
    background: {
      type: 'solid',
      color: '#ffffff',
      opacity: 1,
    },
  },
];

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const cleaned = hex.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return null;
  }
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned;
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function relativeLuminance(hex: string): number | null {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}

export function getContrastRatio(hexA: string, hexB: string): number | null {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  if (lumA === null || lumB === null) return null;
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export interface TokenContrastReport {
  valid: boolean;
  textOnSurfaceRatio: number | null;
  mutedOnSurfaceRatio: number | null;
  accentContrastRatio: number | null;
  warnings: string[];
}

export function validateThemeTokens(tokens: DesignTokens): TokenContrastReport {
  const warnings: string[] = [];
  const textOnSurface = getContrastRatio(tokens.text, tokens.surface);
  const mutedOnSurface = getContrastRatio(tokens.textMuted, tokens.surface);
  const accentContrast = getContrastRatio(tokens.accentText, tokens.accent);

  if (textOnSurface !== null && textOnSurface < 4.5) {
    warnings.push(
      `Primary text contrast on surface is ${textOnSurface}:1 (WCAG AA requires at least 4.5:1).`
    );
  }
  if (mutedOnSurface !== null && mutedOnSurface < 3.0) {
    warnings.push(
      `Muted text contrast on surface is ${mutedOnSurface}:1 (recommended at least 3.0:1).`
    );
  }
  if (accentContrast !== null && accentContrast < 4.5) {
    warnings.push(
      `Button label contrast on accent color is ${accentContrast}:1 (requires at least 4.5:1).`
    );
  }
  if (tokens.radius > 24) {
    warnings.push('Border radius above 24px may introduce pill distortion on structured cards.');
  }

  return {
    valid: warnings.length === 0,
    textOnSurfaceRatio: textOnSurface,
    mutedOnSurfaceRatio: mutedOnSurface,
    accentContrastRatio: accentContrast,
    warnings,
  };
}

export function exportThemeJson(preset: ThemePreset): string {
  return JSON.stringify(
    {
      schema: 'kanso-theme-v1',
      exportedAt: new Date().toISOString(),
      theme: preset,
    },
    null,
    2
  );
}

export function parseAndValidateThemeJson(raw: string): {
  ok: boolean;
  theme?: ThemePreset;
  error?: string;
} {
  try {
    const parsed = JSON.parse(raw);
    const candidate = parsed?.theme ?? parsed;
    if (!candidate || typeof candidate !== 'object') {
      return { ok: false, error: 'Invalid JSON object structure.' };
    }
    if (typeof candidate.name !== 'string' || !candidate.name.trim()) {
      return { ok: false, error: 'Theme must include a non-empty name.' };
    }
    const t = candidate.tokens;
    if (!t || typeof t !== 'object') {
      return { ok: false, error: 'Theme must include a valid tokens object.' };
    }
    const requiredColors = ['bg', 'surface', 'surfaceAlt', 'text', 'textMuted', 'border', 'accent', 'accentText'];
    for (const key of requiredColors) {
      if (typeof t[key] !== 'string' || !hexToRgb(t[key])) {
        return { ok: false, error: `Invalid or missing hex color token: "${key}".` };
      }
    }
    const theme: ThemePreset = {
      id: typeof candidate.id === 'string' && candidate.id.trim() ? candidate.id : `imported-${Date.now()}`,
      name: candidate.name.trim(),
      description: typeof candidate.description === 'string' ? candidate.description : 'Imported custom theme.',
      isDark: Boolean(candidate.isDark),
      tokens: {
        bg: t.bg,
        surface: t.surface,
        surfaceAlt: t.surfaceAlt,
        text: t.text,
        textMuted: t.textMuted,
        border: t.border,
        accent: t.accent,
        accentText: t.accentText,
        success: typeof t.success === 'string' && hexToRgb(t.success) ? t.success : '#16a34a',
        warning: typeof t.warning === 'string' && hexToRgb(t.warning) ? t.warning : '#d97706',
        error: typeof t.error === 'string' && hexToRgb(t.error) ? t.error : '#dc2626',
        fontDisplay: typeof t.fontDisplay === 'string' ? t.fontDisplay : '"Plus Jakarta Sans", sans-serif',
        fontBody: typeof t.fontBody === 'string' ? t.fontBody : '"Public Sans", sans-serif',
        fontMono: typeof t.fontMono === 'string' ? t.fontMono : '"JetBrains Mono", monospace',
        radius: typeof t.radius === 'number' ? Math.max(0, Math.min(20, t.radius)) : 8,
        spacingScale: typeof t.spacingScale === 'number' ? Math.max(0.8, Math.min(1.3, t.spacingScale)) : 1,
        shadowLevel: t.shadowLevel === 'none' || t.shadowLevel === 'elevated' ? t.shadowLevel : 'subtle',
        motionEnabled: typeof t.motionEnabled === 'boolean' ? t.motionEnabled : true,
      },
      background: candidate.background && typeof candidate.background === 'object' ? candidate.background : {},
    };
    return { ok: true, theme };
  } catch {
    return { ok: false, error: 'Could not parse JSON. Verify syntax and try again.' };
  }
}
