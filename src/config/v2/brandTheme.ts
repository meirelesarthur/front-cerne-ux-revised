// src/config/v2/brandTheme.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (não portar como está) — Identidade visual por cliente (white-label),
// frente de pesquisa aberta em 08/12/2026. Define a marca que o cliente escolhe
// (cor de marca, cor de destaque, tom do fundo, fonte, logos e nome exibido) e
// como ela vira tokens do tema Chakra em tempo de execução.
//
// Como funciona: o `ThemeContext` lê a marca gravada e sobrescreve as escalas
// `green`, `blue` e `brand` (que são o "primário" do app — ver color-tokens.ts),
// a fonte (`fonts.body`/`fonts.heading`), os tokens semânticos que guardam o
// verde fixo (`brandSemanticOverrides`) e, no tema claro, os fundos
// `bodyBackground`/`contentOuterBG`. Assim a tela inteira muda sem deploy e sem
// tocar em componente.
//
// Hoje a marca fica só no navegador (localStorage). Quando houver API, o lugar
// natural é o `TenantParameter` do GB.Cerne.Api (chave/valor por tenant).
// As cores aqui são DADOS de catálogo (paletas que o cliente escolhe), não
// estilo de tela — por isso são hex.
// -----------------------------------------------------------------------------

export type Ramp = Record<50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900, string>;

export interface BrandColorPreset {
  key: string;
  ramp: Ramp;
}

/** Paletas de cor de marca. `600` é a cor principal e `700` o hover, como no CERNE. */
export const BRAND_COLOR_PRESETS: BrandColorPreset[] = [
  {
    key: 'cerne',
    ramp: { 50: '#f0fdf4', 100: '#dcfce7', 200: '#bbf7d0', 300: '#86efac', 400: '#4ade80', 500: '#22c55e', 600: '#059669', 700: '#047857', 800: '#065f46', 900: '#064e3b' },
  },
  {
    key: 'blue',
    ramp: { 50: '#eff6ff', 100: '#dbeafe', 200: '#bfdbfe', 300: '#93c5fd', 400: '#60a5fa', 500: '#3b82f6', 600: '#1d4ed8', 700: '#1e40af', 800: '#1e3a8a', 900: '#172554' },
  },
  {
    key: 'wine',
    ramp: { 50: '#fff1f2', 100: '#ffe4e6', 200: '#fecdd3', 300: '#fda4af', 400: '#fb7185', 500: '#f43f5e', 600: '#be123c', 700: '#9f1239', 800: '#881337', 900: '#4c0519' },
  },
  {
    key: 'terracotta',
    ramp: { 50: '#fff7ed', 100: '#ffedd5', 200: '#fed7aa', 300: '#fdba74', 400: '#fb923c', 500: '#f97316', 600: '#c2410c', 700: '#9a3412', 800: '#7c2d12', 900: '#431407' },
  },
  {
    key: 'graphite',
    ramp: { 50: '#f8fafc', 100: '#f1f5f9', 200: '#e2e8f0', 300: '#cbd5e1', 400: '#94a3b8', 500: '#64748b', 600: '#334155', 700: '#1e293b', 800: '#0f172a', 900: '#020617' },
  },
];

/** Cores de destaque (selos, links, gráficos). */
export const ACCENT_PRESETS: { key: string; hex: string }[] = [
  { key: 'amber', hex: '#b45309' },
  { key: 'cyan', hex: '#0e7490' },
  { key: 'violet', hex: '#6d28d9' },
  { key: 'olive', hex: '#4d7c0f' },
];

/** Tons de fundo permitidos (só neutros: cor livre no fundo prejudica tabela e campo). */
export const BACKGROUND_TONES = {
  neutral: { body: '#E8E8E8', outer: '#F2F2F2' },
  warm: { body: '#ECE8E1', outer: '#F6F3EE' },
  cool: { body: '#E3E7ED', outer: '#F0F3F7' },
} as const;
export type BackgroundTone = keyof typeof BACKGROUND_TONES;

/** Fontes curadas (todas legíveis em tabela e com números de largura estável). */
export const BRAND_FONTS = ['Outfit', 'Inter', 'Nunito Sans', 'IBM Plex Sans', 'Lato'] as const;
export type BrandFont = (typeof BRAND_FONTS)[number];

export interface BrandLogos {
  /** Logo completo para fundo claro (data URL). */
  full?: string;
  /** Logo completo para fundo escuro (data URL). */
  fullDark?: string;
  /** Símbolo: menu recolhido e favicon (data URL). */
  symbol?: string;
}

export interface BrandTheme {
  /** Chave de `BRAND_COLOR_PRESETS` ou `custom`. */
  colorKey: string;
  /** Hex da cor principal quando `colorKey === 'custom'`. */
  customHex?: string;
  accentKey: string;
  background: BackgroundTone;
  font: BrandFont;
  displayName: string;
  logos: BrandLogos;
}

export const DEFAULT_BRAND_THEME: BrandTheme = {
  colorKey: 'cerne',
  accentKey: 'amber',
  background: 'neutral',
  font: 'Outfit',
  displayName: '',
  logos: {},
};

/** Tamanho máximo de cada logo (o protótipo guarda no navegador). */
export const MAX_LOGO_BYTES = 300 * 1024;

const STORAGE_KEY = 'gb-brand-theme';
/** Com parceiro pelo endereço (`brandPartners.ts`), cada parceiro guarda a sua personalização à parte. */
const storageKey = (partner?: string | null) => (partner ? `${STORAGE_KEY}:${partner}` : STORAGE_KEY);

