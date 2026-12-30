// src/pages/Fiscal/prototype/fiscalSetupService.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F9, 03/12/2026; não portar enquanto a API não existir) — serviço do ASSISTENTE DE
// IMPLANTAÇÃO FISCAL e do CHECKLIST DE CONFIGURAÇÃO (ESP-14; T-02, T-03, H-03). Fala com o simulador
// `mocks/dev-api/handlers/fiscalSetupDemo.ts`, que recusa com as mesmas frases da tela (critério geral 11).
//
//   GET    /prototype/fiscal-setup                           (issuer, novo, step) a implantação a retomar
//   PUT    /prototype/fiscal-setup/:key/issuer               passo 1
//   POST   /prototype/fiscal-setup/:key/certificate/verify   passo 2: confere o arquivo e a senha
//   PUT    /prototype/fiscal-setup/:key/certificate          passo 2: certificado e série
//   PUT    /prototype/fiscal-setup/:key/activities           passo 3
//   GET    /prototype/fiscal-setup/:key/package              passo 4: a sugestão
//   PUT    /prototype/fiscal-setup/:key/package/selection    passo 4: o que está marcado (retoma depois)
//   POST   /prototype/fiscal-setup/:key/package/accept       passo 4: cria as Operações e as mensagens
//   PUT    /prototype/fiscal-setup/:key/accountant           passo 5
//   POST   /prototype/fiscal-setup/:key/test-invoice         passo 6
//   POST   /prototype/fiscal-setup/:key/step                 ir a um passo já alcançado
//   POST   /prototype/fiscal-setup/:key/finish               passo 7: concluir
//   GET    /prototype/fiscal-setup/checklist                 checklist
//   POST   /prototype/fiscal-setup/checklist/:item/not-applicable
//   DELETE /prototype/fiscal-setup/checklist/:item/not-applicable
// -----------------------------------------------------------------------------

import api from '@/services/api';

import type {
  ActivityUnsupportedReason,
  FarmActivity,
  PackageSuggestion,
} from '@/utils/activityToOperations';
import type { TaxRegime } from '@/utils/fiscalCodeRules';
import type {
  ChecklistFacts,
  ChecklistItemKey,
  ChecklistResult,
  SetupAccountantChoice,
  SetupRegime,
  SetupStep,
} from '@/utils/fiscalSetupChecklist';

import type { Response } from '@/@types/response-api';

import type { IssuerAccountant, IssuerDetailView } from './issuerService';
import type { NfeRejection, NfeStatus } from './nfeService';
import type { OperationPackageItem, Ref } from './operationFiscalService';

/** Sem item de menu (D-14): entra pelo "Novo" e pelo estado vazio de Emissores e pelos Primeiros passos. */
export const FISCAL_SETUP_ROUTE = '/cadastros-base/emissores/implantacao';
export const FISCAL_CHECKLIST_ROUTE = '/cadastros-base/emissores/checklist';

const BASE = '/prototype/fiscal-setup';

export const fiscalSetupQueryKey = {
  view: 'prototype-fiscal-setup',
  package: 'prototype-fiscal-setup-package',
  checklist: 'prototype-fiscal-checklist',
} as const;

export interface SetupPerson {
  name: string;
  /** Data e hora (ISO). */
  at: string;
}

/** Os dados do contratante, para o passo 1 de quem ainda não tem emissor. */
export interface SetupHolder {
  name: string;
  trade_name: string;
  document: string;
  uf: string;
  city: string;
}

export interface SetupProgressRef {
  key: string;
  issuer_uuid: string | null;
  issuer_name: string | null;
  step: SetupStep;
  finished: boolean;
  not_issuing: boolean;
}

export interface SetupAccountantState {
  choice: SetupAccountantChoice;
  accountant: IssuerAccountant | null;
}

export interface SetupTestInvoice {
  uuid: string;
  status: NfeStatus;
  number: number | null;
  series: number | null;
  rejection: NfeRejection | null;
  authorized_at: string | null;
}

export interface FiscalSetupView {
  key: string;
  step: SetupStep;
  /** O passo mais adiantado já alcançado (os anteriores ficam abertos). */
  reached: SetupStep;
  finished: boolean;
  not_issuing: boolean;
  started_by: SetupPerson | null;
  updated_by: SetupPerson | null;
  issuer: IssuerDetailView | null;
  holder: SetupHolder | null;
  /** As atividades da fazenda (do contratante; valem para todos os emissores). */
  activities: FarmActivity[];
  /** As atividades que o pacote conhece, com o cenário que o Cerne não emite (conteúdo do pacote, ESP-13). */
  activity_catalog: { activity: FarmActivity; unsupported: ActivityUnsupportedReason | null }[];
  package_accepted: boolean;
  accountant: SetupAccountantState | null;
  accountants: IssuerAccountant[];
  test_invoice: SetupTestInvoice | null;
  /** A Operação que a nota de teste usa (venda da produção); `null` = o pacote ainda não a criou. */
  test_invoice_operation: Ref | null;
  progresses: SetupProgressRef[];
}

export interface SetupIssuerPayload {
  name: string;
  trade_name: string;
  document: string;
  issues_invoice: boolean | null;
  regime: SetupRegime | null;
  uf: string | null;
  city: string | null;
  /** A fazenda do emissor (07/12/2026): a inscrição estadual é daquela propriedade. */
  farm_uuid: string | null;
  /** Vazia herda a da fazenda (29/12/2026, front oficial). */
  state_registration: string;
  street: string;
  street_number: string;
  district: string;
  zip_code: string;
  phone: string;
  email: string;
  perc_pis_padrao: number | null;
  perc_cofins_padrao: number | null;
}

