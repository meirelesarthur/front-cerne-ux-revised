// src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProdutoFicha.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (07/12/2026; não portar enquanto a API não existir) — a FICHA do produto com cabeçalho fixo e abas, a
// mesma para detalhe (`/cadastros-base/produtos/:uuid/detalhe`), edição (`/:uuid`) e criação (`/novo`; duplicar abre
// `/novo?de=<uuid>`). Substitui, com `FISCAL_PROTOTYPE`, o formulário em 3 etapas e a página longa de detalhe
// (decisão do dono de 07/12/2026).
//
// Cabeçalho fixo (`RecordHeader` do kit): código, descrição, grupo, tipo de produto com a origem (Do grupo / Do
// produto), unidade de estoque, situação, completude para nota e última alteração; ações Editar, Duplicar e
// Desativar (detalhe) ou Cancelar e Salvar (edição e criação).
// Abas (`RecordTabList` do kit): Geral · Unidades e embalagens · Estoque e rastreio · Fornecedores (D-50) · Fiscal ·
// Agronômico (só defensivo, semente ou fertilizante, pela categoria) · Operações · Histórico. Na edição, cada aba
// mostra quantos erros tem depois da primeira tentativa de salvar; Salvar confere tudo e abre a primeira aba com
// erro. A tela recusa o mesmo que o simulador, com a mesma frase (`productRecordProblems`, `productFiscalProblems`).
// A classificação fiscal mudada é parâmetro fiscal: `ChangeSaveDialog` com o impacto (notas em digitação), a
// vigência e o motivo. A tributação padrão vem do grupo (D-51): o produto guarda só a exceção.
// Premissas revisáveis (PR-1 a PR-8) em `docs/ux/funcionalidades/produtos.md`.
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Box, Flex, Spinner, Stack, Tabs, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog';
import { FormSection } from '@/components/FormSection';
import { FormContainer } from '@/components/Layout/FormContainer';
import { QueryErrorState } from '@/components/QueryErrorState';
import { ChangeSaveDialog } from '@/components/ui/ChangeSaveDialog';
import { CompletenessIndicator } from '@/components/ui/CompletenessIndicator';
import type { ImpactItem } from '@/components/ui/ImpactPanel';
import { LastChange } from '@/components/ui/LastChange';
import { RecordHeader } from '@/components/ui/RecordHeader';
import { RecordTabList } from '@/components/ui/RecordTabList';
import { StatusTag } from '@/components/ui/StatusTag';
import { toaster } from '@/components/ui/toaster';
import { ValueOrigin } from '@/components/ui/ValueOrigin';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import { isValidGuid } from '@/utils/guid';
import {
  classificationChanges,
  EMPTY_PRODUCT_FISCAL,
  type ProductFiscalField,
  productFiscalCompleteness,
  productFiscalProblemMessages,
  productFiscalProblems,
  withGroupDefaults,
} from '@/utils/productFiscalCompleteness';
import {
  EMPTY_AGRONOMIC,
  EMPTY_STOCK,
  firstTabWithProblem,
  hasAgronomicTab,
  normalizeRecord,
  PRODUCT_RECORD_TABS,
  type ProductRecordData,
  productRecordProblems,
  type ProductRecordTab,
  tabProblemCounts,
} from '@/utils/productRecordRules';

import { countLabel, productFiscalProblemTexts } from '@/pages/Fiscal/prototype/fiscalTexts';
import {
  PRODUCT_FISCAL_CATALOG_KINDS,
  PRODUCTS_ROUTE,
  productFiscalQueryKey,
  useFiscalCatalogs,
} from '@/pages/Fiscal/prototype/productFiscalService';
import { RecordHistory } from '@/pages/Fiscal/prototype/RecordHistory';

import { ProductFiscalStep } from './ProductFiscalStep';
import { ProductFiscalSummary } from './ProductFiscalSummary';
import { ProductOperations, useProductFiscalLabels } from './productFiscalView';
import {
  AgronomicSection,
  GeneralSection,
  newRowKey,
  type RecordErrors,
  StockSection,
  SuppliersSection,
  UnitsSection,
} from './ProductRecordSections';
import {
  createProductRecord,
  getProductRecord,
  getProductRecordOptions,
  productRecordQueryKey,
  saveProductRecord,
  setProductEnabled,
} from './productRecordService';

