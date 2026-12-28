// src/pages/Operacional/Appropriations/AppropriationViewSections.tsx
// -----------------------------------------------------------------------------
// Abas da VISUALIZAÇÃO do Apontamento (07/12/2026, pedido do dono: "não utiliza os inputs na versão de
// visualização que já desenhamos"). Padrão canônico das visualizações (DEC-286, `DetalheEntradaInsumos.tsx`,
// `ProdutoDetalhe.tsx`): os MESMOS campos e rótulos do formulário, em `InputReadOnly` na grade `columnsForm`,
// um cartão por lançamento (o mesmo cartão das abas do formulário). Sem tabela solta, sem uuid cru: o centro de
// custo saiu daqui (o detalhe só traz o uuid; ele aparece na etapa Apropriar).
//
// A aba "Registro de campo" (fotos e assinatura) é PROTÓTIPO (não portar): a API ainda não tem esses campos.
//
// 07/12/2026 — validação do que vem do app (PROTÓTIPO, não portar): aba Execução (`ExecutionView`), o previsto ao
// lado do realizado nos cartões de MO, máquinas e insumos (`PlannedValueField`, D4) e as rodadas de validação na
// linha do tempo das Movimentações (`appropriationHistory`).
// -----------------------------------------------------------------------------

import type { ReactNode } from 'react';

import { Box, Flex, Image, SimpleGrid, Text } from '@chakra-ui/react';

import { InputReadOnly } from '@/components/Form/InputReadOnly';
import { Textarea } from '@/components/Form/Textarea';
import { EventTimeline, type EventTimelineItem } from '@/components/ui/EventTimeline';
import { LocationField } from '@/components/ui/LocationField';
import { PlannedValueField } from '@/components/ui/PlannedValueField';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';

import { useLanguage } from '@/hooks/useLanguage';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';
import formatDate from '@/utils/formatDate';

import { columnsForm } from '@/constants/coluns-form';

import type {
  AppropriationEquipmentItemResponse,
  AppropriationLaborItemResponse,
  AppropriationMovement,
  AppropriationOccurrenceItemResponse,
  AppropriationProductionItemResponse,
  AppropriationStatusValue,
  AppropriationStockItemResponse,
} from '@/@types/v2/Appropriations';

import { APPROPRIATION_STATUS_META } from './appropriationStatus';
import type {
  AppropriationReviewDecision,
  PrototypeAppropriationExecution,
  PrototypeAppropriationExtras,
  PrototypeAppropriationReview,
} from './appropriationServiceTypeLayout';
import {
  appropriationHistory,
  executionDurationMinutes,
  formatVariancePct,
  plannedVsRealized,
  type QuantityEntry,
} from './appropriationValidation';

const NO_DATA = '—';

const num = (value: number | null | undefined, digits = 2) =>
  value === null || value === undefined
    ? NO_DATA
    : Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: digits });

const money = (value: number | null | undefined) =>
  value === null || value === undefined ? NO_DATA : formatCurrencyBRL(Number(value));

const unit = (m: { name?: string; description?: string } | null | undefined) => m?.description || m?.name || NO_DATA;

function useTexts() {
  const { languageGB } = useLanguage();
  const text = languageGB.appropriations.appropriation;
  return { form: text.form, detail: text.detail };
}

/**
 * Previsto de um lançamento (D4): o campo "Previsto" com a etiqueta da diferença. `null` quando o apontamento não
 * tem previsto para esse uuid (criado no web, ou lançamento fora do planejado).
 */
