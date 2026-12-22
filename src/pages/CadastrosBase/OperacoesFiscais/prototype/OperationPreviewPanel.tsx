// src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationPreviewPanel.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F5, 03/12/2026; não portar enquanto a API não existir) — "Prévia de um item" da Operação
// (T-06; ESP-08, aceite 13; ESP-01, regra 5): a pessoa escolhe o emissor, o produto e a UF do destinatário (ou
// exterior) e vê, com o que está GRAVADO hoje (premissa PF5-17), o CFOP que o sistema escolhe pelo destino, a
// tributação do item com a origem de cada valor (C-01: "Da Operação" com a UF ou "Do produto"; sem "Da exceção" desde
// 04/12/2026, decisão do dono, presunção 6), as mensagens montadas e o aviso de limite do item. Produto de tipo que a Operação não aceita: aviso
// C-16 com o caminho para a ficha do tipo.
// Ajustes fiscais de 18–21/12/2026 (decisão do dono de 21/12, como o front oficial): no regime normal, as alíquotas
// de PIS e de COFINS vêm do emissor, com a etiqueta "Do emissor" (C-01, origem `issuer` de `fiscalKit.ts`); sem elas,
// a pendência "Cadastre a alíquota padrão de PIS/COFINS no emissor." no bloco Pendências (do oficial).
// -----------------------------------------------------------------------------

import { type ReactNode, useState } from 'react';

