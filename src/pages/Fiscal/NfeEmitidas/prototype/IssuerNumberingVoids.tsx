// src/pages/Fiscal/NfeEmitidas/prototype/IssuerNumberingVoids.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F6, 03/12/2026; não portar enquanto a API não existir) — inutilização no emissor (T-11,
// ESP-17 regra 4 e 5): as faixas já inutilizadas deste emissor, com o comprovante a um clique, e "Inutilizar
// numeração" com o emissor já escolhido (só o responsável fiscal: `issue_edit`, premissa PF6-1).
// -----------------------------------------------------------------------------

import { useState } from 'react';

import { Flex, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';

import { Button } from '@/components/Button';
import { SimpleTable } from '@/components/ui/SimpleTable';

import { useLanguage } from '@/hooks/useLanguage';

import { getNfeVoidContext, nfeQueryKey } from '@/pages/Fiscal/prototype/nfeService';

import { downloadVoidReceipt } from './nfeFiles';
import { dateTimeBr, fill } from './nfeView';
import { VoidNumberingDialog } from './VoidNumberingDialog';

export function IssuerNumberingVoids({
  issuerUuid,
  canEdit,
}: {
  issuerUuid: string;
  canEdit: boolean;
}) {
  const { languageGB } = useLanguage();
  const text = languageGB.nfeEmission;
  const V = text.void;
  const [open, setOpen] = useState(false);

  const contextQuery = useQuery({
    queryKey: [nfeQueryKey.voids],
    queryFn: getNfeVoidContext,
    refetchOnWindowFocus: false,
  });
  const voids = (contextQuery.data?.voids ?? []).filter((v) => v.issuer_uuid === issuerUuid);

  return (
    <Stack gap={3}>
      <Flex justify="space-between" align="center" gap={3} wrap="wrap">
        <Text fontWeight="semibold">{V.listTitle}</Text>
        {canEdit && (
          <Button
            title={text.actions.voidNumbering}
            action="cancel-balance"
            variant="secondary"
            size="sm"
            type="button"
            onClick={() => setOpen(true)}
          />
        )}
      </Flex>
      {voids.length ? (
        <SimpleTable
          ariaLabel={V.listTitle}
          columns={[
            { key: 'series', header: V.fields.series },
            { key: 'range', header: V.rangeHeader, minWidth: '150px' },
            { key: 'justification', header: V.fields.justification, minWidth: '220px' },
            { key: 'at', header: text.files.at },
            { key: 'receipt', header: '', align: 'right' },
          ]}
          rows={voids.map((v) => ({
            key: v.uuid,
            cells: {
              series: fill(V.seriesOption, { number: v.series }),
              range: fill(V.rangeCell, { start: v.start, end: v.end }),
              justification: v.justification,
              at: dateTimeBr(v.at),
              receipt: (
                <Button
                  title={text.actions.receipt}
                  action="download"
                  variant="ghost"
                  size="sm"
                  type="button"
                  onClick={() => downloadVoidReceipt(v, text)}
                />
              ),
            },
          }))}
        />
      ) : (
        <Text fontSize="sm" color="fg.muted">
          {V.listEmpty}
        </Text>
      )}
      <VoidNumberingDialog isOpen={open} onClose={() => setOpen(false)} issuerUuid={issuerUuid} />
    </Stack>
  );
}
