// src/pages/Planos/Contratacao/text.ts
// Utilitários de texto da contratação (sem string de UI própria: só formatação).

/** Troca `{chave}` do texto i18n pelos valores. */
export const fill = (template: string, vars: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? ''));

/** Número inteiro no padrão brasileiro (ex.: 1.200). */
export const n0 = (value: number) => Math.round(value).toLocaleString('pt-BR');

const LOCALE_BY_LANGUAGE: Record<string, string> = { BR: 'pt-BR', US: 'en-US', ES: 'es-ES' };

/** Data (ISO 8601) no idioma em uso; texto vazio se ausente ou inválida. */
export function formatDate(
  iso: string | null | undefined,
  language: string | null | undefined
): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(LOCALE_BY_LANGUAGE[language ?? 'BR'] ?? 'pt-BR');
}
