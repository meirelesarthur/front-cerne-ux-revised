// src/pages/CadastrosBase/Fornecedores/prototype/FornecedorFicha.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO (08/12/2026; não portar enquanto a API não existir) — a FICHA do fornecedor com cabeçalho e abas, a
// mesma para detalhe (`/cadastros-base/fornecedores/:uuid/detalhe`), edição (`/:uuid`) e criação (`/novo`).
// Substitui, com `FISCAL_PROTOTYPE`, o formulário de produção (decisão do dono de 08/12/2026).
//
// Cabeçalho (`RecordHeader` do kit, sem ficar fixo: rola com a página): código, razão social, situação, documento,
// cidade/UF, o que fornece e a última alteração. Ações no RODAPÉ fixo (`ActionFooter`; dono, 08/12/2026):
// Desativar/Ativar · Editar (detalhe) ou Cancelar · Salvar.
// Abas (`RecordTabList`): Geral · Endereços e contatos · Condições comerciais · Produtos fornecidos · Cotações e
// ordens · Dados bancários · Histórico. Regra do dono: nenhuma aba visível vazia — no detalhe, a aba sem conteúdo
// não aparece (`supplierRecordTabs`). "Produtos fornecidos" é a visão inversa da aba Fornecedores da ficha do
// produto (D-50) e "Cotações e ordens" sai dos pedidos de compra: a ficha só lê.
// Na edição, cada aba mostra quantos erros tem depois da primeira tentativa de salvar; Salvar confere tudo e abre
// a primeira aba com erro. A tela recusa o mesmo que o simulador, com a mesma frase (`supplierRecordProblems`).
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Box, Flex, Spinner, Stack, Tabs, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog';
import { FormContainer } from '@/components/Layout/FormContainer';
import { QueryErrorState } from '@/components/QueryErrorState';
import { ActionFooter } from '@/components/ui/ActionFooter';
import { LastChange } from '@/components/ui/LastChange';
import { RecordHeader } from '@/components/ui/RecordHeader';
import { RecordTabList } from '@/components/ui/RecordTabList';
import { StatusTag } from '@/components/ui/StatusTag';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import {
  EMPTY_SUPPLIER_RECORD,
  firstSupplierTabWithProblem,
  normalizeSupplierRecord,
  supplierMainCity,
  type SupplierRecordData,
  supplierRecordProblems,
  type SupplierRecordTab,
  supplierRecordTabs,
  supplierTabProblemCounts,
} from '@/utils/supplierRecordRules';

import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';

import {
  createSupplierRecord,
  getSupplierRecord,
  saveSupplierRecord,
  setSupplierEnabled,
  supplierRecordQueryKey,
  SUPPLIERS_ROUTE,
} from './supplierRecordService';
import {
  SupplierBankSection,
  SupplierCommercialSection,
  SupplierContactsSection,
  type SupplierErrors,
  SupplierGeneralSection,
  SupplierHistorySection,
  SupplierProductsSection,
  SupplierPurchasesSection,
} from './SupplierRecordSections';

