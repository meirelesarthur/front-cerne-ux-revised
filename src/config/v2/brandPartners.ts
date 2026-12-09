// src/config/v2/brandPartners.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (não portar como está) — Marca do parceiro pelo endereço (white-label),
// 09/12/2026. Simula o que o backend fará por tenant: o mesmo front abre com a
// marca de cada parceiro conforme o endereço digitado, ANTES do login.
//
// Como o parceiro é descoberto, nesta ordem:
//   1. primeiro pedaço do endereço: `parceiro1.localhost:5173`, `parceiro1.cerne.test:5173`;
//   2. `?parceiro=parceiro1` no endereço (serve no deploy de revisão, que tem um endereço só);
//      a escolha fica guardada na aba, então vale para as telas seguintes;
//   3. nada disso: marca padrão da Cerne.
//
// Os três parceiros abaixo são FICTÍCIOS (nomes e logos inventados). As cores são
// dados de catálogo, como em `brandTheme.ts` — por isso são hex.
// -----------------------------------------------------------------------------

import { type BrandTheme, BRAND_COLOR_PRESETS, DEFAULT_BRAND_THEME } from './brandTheme';

const PARTNER_PARAM = 'parceiro';
const SESSION_KEY = 'gb-brand-partner';

interface PartnerSeed {
  name: string;
  /** Letra do símbolo (menu recolhido). */
  initial: string;
  colorKey: string;
  accentKey: string;
  background: BrandTheme['background'];
  font: BrandTheme['font'];
}

const PARTNER_SEEDS: Record<string, PartnerSeed> = {
  parceiro1: { name: 'Parceiro Um Agro', initial: 'U', colorKey: 'blue', accentKey: 'amber', background: 'cool', font: 'Inter' },
  parceiro2: { name: 'Parceiro Dois Coop', initial: 'D', colorKey: 'terracotta', accentKey: 'olive', background: 'warm', font: 'Nunito Sans' },
  parceiro3: { name: 'Parceiro Três Sementes', initial: 'T', colorKey: 'wine', accentKey: 'cyan', background: 'neutral', font: 'IBM Plex Sans' },
};

const svgUrl = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

/** Símbolo: quadrado arredondado na cor da marca com a inicial. */
function symbolSvg(initial: string, color: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 56 56">` +
    `<rect width="56" height="56" rx="12" fill="${color}"/>` +
    `<text x="28" y="39" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="32" font-weight="700" fill="#ffffff">${initial}</text>` +
    `</svg>`
  );
}

/** Logo completo: símbolo + nome. `ink` é a cor do nome (escura no fundo claro, clara no escuro). */
function wordmarkSvg(name: string, initial: string, color: string, ink: string): string {
  const width = 72 + name.length * 13;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="56" viewBox="0 0 ${width} 56">` +
    `<rect width="56" height="56" rx="12" fill="${color}"/>` +
    `<text x="28" y="39" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="32" font-weight="700" fill="#ffffff">${initial}</text>` +
    `<text x="68" y="37" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="700" fill="${ink}">${name}</text>` +
    `</svg>`
  );
}

function buildPartnerBrand(seed: PartnerSeed): BrandTheme {
  const ramp = (BRAND_COLOR_PRESETS.find((p) => p.key === seed.colorKey) ?? BRAND_COLOR_PRESETS[0]).ramp;
  return {
    ...DEFAULT_BRAND_THEME,
    colorKey: seed.colorKey,
    accentKey: seed.accentKey,
    background: seed.background,
    font: seed.font,
    displayName: seed.name,
    logos: {
      full: svgUrl(wordmarkSvg(seed.name, seed.initial, ramp[600], '#111827')),
      fullDark: svgUrl(wordmarkSvg(seed.name, seed.initial, ramp[500], '#ffffff')),
      symbol: svgUrl(symbolSvg(seed.initial, ramp[600])),
    },
  };
}

/** Marca de cada parceiro fictício, pela chave usada no endereço. */
export const PARTNER_BRANDS: Record<string, BrandTheme> = Object.fromEntries(
  Object.entries(PARTNER_SEEDS).map(([slug, seed]) => [slug, buildPartnerBrand(seed)]),
);

const known = (slug: string | null | undefined): slug is string => !!slug && slug.toLowerCase() in PARTNER_BRANDS;

/**
 * Chave do parceiro a partir do endereço. `stored` é o que ficou guardado na aba numa tela anterior.
 * Função pura (testável): quem lê `window` e a aba é `currentPartnerSlug`.
 */
export function resolvePartnerSlug(hostname: string, search: string, stored?: string | null): string | null {
  const firstLabel = hostname.split('.')[0];
  if (known(firstLabel)) return firstLabel.toLowerCase();
  const fromQuery = new URLSearchParams(search).get(PARTNER_PARAM);
  if (fromQuery !== null) return known(fromQuery) ? fromQuery.toLowerCase() : null;
  return known(stored) ? stored.toLowerCase() : null;
}

/** Chave do parceiro desta aba (ou `null` = Cerne). Guarda na aba a escolha vinda de `?parceiro=`. */
export function currentPartnerSlug(): string | null {
  if (typeof window === 'undefined') return null;
  let stored: string | null = null;
  try {
    stored = window.sessionStorage.getItem(SESSION_KEY);
  } catch {
    // Navegador sem armazenamento da aba: vale só o endereço.
  }
  const slug = resolvePartnerSlug(window.location.hostname, window.location.search, stored);
  try {
    if (slug) window.sessionStorage.setItem(SESSION_KEY, slug);
    else window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // idem
  }
  return slug;
}

export function partnerBrandOf(slug: string | null): BrandTheme | null {
  return slug ? PARTNER_BRANDS[slug] ?? null : null;
}