function usePlanned(planned: QuantityEntry[] | undefined, realized: QuantityEntry[]) {
  const { detail } = useTexts();
  const t = detail.planned;
  const rows = planned?.length ? plannedVsRealized(planned, realized) : [];
  return (uuid: string | null | undefined, digits: number, unitName?: string | null) => {
    const row = uuid ? rows.find((r) => r.uuid === uuid) : undefined;
    if (!row || row.planned === null) return null;
    const diffLabel =
      row.diffPct === null ? undefined : row.diffPct === 0 ? t.sameAsPlanned : t.variance.replace('{pct}', formatVariancePct(row.diffPct));
    return (
      <PlannedValueField
        label={t.label}
        value={`${num(row.planned, digits)}${unitName ? ` ${unitName}` : ''}`}
        diffPct={row.diffPct}
        diffLabel={diffLabel}
        hint={t.varianceHint}
      />
    );
  };
}

/** Cartão de um lançamento — mesmo desenho das abas do formulário, com o contorno do kit (`semanticNeutral.200`,
 *  o de `SimpleTable`/`EventTimeline`): o `border.subtle` do formulário não aparece neste tema. */
function ItemCard({ children }: { children: ReactNode }) {
  return (
    <Box p={4} border="1px solid" borderColor="semanticNeutral.200" borderRadius="lg" bg="cardBG">
      {children}
    </Box>
  );
}

function TabBody({ empty, count, children }: { empty: string; count: number; children: ReactNode }) {
  return (
    <Flex direction="column" gap={4} pt={4}>
      {count === 0 ? (
        <Text fontSize="sm" color="fg.muted">
          {empty}
        </Text>
      ) : (
        children
      )}
    </Flex>
  );
}

function PhotoGrid({ photos }: { photos: { url: string; caption?: string }[] }) {
  return (
    <Flex gap={3} wrap="wrap">
      {photos.map((p, index) => (
        <Box key={`${p.url.slice(-24)}-${index}`} w="160px">
          <Image src={p.url} alt={p.caption ?? ''} w="160px" h="100px" objectFit="cover" borderRadius="md" />
          {p.caption && (
            <Text fontSize="xs" color="fg.muted" mt={1} lineClamp="2">
              {p.caption}
            </Text>
          )}
        </Box>
      ))}
    </Flex>
  );
}

// ---- MO/Serviços -----------------------------------------------------------------------------------------

export function LaborView({ items, planned }: { items: AppropriationLaborItemResponse[]; planned?: QuantityEntry[] }) {
  const { form, detail } = useTexts();
  const f = form.labor.fields;
  const typeLabel = { employee: form.labor.typeOptions.employee, function: form.labor.typeOptions.function, provider: form.labor.typeOptions.provider };
  const plannedField = usePlanned(planned, items.map((r) => ({ uuid: r.person?.uuid, quantity: r.quantity })));
  return (
    <TabBody empty={detail.emptySection} count={items.length}>
      {items.map((row, index) => (
        <ItemCard key={`${row.person?.uuid}-${index}`}>
          <SimpleGrid columns={columnsForm.default} gap={4}>
            <InputReadOnly fontSize="md" label={f.type} value={typeLabel[row.type] ?? NO_DATA} />
            <InputReadOnly fontSize="md" label={f.executor} value={row.person?.name ?? NO_DATA} />
            <InputReadOnly fontSize="md" label={f.measurement} value={unit(row.measurement)} />
            <InputReadOnly fontSize="md" label={f.typePayment} value={row.type_payment_label ?? NO_DATA} />
            <InputReadOnly fontSize="md" label={f.quantity} value={num(row.quantity)} />
            {plannedField(row.person?.uuid, 2)}
            <InputReadOnly fontSize="md" label={f.totalQuantity} value={num(row.total_quantity)} />
            <InputReadOnly fontSize="md" label={f.amount} value={money(row.amount)} />
            <InputReadOnly fontSize="md" label={f.totalAmount} value={money(row.total_amount)} />
          </SimpleGrid>
        </ItemCard>
      ))}
    </TabBody>
  );
}

// ---- Máq/Implementos -------------------------------------------------------------------------------------

