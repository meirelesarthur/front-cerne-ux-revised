// src/pages/BaseRegistrations/TaxReform/shared/TaxReformMarks.tsx
// -----------------------------------------------------------------------------
// Tabelas da reforma (porte do front oficial, ajustes fiscais 18-21/12/2026) — as marcas pequenas, compostas com o
// kit: origem da linha (Padrão, Alterada por você, Criada por você, O padrão mudou) pelo `Badge`; situação (Inativo,
// Ativo, Editando) pela `StatusTag`; "Dado da lei" pelo `Badge`; "Ainda não usado pelo Cerne" como nota discreta. O
// texto sempre diz o estado; a cor só reforça.
// -----------------------------------------------------------------------------

import { Text } from '@chakra-ui/react';

import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { StatusTag } from '@/components/ui/StatusTag';

import type { TaxReformRowState, TaxReformStatus } from '@/@types/v2/TaxReform';

const ORIGIN_VARIANT: Record<TaxReformRowState, BadgeVariant> = {
  standard: 'neutral',
  customized: 'info',
  created: 'success',
  default_changed: 'warning',
};

const STATUS_COLOR: Record<TaxReformStatus, string> = {
  active: 'green.600',
  draft: 'orange.500',
  inactive: 'semanticNeutral.400',
};

export function OriginBadge({ state, label }: { state: TaxReformRowState; label: string }) {
  return <Badge label={label} variant={ORIGIN_VARIANT[state] ?? 'neutral'} />;
}

export function StatusBadge({ status, label }: { status: TaxReformStatus; label: string }) {
  return <StatusTag size="sm" label={label} color={STATUS_COLOR[status] ?? STATUS_COLOR.inactive} />;
}

/** Nota discreta do campo que o Cerne só guarda (nenhum cálculo lê). */
export function UnusedNote({ text }: { text: string }) {
  return (
    <Text fontSize="xs" lineHeight="1.3" color="fg.muted" data-testid="not-used-note">
      {text}
    </Text>
  );
}

/** Marca "Dado da lei" ao lado do rótulo (a alteração pede aviso e motivo). */
export function LawMark({ text }: { text: string }) {
  return <Badge label={text} variant="warning" />;
}
