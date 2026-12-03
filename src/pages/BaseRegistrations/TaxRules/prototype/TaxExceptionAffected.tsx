// src/pages/BaseRegistrations/TaxRules/prototype/TaxExceptionAffected.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — "Itens afetados" da EXCEÇÃO
// FISCAL (ESP-10, regra 4 e aceite 2): os produtos, as Operações e as UFs que a exceção alcança, visíveis antes de
// salvar; e o conflito de escopo (regra 3 e aceite 3) pela C-16 (`BlockNotice`), com o motivo, o próximo passo e o
// atalho para a outra exceção (em nova aba, para não perder a edição).
// -----------------------------------------------------------------------------

import { Box, Skeleton, Stack, Text } from '@chakra-ui/react';

import { DetailGrid } from '@/components/Form/DetailGrid';
import { BlockNotice } from '@/components/ui/BlockNotice';

import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';
import { TAX_RULES_ROUTE } from '@/pages/Fiscal/prototype/taxExceptionService';
import type { AffectedItems, ExceptionConflict } from '@/utils/taxExceptionScope';

import type { ModuleTaxExceptions } from '@/@types/language/module-tax-exceptions';

import { conflictMessage } from './taxExceptionForm';

function NamesBlock({ count, one, many, names }: { count: number; one: string; many: string; names: string[] }) {
  return (
    <Stack gap={0.5} minW={0}>
      <Text fontWeight="medium">{countLabel(count, one, many)}</Text>
      {names.length > 0 && (
        <Text fontSize="sm" color="fg.muted" lineClamp="4">
          {names.join(', ')}
        </Text>
      )}
    </Stack>
  );
}

export function TaxExceptionAffected({
  affected,
  loading,
  text,
}: {
  affected: AffectedItems | undefined;
  loading?: boolean;
  text: ModuleTaxExceptions;
}) {
  if (loading && !affected) {
    return <Skeleton height="64px" borderRadius="md" aria-label={text.detail.affected.loading} />;
  }
  if (!affected) return null;
  const S = text.summary;
  if (!affected.products.length || !affected.operations.length || !affected.ufs.length) {
    return <Text color="fg.muted">{text.detail.affected.empty}</Text>;
  }
  return (
    <DetailGrid
      columns={{ base: 1, md: 3 }}
      items={[
        {
          label: text.detail.affected.products,
          value: <NamesBlock count={affected.products.length} one={S.productsOne} many={S.productsMany} names={affected.products.map((p) => p.name)} />,
        },
        {
          label: text.detail.affected.operations,
          value: (
            <NamesBlock count={affected.operations.length} one={S.operationsOne} many={S.operationsMany} names={affected.operations.map((o) => o.name)} />
          ),
        },
        {
          label: text.detail.affected.ufs,
          value: <NamesBlock count={affected.ufs.length} one={S.ufsOne} many={S.ufsMany} names={affected.ufs} />,
        },
      ]}
    />
  );
}

/** Conflito de escopo (C-16): uma linha por exceção em conflito e o atalho para a primeira. */
export function TaxExceptionConflictNotice({ conflicts, text }: { conflicts: ExceptionConflict[]; text: ModuleTaxExceptions }) {
  if (!conflicts.length) return null;
  const first = conflicts[0];
  return (
    <BlockNotice
      reason={
        // O motivo vai dentro de um parágrafo da C-16: só elementos de frase aqui.
        <>
          {text.conflict.reason}
          {conflicts.map((conflict) => (
            <Box as="span" key={conflict.exception_uuid} display="block" fontWeight="normal" mt={1}>
              {conflictMessage(conflict, text.errors.conflict)}
            </Box>
          ))}
        </>
      }
      nextStep={text.conflict.nextStep}
      action={{ label: text.conflict.open.replace('{name}', first.exception_name), to: `${TAX_RULES_ROUTE}/${first.exception_uuid}`, newTab: true }}
      mt={0}
    />
  );
}