export function EquipmentView({ items, planned }: { items: AppropriationEquipmentItemResponse[]; planned?: QuantityEntry[] }) {
  const { form, detail } = useTexts();
  const f = form.equipment.fields;
  // Realizado = horímetro final − inicial (`quantity`).
  const plannedField = usePlanned(planned, items.map((r) => ({ uuid: r.equipment?.uuid, quantity: r.quantity })));
  return (
    <TabBody empty={detail.emptySection} count={items.length}>
      {items.map((row, index) => {
        const photos = [
          row.start_hour_photo_url ? { url: row.start_hour_photo_url, caption: f.startHourPhoto } : null,
          row.end_hour_photo_url ? { url: row.end_hour_photo_url, caption: f.endHourPhoto } : null,
        ].filter((p): p is { url: string; caption: string } => !!p);
        return (
          <ItemCard key={`${row.equipment?.uuid}-${index}`}>
            <SimpleGrid columns={columnsForm.default} gap={4}>
              <InputReadOnly fontSize="md" label={f.equipment} value={row.equipment?.description ?? NO_DATA} />
              <InputReadOnly fontSize="md" label={f.startHourMeter} value={num(row.start_hour_meter, 1)} />
              <InputReadOnly fontSize="md" label={f.endHourMeter} value={num(row.end_hour_meter, 1)} />
              {plannedField(row.equipment?.uuid, 1, row.measurement?.name)}
              <InputReadOnly fontSize="md" label={f.measurement} value={unit(row.measurement)} />
              <InputReadOnly fontSize="md" label={f.amount} value={money(row.total_amount)} />
            </SimpleGrid>
            {row.note && (
              <Box mt={4}>
                <Textarea name="note" label={f.note} value={row.note} rows={2} disabled readOnly />
              </Box>
            )}
            {photos.length > 0 && (
              <Box mt={4}>
                <PhotoGrid photos={photos} />
              </Box>
            )}
          </ItemCard>
        );
      })}
    </TabBody>
  );
}

// ---- Insumos ---------------------------------------------------------------------------------------------

export function StockView({ items, planned }: { items: AppropriationStockItemResponse[]; planned?: QuantityEntry[] }) {
  const { form, detail } = useTexts();
  const f = form.stock.fields;
  const plannedField = usePlanned(planned, items.map((r) => ({ uuid: r.product?.uuid, quantity: r.quantity })));
  return (
    <TabBody empty={detail.emptySection} count={items.length}>
      {items.map((row, index) => (
        <ItemCard key={`${row.product?.uuid}-${index}`}>
          <SimpleGrid columns={columnsForm.default} gap={4}>
            <InputReadOnly fontSize="md" label={f.warehouse} value={row.warehouse?.description ?? NO_DATA} />
            <InputReadOnly fontSize="md" label={f.product} value={row.product?.description ?? NO_DATA} />
            <InputReadOnly fontSize="md" label={f.measurement} value={unit(row.measurement)} />
            <InputReadOnly fontSize="md" label={f.quantity} value={num(row.quantity, 3)} />
            {plannedField(row.product?.uuid, 3)}
            <InputReadOnly fontSize="md" label={f.totalQuantity} value={num(row.total_quantity, 3)} />
          </SimpleGrid>
        </ItemCard>
      ))}
    </TabBody>
  );
}

// ---- Produção --------------------------------------------------------------------------------------------