export interface SetupCertificateCheck {
  name: string;
  /** AAAA-MM-DD */
  valid_until: string;
}

export interface SetupCertificatePayload {
  /** `null` = continua o certificado que o emissor já tem. */
  certificate: SetupCertificateCheck | null;
  series: { number: number; last_number: number };
}

export interface SetupPackageView {
  regime: TaxRegime | null;
  /** Os modelos sugeridos (com nome, intenção, CFOP e prontidão no regime do emissor). */
  items: OperationPackageItem[];
  suggestion: PackageSuggestion;
  /** O que está marcado (o que a pessoa deixou ou o padrão: as prontas que ainda não existem). */
  selection: string[];
  messages: { uuid: string; title: string; usage: string }[];
}

export interface SetupAccountantPayload {
  choice: SetupAccountantChoice;
  accountant_uuid: string | null;
  name: string;
  email: string;
}

export interface FiscalChecklistView {
  result: ChecklistResult;
  /** Os fatos do checklist (a tela confere "não se aplica" com a mesma regra pura do simulador). */
  facts: ChecklistFacts;
}

export async function getFiscalSetup(params: {
  issuer?: string | null;
  novo?: boolean;
  step?: string | null;
}): Promise<FiscalSetupView> {
  const { data } = await api.V2.get<Response<FiscalSetupView>>(BASE, {
    issuer: params.issuer || undefined,
    novo: params.novo ? 1 : undefined,
    step: params.step || undefined,
  });
  return data.data;
}

export async function saveSetupIssuer(
  key: string,
  issuer: SetupIssuerPayload
): Promise<FiscalSetupView> {
  const { data } = await api.V2.put<Response<FiscalSetupView>>(`${BASE}/${key}/issuer`, { issuer });
  return data.data;
}

/** Confere o arquivo e a senha (nunca guarda a senha). */
export async function verifySetupCertificate(
  key: string,
  input: { file_name: string; has_password: boolean }
): Promise<SetupCertificateCheck> {
  const { data } = await api.V2.post<Response<SetupCertificateCheck>>(
    `${BASE}/${key}/certificate/verify`,
    input
  );
  return data.data;
}

export async function saveSetupCertificate(
  key: string,
  payload: SetupCertificatePayload
): Promise<FiscalSetupView> {
  const { data } = await api.V2.put<Response<FiscalSetupView>>(
    `${BASE}/${key}/certificate`,
    payload
  );
  return data.data;
}

export async function saveSetupActivities(
  key: string,
  activities: FarmActivity[]
): Promise<FiscalSetupView> {
  const { data } = await api.V2.put<Response<FiscalSetupView>>(`${BASE}/${key}/activities`, {
    activities,
  });
  return data.data;
}

export async function getSetupPackage(key: string): Promise<SetupPackageView> {
  const { data } = await api.V2.get<Response<SetupPackageView>>(`${BASE}/${key}/package`);
  return data.data;
}

export async function saveSetupSelection(key: string, selection: string[]): Promise<void> {
  await api.V2.put(`${BASE}/${key}/package/selection`, { selection });
}

export async function acceptSetupPackage(
  key: string,
  selection: string[]
): Promise<{ view: FiscalSetupView; created: number; messages: number }> {
  const { data } = await api.V2.post<
    Response<{ view: FiscalSetupView; created: number; messages: number }>
  >(`${BASE}/${key}/package/accept`, { selection });
  return data.data;
}

export async function saveSetupAccountant(
  key: string,
  payload: SetupAccountantPayload
): Promise<FiscalSetupView> {
  const { data } = await api.V2.put<Response<FiscalSetupView>>(
    `${BASE}/${key}/accountant`,
    payload
  );
  return data.data;
}

export async function issueSetupTestInvoice(key: string): Promise<FiscalSetupView> {
  const { data } = await api.V2.post<Response<FiscalSetupView>>(`${BASE}/${key}/test-invoice`, {});
  return data.data;
}

export async function goToSetupStep(key: string, step: SetupStep): Promise<FiscalSetupView> {
  const { data } = await api.V2.post<Response<FiscalSetupView>>(`${BASE}/${key}/step`, { step });
  return data.data;
}

export async function finishSetup(key: string): Promise<FiscalSetupView> {
  const { data } = await api.V2.post<Response<FiscalSetupView>>(`${BASE}/${key}/finish`, {});
  return data.data;
}

export async function getFiscalChecklist(): Promise<FiscalChecklistView> {
  const { data } = await api.V2.get<Response<FiscalChecklistView>>(`${BASE}/checklist`);
  return data.data;
}

export async function markChecklistNotApplicable(
  item: ChecklistItemKey,
  reason: string
): Promise<FiscalChecklistView> {
  const { data } = await api.V2.post<Response<FiscalChecklistView>>(
    `${BASE}/checklist/${item}/not-applicable`,
    { reason }
  );
  return data.data;
}

export async function clearChecklistNotApplicable(
  item: ChecklistItemKey
): Promise<FiscalChecklistView> {
  const { data } = await api.V2.delete(`${BASE}/checklist/${item}/not-applicable`);
  return (data as Response<FiscalChecklistView>).data;
}
