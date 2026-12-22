// src/pages/Fiscal/NfeEmitidas/prototype/NfeItemCard.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F6, 03/12/2026; não portar enquanto a API não existir) — um item da NF-e (T-10, ESP-15
// regras 2, 3 e 5): quantidade, valor e total; produto que a Operação não permite com o aviso; a completude do
// produto para nota (C-10) com "Completar produto"; o resumo fiscal em UMA linha (CFOP e tributos) com a origem
// (C-01) e "Ver detalhes fiscais"; e as mensagens montadas para o item, com o limite de caracteres.
// -----------------------------------------------------------------------------

import { Box, Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { MoneyInput } from '@/components/Form/MoneyInput';
import { NumberInput } from '@/components/Form/NumberInput';
import { Badge } from '@/components/ui/Badge';
import { CompletenessIndicator } from '@/components/ui/CompletenessIndicator';
import { ValueOrigin } from '@/components/ui/ValueOrigin';

import { useLanguage } from '@/hooks/useLanguage';

import { NOTE_MESSAGE_ITEM_LIMIT } from '@/utils/noteMessages';

import type {
  NfeDraftItem,
  NfeResolvedItem,
  NfeResolvedValue,
} from '@/pages/Fiscal/prototype/nfeService';

import { NfeItemTaxPendencies } from './NfeItemIbsCbsSection';
import { fill, money, quantityBr } from './nfeView';

/**
 * A etiqueta única do resumo: alterado vence; depois a exceção fiscal (07/12/2026, decisão do dono: a exceção vale
 * na nota), a Operação (com a UF), o produto e, quando nada é do produto, o grupo.
 */
function summaryOrigin(values: NfeResolvedValue[]) {
  const changed = values.find((v) => v.origin === 'changed');
  if (changed) return <ValueOrigin origin="changed" changedBy={changed.override?.by ?? null} />;
  const exception = values.find((v) => v.origin === 'exception');
  if (exception) return <ValueOrigin origin="exception" name={exception.exception?.name ?? null} />;
  const operation = values.find((v) => v.origin === 'operation');
  if (operation) return <ValueOrigin origin="operation" uf={operation.uf} />;
  // 22/12/2026: na NF-e de devolução, o CST vem da Operação de devolução.
  const returnOperation = values.find((v) => v.origin === 'return_operation');
  if (returnOperation) return <ValueOrigin origin="return_operation" uf={returnOperation.uf} />;
  if (values.length > 0 && values.every((v) => v.origin === 'group')) return <ValueOrigin origin="group" />;
  return <ValueOrigin origin="product" />;
}

const filled = (value: unknown) =>
  value !== null && value !== undefined && String(value).trim() !== '';

export interface NfeItemCardProps {
  item: NfeResolvedItem;
  draft: NfeDraftItem | null;
  editable: boolean;
  /** Rótulos do que falta no produto (já traduzidos). */
  missing: string[];
  /** A nota tem Operação escolhida (sem ela, não há aviso de produto não permitido). */
  hasOperation: boolean;
  canCompleteProduct: boolean;
  onChange: (patch: Partial<NfeDraftItem>) => void;
  onRemove: () => void;
  onDetails: () => void;
  onCompleteProduct: () => void;
}

export function NfeItemCard({
  item,
  draft,
  editable,
  missing,
  hasOperation,
  canCompleteProduct,
  onChange,
  onRemove,
  onDetails,
  onCompleteProduct,
}: NfeItemCardProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.nfeEmission;
  const F = text.fields;
  const I = text.item;
  const M = text.emission;

  const tax = (field: string) => item.taxes.find((t) => t.field === field)?.value;
  const icmsCode = filled(tax('icms_csosn')) ? tax('icms_csosn') : tax('icms_cst');
  const rate = tax('icms_rate');
  const parts = [
    filled(item.cfop.value) ? `${F.cfop} ${item.cfop.value}` : null,
    filled(icmsCode)
      ? `${M.icms} ${icmsCode}${filled(rate) ? ` · ${fill(I.rate, { rate: String(rate).replace('.', ',') })}` : ''}`
      : null,
    filled(tax('pis_cst')) ? `${M.pis} ${tax('pis_cst')}` : null,
    filled(tax('cofins_cst')) ? `${M.cofins} ${tax('cofins_cst')}` : null,
  ].filter(Boolean);

  const notAllowed = hasOperation && !item.accepted;
  const notIssuing = !item.issues_invoice;
  const overLimit = item.message_over_limit;

  return (
    <Box
      id={`nfe-item-${item.key}`}
      borderWidth="1px"
      borderColor={notAllowed || notIssuing ? 'feedBack.errorMain' : 'semanticNeutral.200'}
      borderRadius="lg"
      p={4}
      bg="cardBG"
    >
      <Stack gap={3}>
        <Flex justify="space-between" align="flex-start" gap={3} wrap="wrap">
          <Stack gap={1} minW={0} flex="1">
            <Text fontSize="sm" color="fg.muted">
              {fill(I.title, { position: item.position })}
            </Text>
            <Text fontWeight="semibold" lineClamp="2">
              {item.product_code
                ? `${item.product_code} · ${item.product_name}`
                : item.product_name}
            </Text>
          </Stack>
          <Flex gap={2} align="center" wrap="wrap" justify="flex-end">
            {notAllowed && <Badge label={I.notAllowed} variant="danger" />}
            {!notAllowed && notIssuing && (
              <Badge label={fill(I.notIssuing, { product: item.product_name })} variant="danger" />
            )}
            {!notAllowed && !notIssuing && <CompletenessIndicator missing={missing} />}
            {missing.length > 0 && canCompleteProduct && editable && (
              <Button
                title={text.actions.completeProduct}
                variant="ghost"
                size="sm"
                type="button"
                onClick={onCompleteProduct}
              />
            )}
            {editable && (
              <Button
                title={text.actions.removeItem}
                variant="ghost_danger"
                size="sm"
                type="button"
                onClick={onRemove}
              />
            )}
          </Flex>
        </Flex>

        {notAllowed && (
          <Text fontSize="sm" color="feedBack.errorMain">
            {`${fill(I.notAllowedReason, { product: item.product_name })} ${I.notAllowedNext}`}
          </Text>
        )}

        {editable && draft ? (
          <SimpleGrid columns={{ base: 1, md: 3 }} gap={4} alignItems="start">
            <NumberInput
              name={`items.${item.key}.quantity`}
              label={F.quantity}
              isRequired
              decimalPlaces={3}
              value={draft.quantity || null}
              onValueChange={(value) => onChange({ quantity: value ?? 0 })}
            />
            <MoneyInput
              name={`items.${item.key}.unit_price`}
              label={F.unitPrice}
              isRequired
              value={draft.unit_price || null}
              onValueChange={(value) => onChange({ unit_price: value })}
            />
            <Stack gap={1}>
              <Text fontSize="md" fontWeight="medium">
                {F.itemTotal}
              </Text>
              <Text fontSize="xl" css={{ fontVariantNumeric: 'tabular-nums' }} py={2}>
                {money(item.total)}
              </Text>
            </Stack>
          </SimpleGrid>
        ) : (
          <Flex gap={6} wrap="wrap" fontSize="md">
            <Text>
              <Text as="span" color="fg.muted">{`${F.quantity}: `}</Text>
              {`${quantityBr(item.quantity)} ${item.fiscal.tax_unit ?? ''}`.trim()}
            </Text>
            <Text>
              <Text as="span" color="fg.muted">{`${F.unitPrice}: `}</Text>
              {money(item.unit_price)}
            </Text>
            <Text fontWeight="semibold">
              <Text as="span" color="fg.muted" fontWeight="normal">{`${F.itemTotal}: `}</Text>
              {money(item.total)}
            </Text>
          </Flex>
        )}

        <Flex
          gap={3}
          align="center"
          wrap="wrap"
          borderTopWidth="1px"
          borderColor="semanticNeutral.200"
          pt={3}
        >
          <Text fontSize="sm" css={{ fontVariantNumeric: 'tabular-nums' }} minW={0}>
            {parts.length ? parts.join(' · ') : text.details.empty}
          </Text>
          {summaryOrigin([item.cfop, ...item.taxes])}
          <Button
            title={text.actions.fiscalDetails}
            variant="ghost"
            size="sm"
            type="button"
            onClick={onDetails}
          />
        </Flex>

        {/* 22/12/2026: pendências do motor no item (só aviso), como no resumo do item do front oficial. */}
        {!!item.pendencies?.length && <NfeItemTaxPendencies pendencies={item.pendencies} />}

        <Stack gap={1}>
          {item.messages.length ? (
            item.messages.map((message, index) => (
              <Text
                key={`${item.key}-m-${index}`}
                fontSize="sm"
                color="strongText"
                whiteSpace="pre-wrap"
              >
                {message}
              </Text>
            ))
          ) : (
            <Text fontSize="sm" color="fg.muted">
              {I.messagesEmpty}
            </Text>
          )}
          {item.messages.length > 0 && (
            <Text fontSize="xs" color={overLimit ? 'feedBack.errorMain' : 'fg.muted'}>
              {fill(I.messagesCount, {
                length: item.message_length,
                limit: NOTE_MESSAGE_ITEM_LIMIT,
              })}
            </Text>
          )}
        </Stack>
      </Stack>
    </Box>
  );
}
