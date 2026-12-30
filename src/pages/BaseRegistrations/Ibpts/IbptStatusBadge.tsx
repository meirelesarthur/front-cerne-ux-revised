// src/pages/BaseRegistrations/Ibpts/IbptStatusBadge.tsx
// Situação da tabela IBPT na data de hoje (29/12/2026, como no front oficial), com o selo do kit. A situação vem
// pronta da API; tabela antiga, sem datas, mostra traço. Usada na lista e no detalhe.

import { Badge, type BadgeVariant } from '@/components/ui/Badge';

import { useLanguage } from '@/hooks/useLanguage';

import type { IbptListItem } from '@/@types/v2/BaseRegistrations/ibpt';

type IbptStatus = NonNullable<IbptListItem['status']>;

const VARIANTS: Record<IbptStatus, BadgeVariant> = {
  ok: 'success',
  expiring: 'warning',
  expired: 'danger',
  missing: 'neutral',
};

export function IbptStatusBadge({ status }: { status?: IbptListItem['status'] }) {
  const { languageGB } = useLanguage();
  if (!status) return <>—</>;
  return <Badge label={languageGB.baseRegistrations.ibpt.list.validity[status]} variant={VARIANTS[status]} />;
}
