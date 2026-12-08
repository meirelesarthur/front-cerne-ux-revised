// src/pages/Planos/Contratacao/Configurator.tsx
// -----------------------------------------------------------------------------
// Configurador "Contratar ou alterar plano" — porte de front-cerne-ux-revised@3fb2a50c
// (`Planos/Contratacao/index.tsx`) ligado à API (F3 de 109/CONTRATOS/FRONT-precificacao.md):
// ETAPAS à esquerda (1 Fazenda e plano · 2 Módulos e serviços) e RESUMO escuro à direita
// com o total, a comparação entre planos e as ações; visão "Resumo dos planos".
//
// Diferenças em relação ao protótipo do UX (contrato vence o protótipo):
//  - catálogo da API (ou seed de referência no 404, com envio desligado — D-FE-03);
//  - "Plano atual" e diferença vindos de `GET /subscription` (o UX deixou `null`);
//  - envio real: confere a cotação no servidor, confirma, `POST /subscription/requests`
//    com `expectedTotalMonth`; 409 `QUOTE_CHANGED` reexibe o valor novo sem perder a
//    seleção; 422 marca os módulos recusados; desfechos `trial_started`/`pending_review`;
//  - sem `subscription_manage`: simula, mas o envio vira aviso "peça ao titular" (D-FE-04);
//  - anual com GB Consult: 10/12 sobre o TOTAL (regra do servidor, D13);
//  - cor primária e campos no tema ATUAL de produção (UX-DRIFT-PREC-01, D-FE-07).
//
// Modelo de preço único, por quantidade (UT-000982): um `QuantityField` (o `QuantityStepper` dos
// acessos, passo = bloco do catálogo, mínimo = incluído do plano) por medida da atividade (cab, ha
// ou as duas na mista), mostrando adicional em blocos e total contratado. Sem teto nem envio ao
// comercial (decisão do dono de 2026-11-12). Valores sempre do catálogo.
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { Box, Flex, Grid, Text } from '@chakra-ui/react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/Button';
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog';
import { FormContainer } from '@/components/Layout/FormContainer';
import { CheckOptionRow } from '@/components/ui/CheckOptionRow';
import { DashedActionButton } from '@/components/ui/DashedActionButton';
import { Icon, type IconName } from '@/components/ui/Icon';
import { PlanCompareStrip } from '@/components/ui/PlanCompareStrip';
import { PlanOptionCard } from '@/components/ui/PlanOptionCard';
import { QuantityField } from '@/components/ui/QuantityField';
import { QuantityStepper } from '@/components/ui/QuantityStepper';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SidePanel } from '@/components/ui/SidePanel';
import { StepIndicator } from '@/components/ui/StepIndicator';
import { UpgradeHint } from '@/components/ui/UpgradeHint';
import {
  CONFIGURATOR_HEADER_HEIGHT,
  SummaryGroup,
  SummaryNote,
  SummaryPanel,
  SummaryRow,
  SummaryTotal,
} from '@/components/ui/SummaryPanel';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { subscriptionQueryKeys } from '@/constants/subscription/subscription-query-keys';

import type {
  ApiQuote,
  SubscriptionRequestCreated,
  TenantSubscription,
} from '@/@types/v2/Subscription';

import { selectionFromSubscription, toQuoteBody, type AnyCatalogState } from './catalog-adapter';
import { groupByArea, RECOMMENDED_BY_ACTIVITY, servesActivity } from './moduleAreas';
import { orderFromSelection, selectionFromOrder } from './order';
import { PlanModuleMatrix } from './PlanModuleMatrix';
import { PlansOverview } from './PlansOverview';
import {
  addonStepTable,
  annualMonthly,
  annualTotal,
  compareTiersQuantity,
  formatBRL,
  isIncluded,
  modulesLost,
  orderTotals,
  pruneUnavailable,
  quoteQuantity,
  RANK,
  toggleModule,
  type BillingCycle,
  type QuantityAddon,
  type Selection,
} from './pricing';
import { RequestResult } from './RequestResult';
import { isCatalogVersionOutdated } from './subscription-errors';
import { fill, formatDate, n0 } from './text';
import {
  useQuoteCheck,
  useSubmitSubscriptionRequest,
  type SubmitOutcome,
} from './useSubmitSubscriptionRequest';

import type { MeasureUnit, PlanTier, SizeUnit } from './catalog';
import type { OnboardingOrder } from './order';

/** Rota da Minha assinatura (F4). */
export const MY_SUBSCRIPTION_PATH = '/configuracoes/assinatura';

type StepKey = 'plan' | 'modules';
type ViewKey = 'simulate' | 'plans';

/** Ícone de cada módulo avulso (papéis de `design/icons.ts`). */
const MODULE_ICON: Record<string, IconName> = {
  dre: 'chart-line',
  ofx: 'bank',
  cte: 'truck',
  dom: 'link',
  orc: 'calculator',
  rep: 'cattle',
  fab: 'factory',
  conf: 'fence',
  bal: 'scale',
  car: 'package-check',
  sup: 'cart',
  ven: 'shopping-bag',
  os: 'wrench',
  pes: 'users',
  doc: 'document',
  ras: 'route',
  emi: 'receipt',
};

/** Limite técnico do campo de quantidade (não é teto de negócio). */
const TECHNICAL_MAX = 1_000_000;

/** Limite dos acessos: o mesmo da API (`users max:100000`, `HasSubscriptionSelectionRules`). */
const ACCESS_MAX = 100_000;

/** Acima disso a quantidade de acessos pede confirmação em linha (D-111-02); sem teto. */
const ACCESS_CONFIRM_ABOVE = 100;

/** Quantidade que a PESSOA pediu (digitação, botões, régua, seleção salva), separada da efetiva (K-03). */
interface RequestedQuantities {
  cab?: number;
  ha?: number;
  users?: number;
}

type NoteKey = MeasureUnit | 'users';

/** Módulos que a tela não oferece mais (decisão de produto): o catálogo/API continuam com eles. */
const HIDDEN_MODULES: ReadonlySet<string> = new Set(['emi']);

// Descarta o que a tela não oferece (GB Consult e módulos ocultos) de uma seleção carregada.
const withoutHidden = (s: Selection): Selection => ({
  ...s,
  consult: 'none',
  modules: new Set([...s.modules].filter((k) => !HIDDEN_MODULES.has(k))),
});

const DEFAULT_SELECTION: Selection = {
  plan: 'Pro',
  users: 5,
  modules: new Set<string>(),
  unit: 'cab',
  size: 1200,
  sizeHa: 400,
  consult: 'none',
};

/** Comparação de dinheiro em centavos. */
const sameMoney = (a: number, b: number) => Math.round(a * 100) === Math.round(b * 100);

/** Modo "Criar conta": o configurador vira a 1ª etapa do onboarding e entrega o pedido ao continuar (F5). */
export interface ConfiguratorOnboarding {
  /** Pedido já salvo (rascunho do cadastro): o configurador reabre com ele, ciclo incluído (K-02). */
  initialOrder?: OnboardingOrder;
  continueLabel: string;
  onContinue: (order: OnboardingOrder) => void;
}

/**
 * Modo "Trocar plano" (fase B, §7.1 de ARQUITETURA-fase-b-troca-de-plano): mesmo molde do `onboarding`.
 * Os mínimos pelo uso (D4) viram o piso dos campos de quantidade e dos acessos; a seleção parte da
 * assinatura vigente (`initialOverride`); a ação do resumo é "Revisar troca" em vez do envio ao comercial.
 */
export interface ConfiguratorChange {
  /** Piso pelo uso; `null`/ausente = sem piso extra (vale o incluído do plano). */
  minimums: { heads?: number | null; hectares?: number | null; users?: number | null };
  /** Seleção inicial (ex.: `currentSelection` da assinatura); sobrepõe a derivada de `currentSubscription`. */
  initialOverride?: Partial<Selection>;
  /** Ajuda sob o piso de cada campo, já traduzida (ex.: "Você usa 1.180 cab; o mínimo é 1.200"). */
  minimumHints?: { heads?: string; hectares?: string; users?: string };
  reviewLabel: string;
  /** Chamado ao clicar em "Revisar troca" com a seleção montada (nunca a cada tecla). */
  onReview: (order: OnboardingOrder) => void;
  /** Prévia em andamento: desliga o botão e mostra o carregando. */
  reviewing?: boolean;
  /** Título/subtítulo da página no lugar dos de "Contratar ou alterar plano". */
  title?: string;
  subtitle?: string;
  /** Bloco da prévia (painel + avisos), renderizado no resumo acima do botão "Revisar troca". */
  panel?: ReactNode;
  /**
   * Chamado quando a seleção ou o ciclo mudam (e na montagem) com o pedido montado; a tela compara
   * com o pedido já revisado para marcar a prévia como desatualizada.
   */
  onOrderChange?: (order: OnboardingOrder) => void;
}