const EMPTY_RECORD: ProductRecordData = {
  code: null,
  description: '',
  group_uuid: null,
  category_uuid: null,
  brand: null,
  reference: null,
  is_enabled: true,
  stock_unit: null,
  packagings: [],
  stock: { ...EMPTY_STOCK },
  suppliers: [],
  agronomic: { ...EMPTY_AGRONOMIC },
  fiscal: { ...EMPTY_PRODUCT_FISCAL },
};

/**
 * A cópia de outro produto (Duplicar): tudo, menos o código, com "(cópia)" na descrição. GTIN é de cada embalagem
 * de cada produto: a cópia nasce com "Sem GTIN" (premissa PR-4).
 */
function duplicateOf(data: ProductRecordData, suffix: string): ProductRecordData {
  return {
    ...data,
    code: null,
    description: `${data.description}${suffix}`.slice(0, 100),
    packagings: data.packagings.map((p) => ({ ...p, key: newRowKey('pk'), gtin_mode: 'none', gtin: null })),
    stock: { ...data.stock, farms: data.stock.farms.map((f) => ({ ...f, key: newRowKey('fm') })) },
    suppliers: data.suppliers.map((s) => ({ ...s, key: newRowKey('sp') })),
    agronomic: { ...data.agronomic, active_ingredients: data.agronomic.active_ingredients.map((i) => ({ ...i, key: newRowKey('ia') })) },
  };
}

type Mode = 'view' | 'edit' | 'create';

