// src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProdutoFicha.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (07/12/2026; não portar enquanto a API não existir) — a FICHA do produto com cabeçalho e abas, a
// mesma para detalhe (`/cadastros-base/produtos/:uuid/detalhe`), edição (`/:uuid`) e criação (`/novo`; duplicar abre
// `/novo?de=<uuid>`). Substitui, com `FISCAL_PROTOTYPE`, o formulário em 3 etapas e a página longa de detalhe
// (decisão do dono de 07/12/2026).
//
// Cabeçalho (`RecordHeader` do kit; rola com a página desde 07/12/2026, decisão do dono): código, descrição, grupo, tipo de produto com a origem (Do grupo / Do
// produto), unidade de estoque, situação, completude para nota e última alteração. As ações ficam no RODAPÉ fixo
// (`ActionFooter`; decisão do dono de 08/12/2026): Desativar (perigo) · Duplicar · Editar (detalhe) ou Cancelar ·
// Salvar (edição e criação).
// Abas (`RecordTabList` do kit): Geral · Unidades e embalagens · Estoque e rastreio · Fiscal · Códigos nos
// fornecedores (D-50; nome e lugar do front oficial desde 29/12/2026) · Agronômico (só defensivo, semente ou fertilizante, pela categoria) · Operações · Histórico. Na edição, cada aba
// mostra quantos erros tem depois da primeira tentativa de salvar; Salvar confere tudo e abre a primeira aba com
// erro. A tela recusa o mesmo que o simulador, com a mesma frase (`productRecordProblems`, `productFiscalProblems`).
// A classificação fiscal mudada é parâmetro fiscal: `ChangeSaveDialog` com o impacto (notas em digitação), a
// vigência e o motivo. A tributação padrão vem do grupo (D-51): o produto guarda só a exceção.
// Abas conforme o tipo de produto fiscal que vale e a categoria (`productRecordLayout`, PR-12): trocar o grupo ou o
// tipo recalcula as abas; os dados de aba escondida ficam como estão e os erros dela não impedem gravar.
// Premissas revisáveis (PR-1 a PR-12) em `docs/ux/funcionalidades/produtos.md`.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Box, Flex, Spinner, Stack, Tabs, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog';
import { FormContainer } from '@/components/Layout/FormContainer';
import { QueryErrorState } from '@/components/QueryErrorState';
import { ActionFooter } from '@/components/ui/ActionFooter';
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
import { classificationChanges } from '@/utils/productFiscalCompleteness';
import {
  firstTabWithProblem,
  normalizeRecord,
  type ProductRecordData,
  type ProductRecordTab,
} from '@/utils/productRecordRules';

import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';
import {
  PRODUCT_FISCAL_CATALOG_KINDS,
  PRODUCTS_ROUTE,
  productFiscalQueryKey,
  useFiscalCatalogs,
} from '@/pages/Fiscal/prototype/productFiscalService';

import { useProductFiscalLabels } from './productFiscalView';
import { EMPTY_RECORD, ProductRecordPanels, useProductRecordForm, useRecordTab } from './ProductRecordForm';
import { newRowKey } from './ProductRecordSections';
import {
  createProductRecord,
  getProductRecord,
  getProductRecordOptions,
  productRecordQueryKey,
  saveProductRecord,
  setProductEnabled,
} from './productRecordService';

/**
 * A cópia de outro produto (Duplicar): tudo, menos o código, com "(cópia)" na descrição. GTIN é de cada embalagem
 * de cada produto: a cópia nasce com "Sem GTIN" (premissa PR-4). O código no fornecedor também é de um produto só
 * (29/12/2026, front oficial): a cópia nasce sem códigos.
 */
