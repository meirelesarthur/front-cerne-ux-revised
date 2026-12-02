// src/components/Suprimentos/RequestTypeBadge.tsx
// -----------------------------------------------------------------------------
// Etiqueta da coluna Tipo das listas de Suprimentos (Solicitações, Meus
// processos, Cotações antigas, Compras, Rejeitados e Recebimentos). Fonte única
// (Lei 2): com `PURCHASE_ORDER_PROTOTYPE`, mostra "Produto" ou "Serviço" (reunião
// de 01/12/2026, Onda 2; nas outras listas, Onda 5 — sobra da Onda 4), pela
// regra `Solicitacao/prototype/requestItemKind.ts`; sem o protótipo, o rótulo
// que a API devolve (`type_label`), como antes.
// -----------------------------------------------------------------------------

import { Badge } from '@chakra-ui/react';

import { PURCHASE_ORDER_PROTOTYPE } from '@/config/v2/purchaseOrderPrototype';

import { useLanguage } from '@/hooks/useLanguage';

import { requestTypeLabel } from '@/pages/Administrativo/Solicitacao/prototype/requestItemKind';

export interface RequestTypeBadgeProps {
  /** Tipo legado (P, S, U…). */
  type: string | null | undefined;
  /** Rótulo da API (`type_label`). */
  typeLabel: string | null | undefined;
}

/** Texto do Tipo (para campo de leitura, como o bloco de informações da Autorização). */
export function useRequestTypeText() {
  const { languageGB } = useLanguage();
  const names = languageGB.requestPurchases.requestPurchase.form.prototype.itemKind.names;
  return (type: string | null | undefined, typeLabel: string | null | undefined) =>
    requestTypeLabel(type, typeLabel, names, PURCHASE_ORDER_PROTOTYPE);
}

export function RequestTypeBadge({ type, typeLabel }: RequestTypeBadgeProps) {
  const typeText = useRequestTypeText();
  const label = typeText(type, typeLabel);
  // Protótipo (02/12/2026): tipo fora de "Produto ou serviço" (Reembolso, Adiantamento e Despesa fixa
  // saíram de vez) não tem rótulo — sem etiqueta vazia.
  if (!label) return null;
  return (
    <Badge colorPalette="gray" variant="subtle" py={1} px={3}>
      {label}
    </Badge>
  );
}