export function ProductionView({
  items,
  warehouse,
}: {
  items: AppropriationProductionItemResponse[];
  warehouse: string | null | undefined;
}) {
  const { form, detail } = useTexts();
  const f = form.production.fields;
  // Matriz de Qualidade: os 13 percentuais, na ordem do formulário.
  const quality: { key: keyof AppropriationProductionItemResponse; label: string }[] = [
        { key: 'ph', label: f.ph },
        { key: 'phm', label: f.phm },
        { key: 'damaged', label: f.damaged },
        { key: 'burned', label: f.burned },
        { key: 'others', label: f.others },
        { key: 'impurities', label: f.impurities },
        { key: 'qb_impurities', label: f.qbImpurities },
        { key: 'moisture', label: f.moisture },
        { key: 'qb_moisture', label: f.qbMoisture },
        { key: 'rate', label: f.rate },
        { key: 'qb_technique', label: f.qbTechnique },
        { key: 'cleaning_drying', label: f.cleaningDrying },
        { key: 'broken', label: f.broken },
      ];
  return (
    <Flex direction="column" gap={4} pt={4}>
      <SimpleGrid columns={columnsForm.default} gap={4}>
        <InputReadOnly fontSize="md" label={form.fields.warehouseProduction} value={warehouse ?? NO_DATA} />
      </SimpleGrid>
      {items.length === 0 ? (
        <Text fontSize="sm" color="fg.muted">
          {detail.emptySection}
        </Text>
      ) : (
        items.map((row, index) => (
          <ItemCard key={`${row.product?.uuid}-${index}`}>
            <SimpleGrid columns={columnsForm.default} gap={4}>
              <InputReadOnly fontSize="md" label={f.product} value={row.product?.description ?? NO_DATA} />
              <InputReadOnly fontSize="md" label={f.measurement} value={unit(row.measurement)} />
              <InputReadOnly fontSize="md" label={f.quantity} value={num(row.quantity)} />
              <InputReadOnly fontSize="md" label={f.amount} value={money(row.amount)} />
              <InputReadOnly fontSize="md" label={f.total} value={money(row.total)} />
            </SimpleGrid>
            <Text fontSize="sm" fontWeight="semibold" color="fg.default" mt={5} mb={3}>
              {form.production.sections.quality}
            </Text>
            <SimpleGrid columns={columnsForm.fourColumns} gap={4}>
              {quality.map((q) => (
                <InputReadOnly fontSize="md" key={q.key} label={q.label} value={`${num(row[q.key] as number)} %`} />
              ))}
            </SimpleGrid>
            {row.note && (
              <Box mt={4}>
                <Textarea name="note" label={f.note} value={row.note} rows={2} disabled readOnly />
              </Box>
            )}
          </ItemCard>
        ))
      )}
    </Flex>
  );
}

// ---- Ocorrências -----------------------------------------------------------------------------------------

export function OccurrencesView({ items }: { items: AppropriationOccurrenceItemResponse[] }) {
  const { form, detail } = useTexts();
  const f = form.occurrences.fields;
  const t = detail.occurrence;
  return (
    <TabBody empty={detail.emptySection} count={items.length}>
      {items.map((row, index) => {
        // Sem tipo (ocorrência antiga) ou com tipo que pede diagnóstico: os campos de sempre.
        const withDiagnosis = !row.type || row.type.requires_diagnosis;
        return (
          <ItemCard key={row.uuid ?? index}>
            {row.type && (
              <SimpleGrid columns={columnsForm.default} gap={4} mb={4}>
                <InputReadOnly fontSize="md" label={form.occurrences.type} value={row.type.name} />
                <InputReadOnly
                  fontSize="md"
                  label={t.registeredAt}
                  value={row.registered_at ? formatDate(row.registered_at, 'dd/MM/yyyy HH:mm') : NO_DATA}
                />
                {row.type.allows_purchase_request && (
                  <InputReadOnly fontSize="md" label={t.purchaseRequest} value={row.purchase_request?.code ?? NO_DATA} />
                )}
                {row.resolved_at && <InputReadOnly fontSize="md" label={t.resolution} value={row.resolution ?? NO_DATA} />}
              </SimpleGrid>
            )}
            <SimpleGrid columns={columnsForm.threeColumns} gap={4}>
              <Textarea
                name="diagnosis"
                label={withDiagnosis ? f.diagnosis : form.occurrences.whatHappened}
                value={row.diagnosis ?? NO_DATA}
                rows={3}
                disabled
                readOnly
              />
              {withDiagnosis && (
                <Textarea name="recommendation" label={f.recommendation} value={row.recommendation ?? NO_DATA} rows={3} disabled readOnly />
              )}
              <InputReadOnly fontSize="md" label={f.priority} value={row.priority_label ?? NO_DATA} />
            </SimpleGrid>
            {!!row.items?.length && (
              <Box mt={4}>
                <SimpleTable
                  ariaLabel={t.items}
                  columns={[
                    { key: 'product', header: t.product },
                    { key: 'quantity', header: t.quantity, align: 'right' },
                  ]}
                  rows={row.items.map((missing) => ({
                    key: missing.product.uuid,
                    cells: {
                      product: missing.product.description,
                      quantity: `${num(missing.quantity)} ${missing.measurement ?? ''}`.trim(),
                    },
                  }))}
                />
              </Box>
            )}
            {row.images?.length > 0 && (
              <Box mt={4}>
                <PhotoGrid photos={row.images.map((image) => ({ url: image.url }))} />
              </Box>
            )}
          </ItemCard>
        );
      })}
    </TabBody>
  );
}

