// src/pages/CadastrosBase/Emissores/prototype/EmissorDetail.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F4, 03/12/2026; não portar enquanto a API não existir) — detalhe do EMISSOR NFe (T-04,
// ESP-12; T-24 absorvida). Rota /cadastros-base/emissores/:issuerUuid, só com `FISCAL_PROTOTYPE`; sem a flag, o
// cadastro de produção (`../CreateOrUpdateEmissor.tsx`).
//   - abre em leitura; "Editar" só com `issue_edit` (quem só consulta, inclusive o Contador, fica em leitura;
//     regra 9);
//   - faixa de homologação (C-09) e, no bloco "Ambiente e certificado", ativar produção ou voltar para
//     homologação (`IssuerActivationPanel`; regra 3, Q-12);
//   - trocar o regime pede confirmação reforçada com o impacto (Operações, produtos e notas; C-05 e C-03) e, ao
//     salvar, vigência e motivo (C-15; regra 4, aceite 3); o histórico guarda antes, depois, autor e motivo;
//   - ICMS desonerado no emissor, com "Vale para: este emissor" e sem pedir fazenda (D-18; regra 5): quem edita
//     liga ou desliga direto na leitura, com vigência e motivo. "Parametrizações do sistema" abre aqui
//     (`?secao=icms-desonerado`);
//   - onda F6 (03/12/2026): na seção das séries, as faixas inutilizadas com o comprovante e "Inutilizar
//     numeração" com este emissor (`IssuerNumberingVoids`; ESP-17, regra 4).
//   - 29/12/2026 (igual ao front oficial): contato e endereço, dados fiscais e CT-e e MDF-e na ficha; ICMS desonerado em
//     "Ambiente e numeração"; condição IBS/CBS em Padrões; `?aba=dados|ambiente|inscricoes|padroes|historico` abre na
//     aba; o emissor padrão saiu daqui (fica na Fazenda).
// -----------------------------------------------------------------------------

import { type ReactNode, useEffect, useMemo, useState } from 'react';