export function loadBrandTheme(partner?: string | null): BrandTheme | null {
  try {
    const raw = localStorage.getItem(storageKey(partner));
    if (!raw) return null;
    return { ...DEFAULT_BRAND_THEME, ...(JSON.parse(raw) as Partial<BrandTheme>) };
  } catch {
    return null;
  }
}

export function saveBrandTheme(theme: BrandTheme | null, partner?: string | null): void {
  try {
    if (theme) localStorage.setItem(storageKey(partner), JSON.stringify(theme));
    else localStorage.removeItem(storageKey(partner));
  } catch {
    // Cota do navegador estourada (logos grandes): a marca vale só nesta aba.
  }
}

// --- Cor ---------------------------------------------------------------------

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
export const isHex = (value: string) => HEX_RE.test(value);

function toRgb(hex: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}

function toHex([r, g, b]: number[]): string {
  return `#${[r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`;
}

function mix(hex: string, target: string, amount: number): string {
  const a = toRgb(hex);
  const b = toRgb(target);
  return toHex(a.map((v, i) => v + (b[i] - v) * amount));
}

/** Gera uma escala completa a partir de uma cor (a cor vira o `600`). */
export function rampFromHex(hex: string): Ramp {
  return {
    50: mix(hex, '#ffffff', 0.95),
    100: mix(hex, '#ffffff', 0.88),
    200: mix(hex, '#ffffff', 0.74),
    300: mix(hex, '#ffffff', 0.55),
    400: mix(hex, '#ffffff', 0.32),
    500: mix(hex, '#ffffff', 0.14),
    600: hex.toLowerCase(),
    700: mix(hex, '#000000', 0.18),
    800: mix(hex, '#000000', 0.34),
    900: mix(hex, '#000000', 0.52),
  };
}

export function rampOf(theme: BrandTheme): Ramp {
  if (theme.colorKey === 'custom' && theme.customHex && isHex(theme.customHex)) return rampFromHex(theme.customHex);
  return (BRAND_COLOR_PRESETS.find((p) => p.key === theme.colorKey) ?? BRAND_COLOR_PRESETS[0]).ramp;
}

export function accentOf(theme: BrandTheme): string {
  return (ACCENT_PRESETS.find((a) => a.key === theme.accentKey) ?? ACCENT_PRESETS[0]).hex;
}

function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contraste WCAG entre duas cores (1 a 21). */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export const MIN_TEXT_CONTRAST = 4.5;

// --- Tokens ------------------------------------------------------------------

const asTokens = (ramp: Ramp) =>
  Object.fromEntries(Object.entries(ramp).map(([k, v]) => [k, { value: v }])) as Record<string, { value: string }>;

/** Sobrescritas de tokens primitivos (mesmo deslocamento de `blue` de color-tokens.ts). */
export function brandColorTokens(theme: BrandTheme) {
  const ramp = rampOf(theme);
  return {
    green: asTokens(ramp),
    blue: { ...asTokens(ramp), 500: { value: ramp[600] }, 600: { value: ramp[700] }, 700: { value: ramp[700] }, 900: { value: ramp[700] } },
    brand: {
      softer: { value: ramp[50] },
      soft: { value: ramp[100] },
      medium: { value: ramp[200] },
      base: { value: ramp[600] },
      strong: { value: ramp[700] },
      darker: { value: ramp[900] },
    },
  };
}

export function fontStack(font: BrandFont): string {
  return `'${font}', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`;
}

/** `rgba(r, g, b, a)` de uma cor em hex (para sobreposições e brilhos com a cor da marca). */
export function rgbaString(hex: string, alpha: number): string {
  const [r, g, b] = toRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

const rgba = (hex: string, alpha: number) => {
  const [r, g, b] = toRgb(hex);
  return { value: `rgba(${r}, ${g}, ${b}, ${alpha})` };
};

/**
 * Sobrescritas de tokens semânticos que guardam o verde da marca como valor fixo (hex/rgba) em
 * `semantic/{light,dark}.ts` — não seguem a escala `green`, então precisam ser trocados aqui.
 * O tom do fundo só vale no tema claro (o escuro mantém o fundo da Cerne).
 */
export function brandSemanticOverrides(theme: BrandTheme, mode: 'light' | 'dark') {
  const ramp = rampOf(theme);
  if (mode === 'dark') {
    return {
      focusGlow: rgba(ramp[400], 0.35),
      loginButtonPrimary: { value: ramp[500] },
      headerModuleActiveColor: { value: ramp[400] },
      sidebarItemActiveBG: rgba(ramp[500], 0.12),
      sidebarItemActiveText: { value: ramp[400] },
      selectedBG: rgba(ramp[500], 0.16),
      selectedChipBG: rgba(ramp[500], 0.2),
      summaryNoteBG: rgba(ramp[500], 0.14),
    };
  }
  const tone = BACKGROUND_TONES[theme.background] ?? BACKGROUND_TONES.neutral;
  return {
    bodyBackground: { value: tone.body },
    contentOuterBG: { value: tone.outer },
    focusGlow: rgba(ramp[600], 0.12),
    sidebarItemActiveBG: rgba(ramp[600], 0.1),
    sidebarItemActiveText: { value: ramp[600] },
  };
}

/** Carrega a fonte escolhida do Google Fonts (a Outfit já vem no index.html). */
export function ensureFontLoaded(font: BrandFont): void {
  if (font === 'Outfit' || typeof document === 'undefined') return;
  const id = `gb-brand-font-${font.replace(/\s+/g, '-')}`;
  if (document.getElementById(id)) return;
  const link = document.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${font.replace(/\s+/g, '+')}:wght@400;500;600;700&display=swap`;
  document.head.appendChild(link);
}