// ---- Registro de campo (protótipo) ------------------------------------------------------------------------

export function FieldRecordView({
  extras,
  minPhotos,
  requiresSignature,
}: {
  extras: PrototypeAppropriationExtras;
  minPhotos: number;
  requiresSignature: boolean;
}) {
  const { detail } = useTexts();
  const t = detail.fieldRecord;
  const photos = extras.field_photos ?? [];
  const signature = extras.signature ?? null;
  return (
    <Flex direction="column" gap={4} pt={4}>
      <SimpleGrid columns={columnsForm.default} gap={4}>
        {(minPhotos > 0 || photos.length > 0) && (
          <InputReadOnly fontSize="md"
            label={t.photos}
            value={t.photosCount.replace('{count}', String(photos.length)).replace('{min}', String(minPhotos))}
            isRequired={minPhotos > 0}
          />
        )}
        {(requiresSignature || signature) && (
          <>
            <InputReadOnly fontSize="md" label={t.signedBy} value={signature?.name ?? t.notSigned} isRequired={requiresSignature} />
            <InputReadOnly fontSize="md"
              label={t.signedAt}
              value={signature ? formatDate(signature.signed_at, 'dd/MM/yyyy HH:mm') : NO_DATA}
            />
          </>
        )}
      </SimpleGrid>
      {photos.length > 0 ? (
        <PhotoGrid photos={photos} />
      ) : (
        minPhotos > 0 && (
          <Text fontSize="sm" color="fg.muted">
            {t.photosEmpty}
          </Text>
        )
      )}
    </Flex>
  );
}

// ---- Execução (protótipo, 07/12/2026) ---------------------------------------------------------------------

export function ExecutionView({ execution }: { execution: PrototypeAppropriationExecution | null | undefined }) {
  const { detail } = useTexts();
  const t = detail.execution;
  const minutes = executionDurationMinutes(execution?.started_at, execution?.ended_at);
  const duration =
    minutes === null
      ? NO_DATA
      : t.durationValue.replace('{h}', String(Math.floor(minutes / 60))).replace('{m}', String(minutes % 60));
  const at = (value: string | null | undefined) => (value ? formatDate(value, 'dd/MM/yyyy HH:mm') : NO_DATA);
  return (
    <Flex direction="column" gap={6} pt={4}>
      <SimpleGrid columns={columnsForm.default} gap={6}>
        <InputReadOnly fontSize="md" label={t.executedBy} value={execution?.executed_by?.name ?? NO_DATA} />
        <InputReadOnly fontSize="md" label={t.startedAt} value={at(execution?.started_at)} />
        <InputReadOnly fontSize="md" label={t.endedAt} value={at(execution?.ended_at)} />
        <InputReadOnly fontSize="md" label={t.duration} value={duration} />
        <LocationField label={t.startLocation} point={execution?.start_location} mapLabel={t.viewOnMap} />
        <LocationField label={t.endLocation} point={execution?.end_location} mapLabel={t.viewOnMap} />
      </SimpleGrid>
      <SimpleGrid columns={columnsForm.twoColumns} gap={6}>
        <Textarea name="problems" label={t.problems} value={execution?.problems || NO_DATA} rows={3} disabled readOnly />
        <Textarea
          name="corrective_actions"
          label={t.correctiveActions}
          value={execution?.corrective_actions || NO_DATA}
          rows={3}
          disabled
          readOnly
        />
      </SimpleGrid>
    </Flex>
  );
}