import { Box, Flex, Spinner, Stack, Tabs, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams, useSearchParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { DetailGrid, type DetailItem } from '@/components/Form/DetailGrid';
import { FormSection } from '@/components/FormSection';
import { FormContainer } from '@/components/Layout/FormContainer';
import { QueryErrorState } from '@/components/QueryErrorState';
import { ActionFooter } from '@/components/ui/ActionFooter';
import { Badge } from '@/components/ui/Badge';
import { ChangeSaveDialog } from '@/components/ui/ChangeSaveDialog';
import { CompletenessIndicator } from '@/components/ui/CompletenessIndicator';
import { EnvironmentBanner } from '@/components/ui/EnvironmentBanner';
import type { ImpactItem } from '@/components/ui/ImpactPanel';
import { ProportionalConfirmDialog } from '@/components/ui/ProportionalConfirmDialog';
import { RecordHeader } from '@/components/ui/RecordHeader';
import { type RecordTab, RecordTabList } from '@/components/ui/RecordTabList';
import { SimpleTable } from '@/components/ui/SimpleTable';
import { StatusTag } from '@/components/ui/StatusTag';
import { toaster } from '@/components/ui/toaster';
import { ToggleRow } from '@/components/ui/ToggleRow';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';

import { countLabel } from '@/pages/Fiscal/prototype/fiscalTexts';
import {
  hasIssuerFormErrors,
  ISSUER_OTHER_NUMBER_FIELDS,
  type IssuerFormErrors,
  issuerFormErrors,
  issuerFormTexts,
} from '@/pages/Fiscal/prototype/issuerFormCheck';
import {
  getIssuer,
  getIssuerOptions,
  getIssuerRegimeImpact,
  type IssuerDetailView,
  type IssuerEditable,
  issuerQueryKey,
  type IssuerRegime,
  saveIssuer,
} from '@/pages/Fiscal/prototype/issuerService';
import { IssuerNumberingVoids } from '@/pages/Fiscal/NfeEmitidas/prototype/IssuerNumberingVoids';
import { RecordHistory } from '@/pages/Fiscal/prototype/RecordHistory';
import { HeaderStat, RecordLastChange, useTabErrorLabel } from '@/pages/Fiscal/prototype/recordSheet';

import type { ModuleFiscalIssuers } from '@/@types/language/module-fiscal-issuers';

import { IssuerActivationPanel } from './IssuerActivationPanel';
import { IssuerEditFields, type IssuerPart } from './IssuerEditFields';
import { IssuerIbsCbsConditionSection } from './IssuerIbsCbsConditionSection';
import { SimplesPisCofinsNotice } from './IssuerPisCofinsFields';
import { CertificateBadge, EnvironmentBadge, ymdToBr } from './issuerView';

type Tab = IssuerPart | 'history';

/** `?aba=` abre direto numa aba (os mesmos nomes do front oficial). */
const TAB_BY_PARAM: Record<string, Tab> = {
  dados: 'data',
  ambiente: 'numbering',
  inscricoes: 'registrations',
  padroes: 'defaults',
  historico: 'history',
};

/**
 * O que falta para o emissor emitir nota (completude do cabeçalho, "Falta para emitir"): regime, inscrição estadual,
 * certificado e uma série padrão ativa. Rótulos dos próprios campos da ficha.
 */
function issuerMissing(issuer: IssuerDetailView, text: ModuleFiscalIssuers): string[] {
  if (!issuer.issues_invoice) return [];
  const F = text.detail.fields;
  const S = text.detail.sections;
  return [
    !issuer.regime ? F.regime : '',
    !issuer.state_registrations.some((n) => n.trim()) ? S.registrations : '',
    !issuer.certificate ? F.certificate : '',
    !issuer.series.some((s) => s.is_active && s.is_default) ? S.series : '',
  ].filter(Boolean);
}

const NO_ERRORS: IssuerFormErrors = { registrations: {}, series: {}, fields: {} };

/** Erros da numeração de CT-e e MDF-e (aba Ambiente e numeração); os outros campos novos ficam em Dados. */
const otherNumberErrors = (errors: IssuerFormErrors) => ISSUER_OTHER_NUMBER_FIELDS.filter((field) => errors.fields[field]).length;

function editableOf(issuer: IssuerDetailView): IssuerEditable {
  return {
    name: issuer.name,
    trade_name: issuer.trade_name,
    document: issuer.document,
    issues_invoice: issuer.issues_invoice,
    regime: issuer.regime,
    series: issuer.series.map((s) => ({ ...s })),
    state_registrations: [...issuer.state_registrations],
    farm_uuids: [...issuer.farm_uuids],
    accountant_uuid: issuer.accountant_uuid,
    capture_time: issuer.capture_time,
    icms_relief: issuer.icms_relief,
    is_enabled: issuer.is_enabled,
    perc_pis_padrao: issuer.perc_pis_padrao ?? null,
    perc_cofins_padrao: issuer.perc_cofins_padrao ?? null,
    email: issuer.email,
    phone: issuer.phone,
    zip_code: issuer.zip_code,
    street: issuer.street,
    street_number: issuer.street_number,
    district: issuer.district,
    city: issuer.city,
    uf: issuer.uf,
    cnae: issuer.cnae,
    sped_profile: issuer.sped_profile,
    aut_xml: issuer.aut_xml,
    sells_to_final_consumer: issuer.sells_to_final_consumer,
    tax_burden_source: issuer.tax_burden_source,
    cte_series: issuer.cte_series,
    cte_last_number: issuer.cte_last_number,
    mdfe_series: issuer.mdfe_series,
    mdfe_last_number: issuer.mdfe_last_number,
  };
}

/** Alíquota (%) para a leitura: "1,65%"; vazia = "—" do kit. */
const rateText = (rate: number | null | undefined, empty: string) =>
  rate === null || rate === undefined ? empty : `${rate.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;

export default function EmissorDetail() {
  const { issuerUuid } = useParams<{ issuerUuid: string }>();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalIssuers;
  const S = text.detail.sections;
  const F = text.detail.fields;
  const H = text.detail.hints;
  const kit = languageGB.fiscalKit;
  const tabErrorLabel = useTabErrorLabel();

  const canEdit = can('issue_edit');
  const section = searchParams.get('secao');

  const detailQuery = useQuery({
    queryKey: [issuerQueryKey.detail, issuerUuid],
    queryFn: () => getIssuer(issuerUuid as string),
    enabled: !!issuerUuid,
    refetchOnWindowFocus: false,
  });
  const optionsQuery = useQuery({
    queryKey: [issuerQueryKey.options],
    queryFn: getIssuerOptions,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
  const detail = detailQuery.data ?? null;
  const options = optionsQuery.data;

  const [mode, setMode] = useState<'view' | 'edit'>(searchParams.get('editar') === '1' && canEdit ? 'edit' : 'view');
  const [tab, setTab] = useState<Tab>(TAB_BY_PARAM[searchParams.get('aba') ?? ''] ?? 'data');
  const [draft, setDraft] = useState<IssuerEditable | null>(null);
  const [errors, setErrors] = useState<IssuerFormErrors>(NO_ERRORS);
  /** Regime escolhido que espera a confirmação reforçada (`undefined` = nenhum). */
  const [pendingRegime, setPendingRegime] = useState<IssuerRegime | undefined>(undefined);
  const [saveOpen, setSaveOpen] = useState(false);

  useEffect(() => {
    if (detail) setDraft(editableOf(detail));
  }, [detail]);

  // "Parametrizações do sistema" e outros atalhos abrem direto numa seção.
  useEffect(() => {
    if (!section || !detail) return;
    // O ICMS desonerado fica na aba Ambiente e numeração.
    if (section === 'icms-desonerado') setTab('numbering');
    const timer = window.setTimeout(() => document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 150);
    return () => window.clearTimeout(timer);
  }, [section, detail]);

  const editing = mode === 'edit' && !!draft;
  const impactRegime = pendingRegime ?? draft?.regime ?? null;
  const regimeChanging = !!detail && !!impactRegime && !!detail.regime && impactRegime !== detail.regime;
  const impactQuery = useQuery({
    queryKey: [issuerQueryKey.impact, issuerUuid, impactRegime],
    queryFn: () => getIssuerRegimeImpact(issuerUuid as string, impactRegime as IssuerRegime),
    enabled: regimeChanging,
    refetchOnWindowFocus: false,
  });

  const formTexts = useMemo(() => issuerFormTexts(text), [text]);

  const patch = (change: Partial<IssuerEditable>) => {
    setDraft((current) => (current ? { ...current, ...change } : current));
    if (hasIssuerFormErrors(errors)) setErrors(NO_ERRORS);
  };

  function changeRegime(next: IssuerRegime | null) {
    if (!detail || !draft) return;
    if (!detail.regime || !next || next === detail.regime) patch({ regime: next });
    else if (next !== draft.regime) setPendingRegime(next);
  }

  function startSave() {
    if (!detail || !draft) return;
    const found = issuerFormErrors(draft, detail.series, formTexts);
    if (hasIssuerFormErrors(found)) {
      setErrors(found);
      // Abre a primeira aba com erro.
      const otherNumbers = otherNumberErrors(found);
      if (found.name || found.document || found.regime || found.capture_time || Object.keys(found.fields).length > otherNumbers) setTab('data');
      else if (found.series_list || Object.keys(found.series).length || otherNumbers) setTab('numbering');
      else setTab('registrations');
      toaster.error({ title: text.save.title, description: text.errors.fixBefore });
      return;
    }
    if (JSON.stringify(editableOf(detail)) === JSON.stringify(draft)) {
      setMode('view');
      return;
    }
    setSaveOpen(true);
  }

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: [issuerQueryKey.list] });
    await queryClient.invalidateQueries({ queryKey: [issuerQueryKey.detail] });
    await queryClient.invalidateQueries({ queryKey: [issuerQueryKey.defaultIssuer] });
    await queryClient.invalidateQueries({ queryKey: ['prototype-change-log'] });
  }

  async function save(input: { reason: string | null; effective_from: string }): Promise<string | null> {
    if (!detail || !draft) return null;
    try {
      await saveIssuer(detail.uuid, { issuer: draft, reason: input.reason, effective_from: input.effective_from });
      await refresh();
      toaster.success({ title: text.save.savedToast });
      setSaveOpen(false);
      setMode('view');
      return null;
    } catch (err) {
      return extractApiErrorMessage(err) ?? text.errors.fixBefore;
    }
  }

  function closeSave() {
    setSaveOpen(false);
    // O atalho do ICMS desonerado na leitura não deixa rascunho para trás.
    if (mode === 'view' && detail) setDraft(editableOf(detail));
  }

  function cancel() {
    if (detail) setDraft(editableOf(detail));
    setErrors(NO_ERRORS);
    setMode('view');
  }

  // ---- impacto (C-03) ----
  const impact = impactQuery.data;
  const regimeImpactLines = (texts: { operationsOne: string; operationsMany: string; productsOne: string; productsMany: string }) =>
    impact
      ? [
          { key: 'operations', label: countLabel(impact.operations, texts.operationsOne, texts.operationsMany), count: impact.operations },
          { key: 'products', label: countLabel(impact.products, texts.productsOne, texts.productsMany), count: impact.products },
        ]
      : [];
  const drafts = detail?.draft_invoices ?? 0;
  const draftsItem: ImpactItem[] = drafts ? [{ key: 'drafts', label: countLabel(drafts, text.save.draftsOne, text.save.draftsMany), count: drafts }] : [];
  const saveImpact: ImpactItem[] = [...(regimeChanging && draft?.issues_invoice ? regimeImpactLines(text.save) : []), ...draftsItem];
  const regimeSummary = impact
    ? [
        countLabel(impact.operations, text.regimeChange.operationsOne, text.regimeChange.operationsMany),
        countLabel(impact.products, text.regimeChange.productsOne, text.regimeChange.productsMany),
        countLabel(impact.drafts, text.regimeChange.draftsOne, text.regimeChange.draftsMany),
      ]
    : [];

  // ---- leitura ----
  const names = (uuids: string[], refs: { uuid: string; name: string }[] | undefined, empty: string) =>
    uuids.map((uuid) => refs?.find((r) => r.uuid === uuid)?.name ?? uuid).join(', ') || empty;
  const accountant = options?.accountants.find((a) => a.uuid === detail?.accountant_uuid);

  const environmentSection = detail && detail.issues_invoice && (
    <FormSection title={S.environment} hint={H.environment}>
      <Stack gap={4}>
        <DetailGrid
          columns={{ base: 1, md: 2, lg: 4 }}
          items={[
            { label: F.environment, value: <EnvironmentBadge environment={detail.environment} /> },
            { label: F.certificate, hint: H.certificate, value: detail.certificate?.name ?? text.certificate.none },
            { label: F.certificateValidity, value: <CertificateBadge validUntil={detail.certificate?.valid_until} /> },
            {
              label: F.testInvoice,
              hint: H.testInvoice,
              value: detail.test_invoice
                ? text.detail.testInvoiceDone
                    .replace('{number}', String(detail.test_invoice.number))
                    .replace('{date}', ymdToBr(detail.test_invoice.authorized_at))
                : text.detail.testInvoiceNone,
            },
          ]}
        />
        {!editing && (
          <IssuerActivationPanel
            issuer={detail}
            canEdit={canEdit}
            onEdit={() => setMode('edit')}
            onChanged={async () => {
              await refresh();
            }}
          />
        )}
      </Stack>
    </FormSection>
  );

  const generalItems: DetailItem[] = detail
    ? [
        { label: F.name, value: detail.name },
        { label: F.tradeName, value: detail.trade_name || text.detail.none },
        { label: F.document, value: detail.document },
        { label: F.issuesInvoice, hint: H.issuesInvoice, value: detail.issues_invoice ? text.detail.yes : text.detail.no },
        ...(detail.issues_invoice ? [{ label: F.regime, hint: H.regime, value: detail.regime ? text.regime[detail.regime] : text.detail.none }] : []),
        { label: F.cnae, value: detail.cnae || text.detail.none },
        { label: F.status, value: detail.is_enabled ? text.status.active : text.status.inactive },
        // 21/12/2026: as alíquotas padrão de PIS e de COFINS, juntas (ajuda única no par, no PIS).
        ...(detail.issues_invoice
          ? [
              { label: F.percPisPadrao, hint: H.percPisCofins, value: rateText(detail.perc_pis_padrao, text.detail.none) },
              { label: F.percCofinsPadrao, value: rateText(detail.perc_cofins_padrao, text.detail.none) },
            ]
          : []),
      ]
    : [];

  const none = text.detail.none;
  const contactItems: DetailItem[] = detail
    ? [
        { label: F.zipCode, value: detail.zip_code || none },
        { label: F.city, value: detail.city ? `${detail.city} — ${detail.uf ?? ''}` : (detail.uf ?? none) },
        { label: F.street, value: detail.street || none },
        { label: F.streetNumber, value: detail.street_number || none },
        { label: F.district, value: detail.district || none },
        { label: F.phone, value: detail.phone || none },
        { label: F.email, value: detail.email || none },
      ]
    : [];
  const fiscalFileItems: DetailItem[] = detail
    ? [
        { label: F.spedProfile, value: detail.sped_profile ? text.detail.spedProfiles[detail.sped_profile] : none },
        { label: F.autXml, hint: H.autXml, value: detail.aut_xml || none },
        ...(detail.issues_invoice
          ? [{ label: F.sellsToFinalConsumer, hint: H.sellsToFinalConsumer, value: detail.sells_to_final_consumer ? text.detail.yes : text.detail.no }]
          : []),
        ...(detail.issues_invoice && detail.sells_to_final_consumer
          ? [{ label: F.taxBurdenSource, hint: H.taxBurdenSource, value: detail.tax_burden_source ? text.detail.taxBurdenSources[detail.tax_burden_source] : none }]
          : []),
      ]
    : [];
  const otherNumberItems: DetailItem[] = detail
    ? [
        { label: F.cteSeries, value: detail.cte_series ?? none },
        { label: F.cteLastNumber, value: detail.cte_last_number ?? none },
        { label: F.mdfeSeries, value: detail.mdfe_series ?? none },
        { label: F.mdfeLastNumber, value: detail.mdfe_last_number ?? none },
      ]
    : [];
  const ibsCbsSection = detail && (
    <IssuerIbsCbsConditionSection issuerUuid={detail.uuid} issuerName={detail.trade_name || detail.name} canEdit={canEdit} />
  );

  const readViews: Record<IssuerPart, ReactNode> | null = detail
    ? {
        data: (
    <Stack gap={6}>
      <FormSection title={S.general}>
        <Stack gap={4}>
          <DetailGrid columns={{ base: 1, md: 2, lg: 3 }} items={generalItems} />
          {detail.issues_invoice && <SimplesPisCofinsNotice regime={detail.regime} rates={detail} />}
        </Stack>
      </FormSection>

      <FormSection title={S.contact} hint={H.contact}>
        <DetailGrid columns={{ base: 1, md: 2, lg: 3 }} items={contactItems} />
      </FormSection>

      <FormSection title={S.fiscalFiles}>
        <DetailGrid columns={{ base: 1, md: 2, lg: 3 }} items={fiscalFileItems} />
      </FormSection>

      <FormSection title={S.accountant} hint={H.accountant}>
        <Text fontSize="md">{accountant ? `${accountant.name} · ${accountant.email}` : text.detail.none}</Text>
      </FormSection>

      <FormSection title={S.capture} hint={H.captureTime}>
        <DetailGrid items={[{ label: F.captureTime, value: detail.capture_time }]} />
      </FormSection>
    </Stack>
        ),
        numbering: (
    <Stack gap={6}>
      {environmentSection}
      {detail.issues_invoice && (
        <FormSection title={S.series} hint={H.series}>
          <Stack gap={4}>
            <SimpleTable
              ariaLabel={S.series}
              columns={[
                { key: 'number', header: F.series },
                { key: 'last', header: F.lastNumber },
                { key: 'default', header: F.isDefault },
                { key: 'active', header: F.isActive },
              ]}
              rows={detail.series.map((s) => ({
                key: String(s.number),
                cells: {
                  number: text.list.series.replace('{number}', String(s.number)),
                  last: String(s.last_number),
                  default: s.is_default ? text.detail.yes : text.detail.no,
                  active: s.is_active ? text.detail.yes : text.detail.no,
                },
              }))}
            />
            {/* Onda F6 (03/12/2026): faixas inutilizadas e "Inutilizar numeração" com este emissor (ESP-17, regra 4). */}
            <IssuerNumberingVoids issuerUuid={detail.uuid} canEdit={canEdit} />
          </Stack>
        </FormSection>
      )}

      {detail.issues_invoice && (
        <FormSection title={S.otherDocuments}>
          <DetailGrid columns={{ base: 1, md: 2, lg: 4 }} items={otherNumberItems} />
        </FormSection>
      )}

      {detail.issues_invoice && (
        <FormSection title={S.icmsRelief}>
          <Stack gap={2} id="icms-desonerado">
            <ToggleRow
              label={F.icmsRelief}
              hint={H.icmsRelief}
              checked={detail.icms_relief}
              disabled={!canEdit}
              onChange={(checked) => {
                setDraft({ ...editableOf(detail), icms_relief: checked });
                setSaveOpen(true);
              }}
            />
            <Flex>
              <Badge label={F.appliesTo} variant="info" />
            </Flex>
          </Stack>
        </FormSection>
      )}
    </Stack>
        ),
        registrations: (
    <Stack gap={6}>
      <FormSection title={S.registrations} hint={H.registrations}>
        <Text fontSize="md">{detail.state_registrations.join(', ') || text.detail.none}</Text>
      </FormSection>

      <FormSection title={S.farms} hint={H.farms}>
        <Text fontSize="md">{names(detail.farm_uuids, options?.farms, text.detail.noFarms)}</Text>
      </FormSection>
    </Stack>
        ),
        defaults: ibsCbsSection,
      }
    : null;

  const editView = (part: IssuerPart) =>
    detail &&
    draft && (
      <Stack gap={6}>
        {part === 'numbering' && environmentSection}
        {part === 'defaults' && ibsCbsSection}
        <IssuerEditFields part={part} draft={draft} onChange={patch} onRegimeChange={changeRegime} errors={errors} options={options} />
      </Stack>
    );

  // ---- cabeçalho com abas (padrão de ficha do kit, 07/12/2026) ----
  // Abas que não se aplicam ficam escondidas: quem não emite nota não tem numeração nem padrões de emissão.
  const issues = editing ? !!draft?.issues_invoice : !!detail?.issues_invoice;
  const errorCount: Record<IssuerPart, number> = {
    data:
      [errors.name, errors.document, errors.regime, errors.capture_time].filter(Boolean).length +
      Object.keys(errors.fields).length -
      otherNumberErrors(errors),
    numbering: (errors.series_list ? 1 : 0) + Object.keys(errors.series).length + otherNumberErrors(errors),
    registrations: (errors.registrations_list ? 1 : 0) + Object.keys(errors.registrations).length,
    defaults: 0,
  };
  const parts: IssuerPart[] = issues ? ['data', 'numbering', 'registrations', 'defaults'] : ['data', 'registrations'];
  const tabs: RecordTab[] = [
    ...parts.map((part) => ({ value: part, label: text.detail.tabs[part], errorCount: editing ? errorCount[part] : 0 })),
    { value: 'history', label: text.detail.tabs.history },
  ];
  const activeTab: Tab = tab === 'history' || parts.includes(tab) ? tab : 'data';
  const missing = detail ? issuerMissing(detail, text) : [];

  const header = detail && (
    <RecordHeader
      eyebrow={detail.document}
      title={(draft?.trade_name || draft?.name || detail.trade_name || detail.name).trim()}
      status={
        <StatusTag
          size="sm"
          label={!detail.is_enabled ? text.status.inactive : detail.issues_invoice ? text.status.active : text.status.notIssuing}
          color={!detail.is_enabled ? 'semanticNeutral.400' : detail.issues_invoice ? 'green.600' : 'semanticNeutral.500'}
        />
      }
      items={[
        { key: 'city', label: F.city, value: detail.city ? `${detail.city} — ${detail.uf ?? ''}` : (detail.uf ?? text.detail.none) },
        ...(detail.issues_invoice
          ? [
              { key: 'regime', label: F.regime, value: detail.regime ? text.regime[detail.regime] : text.detail.none },
              { key: 'environment', label: F.environment, value: <EnvironmentBadge environment={detail.environment} /> },
              { key: 'certificate', label: F.certificateValidity, value: <CertificateBadge validUntil={detail.certificate?.valid_until} /> },
            ]
          : []),
      ]}
      aside={
        <>
          {detail.issues_invoice && (
            <HeaderStat label={kit.record.completeness}>
              <CompletenessIndicator missing={missing} />
            </HeaderStat>
          )}
          <RecordLastChange area="issuer" recordUuid={detail.uuid} />
        </>
      }
    >
      <RecordTabList tabs={tabs} errorLabel={tabErrorLabel} />
    </RecordHeader>
  );

  // Rodapé fixo (08/12/2026, dono): ações da ficha no rodapé, juntas à direita, a principal na ponta. "Voltar" é o
  // X do `FormContainer`; em leitura sem permissão de editar, não há rodapé.
  const footer =
    detail && (editing || canEdit) ? (
      <ActionFooter>
        {editing ? (
          <>
            <Button title={text.actions.cancel} variant="secondary" type="button" onClick={cancel} />
            <Button title={text.actions.save} type="button" onClick={startSave} />
          </>
        ) : (
          <Button title={text.actions.edit} type="button" onClick={() => setMode('edit')} />
        )}
      </ActionFooter>
    ) : undefined;

  return (
    <FormContainer title={text.list.pageTitle} fullBleed footer={footer}>
      <Box h="100%" overflowY="auto" px={5} pb={8} data-testid="issuer-record">
        {detailQuery.isLoading && (
          <Flex justify="center" py={16}>
            <Spinner />
          </Flex>
        )}
        {detailQuery.isError && (
          <Box pt={4}>
            <QueryErrorState error={detailQuery.error} onRetry={() => detailQuery.refetch()} isRetrying={detailQuery.isFetching} />
          </Box>
        )}
        {detail && (
          <Tabs.Root value={activeTab} onValueChange={(details: { value: string }) => setTab(details.value as Tab)} variant="outline">
            {header}
            <Box pt={4}>
              <EnvironmentBanner environment={detail.issues_invoice ? detail.environment : null} />
            </Box>
            {parts.map((part) => (
              <Tabs.Content key={part} value={part}>
                <Box pt={4}>{editing ? editView(part) : readViews?.[part]}</Box>
              </Tabs.Content>
            ))}
            <Tabs.Content value="history">
              <Box pt={4}>
                <RecordHistory area="issuer" recordUuid={detail.uuid} fieldLabels={text.historyFields} />
              </Box>
            </Tabs.Content>
          </Tabs.Root>
        )}
      </Box>

      {detail && (
        <ProportionalConfirmDialog
          isOpen={pendingRegime !== undefined}
          onClose={() => setPendingRegime(undefined)}
          action="change_regime"
          title={text.regimeChange.title}
          description={text.regimeChange.description
            .replace('{from}', detail.regime ? text.regime[detail.regime] : text.detail.none)
            .replace('{to}', pendingRegime ? text.regime[pendingRegime] : text.detail.none)}
          summary={regimeSummary}
          confirmLabel={text.regimeChange.confirm}
          loading={impactQuery.isLoading}
          onConfirm={() => {
            patch({ regime: pendingRegime ?? null });
            setPendingRegime(undefined);
          }}
        />
      )}
      <ChangeSaveDialog
        isOpen={saveOpen}
        onClose={closeSave}
        area="issuer"
        title={text.save.title}
        confirmLabel={text.save.confirm}
        cancelLabel={text.actions.cancel}
        impact={saveImpact}
        impactLoading={regimeChanging && impactQuery.isLoading}
        onConfirm={save}
      />
    </FormContainer>
  );
}