function duplicateOf(data: ProductRecordData, suffix: string): ProductRecordData {
  return {
    ...data,
    code: null,
    description: `${data.description}${suffix}`.slice(0, 100),
    packagings: data.packagings.map((p) => ({
      ...p,
      key: newRowKey('pk'),
      gtin_mode: 'none',
      gtin: null,
    })),
    stock: { ...data.stock, farms: data.stock.farms.map((f) => ({ ...f, key: newRowKey('fm') })) },
    suppliers: [],
    agronomic: {
      ...data.agronomic,
      active_ingredients: data.agronomic.active_ingredients.map((i) => ({
        ...i,
        key: newRowKey('ia'),
      })),
    },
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
  const sourceUuid =
    mode === 'create' && isValidGuid(searchParams.get('de') ?? undefined) ? searchParams.get('de') : null;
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

  // O que vale, as abas conforme o tipo (PR-12) e a conferência da ficha inteira (as mesmas regras do simulador).
  const form = useProductRecordForm({ data, options, entries, showErrors: editing && submitted });
  const { group, defaults, agroKind, effective, completeness, layout, errors, tabs } = form;
  const [tab, setTab] = useRecordTab(form);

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
      const saved =
        mode === 'create' ? await createProductRecord(payload) : await saveProductRecord(productId as string, payload);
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
      setTab(firstTabWithProblem(keys, layout) ?? 'general');
      toaster.error({ title: text.actions.save, description: text.save.fixBefore });
      return;
    }
    // A classificação mudada (ou a troca de grupo, que muda o que vale) é parâmetro fiscal: motivo e vigência.
    const fiscalChanged =
      mode === 'edit' &&
      !!original &&
      (classificationChanges(original.fiscal, data.fiscal).length > 0 || original.group_uuid !== data.group_uuid);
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
      toaster.error({
        title: text.actions.deactivate,
        description: extractApiErrorMessage(error) ?? '',
      });
    } finally {
      setDeactivateOpen(false);
    }
  };

  const drafts = recordQuery.data && hasUuid ? recordQuery.data.draft_invoices : 0;
  const impact: ImpactItem[] = drafts
    ? [
        {
          key: 'drafts',
          label: countLabel(drafts, fiscalText.save.draftsOne, fiscalText.save.draftsMany),
          count: drafts,
        },
      ]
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
              {/* 08/12/2026 (dono): no cabeçalho, "Do grupo" repetia o Grupo ao lado; só a exceção aparece. */}
              {defaults.product_type && typeOwn && <ValueOrigin origin="product" />}
            </Flex>
          ) : (
            '—'
          ),
        },
        {
          key: 'unit',
          label: layout.unitInGeneral ? text.general.fields.unit : text.header.stockUnit,
          value: data.stock_unit ?? '—',
        },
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
    >
      <RecordTabList tabs={tabs} errorLabel={(count) => countLabel(count, text.tabErrorsOne, text.tabErrorsMany)} />
    </RecordHeader>
  );

  // Rodapé fixo (08/12/2026): ações da ficha no rodapé, juntas à direita — perigo à esquerda do grupo, principal na
  // ponta direita. "Voltar" é o X do `FormContainer`.
  const footer =
    queryError || loading ? undefined : (
      <ActionFooter>
        {editing ? (
          <>
            <Button title={text.actions.cancel} variant="secondary" type="button" onClick={cancel} disabled={saving} />
            <Button
              title={text.actions.save}
              type="button"
              onClick={() => void save()}
              loading={saving}
              disabled={saving || loading}
            />
          </>
        ) : (
          <>
            {canEdit &&
              (data.is_enabled ? (
                <Button
                  title={text.actions.deactivate}
                  variant="outline_danger"
                  type="button"
                  onClick={() => setDeactivateOpen(true)}
                />
              ) : (
                <Button
                  title={text.actions.activate}
                  variant="secondary"
                  type="button"
                  onClick={() => void toggleEnabled(true)}
                />
              ))}
            {canCreate && (
              <Button
                title={text.actions.duplicate}
                variant="secondary"
                type="button"
                onClick={() => navigate(`${PRODUCTS_ROUTE}/novo?de=${productId}`)}
              />
            )}
            {canEdit && (
              <Button
                title={text.actions.edit}
                type="button"
                onClick={() => navigate(`${PRODUCTS_ROUTE}/${productId}`)}
              />
            )}
          </>
        )}
      </ActionFooter>
    );

  return (
    <FormContainer title={fiscalText.list.pageTitle} fullBleed footer={footer}>
      <Box h="100%" overflowY="auto" px={5} pb={8} data-testid="product-record">
        {queryError && (
          <Box pt={4}>
            <QueryErrorState
              error={queryError.error}
              onRetry={() => queryError.refetch()}
              isRetrying={queryError.isFetching}
            />
          </Box>
        )}
        {!queryError && loading && (
          <Flex justify="center" py={16}>
            <Spinner />
          </Flex>
        )}
        {!queryError && !loading && (
          <Tabs.Root
            value={tab}
            onValueChange={(details: { value: string }) => setTab(details.value as ProductRecordTab)}
            variant="outline"
          >
            {header}
            <ProductRecordPanels
              form={form}
              data={data}
              onChange={setDraft}
              options={options}
              entries={entries}
              entriesLoading={entriesLoading}
              editing={editing}
              productUuid={hasUuid ? (productId as string) : undefined}
            />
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
