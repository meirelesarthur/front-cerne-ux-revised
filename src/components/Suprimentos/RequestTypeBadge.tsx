// src/components/Suprimentos/RequestTypeBadge.tsx
// -----------------------------------------------------------------------------
// Coluna Tipo das listas de Suprimentos (Solicitações, Meus processos, Cotações
// antigas, Compras, Rejeitados e Recebimentos) e campo Tipo da Autorização.
// Fonte única (Lei 2):
//   - sem o protótipo, a etiqueta com o rótulo que a API devolve (`type_label`),
//     como antes;
//   - com `PURCHASE_ORDER_PROTOTYPE`, decisão do dono de 02/12/2026: o "tipo" da
//     Solicitação é a OPERAÇÃO — a coluna vira "Operação" e mostra o nome dela,
//     em TEXTO (sem etiqueta: o dono não quer "tags" fora da situação).
//     ~~"Produto" ou "Serviço" (Onda 2; Onda 5 nas outras listas)~~.
// -----------------------------------------------------------------------------

import { Badge, Text } from '@chakra-ui/react';

import { PURCHASE_ORDER_PROTOTYPE } from '@/config/v2/purchaseOrderPrototype';

import { useLanguage } from '@/hooks/useLanguage';

import type { LanguageDate } from '@/@types/language';

import { requestTypeLabel } from '@/pages/Administrativo/Solicitacao/prototype/requestItemKind';

type OperationRef = { uuid?: string; name: string } | null | undefined;

export interface RequestTypeBadgeProps {
  /** Tipo legado (P, S, U…). */
  type: string | null | undefined;
  /** Rótulo da API (`type_label`). */
  typeLabel: string | null | undefined;
  /** 02/12/2026 (protótipo): a Operação do pedido. */
  operation?: OperationRef;
}

/** Linha que pode trazer a Operação (campo de protótipo; a API ainda não tem). */
export const operationOfRow = (row: unknown): OperationRef =>
  (row as { operation?: OperationRef } | null | undefined)?.operation;

/** Textos da Solicitação (`languageGB.requestPurchases.requestPurchase`); basta o rótulo da Operação. */
type RequestPurchaseTexts = {
  form: { prototype: { operation: Pick<LanguageDate['requestPurchases']['requestPurchase']['form']['prototype']['operation'], 'label'> } };
};

/**
 * Cabeçalho da coluna (e rótulo do campo): "Operação" com o protótipo (02/12/2026); sem ele, o de sempre.
 */
export function requestTypeColumnLabel(text: RequestPurchaseTexts, fallback: string): string {
  return PURCHASE_ORDER_PROTOTYPE ? text.form.prototype.operation.label : fallback;
}

/** Texto do Tipo/Operação (para campo de leitura, como o bloco de informações da Autorização). */
export function useRequestTypeText() {
  const { languageGB } = useLanguage();
  const names = languageGB.requestPurchases.requestPurchase.form.prototype.itemKind.names;
  return (type: string | null | undefined, typeLabel: string | null | undefined, operation?: OperationRef) =>
    PURCHASE_ORDER_PROTOTYPE ? operation?.name ?? '' : requestTypeLabel(type, typeLabel, names, false);
}

export function RequestTypeBadge({ type, typeLabel, operation }: RequestTypeBadgeProps) {
  const typeText = useRequestTypeText();
  const label = typeText(type, typeLabel, operation);
  // Protótipo (02/12/2026): a Operação em texto; sem ela, "—" (sem etiqueta vazia).
  if (PURCHASE_ORDER_PROTOTYPE) {
    return (
      <Text as="span" fontSize="sm" lineClamp="2" title={label || undefined} color={label ? undefined : 'fg.muted'}>
        {label || '—'}
      </Text>
    );
  }
  if (!label) return null;
  return (
    <Badge colorPalette="gray" variant="subtle" py={1} px={3}>
      {label}
    </Badge>
  );
}