export interface ConfiguratorProps {
  catalogState: AnyCatalogState;
  /** `GET /subscription` (null sem `subscription_view` ou sem resposta). */
  currentSubscription: TenantSubscription | null;
  /** Usuário tem `subscription_manage` (pode ENVIAR; simular é livre). */
  canSubmit: boolean;
  /** Usuário tem `subscription_view`: o teste ativado leva à Minha assinatura (F4). */
  canViewSubscription?: boolean;
  onboarding?: ConfiguratorOnboarding;
  change?: ConfiguratorChange;
}

export function Configurator({
  catalogState,
  currentSubscription,
  canSubmit,
  canViewSubscription = false,
  onboarding,
  change,
}: ConfiguratorProps) {
  const { languageGB, languageInUse } = useLanguage();
  const text = languageGB.subscription;
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { catalog } = catalogState;

  const current = useMemo(
    () => selectionFromSubscription(currentSubscription),
    [currentSubscription]
  );

  // no onboarding só existe o simulador (sem a aba "Resumo dos planos")
  const [view, setViewState] = useState<ViewKey>('simulate');
  const setView = (v: ViewKey) => setViewState(onboarding || change ? 'simulate' : v);
  const [step, setStep] = useState<StepKey>('plan');
  const [billing, setBilling] = useState<BillingCycle>(
    onboarding?.initialOrder?.billing ?? current?.billing ?? 'monthly'
  );
  // Sem seleção salva, os campos começam no INCLUÍDO do plano pré-selecionado (adicional nenhum).
  // Seleção salva vale (o piso a corrige).
  const [selection, setSelection] = useState<Selection>(() => {
    const base = ((): Selection => {
      const order = onboarding?.initialOrder;
      if (order) {
        const fromOrder = selectionFromOrder(order);
        return withoutHidden({
          ...fromOrder,
          sizeHa: fromOrder.sizeHa ?? catalog.included[order.plan].ha,
        });
      }
      if (current?.selection) return withoutHidden(current.selection);
      const included = catalog.included[DEFAULT_SELECTION.plan];
      return { ...DEFAULT_SELECTION, size: included.cab, sizeHa: included.ha };
    })();
    // Modo troca: a seleção vigente (`initialOverride`) vale sobre a derivada (só na montagem).
    return change?.initialOverride ? { ...base, ...change.initialOverride } : base;
  });
  // O que a pessoa pediu por medida (K-03): na troca de nível a quantidade volta ao pedido, não ao piso.
  // Seleção vinda da assinatura vigente ou do modo troca conta toda como pedida; o pedido salvo do
  // cadastro (K-02) só conta o que difere do incluído do plano (sem ajuste, continua acompanhando).
  const [requested] = useState<RequestedQuantities>(() => {
    const fromSelection = (all: boolean): RequestedQuantities => {
      const inc = catalog.included[selection.plan];
      const seats = catalog.seatsIncluded[selection.plan];
      const cab = selection.unit !== 'ha' ? selection.size : undefined;
      const ha =
        selection.unit === 'ha'
          ? selection.size
          : selection.unit === 'mix'
            ? selection.sizeHa
            : undefined;
      return {
        cab: cab !== undefined && (all || cab !== inc.cab) ? cab : undefined,
        ha: ha !== undefined && (all || ha !== inc.ha) ? ha : undefined,
        users: all || selection.users !== seats ? selection.users : undefined,
      };
    };
    if (change || current) return fromSelection(true);
    return onboarding?.initialOrder ? fromSelection(false) : {};
  });
  const [note, setNote] = useState('');
  // Avisos curtos do campo (some na próxima edição): ajustado ao mínimo / ao máximo, com o valor aplicado.
  const [minNote, setMinNote] = useState<Partial<Record<NoteKey, number>>>({});
  const [maxNote, setMaxNote] = useState<Partial<Record<NoteKey, number>>>({});
  // Confirmação acima da régua (D-111-02): vale para aquele conjunto de valores e cai se algum mudar.
  const [confirmedAbove, setConfirmedAbove] = useState<string | null>(null);
  // Módulo que só existe em plano acima e puxou o plano para cima: desmarcá-lo volta ao plano anterior.
  // Quantidade: medida cujo valor digitado foi arredondado para o bloco cheio ao sair do campo.
  const [roundedNote, setRoundedNote] = useState<Partial<Record<MeasureUnit, boolean>>>({});
  const [planUndo, setPlanUndo] = useState<{ plan: PlanTier; key: string } | null>(null);
  // Envio: confirmação, cotação nova (409/conferência), módulos recusados (422) e desfecho (201).
  const [confirmTotal, setConfirmTotal] = useState<number | null>(null);
  const [changedQuote, setChangedQuote] = useState<{
    previousTotal: number;
    quote: ApiQuote;
  } | null>(null);
  const [rejectedModules, setRejectedModules] = useState<ReadonlySet<string>>(new Set());
  const [result, setResult] = useState<SubscriptionRequestCreated | null>(null);
  // Painel "Comparar planos" (matriz módulo a módulo) e módulos de outras atividades (recolhidos por padrão).
  const [compareOpen, setCompareOpen] = useState(false);
  const [showOtherActivities, setShowOtherActivities] = useState(false);

  const tagline: Record<PlanTier, string> = {
    Pro: text.plan.taglinePro,
    Deluxe: text.plan.taglineDeluxe,
    Enterprise: text.plan.taglineEnterprise,
  };

  // ---- Derivados ----
  const mixed = selection.unit === 'mix';
  const sizeHa = selection.sizeHa ?? 400;
  // medida da escala simples; na mista as duas medidas são mostradas (cabeças e hectares)
  const unitInfo = catalog.sizeUnits[selection.unit === 'ha' ? 'ha' : 'cab'];
  const sizeShort = mixed
    ? `${n0(selection.size)} ${catalog.sizeUnits.cab.short} · ${n0(sizeHa)} ${catalog.sizeUnits.ha.short}`
    : `${n0(selection.size)} ${unitInfo.short}`;
  const currentQuote = quoteQuantity(selection.plan, selection, catalog);
  const { quotes, cheapest } = useMemo(
    () => compareTiersQuantity(selection, catalog),
    [selection, catalog]
  );
  const annual = billing === 'annual';
  const totals = orderTotals(currentQuote, selection.consult, billing, catalog);
  const monthShown = annual ? annualMonthly(currentQuote.month, catalog) : currentQuote.month;
  const giaWindow = catalog.gia.tiers[selection.plan].window;
  const includedModules = catalog.modules.filter((m) => isIncluded(selection.plan, m));
  const currentSoftwareMonth =
    currentSubscription?.source === 'subscription'
      ? currentSubscription.amounts?.softwareMonth
      : undefined;
  const deltaVsCurrent =
    currentSoftwareMonth !== undefined ? currentQuote.month - currentSoftwareMonth : null;
  const seatsIncluded = catalog.seatsIncluded[selection.plan];
  const seatsLabel = (tier: PlanTier) =>
    catalog.seatsIncluded[tier] === Infinity
      ? text.plan.accessesUnlimited
      : fill(text.plan.accessesIncluded, { n: catalog.seatsIncluded[tier] });
  const moduleName = (key: string) => catalog.modules.find((m) => m.key === key)?.name ?? key;
  const sendEnabled = canSubmit && catalogState.source === 'api';

  // Modo troca: pisos pelo uso (D4). Sem `change`, todos ficam em 0 e nada muda.
  const headsFloor = change?.minimums.heads ?? 0;
  const hectaresFloor = change?.minimums.hectares ?? 0;
  const usersFloor = change?.minimums.users ?? 0;
  const measureFloor = (m: MeasureUnit, included: number) =>
    Math.max(included, m === 'cab' ? headsFloor : hectaresFloor);
  const usersMin = Math.max(seatsIncluded === Infinity ? 1 : seatsIncluded, usersFloor);

  // Troca de plano: cada medida passa a valer `max(piso do novo plano, o que a pessoa pediu)` (K-03), então
  // ao descer de nível a quantidade volta ao pedido (Pro 1.200 → Enterprise 2.000 → Pro 1.200). A medida
  // que a pessoa não mexeu (igual ao incluído do plano ANTERIOR) acompanha o incluído do novo plano.
  // O ref nasce com o plano inicial, então uma seleção salva carregada não dispara o ajuste.
  const prevPlanRef = useRef<PlanTier>(selection.plan);
  useEffect(() => {
    const prevPlan = prevPlanRef.current;
    if (prevPlan === selection.plan) return;
    prevPlanRef.current = selection.plan;
    const prevSeats = catalog.seatsIncluded[prevPlan];
    const nextSeats = catalog.seatsIncluded[selection.plan];
    const prevInc = catalog.included[prevPlan];
    const nextInc = catalog.included[selection.plan];
    setSelection((s) => {
      const next = { ...s };
      if (Number.isFinite(nextSeats)) {
        if (requested.users !== undefined) {
          next.users = Math.max(nextSeats, usersFloor, requested.users);
        } else if (Number.isFinite(prevSeats) && s.users === prevSeats) {
          next.users = nextSeats;
        }
      }
      const cabNext = (): number | undefined =>
        requested.cab !== undefined
          ? Math.max(measureFloor('cab', nextInc.cab), requested.cab)
          : undefined;
      const haNext = (): number | undefined =>
        requested.ha !== undefined
          ? Math.max(measureFloor('ha', nextInc.ha), requested.ha)
          : undefined;
      if (s.unit !== 'ha') {
        if (cabNext() !== undefined) next.size = cabNext()!;
        else if (s.size === prevInc.cab) next.size = nextInc.cab;
      }
      if (s.unit === 'ha') {
        if (haNext() !== undefined) next.size = haNext()!;
        else if (s.size === prevInc.ha) next.size = nextInc.ha;
      }
      if (s.unit === 'mix') {
        if (haNext() !== undefined) next.sizeHa = haNext()!;
        else if (s.sizeHa === prevInc.ha) next.sizeHa = nextInc.ha;
      }
      return next;
    });
  }, [selection.plan, catalog]);

  // o plano inclui um mínimo de acessos: o contratado nunca fica abaixo dele
  // (acessos ilimitados — `Infinity` — não impõem piso)
  useEffect(() => {
    const floor = Math.max(Number.isFinite(seatsIncluded) ? seatsIncluded : 0, usersFloor);
    if (floor > 0 && selection.users < floor) {
      setSelection((s) => ({ ...s, users: floor }));
    }
  }, [selection.users, seatsIncluded, usersFloor]);

  // O plano inclui uma quantidade por medida; o contratado nunca fica abaixo dela
  // (ao trocar de plano ou de medida, sobe para o incluído, como os acessos).
  useEffect(() => {
    const included = catalog.included[selection.plan];
    // `change`: o piso é o maior entre o incluído e o mínimo pelo uso (sem `change` = o incluído).
    const cabFloor = Math.max(included.cab, headsFloor);
    const haFloor = Math.max(included.ha, hectaresFloor);
    const cabLow = selection.unit !== 'ha' && selection.size < cabFloor;
    const haValue = selection.unit === 'ha' ? selection.size : selection.sizeHa;
    const haLow = selection.unit !== 'cab' && (haValue ?? 0) < haFloor;
    if (!cabLow && !haLow) return;
    setSelection((s) => {
      const next = { ...s };
      if (s.unit !== 'ha' && s.size < cabFloor) next.size = cabFloor;
      if (s.unit === 'ha' && s.size < haFloor) next.size = haFloor;
      if (s.unit === 'mix' && (s.sizeHa ?? 0) < haFloor) next.sizeHa = haFloor;
      return next;
    });
  }, [
    catalog,
    selection.plan,
    selection.unit,
    selection.size,
    selection.sizeHa,
    headsFloor,
    hectaresFloor,
  ]);

  // a recusa do servidor (422) vale para a seleção enviada; qualquer mudança de plano/módulos a limpa
  useEffect(() => {
    setRejectedModules(new Set());
  }, [selection.plan, selection.modules]);

  // Sugestão: plano mais barato que atende a mesma configuração
  // Plano abaixo mais barato: diz o que se perde (K-17); sem perda, só a economia.
  const lostByCheaper =
    cheapest && cheapest.tier !== selection.plan && RANK[cheapest.tier] < RANK[selection.plan]
      ? modulesLost(selection.plan, cheapest.tier, selection, catalog).filter(
          (m) => !HIDDEN_MODULES.has(m.key)
        )
      : [];
  const lostModulesText = () => {
    const names = lostByCheaper.map((m) => m.name);
    const shown = names.slice(0, 3).join(', ');
    return names.length > 3
      ? `${shown} ${fill(text.messages.andMore, { n: names.length - 3 })}`
      : shown;
  };
  const suggestion =
    !note && cheapest && cheapest.tier !== selection.plan && cheapest.month < currentQuote.month
      ? RANK[cheapest.tier] > RANK[selection.plan]
        ? fill(text.messages.upgradeCheaper, {
            plan: cheapest.tier,
            v: formatBRL(currentQuote.month - cheapest.month),
          })
        : fill(
            lostByCheaper.length ? text.messages.otherCheaperLoses : text.messages.otherCheaper,
            {
              plan: cheapest.tier,
              v: formatBRL(currentQuote.month - cheapest.month),
              modules: lostModulesText(),
            }
          )
      : '';

  // ---- Ações ----
  function choosePlan(plan: PlanTier) {
    setPlanUndo(null);
    const { selection: next, removed } = pruneUnavailable({ ...selection, plan }, catalog);
    setSelection(next);
    setNote(
      removed.length
        ? fill(text.messages.moduleRemoved, {
            module: removed[0].name,
            plan: removed[0].includedIn,
          })
        : ''
    );
  }

  function onToggleModule(key: string, checked: boolean) {
    if (!checked && planUndo?.key === key) {
      const modules = new Set(selection.modules);
      modules.delete(key);
      setSelection({ ...selection, plan: planUndo.plan, modules });
      setPlanUndo(null);
      setNote('');
      return;
    }
    const outcome = toggleModule(selection, key, checked, catalog);
    if (outcome.adjustedTo) setPlanUndo({ plan: selection.plan, key });
    setSelection(outcome.selection);
    setNote(
      outcome.adjustedTo
        ? fill(text.messages.moduleRequires, {
            module: outcome.module.name,
            plan: outcome.adjustedTo,
          })
        : ''
    );
  }

  // Guarda as cabeças ao ir para hectares, para voltar sem perder o que foi digitado.
  const cabMemo = useRef(
    selection.unit === 'ha' ? catalog.included[DEFAULT_SELECTION.plan].cab : selection.size
  );

  function changeUnit(unit: SizeUnit) {
    if (unit === selection.unit) return;
    const cabs = selection.unit === 'ha' ? cabMemo.current : selection.size;
    const has = selection.unit === 'ha' ? selection.size : sizeHa;
    if (selection.unit !== 'ha') cabMemo.current = selection.size;
    setSelection((s) => ({ ...s, unit, size: unit === 'ha' ? has : cabs, sizeHa: has }));
  }

  const summaryText = () =>
    [
      text.copy.heading,
      `${text.summary.size}: ${mixed ? `${n0(selection.size)} ${catalog.sizeUnits.cab.word} + ${n0(sizeHa)} ${catalog.sizeUnits.ha.word}` : `${n0(selection.size)} ${unitInfo.word}`}`,
      `${text.summary.plan} ${selection.plan}: ${formatBRL(currentQuote.base)}${text.plan.perMonth}`,
      ...currentQuote.addons.map((a) => quantitySummaryLine(a)),
      `${text.summary.accesses}: ${selection.users} (${seatsIncluded === Infinity ? text.plan.accessesUnlimited : `${seatsIncluded} ${text.summary.includedInPlan.toLowerCase()}`}${
        currentQuote.extraSeats
          ? `, ${currentQuote.extraSeats} ${text.summary.extras.toLowerCase()} × ${formatBRL(catalog.extraSeatPrice[selection.plan])} = ${formatBRL(currentQuote.seatsTotal)}`
          : ''
      })`,
      `${text.summary.modules}: ${
        currentQuote.addedModules.length
          ? currentQuote.addedModules
              .map((m) => `${m.name} (+${formatBRL(m.price ?? 0)})`)
              .join('; ')
          : text.summary.none
      }`,
      `${text.copy.software}: ${formatBRL(currentQuote.month)}${text.plan.perMonth}${
        annual
          ? ` · ${formatBRL(annualTotal(currentQuote.month, catalog))} ${text.copy.perYear}`
          : ` · ${formatBRL(currentQuote.month * 12)} ${text.copy.perYear}`
      }`,
      `${text.summary.ai}: ${catalog.gia.tiers[selection.plan].level} · ${fill(text.summary.aiValue, { n: giaWindow })}`,
    ].join('\n');

  // Linha de texto do adicional de uma medida (resumo copiado): incluído, blocos e contratado.
  function quantitySummaryLine(a: QuantityAddon) {
    const info = catalog.sizeUnits[a.measure];
    const lines = [
      `${fill(text.summary.qtyIncluded, { word: info.word })}: ${n0(a.included)} ${info.short}`,
      a.blocks > 0
        ? `${fill(text.summary.qtyAddon, { word: info.word, blocks: a.blocks, block: n0(a.blockSize) })}: ${formatBRL(a.totalCents / 100)}${text.plan.perMonth}`
        : '',
      `${fill(text.summary.qtyContracted, { word: info.word })}: ${n0(a.contracted)} ${info.short}`,
    ];
    return lines.filter(Boolean).join(' · ');
  }

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(summaryText());
      toaster.success({ title: text.summary.copied });
    } catch {
      toaster.error({ title: text.summary.copyError });
    }
  }

  function buildOrder(): OnboardingOrder {
    return orderFromSelection(selection, billing, catalog);
  }

  // ---- Envio da solicitação (F3) ----
  const quoteCheck = useQuoteCheck();

  function handleOutcome(outcome: SubmitOutcome) {
    switch (outcome.kind) {
      case 'created':
        setConfirmTotal(null);
        setChangedQuote(null);
        // Teste ativado + acesso à Minha assinatura: o toast já confirmou; a assinatura
        // mostra os dias restantes. Sem `subscription_view`, confirmação na própria tela.
        if (outcome.request.outcome === 'trial_started' && canViewSubscription) {
          navigate(MY_SUBSCRIPTION_PATH);
          break;
        }
        setResult(outcome.request);
        break;
      case 'quote_changed':
        // o catálogo pode ter mudado de versão: o simulador recarrega, a seleção fica
        queryClient.invalidateQueries({ queryKey: [subscriptionQueryKeys.catalog] });
        setConfirmTotal(null);
        setChangedQuote({ previousTotal: outcome.previousTotal, quote: outcome.quote });
        break;
      case 'modules_unavailable':
        setConfirmTotal(null);
        setChangedQuote(null);
        setRejectedModules(new Set(outcome.modules));
        setStep('modules');
        break;
      case 'conflict':
        // `useRequest` já invalidou a assinatura; o usuário confere e envia de novo
        setConfirmTotal(null);
        setChangedQuote(null);
        break;
      case 'managed_by_stripe':
        // A2-07: assinatura paga pelo cartão; o toast do useRequest avisa (suporte) e a confirmação fecha
        setConfirmTotal(null);
        setChangedQuote(null);
        break;
      case 'catalog_outdated':
        // F3-01: catálogo republicado — recarrega, mantém a seleção e pede revisão (toast do useRequest)
        refreshOutdatedCatalog();
        break;
      default:
        break;
    }
  }

  const submit = useSubmitSubscriptionRequest({ moduleName, onOutcome: handleOutcome });

  /** F3-01: o catálogo publicado mudou de versão — recarrega e fecha as confirmações (seleção mantida). */
  function refreshOutdatedCatalog() {
    queryClient.invalidateQueries({ queryKey: [subscriptionQueryKeys.catalog] });
    setConfirmTotal(null);
    setChangedQuote(null);
  }

  /**
   * F3-03: no anual, deixa claro o mensal equivalente × o cobrado no ciclo (10 meses do
   * total com GB Consult, regra do servidor); no mensal, total = cobrado agora.
   */
  function chargeText(totalMonth: number) {
    if (!annual) {
      return fill(text.api.confirmMonthly, {
        total: formatBRL(totalMonth),
        charge: formatBRL(totalMonth),
      });
    }
    return fill(text.api.confirmAnnual, {
      monthly: formatBRL(annualMonthly(totalMonth, catalog)),
      charge: formatBRL((Math.round(totalMonth * 100) * catalog.annualBilledMonths) / 100),
      months: catalog.annualBilledMonths,
      total: formatBRL(totalMonth),
    });
  }

  /** Confere a cotação no servidor antes de abrir a confirmação. */
  function startRequest() {
    if (!sendEnabled) return;
    const body = toQuoteBody(selection, billing, catalogState.version);
    quoteCheck.mutate(body, {
      onSuccess: (server) => {
        if (!server.valid) {
          setRejectedModules(new Set(server.invalidModules));
          setStep('modules');
          toaster.create({
            type: 'warning',
            title: text.api.requestEntity,
            description: fill(text.api.moduleNotAvailable, {
              modules: server.invalidModules.map(moduleName).join(', '),
            }),
          });
          return;
        }
        if (!sameMoney(server.totalMonth, totals.totalMonth)) {
          setChangedQuote({ previousTotal: totals.totalMonth, quote: server });
          return;
        }
        setConfirmTotal(server.totalMonth);
      },
      onError: (error) => {
        // F3-01: versão do catálogo não é mais a publicada → recarrega e pede revisão.
        if (isCatalogVersionOutdated(error)) {
          refreshOutdatedCatalog();
          toaster.create({
            type: 'warning',
            title: text.api.requestEntity,
            description: text.api.catalogUpdated,
          });
          return;
        }
        // Sem conferência (rede/limite): segue com o valor do simulador — o servidor confere no envio (409).
        setConfirmTotal(totals.totalMonth);
      },
    });
  }

  function sendRequest(expectedTotalMonth: number) {
    submit.mutate({ ...toQuoteBody(selection, billing, catalogState.version), expectedTotalMonth });
  }

  const requestLabel = !current
    ? text.summary.requestNew
    : RANK[selection.plan] > RANK[current.selection.plan]
      ? text.summary.requestUpgrade
      : text.summary.requestChange;

  // ---- Etapa 1: tamanho, plano, acessos e cobrança ----
  // Um seletor (régua, − / + e campo, como os acessos) por medida da atividade, com adicional, preço do
  // bloco e total contratado. Sem teto de negócio: o campo só tem um limite técnico.
  const setMeasure = (m: MeasureUnit, v: number) => {
    requested[m] = v;
    setSelection((s) => (m === 'ha' && s.unit === 'mix' ? { ...s, sizeHa: v } : { ...s, size: v }));
  };

  // Valor digitado fora do passo (ex.: 1.250): ao sair do campo sobe para o bloco cheio e avisa.
  function roundToBlock(a: QuantityAddon) {
    if (a.requested > a.included && a.requested !== a.contracted) {
      setMeasure(a.measure, a.contracted);
      setRoundedNote((n) => ({ ...n, [a.measure]: true }));
    }
  }

  const quantityFields = (
    <Flex direction="column" gap="20px" mt="12px">
      {currentQuote.addons.map((a) => {
        const info = catalog.sizeUnits[a.measure];
        const steps = addonStepTable(selection.plan, a.measure, mixed, catalog);
        const hintText = fill(text.size.graduatedHint, {
          block: n0(a.blockSize),
          unit: info.short,
          steps: steps
            .map((st) =>
              st.upToTotal === null
                ? steps.length === 1
                  ? formatBRL(st.unitCents / 100)
                  : fill(text.size.stepAbove, { price: formatBRL(st.unitCents / 100) })
                : fill(text.size.stepUpTo, {
                    price: formatBRL(st.unitCents / 100),
                    upTo: n0(st.upToTotal),
                    unit: info.short,
                  })
            )
            .join('; '),
        });
        return (
          <QuantityField
            key={a.measure}
            title={fill(text.size.quantityLabel, { word: info.word })}
            value={a.requested}
            onChange={(v) => {
              setRoundedNote((n) => ({ ...n, [a.measure]: false }));
              setMinNote((n) => ({ ...n, [a.measure]: undefined }));
              setMaxNote((n) => ({ ...n, [a.measure]: undefined }));
              setMeasure(a.measure, v);
            }}
            onAdjustedToMin={(min) => {
              // subiu ao piso por ser menor: não conta como "pedido" (volta a acompanhar o incluído)
              delete requested[a.measure];
              setMinNote((n) => ({ ...n, [a.measure]: min }));
            }}
            onAdjustedToMax={(max) => setMaxNote((n) => ({ ...n, [a.measure]: max }))}
            onBlur={() => roundToBlock(a)}
            min={measureFloor(a.measure, a.included)}
            max={TECHNICAL_MAX}
            step={a.blockSize}
            sliderMax={Math.max(info.max, measureFloor(a.measure, a.included) + a.blockSize)}
            minLabel={
              (a.measure === 'cab'
                ? change?.minimumHints?.heads
                : change?.minimumHints?.hectares) &&
              measureFloor(a.measure, a.included) > a.included
                ? a.measure === 'cab'
                  ? change?.minimumHints?.heads
                  : change?.minimumHints?.hectares
                : fill(text.size.minIncluded, {
                    n: n0(a.included),
                    unit: info.short,
                    plan: selection.plan,
                  })
            }
            labels={{
              decrease: text.size.decreaseBlock,
              increase: text.size.increaseBlock,
              input: fill(text.size.quantityLabel, { word: info.word }),
              integerOnly: text.quantity.integerOnly,
            }}
            minNoteText={
              minNote[a.measure] !== undefined
                ? fill(text.size.adjustedToMin, { n: n0(minNote[a.measure]!), unit: info.short })
                : undefined
            }
            maxNoteText={
              maxNote[a.measure] !== undefined
                ? fill(text.quantity.adjustedToMax, { n: n0(maxNote[a.measure]!) })
                : undefined
            }
            addonText={
              a.blocks > 0
                ? fill(text.size.addonBlocks, {
                    blocks: n0(a.blocks),
                    block: n0(a.blockSize),
                    qty: n0(a.blocks * a.blockSize),
                    unit: info.short,
                    price: formatBRL(a.totalCents / 100),
                  })
                : text.size.addonNone
            }
            hintText={hintText}
            contractedText={fill(text.size.contracted, {
              n: n0(a.contracted),
              unit: info.short,
            })}
            roundedText={
              roundedNote[a.measure]
                ? fill(text.size.roundedUp, {
                    block: n0(a.blockSize),
                    contracted: n0(a.contracted),
                    unit: info.short,
                  })
                : undefined
            }
          />
        );
      })}
    </Flex>
  );

  // Preço do cartão do plano:
  //  - ENQUANTO a pessoa não ajustou cabeças, hectares nem acessos (a seleção ainda é o incluído do plano
  //    selecionado — o mesmo estado em que os seletores acompanham a troca de plano), cada cartão mostra o
  //    PRÓPRIO preço base (o plano no seu incluído); clicar em outro plano não mexe nos demais;
  //  - DEPOIS de qualquer ajuste, os três mostram o preço do plano (base + adicional) para a quantidade
  //    escolhida (comparação; sem acessos extras e módulos);
  //  - modo troca ou contratante que já tem assinatura (seleção vinda da vigente): conta como ajustada
  //    (compara pela quantidade atual).
  const quantityAdjusted = (() => {
    if (change || current) return true;
    const inc = catalog.included[selection.plan];
    const seats = catalog.seatsIncluded[selection.plan];
    if (Number.isFinite(seats) && selection.users !== seats) return true;
    if (selection.unit === 'ha') return selection.size !== inc.ha;
    if (selection.unit === 'mix') return selection.size !== inc.cab || sizeHa !== inc.ha;
    return selection.size !== inc.cab;
  })();
  const planCardPrice = (tier: PlanTier) => {
    const q = quotes.find((x) => x.tier === tier);
    if (!q) return 0;
    if (!quantityAdjusted) return q.base;
    return Math.round((q.base + q.addonsTotal) * 100) / 100;
  };

  // O que cada plano traz, no próprio cartão ("Tudo do Pro, mais:"). Vem do catálogo (`planHighlights`, da API);
  // o que é igual em todos os planos (ex.: a GIA) sai do cartão, porque não ajuda a escolher.
  const highlightItems = (tier: PlanTier) => {
    const common = (item: string) =>
      catalog.tiers.every((t) => catalogState.planHighlights[t]?.items.includes(item));
    return (catalogState.planHighlights[tier]?.items ?? []).filter((item) => !common(item));
  };
  const highlightLabel = (tier: PlanTier) => {
    const inherits = catalogState.planHighlights[tier]?.inherits;
    return inherits ? fill(text.plan.listInherits, { plan: inherits }) : text.plan.listBase;
  };

  const planStep = (
    <>
      <FieldRow
        icon="map"
        title={text.size.title}
        hint={fill(text.size.hintQuantity, { block: n0(catalog.sizeUnits.cab.blockSize) })}
        wide
      >
        <Flex align="center" gap="12px" wrap="wrap" mb="6px">
          <SegmentedControl<SizeUnit>
            value={selection.unit}
            onChange={changeUnit}
            ariaLabel={text.size.unitLabel}
            options={[
              { key: 'cab', label: text.size.cab },
              { key: 'ha', label: text.size.ha },
              { key: 'mix', label: text.size.mix },
            ]}
          />
        </Flex>
        {quantityFields}
      </FieldRow>

      <FieldRow icon="blocks" title={text.plan.title} hint={text.plan.hintQuantity} wide>
        <Grid
          role="radiogroup"
          aria-label={text.plan.title}
          templateColumns={{ base: '1fr', md: 'repeat(3, minmax(0, 1fr))' }}
          gap="8px"
        >
          {catalog.tiers.map((tier) => (
            <PlanOptionCard
              key={tier}
              name={tier}
              price={formatBRL(planCardPrice(tier))}
              priceSuffix={text.plan.perMonth}
              description={`${seatsLabel(tier)} · ${tagline[tier]}`}
              accent={catalog.accent[tier]}
              selected={selection.plan === tier}
              onSelect={() => choosePlan(tier)}
              badge={current?.selection.plan === tier ? text.plan.current : undefined}
              listLabel={highlightLabel(tier)}
              items={highlightItems(tier)}
              moreLabel={text.plan.moreItems}
            />
          ))}
        </Grid>
        <Flex justify="flex-start" mt="10px">
          <Button
            title={text.plan.compare}
            variant="outline"
            size="sm"
            onClick={() => setCompareOpen(true)}
            data-testid="plan-compare-open"
          />
        </Flex>
      </FieldRow>

      <FieldRow icon="users" title={text.accesses.title} hint={text.accesses.hint}>
        <QuantityStepper
          value={selection.users}
          min={usersMin}
          max={ACCESS_MAX}
          minLabel={
            change?.minimumHints?.users &&
            usersMin > (seatsIncluded === Infinity ? 1 : seatsIncluded)
              ? change.minimumHints.users
              : fill(text.accesses.included, {
                  inc: seatsIncluded === Infinity ? '∞' : seatsIncluded,
                  plan: selection.plan,
                })
          }
          onChange={(users) => {
            requested.users = users;
            setMinNote((n) => ({ ...n, users: undefined }));
            setMaxNote((n) => ({ ...n, users: undefined }));
            setSelection((s) => ({ ...s, users }));
          }}
          onAdjustedToMin={(min) => {
            delete requested.users;
            setMinNote((n) => ({ ...n, users: min }));
          }}
          onAdjustedToMax={(max) => setMaxNote((n) => ({ ...n, users: max }))}
          labels={{
            decrease: text.accesses.decrease,
            increase: text.accesses.increase,
            input: text.accesses.quantity,
            integerOnly: text.quantity.integerOnly,
          }}
        />
        <Box aria-live="polite" role="status">
          {minNote.users !== undefined && (
            <Text fontSize="sm" color="feedBack.warnMain" mt="4px" data-testid="quantity-min-note">
              {fill(text.size.adjustedToMin, {
                n: n0(minNote.users),
                unit: text.quantity.accessesUnit,
              })}
            </Text>
          )}
          {maxNote.users !== undefined && (
            <Text fontSize="sm" color="feedBack.warnMain" mt="4px" data-testid="quantity-max-note">
              {fill(text.quantity.adjustedToMax, { n: n0(maxNote.users) })}
            </Text>
          )}
        </Box>
        <Text fontSize="xs" color="fg.muted" mt="6px">
          {fill(text.accesses.extra, { price: formatBRL(catalog.extraSeatPrice[selection.plan]) })}
        </Text>
        {currentQuote.extraSeats > 0 && (
          <Text fontSize="sm" fontWeight="semibold" mt="4px" data-testid="accesses-extra-line">
            {fill(text.accesses.extraLine, {
              n: n0(currentQuote.extraSeats),
              price: formatBRL(catalog.extraSeatPrice[selection.plan]),
              total: formatBRL(currentQuote.seatsTotal),
            })}
          </Text>
        )}
      </FieldRow>

      <FieldRow icon="calendar" title={text.billing.title} hint={text.billing.hint}>
        <Flex justify={{ md: 'flex-end' }}>
          <SegmentedControl<BillingCycle>
            value={billing}
            onChange={setBilling}
            ariaLabel={text.billing.title}
            options={[
              { key: 'monthly', label: text.billing.monthly },
              { key: 'annual', label: text.billing.annual },
            ]}
          />
        </Flex>
      </FieldRow>

      <Box pt={5}>
        <Button title={text.nav.next} onClick={() => setStep('modules')} w="full" />
      </Box>
    </>
  );

  // ---- Etapa 2: módulos e GB Consult ----
  // Organização (08/12/2026): por ÁREA, com a atividade da fazenda (etapa 1) decidindo a ordem. Primeiro até 3
  // "Mais usados" da atividade; depois as áreas que servem a ela; os módulos de outras atividades ficam
  // recolhidos (nunca escondidos se estiverem marcados). Onde o módulo já vem incluso aparece na própria linha.
  const visibleModules = catalog.modules.filter((m) => !HIDDEN_MODULES.has(m.key));
  const recommendedModules = RECOMMENDED_BY_ACTIVITY[selection.unit]
    .map((key) => visibleModules.find((m) => m.key === key))
    .filter((m): m is (typeof visibleModules)[number] => !!m);
  const recommendedKeys = new Set(recommendedModules.map((m) => m.key));
  const restModules = visibleModules.filter((m) => !recommendedKeys.has(m.key));
  const relevantGroups = groupByArea(restModules.filter((m) => servesActivity(m.key, selection.unit)));
  const otherModules = restModules.filter((m) => !servesActivity(m.key, selection.unit));
  const showOthers =
    showOtherActivities || otherModules.some((m) => selection.modules.has(m.key));

  // Troca que vale a pena: com avulsos pagos que o plano de cima já inclui, compara na hora o que a pessoa paga
  // com o plano de cima e oferece a troca num clique (um aviso só).
  const nextTier = catalog.tiers.find((t) => RANK[t] === RANK[selection.plan] + 1);
  const nextQuote = nextTier ? quotes.find((q) => q.tier === nextTier && q.valid) : undefined;
  const addonsNextIncludes = nextTier
    ? currentQuote.addedModules.filter(
        (m) => m.price !== null && m.includedIn !== 'Nenhum' && RANK[m.includedIn] <= RANK[nextTier]
      )
    : [];
  const upgradeHint = (() => {
    if (!nextTier || !nextQuote || addonsNextIncludes.length === 0) return null;
    const gained = visibleModules.filter(
      (m) =>
        m.includedIn !== 'Nenhum' &&
        RANK[m.includedIn] > RANK[selection.plan] &&
        RANK[m.includedIn] <= RANK[nextTier]
    ).length;
    const diff = nextQuote.month - currentQuote.month;
    const addonsTotal = currentQuote.addedModules.reduce((sum, m) => sum + (m.price ?? 0), 0);
    return diff <= 0
      ? {
          tone: 'saving' as const,
          message: fill(text.modules.upgradeSaving, {
            plan: nextTier,
            v: formatBRL(Math.abs(diff)),
            n: gained,
          }),
        }
      : {
          tone: 'offer' as const,
          message: fill(text.modules.upgradeOffer, {
            plan: nextTier,
            a: formatBRL(addonsTotal),
            v: formatBRL(diff),
            n: Math.max(gained - addonsNextIncludes.length, 0),
          }),
        };
  })();

  const groupTitle = (label: string) => (
    <Text
      fontSize="sm"
      fontWeight="semibold"
      color="fg.muted"
      textTransform="uppercase"
      letterSpacing="0.05em"
      mt="10px"
      mb="6px"
    >
      {label}
    </Text>
  );

  const moduleRow = (m: (typeof visibleModules)[number]) => {
    const included = isIncluded(selection.plan, m);
    // o módulo que puxou o plano pode ser desmarcado (volta ao plano anterior)
    const undoable = planUndo?.key === m.key && included;
    const rejected = rejectedModules.has(m.key);
    return (
      <CheckOptionRow
        key={m.key}
        id={`module-${m.key}`}
        label={m.name}
        description={m.description}
        icon={MODULE_ICON[m.key]}
        checked={included || selection.modules.has(m.key)}
        locked={included && !undoable}
        note={
          !included && m.price !== null && m.includedIn !== 'Nenhum'
            ? fill(text.modules.includedIn, { plan: m.includedIn })
            : undefined
        }
        trailing={
          rejected
            ? text.api.moduleNotAvailableBadge
            : included
              ? text.modules.included
              : m.price === null
                ? fill(text.modules.onlyFrom, { plan: m.includedIn })
                : `+ ${formatBRL(m.price)}`
        }
        onChange={(checked) => onToggleModule(m.key, checked)}
      />
    );
  };

  const modulesStep = (
    <>
      <Box py={4} borderBottomWidth="1px" borderColor="border.muted">
        <Text fontSize="md" fontWeight="semibold">
          {text.modules.title}
        </Text>
        <Text fontSize="base" color="fg.muted">
          {text.modules.hint}
        </Text>
      </Box>
      {upgradeHint && nextTier && (
        <Box pt={3}>
          <UpgradeHint
            tone={upgradeHint.tone}
            message={upgradeHint.message}
            actionLabel={fill(text.modules.upgradeAction, { plan: nextTier })}
            onAction={() => choosePlan(nextTier)}
          />
        </Box>
      )}
      <Flex direction="column" gap="6px" pt={3}>
        {recommendedModules.length > 0 && (
          <Box data-testid="modules-recommended">
            {groupTitle(
              fill(text.modules.recommended, { activity: text.modules.activity[selection.unit] })
            )}
            <Flex direction="column" gap="6px">
              {recommendedModules.map(moduleRow)}
            </Flex>
          </Box>
        )}
        {relevantGroups.map((group) => (
          <Box key={group.area} data-testid={`modules-area-${group.area}`}>
            {groupTitle(text.modules.areas[group.area])}
            <Flex direction="column" gap="6px">
              {group.items.map(moduleRow)}
            </Flex>
          </Box>
        ))}
        {otherModules.length > 0 && (
          <Box pt="6px">
            {!showOtherActivities && showOthers ? null : (
              <Button
                title={
                  showOtherActivities
                    ? text.modules.hideOtherActivities
                    : fill(text.modules.otherActivities, { n: otherModules.length })
                }
                variant="ghost"
                size="sm"
                onClick={() => setShowOtherActivities((v) => !v)}
                data-testid="modules-other-toggle"
              />
            )}
            {showOthers && (
              <Box data-testid="modules-other">
                {groupByArea(otherModules).map((group) => (
                  <Box key={group.area}>
                    {groupTitle(text.modules.areas[group.area])}
                    <Flex direction="column" gap="6px">
                      {group.items.map(moduleRow)}
                    </Flex>
                  </Box>
                ))}
              </Box>
            )}
          </Box>
        )}
      </Flex>

      <Flex justify="flex-start" pt={5}>
        <Button title={text.nav.back} variant="secondary" onClick={() => setStep('plan')} />
      </Flex>
    </>
  );

  // Modo troca: avisa a tela do pedido vigente (ela marca a prévia como desatualizada se divergir).
  useEffect(() => {
    change?.onOrderChange?.(buildOrder());
  }, [selection, billing]);

  // ---- Confirmação acima da régua (D-111-02: só confirmação, sem teto e sem link ao comercial) ----
  const aboveItems = [
    ...currentQuote.addons
      .filter((a) => a.requested > catalog.sizeUnits[a.measure].max)
      .map((a) => ({
        id: a.measure as NoteKey,
        value: a.requested,
        qty: n0(a.requested),
        unit: catalog.sizeUnits[a.measure].short,
      })),
    ...(selection.users > ACCESS_CONFIRM_ABOVE
      ? [
          {
            id: 'users' as NoteKey,
            value: selection.users,
            qty: n0(selection.users),
            unit: text.quantity.accessesUnit,
          },
        ]
      : []),
  ];
  const aboveKey = aboveItems.map((i) => `${i.id}:${i.value}`).join('|');
  const needsAboveConfirm = aboveKey !== '' && confirmedAbove !== aboveKey;

  const aboveConfirmation = (
    <Box
      data-testid="above-scale-confirm"
      borderLeftWidth="3px"
      borderLeftColor="summaryAccent"
      bg="summaryNoteBG"
      color="summaryText"
      borderRadius="0 10px 10px 0"
      px="12px"
      py="8px"
      fontSize="base"
      aria-live="polite"
      role="status"
    >
      {aboveItems.map((i) => (
        <Text key={i.id}>{fill(text.quantity.aboveScaleTitle, { qty: i.qty, unit: i.unit })}</Text>
      ))}
      <Box pt="8px">
        <Button
          title={text.quantity.aboveScaleConfirm}
          onClick={() => setConfirmedAbove(aboveKey)}
        />
      </Box>
    </Box>
  );

  // ---- Ação principal do resumo ----
  const summaryAction =
    needsAboveConfirm && (onboarding || canSubmit) ? (
      aboveConfirmation
    ) : onboarding ? (
      <Button
        title={onboarding.continueLabel}
        onClick={() => onboarding.onContinue(buildOrder())}
      />
    ) : change ? (
      !canSubmit ? (
        <SummaryNote>{text.api.noPermission}</SummaryNote>
      ) : (
        <Button
          title={change.reviewLabel}
          onClick={() => change.onReview(buildOrder())}
          disabled={!sendEnabled || !!change.reviewing}
          loading={!!change.reviewing}
        />
      )
    ) : !canSubmit ? (
      <SummaryNote>{text.api.noPermission}</SummaryNote>
    ) : (
      <>
        <Button
          title={requestLabel}
          onClick={startRequest}
          disabled={!sendEnabled || quoteCheck.isPending || submit.isPending}
          loading={quoteCheck.isPending}
        />
        {catalogState.source === 'fallback' && (
          <SummaryNote>{text.api.catalogFallbackNotice}</SummaryNote>
        )}
      </>
    );

  // ---- Resumo escuro ----
  const summary = (
    <SummaryPanel title={text.summary.title} icon="receipt" hideHeader={!!onboarding}>
      <SummaryGroup title={text.summary.plan}>
        <SummaryRow label={text.summary.size} value={sizeShort} />
        <SummaryRow label={text.summary.plan} value={selection.plan} />
        <SummaryRow label={text.summary.baseValue} value={formatBRL(currentQuote.base)} />
        {currentQuote.addons.map((a) => {
          const info = catalog.sizeUnits[a.measure];
          return (
            <Box key={a.measure} data-testid={`summary-qty-${a.measure}`}>
              <SummaryRow
                label={fill(text.summary.qtyIncluded, { word: info.word })}
                value={`${n0(a.included)} ${info.short}`}
                tone="included"
              />
              {a.blocks > 0 && (
                <SummaryRow
                  label={fill(text.summary.qtyAddon, {
                    word: info.word,
                    blocks: n0(a.blocks),
                    block: n0(a.blockSize),
                  })}
                  value={`+ ${formatBRL(a.totalCents / 100)}`}
                  tone="added"
                />
              )}
              <SummaryRow
                label={fill(text.summary.qtyContracted, { word: info.word })}
                value={`${n0(a.contracted)} ${info.short}`}
              />
            </Box>
          );
        })}
        <SummaryRow label={text.summary.ai} value={fill(text.summary.aiValue, { n: giaWindow })} />
        {catalogState.planDescription[selection.plan] && (
          <SummaryNote>{catalogState.planDescription[selection.plan]}</SummaryNote>
        )}
      </SummaryGroup>

      <SummaryGroup title={text.summary.accesses}>
        <SummaryRow label={text.summary.contracted} value={String(selection.users)} />
        <SummaryRow
          label={text.summary.includedInPlan}
          value={seatsIncluded === Infinity ? text.overview.unlimitedShort : String(seatsIncluded)}
          tone="included"
        />
        {currentQuote.extraSeats > 0 ? (
          <SummaryRow
            label={`${text.summary.extras}: ${currentQuote.extraSeats} × ${formatBRL(catalog.extraSeatPrice[selection.plan])}`}
            value={`+ ${formatBRL(currentQuote.seatsTotal)}`}
            tone="added"
          />
        ) : (
          <SummaryRow label={text.summary.extras} value={text.summary.none} />
        )}
        <SummaryNote>{text.summary.seatsNote}</SummaryNote>
      </SummaryGroup>

      {(currentQuote.addedModules.length > 0 || includedModules.length > 0) && (
        <SummaryGroup title={text.summary.modules}>
          {currentQuote.addedModules.map((m) => (
            <SummaryRow
              key={m.key}
              label={m.name}
              value={`+ ${formatBRL(m.price ?? 0)}`}
              tone="added"
            />
          ))}
          {includedModules.length > 0 && (
            <SummaryNote>
              {fill(text.summary.alreadyIncluded, { plan: selection.plan })}:{' '}
              {includedModules.map((m) => m.name).join(' · ')}
            </SummaryNote>
          )}
        </SummaryGroup>
      )}

      <SummaryTotal
        label={fill(annual ? text.summary.totalAnnual : text.summary.totalMonth, {
          plan: selection.plan,
        })}
        value={formatBRL(monthShown)}
        hint={
          annual
            ? fill(text.summary.annualInstead, {
                a: formatBRL(annualTotal(currentQuote.month, catalog)),
                b: formatBRL(currentQuote.month * 12),
              })
            : fill(text.summary.perYear, { v: formatBRL(currentQuote.month * 12) })
        }
      />
      {deltaVsCurrent !== null && (
        <SummaryRow
          label={text.summary.vsCurrent}
          value={
            deltaVsCurrent === 0
              ? text.summary.sameAsCurrent
              : `${deltaVsCurrent > 0 ? '+' : '−'} ${formatBRL(Math.abs(deltaVsCurrent))}${text.plan.perMonth}`
          }
          tone={deltaVsCurrent > 0 ? 'added' : 'included'}
        />
      )}

      {currentSubscription?.source === 'legacy_plan' && currentSubscription.legacyPlan && (
        <SummaryNote>
          {fill(text.api.currentLegacyPlan, { name: currentSubscription.legacyPlan.name })}
        </SummaryNote>
      )}
      {currentSubscription?.pendingRequest && !onboarding && !change && (
        <SummaryNote>
          {fill(text.api.pendingRequestNotice, {
            date: formatDate(currentSubscription.pendingRequest.createdAt, languageInUse),
          })}
        </SummaryNote>
      )}

      {/* Na etapa de módulos, o aviso de troca fica junto da lista (`UpgradeHint`): aqui não repete. */}
      {(note || (suggestion && !(step === 'modules' && upgradeHint))) && (
        <Box
          borderLeftWidth="3px"
          borderLeftColor="summaryAccent"
          bg="summaryNoteBG"
          color="summaryText"
          borderRadius="0 10px 10px 0"
          px="12px"
          py="8px"
          fontSize="base"
        >
          {note || suggestion}
        </Box>
      )}

      {!onboarding && (
        <Flex direction="column" gap="6px">
          <Text fontSize="sm" color="summaryFaint">
            {text.summary.compare}
          </Text>
          <PlanCompareStrip
            labels={{ cheapest: text.summary.cheapest, unavailable: text.summary.unavailable }}
            onSelect={(key) => choosePlan(key as PlanTier)}
            items={quotes.map((q) => ({
              key: q.tier,
              label: q.tier,
              value: q.valid ? formatBRL(q.month) : null,
              accent: catalog.accent[q.tier],
              current: q.tier === selection.plan,
              best: q.valid && q.tier === cheapest?.tier,
            }))}
          />
        </Flex>
      )}

      {change?.panel}

      <Flex direction="column" gap="8px" pt="4px">
        {summaryAction}
        {!onboarding && <DashedActionButton label={text.summary.copy} onClick={copySummary} />}
      </Flex>
    </SummaryPanel>
  );

  const leftContent =
    view === 'plans' ? (
      <PlansOverview catalogState={catalogState} tagline={tagline} />
    ) : result ? (
      <RequestResult request={result} onNewSimulation={() => setResult(null)} />
    ) : step === 'plan' ? (
      planStep
    ) : (
      modulesStep
    );

  const content = (
    <>
      <Grid
        templateColumns={{
          base: '1fr',
          lg: view === 'simulate' ? 'minmax(0, 1fr) 360px' : 'minmax(0, 1fr)',
        }}
        height="100%"
        minH={0}
      >
        <Flex direction="column" minW={0} minH={0} h="full">
          {view === 'simulate' && !onboarding && (
            // faixa dos passos: mesma altura do título do resumo e ocupando toda a largura da área branca
            <Flex
              align="center"
              justify="center"
              h={CONFIGURATOR_HEADER_HEIGHT}
              px={{ base: 4, md: 7 }}
              flexShrink={0}
              bg="cardBG"
              borderBottomWidth="1px"
              borderColor="border.muted"
            >
              <StepIndicator<StepKey>
                idPrefix="config"
                spread
                ariaLabel={text.steps.label}
                value={step}
                onChange={(key) => {
                  setResult(null);
                  setStep(key);
                }}
                steps={[
                  { key: 'plan', label: text.steps.plan },
                  { key: 'modules', label: text.steps.modules },
                ]}
              />
            </Flex>
          )}
          <Box flex="1" minH={0} px={{ base: 4, md: 7 }} py={5} overflowY="auto">
            {/* Criar conta (08/12/2026): as etapas do cadastro já estão no topo da página; aqui as duas sub-etapas do
                plano viram um seletor compacto dentro do conteúdo, no lugar da faixa de 72px. */}
            {onboarding && view === 'simulate' && !result && (
              <Flex mb={4} data-testid="config-substeps">
                <SegmentedControl<StepKey>
                  value={step}
                  onChange={setStep}
                  ariaLabel={text.steps.label}
                  options={[
                    { key: 'plan', label: `1. ${text.steps.plan}` },
                    { key: 'modules', label: `2. ${text.steps.modules}` },
                  ]}
                />
              </Flex>
            )}
            {leftContent}
          </Box>
        </Flex>
        {view === 'simulate' && (
          <Box overflowY="auto" minH={0}>
            {summary}
          </Box>
        )}
      </Grid>

      {/* Comparar planos: matriz módulo a módulo, com o cabeçalho dos planos fixo ao rolar. */}
      <SidePanel
        isOpen={compareOpen}
        onClose={() => setCompareOpen(false)}
        title={text.plan.compareTitle}
        subtitle={text.plan.compareSubtitle}
        size="lg"
      >
        <PlanModuleMatrix
          catalog={catalog}
          hiddenKeys={HIDDEN_MODULES}
          showTitle={false}
          stickyHeader
        />
      </SidePanel>

      {/* Confirmação do envio (valor conferido no servidor). */}
      <DeleteConfirmDialog
        isOpen={confirmTotal !== null}
        onClose={() => setConfirmTotal(null)}
        onConfirm={() => confirmTotal !== null && sendRequest(confirmTotal)}
        isLoading={submit.isPending}
        title={text.request.title}
        description={text.api.requestBody}
        hideQuestionMark
        warningText={confirmTotal !== null ? chargeText(confirmTotal) : undefined}
        tone="info"
        colorPalette="blue"
        confirmButtonText={text.request.confirm}
      />

      {/* 409 QUOTE_CHANGED (ou conferência divergente): mostra o valor antigo e o novo (D-FE-11). */}
      <DeleteConfirmDialog
        isOpen={changedQuote !== null}
        onClose={() => setChangedQuote(null)}
        onConfirm={() => changedQuote && sendRequest(changedQuote.quote.totalMonth)}
        isLoading={submit.isPending}
        title={text.api.quoteChangedTitle}
        description={text.api.quoteChangedBody}
        hideQuestionMark
        warningText={
          changedQuote
            ? `${text.api.quoteChangedPrevious}: ${formatBRL(changedQuote.previousTotal)}${text.plan.perMonth} · ${text.api.quoteChangedNew}: ${formatBRL(changedQuote.quote.totalMonth)}${text.plan.perMonth}${annual ? ` · ${chargeText(changedQuote.quote.totalMonth)}` : ''}`
            : undefined
        }
        tone="warning"
        colorPalette="blue"
        confirmButtonText={text.api.quoteChangedConfirm}
        cancelButtonText={text.api.quoteChangedCancel}
      />
    </>
  );

  if (onboarding) {
    return (
      <Box
        bg="cardBG"
        borderWidth="1px"
        borderColor="border.muted"
        borderRadius="2xl"
        overflow="hidden"
        h={{ base: 'auto', lg: 'min(820px, calc(100vh - 190px))' }}
        minH={{ lg: '640px' }}
      >
        {content}
      </Box>
    );
  }

  const catalogNotice =
    catalogState.source === 'fallback'
      ? text.api.catalogFallbackNotice
      : catalogState.isReference
        ? text.api.referenceNotice
        : null;

  return (
    <FormContainer
      fullBleed
      title={change?.title ?? text.pageTitle}
      subtitle={change?.subtitle ?? text.pageSubtitle}
      headerActions={
        change ? undefined : (
          <SegmentedControl<ViewKey>
            value={view}
            onChange={setView}
            ariaLabel={text.view.label}
            options={[
              { key: 'simulate', label: text.view.simulate },
              { key: 'plans', label: text.view.plans },
            ]}
          />
        )
      }
      footer={
        <Flex align="center" gap="10px" w="full" color="fg.muted" fontSize="base" wrap="wrap">
          <Icon name="info" size="sm" />
          <Text as="span">{text.simulationNotice}</Text>
          {catalogNotice && (
            <Text as="span" fontWeight="semibold" data-testid="catalog-notice">
              {catalogNotice}
            </Text>
          )}
        </Flex>
      }
    >
      {content}
    </FormContainer>
  );
}

/** Linha de configuração: ícone + título/dica à esquerda, controle à direita (ou largura total). */
function FieldRow({
  icon,
  title,
  hint,
  wide = false,
  children,
}: {
  icon: IconName;
  title: string;
  hint: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <Grid
      templateColumns={{ base: '1fr', md: wide ? '1fr' : 'minmax(0, 0.85fr) minmax(0, 1.15fr)' }}
      gap="18px 24px"
      alignItems="center"
      py={5}
      borderBottomWidth="1px"
      borderColor="border.muted"
    >
      <Flex gap="14px" align="center" minW={0}>
        <Flex
          align="center"
          justify="center"
          flexShrink={0}
          boxSize="44px"
          borderRadius="xl"
          bg="semanticNeutral.100"
          borderWidth="1px"
          borderColor="semanticNeutral.200"
          color="green.600"
        >
          <Icon name={icon} size={20} />
        </Flex>
        <Box>
          <Text fontSize="md" fontWeight="semibold">
            {title}
          </Text>
          <Text fontSize="base" color="fg.muted" lineHeight="1.4">
            {hint}
          </Text>
        </Box>
      </Flex>
      <Box minW={0}>{children}</Box>
    </Grid>
  );
}

export default Configurator;