// ---- Histórico -------------------------------------------------------------------------------------------

const STATUS_TOKEN: Record<AppropriationStatusValue, string> = {
  O: APPROPRIATION_STATUS_META.O.badgeColor,
  F: APPROPRIATION_STATUS_META.F.badgeColor,
  A: APPROPRIATION_STATUS_META.A.badgeColor,
  E: APPROPRIATION_STATUS_META.E.badgeColor,
  C: APPROPRIATION_STATUS_META.C.badgeColor,
  R: APPROPRIATION_STATUS_META.R.badgeColor,
  I: APPROPRIATION_STATUS_META.I.badgeColor,
};

/** Cor da decisão = cor da situação que ela produz (validado → F, correção → C, recusado → R). */
const DECISION_TOKEN: Record<AppropriationReviewDecision, string> = {
  validated: STATUS_TOKEN.F,
  correction: STATUS_TOKEN.C,
  rejected: STATUS_TOKEN.R,
};

export function MovementsView({
  movements,
  reviews,
  itemLabels,
}: {
  movements: AppropriationMovement[];
  reviews?: PrototypeAppropriationReview[];
  /** Rótulo de cada lançamento marcado na correção (chave de `reviewItemKey`). */
  itemLabels?: Record<string, string>;
}) {
  const { detail } = useTexts();
  const t = detail.movementsTable;
  const r = detail.reviews;
  const items: EventTimelineItem[] = appropriationHistory(movements, reviews).map((entry) => {
    const m = entry.movement;
    const review = entry.review;
    const who = review?.user?.name ?? m?.user?.name ?? NO_DATA;
    const color = review ? DECISION_TOKEN[review.decision] : m ? STATUS_TOKEN[m.current_status] : undefined;
    const reviewLines = review
      ? [
          review.reason,
          review.comment,
          review.items?.length
            ? r.items.replace('{items}', review.items.map((key) => itemLabels?.[key] ?? key).join(', '))
            : null,
        ].filter(Boolean)
      : [];
    return {
      key: entry.key,
      color,
      header: review ? (
        <StatusTag size="sm" label={r.decisions[review.decision]} color={color} />
      ) : (
        <StatusTag size="sm" label={m?.current_status_label ?? NO_DATA} color={color} />
      ),
      date: formatDate(entry.at, 'dd/MM/yyyy HH:mm'),
      meta: (
        <>
          <Text as="span" color="strongText" fontWeight="medium">
            {who}
          </Text>
          {review && ` · ${r.round.replace('{n}', String(review.round))}`}
          {review?.grade ? ` · ${r.grade.replace('{grade}', String(review.grade))}` : ''}
          {m?.previous_status_label && ` · ${t.previousStatus}: ${m.previous_status_label}`}
        </>
      ),
      description: review ? (
        reviewLines.length ? (
          <>
            {reviewLines.map((line, index) => (
              <Text as="span" display="block" key={index} fontSize="inherit">
                {line}
              </Text>
            ))}
          </>
        ) : undefined
      ) : (
        m?.observation || undefined
      ),
    };
  });
  return (
    <Box pt={4}>
      {items.length === 0 ? (
        <Text fontSize="sm" color="fg.muted">
          {t.empty}
        </Text>
      ) : (
        <EventTimeline items={items} ariaLabel={detail.sections.movements} />
      )}
    </Box>
  );
}
