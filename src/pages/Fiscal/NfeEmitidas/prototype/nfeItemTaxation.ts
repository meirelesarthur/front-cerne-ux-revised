// src/pages/Fiscal/NfeEmitidas/prototype/nfeItemTaxation.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (22/12/2026; ajustes fiscais de 18 a 21/12, tela 16; não portar a parte do protótipo) — regras
// PURAS da NF-e emitida, sem React:
//   - a Operação GRAVADA na nota continua na lista do campo mesmo inativa (front oficial: `persistedNatureOptionRef`
//     em `CreateOrUpdateNfe.tsx`); a lista nova só traz Operações de saída ativas;
//   - rótulo de um código da API do IBS/CBS (fonte e origem da regra) pelo mapa do idioma (`ibsCodeLabel`, igual ao
//     `NfeItemIbsCbsBlock` do front oficial);
//   - percentual e dinheiro do bloco IBS/CBS.
// -----------------------------------------------------------------------------

import type { IntentSelectItem } from '@/components/ui/IntentSelect';

/** A Operação gravada na nota (uuid, nome e grupo de intenção). */
export interface PersistedOperation {
  uuid: string;
  name: string;
  intent_group?: string | null;
}

/**
 * Itens do seletor de Operação com a gravada na nota, quando ela não está mais na lista (inativa ou fora do filtro).
 * Ela entra no fim, com o selo de aviso (ex.: "Inativa"), e pode continuar escolhida.
 * @param {IntentSelectItem[]} items - Operações de saída ativas.
 * @param {PersistedOperation|null} persisted - a gravada na nota, ou nulo em nota nova.
 * @param {string} badge - selo da gravada fora da lista.
 * @param {string} fallbackGroup - grupo quando a gravada não diz o seu.
 * @return {IntentSelectItem[]} a lista para o seletor.
 */
export function intentItemsWithPersisted(
  items: IntentSelectItem[],
  persisted: PersistedOperation | null,
  badge: string,
  fallbackGroup = 'outras'
): IntentSelectItem[] {
  if (!persisted || items.some((item) => item.value === persisted.uuid)) return items;
  return [
    ...items,
    {
      value: persisted.uuid,
      label: persisted.name,
      group: persisted.intent_group || fallbackGroup,
      badge,
      badgeTone: 'warning',
    },
  ];
}

/**
 * Rótulo de um código da API (fonte ou origem da regra) pelo mapa do idioma; código sem rótulo mostra o próprio código.
 * @param {string|null|undefined} code - código da API.
 * @param {Record<string, string>} labels - mapa do idioma.
 * @return {string|null} rótulo, ou nulo sem código.
 */
export function ibsCodeLabel(code: string | null | undefined, labels: Record<string, string>): string | null {
  if (!code) return null;
  return labels[code] ?? code;
}

/** "0,9%" (até 4 casas); vazio quando não é número. */
export function percentText(value: unknown): string {
  if (value === null || value === undefined || value === '') return '';
  const n = Number(value);
  return Number.isFinite(n) ? `${n.toLocaleString('pt-BR', { maximumFractionDigits: 4 })}%` : '';
}
