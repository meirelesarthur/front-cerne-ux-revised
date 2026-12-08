// src/pages/Fiscal/prototype/recordSheet.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (07/12/2026; não portar enquanto a API não existir) — apoio das fichas no padrão do kit
// (`RecordHeader` + `RecordTabList`; decisão do dono de 07/12/2026: cabeçalho com abas em todas as fichas fiscais).
//   - `useRecordLastChange`: a última alteração do registro (data e autor), lida do registro de alterações de
//     demonstração — a mesma consulta da aba Histórico (`RecordHistory`), então não há chamada a mais;
//   - `HeaderStat`: um indicador do lado direito do cabeçalho (rótulo pequeno em cima, a peça embaixo);
//   - `RecordLastChange`: o indicador "Última alteração" pronto;
//   - `useTabErrorLabel`: o texto de leitura do contador de erros da aba ("2 erros").
// Na API real, a ficha devolve `updated_at` e `updated_by` e este arquivo deixa de ser preciso.
// -----------------------------------------------------------------------------

import type { ReactNode } from 'react';

import { Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';

import { LastChange } from '@/components/ui/LastChange';

import { useLanguage } from '@/hooks/useLanguage';

import type { ChangeArea } from '@/utils/changeLogRules';

import { changeLogQueryKey, listChangeLog } from './changeLogService';
import { countLabel } from './fiscalTexts';

/** A última alteração registrada do cadastro (`null` enquanto carrega ou quando não há registro). */
export function useRecordLastChange(area: ChangeArea, recordUuid: string | null | undefined): { at: string; by: string | null } | null {
  const query = useQuery({
    queryKey: [changeLogQueryKey.list, area, recordUuid],
    queryFn: () => listChangeLog({ area, record_uuid: recordUuid as string }),
    enabled: !!recordUuid,
    refetchOnWindowFocus: false,
  });
  const newest = [...(query.data ?? [])].sort((a, b) => b.at.localeCompare(a.at))[0];
  return newest ? { at: newest.at, by: newest.author?.name ?? null } : null;
}

/** Indicador do cabeçalho da ficha: rótulo pequeno e a peça. */
export function HeaderStat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Stack gap={1}>
      <Text fontSize="xs" color="fg.muted">
        {label}
      </Text>
      {children}
    </Stack>
  );
}

/** "Última alteração" do cabeçalho da ficha, pelo registro de alterações. */
export function RecordLastChange({ area, recordUuid }: { area: ChangeArea; recordUuid: string | null | undefined }) {
  const { languageGB } = useLanguage();
  const last = useRecordLastChange(area, recordUuid);
  return (
    <HeaderStat label={languageGB.fiscalKit.record.lastChange}>
      <LastChange at={last?.at} by={last?.by} />
    </HeaderStat>
  );
}

/** Texto de leitura do contador de erros de uma aba ("1 erro", "3 erros"). */
export function useTabErrorLabel(): (count: number) => string {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalKit.record;
  return (count) => countLabel(count, text.tabErrorsOne, text.tabErrorsMany);
}