import { Box, Flex, SimpleGrid, Skeleton, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';

import { DetailGrid } from '@/components/Form/DetailGrid';
import { Select } from '@/components/Form/Select';
import { QueryErrorState } from '@/components/QueryErrorState';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { HintIcon } from '@/components/ui/HintIcon';
import { ValueOrigin } from '@/components/ui/ValueOrigin';

import { OPERATION_TYPES_ROUTE } from '@/pages/CadastrosBase/OperacoesFiscais/operationService';
import {
  type OperationFiscalDetail,
  type OperationFiscalOptions,
  operationFiscalQueryKey,
  previewOperationItem,
} from '@/pages/Fiscal/prototype/operationFiscalService';
import { type FiscalCodeEntry, todayYmd } from '@/utils/fiscalCodeRules';
import { NOTE_MESSAGE_ITEM_LIMIT } from '@/utils/noteMessages';

import type { Option } from '@/@types/option';
import type { ModuleOperationFiscal } from '@/@types/language/module-operation-fiscal';
import type { ModuleOperationFiscalDetail } from '@/@types/language/module-operation-fiscal-detail';

import { codeText, taxValueText } from './OperationDetailView';

/** UF do destinatário no exterior (mesma chave da regra `destinationScope`). */
const EXTERIOR = 'EX';

const filled = (value: unknown) => value !== null && value !== undefined && String(value).trim() !== '';

export interface OperationPreviewPanelProps {
  detail: OperationFiscalDetail;
  options: OperationFiscalOptions | undefined;
  optionsLoading?: boolean;
  entries: FiscalCodeEntry[];
  shared: ModuleOperationFiscal;
  text: ModuleOperationFiscalDetail;
}

function SubTitle({ children }: { children: string }) {
  return (
    <Text fontWeight="600" color="cardTextPrimary">
      {children}
    </Text>
  );
}

export function OperationPreviewPanel({ detail, options, optionsLoading, entries, shared, text }: OperationPreviewPanelProps) {
  const P = text.preview;
  const [issuer, setIssuer] = useState<string | null>(null);
  const [product, setProduct] = useState<string | null>(null);
  const [destination, setDestination] = useState<string | null>(null);

  const issuerOptions: Option[] = (options?.issuers ?? []).map((i) => ({ value: i.uuid, label: `${i.name} · ${i.uf}` }));
  const productOptions: Option[] = (options?.products ?? []).map((p) => ({ value: p.uuid, label: p.name }));
  const destinationOptions: Option[] = [
    // O simulador já devolve `EX` na lista de UFs; aqui ele vira a opção "Exterior" (uma só).
    ...(options?.ufs ?? []).filter((uf) => uf !== EXTERIOR).map((uf) => ({ value: uf, label: uf })),
    { value: EXTERIOR, label: P.exterior },
  ];
  const pick = (list: Option[], value: string | null) => list.find((o) => o.value === value) ?? null;
  const read = (selected: unknown) => ((selected as Option | null)?.value ? String((selected as Option).value) : null);

  const ready = !!issuer && !!product && !!destination;
  const query = useQuery({
    queryKey: [operationFiscalQueryKey.preview, detail.uuid, issuer, product, destination],
    queryFn: () =>
      previewOperationItem(detail.uuid, {
        issuer_uuid: issuer as string,
        product_uuid: product as string,
        destination_uf: destination as string,
        on: todayYmd(),
      }),
    enabled: ready,
    refetchOnWindowFocus: false,
  });
  const preview = query.data;

  let result: ReactNode =<Text color="fg.muted">{P.empty}</Text>;
  if (ready && query.isLoading) result = <Skeleton height="120px" borderRadius="md" />;
  else if (ready && query.isError) result = <QueryErrorState error={query.error} onRetry={() => query.refetch()} isRetrying={query.isFetching} />;
  else if (ready && preview && preview.product_not_accepted) {
    result = (
      <BlockNotice
        reason={P.productNotAccepted.reason}
        nextStep={P.productNotAccepted.nextStep}
        action={detail.operation_type ? { label: P.productNotAccepted.action, to: `${OPERATION_TYPES_ROUTE}/${detail.operation_type.uuid}` } : undefined}
        mt={0}
      />
    );
  } else if (ready && preview) {
    const taxes = preview.taxes.filter((tax) => tax.field !== 'icms_rate' || filled(tax.value));
    // Alíquotas de PIS/COFINS "Do emissor" (só no regime normal; o Simples zera na linha dele).
    const issuerRates = preview.issuer_rates
      ? [
          { itemKey: 'pis_rate', label: P.pisRate, value: preview.issuer_rates.pis_rate },
          { itemKey: 'cofins_rate', label: P.cofinsRate, value: preview.issuer_rates.cofins_rate },
        ]
      : [];
    const pendencies = preview.pendencies ?? [];
    result = (
      <Stack gap={4}>
        <DetailGrid
          columns={{ base: 1, md: 2 }}
          items={[
            {
              itemKey: 'cfop',
              label: P.cfop,
              value: (
                <Stack gap={0}>
                  <Text as="span">{preview.cfop ? codeText(entries, 'cfop', preview.cfop, P.noCfop) : P.noCfop}</Text>
                  <Text as="span" fontSize="sm" color="fg.muted">
                    {P.destinationScope.replace('{scope}', P.scope[preview.scope])}
                  </Text>
                </Stack>
              ),
            },
          ]}
        />

        <Stack gap={2}>
          <SubTitle>{P.taxes}</SubTitle>
          <DetailGrid
            columns={{ base: 1, md: 2 }}
            items={[
              ...taxes.map((tax) => ({
                itemKey: tax.field,
                label: shared.taxFields[tax.field],
                value: (
                  <Flex align="center" gap={2} wrap="wrap">
                    <Text as="span">{taxValueText(tax.field, tax.value, entries, text.empty.value)}</Text>
                    {/* "Da exceção" traz o nome da exceção na dica (07/12/2026: a exceção vale na nota). */}
                    {filled(tax.value) && <ValueOrigin origin={tax.origin} uf={tax.uf} name={tax.exception?.name} />}
                  </Flex>
                ),
              })),
              ...issuerRates.map((rate) => ({
                itemKey: rate.itemKey,
                label: rate.label,
                value: (
                  <Flex align="center" gap={2} wrap="wrap">
                    <Text as="span">{rate.value === null ? text.empty.value : `${rate.value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}%`}</Text>
                    {rate.value !== null && <ValueOrigin origin="issuer" />}
                  </Flex>
                ),
              })),
            ]}
          />
        </Stack>

        <Stack gap={2}>
          <SubTitle>{P.pendencies}</SubTitle>
          {pendencies.length ? (
            <Stack as="ul" gap={1} pl={5} fontSize="sm" color="strongText">
              {pendencies.map((code) => (
                <Box as="li" key={code}>
                  {P.pendencyTexts[code as keyof typeof P.pendencyTexts] ?? code}
                </Box>
              ))}
            </Stack>
          ) : (
            <Text fontSize="sm" color="fg.muted">
              {P.noPendencies}
            </Text>
          )}
        </Stack>

        <Stack gap={2}>
          <SubTitle>{P.messages}</SubTitle>
          {preview.messages.length ? (
            <Stack gap={1}>
              {preview.messages.map((message, index) => (
                <Text key={index} fontSize="sm">
                  {message}
                </Text>
              ))}
              <Text fontSize="sm" color={preview.message_over_limit ? 'fg.error' : 'fg.muted'}>
                {P.length.replace('{count}', String(preview.message_length)).replace('{max}', String(NOTE_MESSAGE_ITEM_LIMIT))}
              </Text>
            </Stack>
          ) : (
            <Text color="fg.muted">{P.noMessages}</Text>
          )}
          {preview.message_over_limit && <BlockNotice reason={P.overLimit} mt={0} />}
        </Stack>
      </Stack>
    );
  }

  return (
    <Box borderWidth="1px" borderColor="semanticNeutral.200" borderRadius="md" p={4}>
      <Flex align="center" gap="6px" pb={3}>
        <Text fontWeight="600" color="cardTextPrimary">
          {P.title}
        </Text>
        <HintIcon label={P.hint} size={14} />
      </Flex>
      <SimpleGrid columns={{ base: 1, md: 3 }} gap={4} pb={4}>
        <Select
          name="preview.issuer"
          label={P.issuer}
          options={issuerOptions}
          loading={optionsLoading}
          value={pick(issuerOptions, issuer)}
          onChange={(selected) => {
            const uuid = read(selected);
            setIssuer(uuid);
            // Sem destino escolhido, a prévia parte da UF do emissor (dentro do estado).
            if (uuid && !destination) setDestination(options?.issuers.find((i) => i.uuid === uuid)?.uf ?? null);
          }}
        />
        <Select
          name="preview.product"
          label={P.product}
          options={productOptions}
          loading={optionsLoading}
          value={pick(productOptions, product)}
          onChange={(selected) => setProduct(read(selected))}
        />
        <Select
          name="preview.destination"
          label={P.destination}
          options={destinationOptions}
          loading={optionsLoading}
          value={pick(destinationOptions, destination)}
          onChange={(selected) => setDestination(read(selected))}
        />
      </SimpleGrid>
      {result}
    </Box>
  );
}