export default function ProdutoFicha() {
  const { productId } = useParams<{ productId: string }>();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { languageGB } = useLanguage();
  const { can } = usePermissions();
  const text = languageGB.productRecord;
  const fiscalText = languageGB.productFiscal;
  const { types, fieldLabel } = useProductFiscalLabels();

  const hasUuid = isValidGuid(productId);
  const mode: Mode = !hasUuid ? 'create' : location.pathname.endsWith('/detalhe') ? 'view' : 'edit';
  const sourceUuid = mode === 'create' && isValidGuid(searchParams.get('de') ?? undefined) ? searchParams.get('de') : null;
  const editing = mode !== 'view';
  const canEdit = can('products_edit');
  const canCreate = can('products_create');

  useEffect(() => {
    if (productId && !isValidGuid(productId)) navigate(PRODUCTS_ROUTE, { replace: true });
  }, [productId, navigate]);

  const optionsQuery = useQuery({
    queryKey: [productRecordQueryKey.options],
    queryFn: getProductRecordOptions,
    refetchOnWindowFocus: false,
  });
  const options = optionsQuery.data;
  const loadUuid = hasUuid ? (productId as string) : sourceUuid;
  const recordQuery = useQuery({
    queryKey: [productRecordQueryKey.record, loadUuid],
    queryFn: () => getProductRecord(loadUuid as string),
    enabled: !!loadUuid,
    refetchOnWindowFocus: false,
  });
  const { entries, loading: entriesLoading } = useFiscalCatalogs(PRODUCT_FISCAL_CATALOG_KINDS);

  const [draft, setDraft] = useState<ProductRecordData | null>(loadUuid ? null : EMPTY_RECORD);
  const [tab, setTab] = useState<ProductRecordTab>('general');
  const [submitted, setSubmitted] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Carrega a ficha (ou a cópia, ao duplicar) quando chega; trocar de modo (detalhe → edição) recomeça da gravada.
  useEffect(() => {
    if (!loadUuid) {
      setDraft(EMPTY_RECORD);
      return;
    }
    if (recordQuery.data) {
      setDraft(sourceUuid ? duplicateOf(recordQuery.data.data, text.copySuffix) : recordQuery.data.data);
      setSubmitted(false);
    }
  }, [recordQuery.data, loadUuid, sourceUuid, mode, text.copySuffix]);

  const original = hasUuid ? recordQuery.data?.data : undefined;
  const data = draft ?? EMPTY_RECORD;

  const group = options?.groups.find((g) => g.uuid === data.group_uuid) ?? null;
  const defaults = { product_type: group?.product_type ?? null, taxation: group?.taxation ?? null };
  const category = options?.categories.find((c) => c.uuid === data.category_uuid && c.group_uuid === data.group_uuid) ?? null;
  const agroKind = category?.agro_kind ?? null;
  const effective = withGroupDefaults(data.fiscal, defaults);
  const completeness = productFiscalCompleteness(effective, entries);

  // Conferência da ficha inteira (as mesmas regras do simulador).
  const errors: RecordErrors = useMemo(() => {
    const context = {
      agroKind,
      warehouseFarm: (uuid: string) => options?.warehouses.find((w) => w.uuid === uuid)?.farm_uuid ?? null,
      costCenterFarm: (uuid: string) => options?.cost_centers.find((c) => c.uuid === uuid)?.farm_uuid ?? null,
    };
    const record = productRecordProblems(data, context);
    const messages: RecordErrors = Object.fromEntries(Object.entries(record).map(([key, problem]) => [key, text.problems[problem]]));
    const fiscal = productFiscalProblemMessages(
      effective,
      productFiscalProblems(effective, entries),
      productFiscalProblemTexts(fiscalText, languageGB.fiscalKit),
      entries
    );
    for (const [field, message] of Object.entries(fiscal)) if (message) messages[`fiscal.${field}`] = message as string;
    return messages;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, agroKind, options, entries, effective, text, fiscalText]);
  const shownErrors: RecordErrors = editing && submitted ? errors : {};
  const counts = tabProblemCounts(Object.keys(shownErrors));
  const fiscalErrors = Object.fromEntries(
    Object.entries(shownErrors)
      .filter(([key]) => key.startsWith('fiscal.'))
      .map(([key, message]) => [key.slice('fiscal.'.length), message])
  ) as Partial<Record<ProductFiscalField, string>>;

  const tabs = PRODUCT_RECORD_TABS.filter((value) => value !== 'agronomic' || hasAgronomicTab(agroKind)).map((value) => ({
    value,
    label: text.tabs[value],
    errorCount: counts[value],
  }));
  useEffect(() => {
    if (tab === 'agronomic' && !hasAgronomicTab(agroKind)) setTab('general');
  }, [tab, agroKind]);

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: [productRecordQueryKey.record] });
    await queryClient.invalidateQueries({ queryKey: [productFiscalQueryKey.list] });
    await queryClient.invalidateQueries({ queryKey: [productFiscalQueryKey.fiscal] });
    await queryClient.invalidateQueries({ queryKey: [productFiscalQueryKey.sources] });
    await queryClient.invalidateQueries({ queryKey: ['prototype-change-log'] });
  };

  const persist = async (input: { reason: string | null; effective_from: string | null }): Promise<string | null> => {
    setSaving(true);
    try {
      const payload = { data: normalizeRecord(data, agroKind), ...input };
      const saved = mode === 'create' ? await createProductRecord(payload) : await saveProductRecord(productId as string, payload);
      await refresh();
      toaster.success({ title: mode === 'create' ? text.save.createdToast : text.save.savedToast });
      setConfirmOpen(false);
      navigate(`${PRODUCTS_ROUTE}/${saved.uuid}/detalhe`, { replace: mode !== 'create' });
      return null;
    } catch (error) {
      const message = extractApiErrorMessage(error) ?? text.save.fixBefore;
      if (!confirmOpen) toaster.error({ title: text.actions.save, description: message });
      return message;
    } finally {
      setSaving(false);
    }
  };

  const save = async () => {
    setSubmitted(true);
    const keys = Object.keys(errors);
    if (keys.length > 0) {
      setTab(firstTabWithProblem(keys) ?? 'general');
      toaster.error({ title: text.actions.save, description: text.save.fixBefore });
      return;
    }
    // A classificação mudada (ou a troca de grupo, que muda o que vale) é parâmetro fiscal: motivo e vigência.
    const fiscalChanged =
      mode === 'edit' && !!original && (classificationChanges(original.fiscal, data.fiscal).length > 0 || original.group_uuid !== data.group_uuid);
    if (fiscalChanged) {
      setConfirmOpen(true);
      return;
    }
    await persist({ reason: null, effective_from: null });
  };

  const cancel = () => {
    if (mode === 'create') navigate(PRODUCTS_ROUTE);
    else navigate(`${PRODUCTS_ROUTE}/${productId}/detalhe`, { replace: true });
  };

  const toggleEnabled = async (isEnabled: boolean) => {
    try {
      await setProductEnabled(productId as string, isEnabled);
      await refresh();
      toaster.success({ title: isEnabled ? text.save.activatedToast : text.save.deactivatedToast });
    } catch (error) {
      toaster.error({ title: text.actions.deactivate, description: extractApiErrorMessage(error) ?? '' });
    } finally {
      setDeactivateOpen(false);
    }
  };

  const drafts = recordQuery.data && hasUuid ? recordQuery.data.draft_invoices : 0;
  const impact: ImpactItem[] = drafts
    ? [{ key: 'drafts', label: countLabel(drafts, fiscalText.save.draftsOne, fiscalText.save.draftsMany), count: drafts }]
    : [];

  const loading = optionsQuery.isLoading || (!!loadUuid && recordQuery.isLoading) || !draft;
  const queryError = optionsQuery.isError ? optionsQuery : recordQuery.isError ? recordQuery : null;

  const typeOwn = !!data.fiscal.product_type && !!defaults.product_type;
  const header = (
    <RecordHeader
      eyebrow={`${text.header.code} ${mode === 'create' ? '—' : (recordQuery.data?.data.code ?? '—')}`}
      title={data.description.trim() || text.header.newProduct}
      status={
        mode !== 'create' && (
          <StatusTag
            size="sm"
            label={data.is_enabled ? text.status.active : text.status.inactive}
            color={data.is_enabled ? 'green.600' : 'semanticNeutral.400'}
          />
        )
      }
      items={[
        { key: 'group', label: text.header.group, value: group?.description ?? '—' },
        {
          key: 'type',
          label: text.header.productType,
          value: effective.product_type ? (
            <Flex align="center" gap={2} wrap="wrap">
              <Text>{types[effective.product_type]}</Text>
              {defaults.product_type && (typeOwn ? <ValueOrigin origin="product" /> : <ValueOrigin origin="group" name={group?.description} />)}
            </Flex>
          ) : (
            '—'
          ),
        },
        { key: 'unit', label: text.header.stockUnit, value: data.stock_unit ?? '—' },
      ]}
      aside={
        <>
          <Stack gap={1}>
            <Text fontSize="xs" color="fg.muted">
              {text.header.invoice}
            </Text>
            <CompletenessIndicator
              loading={entriesLoading}
              missing={completeness.missing.map(fieldLabel)}
              notApplicableLabel={completeness.status === 'not_applicable' ? fiscalText.list.notIssuing : undefined}
            />
          </Stack>
          {mode !== 'create' && (
            <Stack gap={1}>
              <Text fontSize="xs" color="fg.muted">
                {text.header.lastChange}
              </Text>
              <LastChange at={recordQuery.data?.updated_at} by={recordQuery.data?.updated_by} />
            </Stack>
          )}
        </>
      }
      actions={
        editing ? (
          <>
            <Button title={text.actions.cancel} variant="secondary" type="button" onClick={cancel} disabled={saving} />
            <Button title={text.actions.save} type="button" onClick={() => void save()} loading={saving} disabled={saving || loading} />
          </>
        ) : (
          <>
            {canCreate && (
              <Button
                title={text.actions.duplicate}
                variant="secondary"
                type="button"
                onClick={() => navigate(`${PRODUCTS_ROUTE}/novo?de=${productId}`)}
              />
            )}
            {canEdit &&
              (data.is_enabled ? (
                <Button title={text.actions.deactivate} variant="ghost_danger" type="button" onClick={() => setDeactivateOpen(true)} />
              ) : (
                <Button title={text.actions.activate} variant="secondary" type="button" onClick={() => void toggleEnabled(true)} />
              ))}
            {canEdit && <Button title={text.actions.edit} type="button" onClick={() => navigate(`${PRODUCTS_ROUTE}/${productId}`)} />}
          </>
        )
      }
    >
      <RecordTabList tabs={tabs} errorLabel={(count) => countLabel(count, text.tabErrorsOne, text.tabErrorsMany)} />
    </RecordHeader>
  );

  const sectionProps = { data, onChange: setDraft, errors: shownErrors, options, readOnly: !editing };

  return (
    <FormContainer title={fiscalText.list.pageTitle} fullBleed>
      <Box h="100%" overflowY="auto" px={5} pb={8} data-testid="product-record">
        {queryError && (
          <Box pt={4}>
            <QueryErrorState error={queryError.error} onRetry={() => queryError.refetch()} isRetrying={queryError.isFetching} />
          </Box>
        )}
        {!queryError && loading && (
          <Flex justify="center" py={16}>
            <Spinner />
          </Flex>
        )}
        {!queryError && !loading && (
          <Tabs.Root value={tab} onValueChange={(details: { value: string }) => setTab(details.value as ProductRecordTab)} variant="outline">
            {header}
            <Box pt={5}>
              <Tabs.Content value="general">
                <GeneralSection {...sectionProps} />
              </Tabs.Content>
              <Tabs.Content value="units">
                <UnitsSection
                  {...sectionProps}
                  entries={entries}
                  entriesLoading={entriesLoading}
                  groupTaxation={defaults.taxation}
                  groupName={group?.description ?? null}
                />
              </Tabs.Content>
              <Tabs.Content value="stock">
                <StockSection {...sectionProps} agroKind={agroKind} />
              </Tabs.Content>
              <Tabs.Content value="suppliers">
                <SuppliersSection {...sectionProps} />
              </Tabs.Content>
              <Tabs.Content value="fiscal">
                {editing ? (
                  <ProductFiscalStep
                    value={data.fiscal}
                    onChange={(fiscal) => setDraft({ ...data, fiscal })}
                    groupType={defaults.product_type}
                    groupTaxation={defaults.taxation}
                    groupName={group?.description ?? null}
                    errors={fiscalErrors}
                    entries={entries}
                    entriesLoading={entriesLoading}
                    productUuid={hasUuid ? productId : undefined}
                    omitFields={['tax_unit']}
                    showOperations={false}
                  />
                ) : (
                  <ProductFiscalSummary productUuid={productId as string} showOperations={false} showHistory={false} />
                )}
              </Tabs.Content>
              {agroKind && (
                <Tabs.Content value="agronomic">
                  <AgronomicSection {...sectionProps} agroKind={agroKind} />
                </Tabs.Content>
              )}
              <Tabs.Content value="operations">
                <FormSection title={fiscalText.step.sections.operations} hint={fiscalText.hints.operations}>
                  <ProductOperations productType={effective.product_type} />
                </FormSection>
              </Tabs.Content>
              <Tabs.Content value="history">
                {hasUuid ? (
                  <RecordHistory area="product_fiscal" recordUuid={productId as string} fieldLabels={fiscalText.fields as unknown as Record<string, string>} />
                ) : (
                  <Text fontSize="md" color="fg.muted">
                    —
                  </Text>
                )}
              </Tabs.Content>
            </Box>
          </Tabs.Root>
        )}
      </Box>

      <ChangeSaveDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        area="product_fiscal"
        title={text.save.title}
        confirmLabel={text.save.confirm}
        cancelLabel={text.save.cancel}
        impact={impact}
        impactLoading={recordQuery.isLoading}
        onConfirm={(input) => persist({ reason: input.reason, effective_from: input.effective_from })}
      />
      <DeleteConfirmDialog
        isOpen={deactivateOpen}
        onClose={() => setDeactivateOpen(false)}
        onConfirm={() => void toggleEnabled(false)}
        title={text.save.deactivateTitle}
        description={text.save.deactivateDescription}
        confirmButtonText={text.save.deactivateConfirm}
        hideQuestionMark
        tone="warning"
      />
    </FormContainer>
  );
}