type Mode = 'view' | 'edit' | 'create';

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export default function FornecedorFicha() {
  const { providerUuid } = useParams<{ providerUuid: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { languageGB } = useLanguage();
  const { can } = usePermissions();
  const text = languageGB.supplierRecord;

  const mode: Mode = !providerUuid ? 'create' : location.pathname.endsWith('/detalhe') ? 'view' : 'edit';
  const editing = mode !== 'view';
  const canEdit = can('providers_edit');

  const recordQuery = useQuery({
    queryKey: [supplierRecordQueryKey.record, providerUuid],
    queryFn: () => getSupplierRecord(providerUuid as string),
    enabled: !!providerUuid,
    refetchOnWindowFocus: false,
  });
  const detail = recordQuery.data;

  const [draft, setDraft] = useState<SupplierRecordData | null>(providerUuid ? null : clone(EMPTY_SUPPLIER_RECORD));
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [tab, setTab] = useState<SupplierRecordTab>('general');

  // Carrega a ficha quando chega; trocar de modo (detalhe → edição) recomeça da gravada.
  useEffect(() => {
    if (!providerUuid) {
      setDraft(clone(EMPTY_SUPPLIER_RECORD));
      return;
    }
    if (detail) {
      setDraft(clone(detail.data));
      setSubmitted(false);
    }
  }, [detail, providerUuid, mode]);

  const data = draft ?? EMPTY_SUPPLIER_RECORD;

  // Conferência da ficha inteira (as mesmas regras do simulador).
  const errors: SupplierErrors = useMemo(
    () =>
      Object.fromEntries(Object.entries(supplierRecordProblems(data)).map(([key, problem]) => [key, text.problems[problem]])),
    [data, text]
  );
  const shownErrors: SupplierErrors = editing && submitted ? errors : {};
  const counts = supplierTabProblemCounts(Object.keys(shownErrors));

  // Abas: no detalhe, só as que têm conteúdo (nenhuma aba visível vazia).
  const tabValues = supplierRecordTabs(mode, data, {
    products: detail?.products.length ?? 0,
    purchases: (detail?.purchases.quotations.length ?? 0) + (detail?.purchases.orders.length ?? 0),
    history: detail?.history.length ?? 0,
  });
  const tabs = tabValues.map((value) => ({ value, label: text.tabs[value], errorCount: counts[value] }));
  const shown = tabValues.includes(tab);
  useEffect(() => {
    if (!shown) setTab('general');
  }, [shown]);

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: [supplierRecordQueryKey.record] });
    await queryClient.invalidateQueries({ queryKey: [supplierRecordQueryKey.list] });
  };

  const save = async () => {
    setSubmitted(true);
    const keys = Object.keys(errors);
    if (keys.length > 0) {
      setTab(firstSupplierTabWithProblem(keys) ?? 'general');
      toaster.error({ title: text.actions.save, description: text.save.fixBefore });
      return;
    }
    setSaving(true);
    try {
      const payload = normalizeSupplierRecord(data);
      const saved = mode === 'create' ? await createSupplierRecord(payload) : await saveSupplierRecord(providerUuid as string, payload);
      await refresh();
      toaster.success({ title: mode === 'create' ? text.save.createdToast : text.save.savedToast });
      navigate(`${SUPPLIERS_ROUTE}/${saved.uuid}/detalhe`, { replace: mode !== 'create' });
    } catch (error) {
      toaster.error({ title: text.actions.save, description: extractApiErrorMessage(error) ?? text.save.fixBefore });
    } finally {
      setSaving(false);
    }
  };

  const cancel = () => {
    if (mode === 'create') navigate(SUPPLIERS_ROUTE);
    else navigate(`${SUPPLIERS_ROUTE}/${providerUuid}/detalhe`, { replace: true });
  };

  const toggleEnabled = async (isEnabled: boolean) => {
    try {
      await setSupplierEnabled(providerUuid as string, isEnabled);
      await refresh();
      toaster.success({ title: isEnabled ? text.save.activatedToast : text.save.deactivatedToast });
    } catch (error) {
      toaster.error({ title: text.actions.deactivate, description: extractApiErrorMessage(error) ?? '' });
    } finally {
      setDeactivateOpen(false);
    }
  };

  const loading = (!!providerUuid && recordQuery.isLoading) || !draft;
  const sectionProps = { data, onChange: setDraft, errors: shownErrors, readOnly: !editing };

  const header = (
    <RecordHeader
      eyebrow={`${text.header.code} ${mode === 'create' ? '—' : (detail?.data.code ?? '—')}`}
      title={data.name.trim() || text.header.newSupplier}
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
        { key: 'document', label: data.person === 'PJ' ? text.general.fields.cnpj : text.general.fields.cpf, value: data.document ?? '—' },
        { key: 'city', label: text.header.city, value: supplierMainCity(data) ?? '—' },
        {
          key: 'categories',
          label: text.header.categories,
          value: data.categories.map((c) => text.categories[c]).join(', ') || '—',
        },
      ]}
      aside={
        mode !== 'create' && (
          <Stack gap={1}>
            <Text fontSize="xs" color="fg.muted">
              {text.header.lastChange}
            </Text>
            <LastChange at={detail?.updated_at} by={detail?.updated_by} />
          </Stack>
        )
      }
    >
      <RecordTabList tabs={tabs} errorLabel={(count) => countLabel(count, text.tabErrorsOne, text.tabErrorsMany)} />
    </RecordHeader>
  );

  // Rodapé fixo (08/12/2026): ações da ficha no rodapé, juntas à direita — perigo à esquerda do grupo, principal na
  // ponta direita. "Voltar" é o X do `FormContainer`.
  const footerActions = recordQuery.isError || loading ? null : editing ? (
    <>
      <Button title={text.actions.cancel} variant="secondary" type="button" onClick={cancel} disabled={saving} />
      <Button title={text.actions.save} type="button" onClick={() => void save()} loading={saving} disabled={saving || loading} />
    </>
  ) : canEdit ? (
    <>
      {data.is_enabled ? (
        <Button title={text.actions.deactivate} variant="outline_danger" type="button" onClick={() => setDeactivateOpen(true)} />
      ) : (
        <Button title={text.actions.activate} variant="secondary" type="button" onClick={() => void toggleEnabled(true)} />
      )}
      <Button title={text.actions.edit} type="button" onClick={() => navigate(`${SUPPLIERS_ROUTE}/${providerUuid}`)} />
    </>
  ) : null;

  return (
    <FormContainer
      title={text.list.pageTitle}
      fullBleed
      footer={footerActions ? <ActionFooter>{footerActions}</ActionFooter> : undefined}
    >
      <Box h="100%" overflowY="auto" px={5} pb={8} data-testid="supplier-record">
        {recordQuery.isError && (
          <Box pt={4}>
            <QueryErrorState error={recordQuery.error} onRetry={() => recordQuery.refetch()} isRetrying={recordQuery.isFetching} />
          </Box>
        )}
        {!recordQuery.isError && loading && (
          <Flex justify="center" py={16}>
            <Spinner />
          </Flex>
        )}
        {!recordQuery.isError && !loading && (
          <Tabs.Root
            value={tab}
            onValueChange={(details: { value: string }) => setTab(details.value as SupplierRecordTab)}
            variant="outline"
          >
            {header}
            <Box pt={5}>
              <Tabs.Content value="general">
                <SupplierGeneralSection {...sectionProps} />
              </Tabs.Content>
              {tabValues.includes('contacts') && (
                <Tabs.Content value="contacts">
                  <SupplierContactsSection {...sectionProps} />
                </Tabs.Content>
              )}
              {tabValues.includes('commercial') && (
                <Tabs.Content value="commercial">
                  <SupplierCommercialSection {...sectionProps} />
                </Tabs.Content>
              )}
              {tabValues.includes('products') && detail && (
                <Tabs.Content value="products">
                  <SupplierProductsSection products={detail.products} />
                </Tabs.Content>
              )}
              {tabValues.includes('purchases') && detail && (
                <Tabs.Content value="purchases">
                  <SupplierPurchasesSection purchases={detail.purchases} />
                </Tabs.Content>
              )}
              {tabValues.includes('bank') && (
                <Tabs.Content value="bank">
                  <SupplierBankSection {...sectionProps} />
                </Tabs.Content>
              )}
              {tabValues.includes('history') && detail && (
                <Tabs.Content value="history">
                  <SupplierHistorySection history={detail.history} />
                </Tabs.Content>
              )}
            </Box>
          </Tabs.Root>
        )}
      </Box>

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
