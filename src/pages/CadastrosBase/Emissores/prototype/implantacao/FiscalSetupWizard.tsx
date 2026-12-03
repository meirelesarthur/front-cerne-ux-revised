// src/pages/CadastrosBase/Emissores/prototype/implantacao/FiscalSetupWizard.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F9, 03/12/2026; não portar enquanto a API não existir) — ASSISTENTE DE IMPLANTAÇÃO FISCAL
// (ESP-14; T-02; F-01). Rota /cadastros-base/emissores/implantacao, só com `FISCAL_PROTOTYPE`; sem item de menu
// (D-14): entra pelo "Novo" e pelo estado vazio de Emissores, pelo checklist e pelo fluxo "Implantação fiscal" dos
// Primeiros passos.
//   - sete passos (emissor, certificado, atividades, Operações, contador, nota de teste, produção) com
//     `StepIndicator`/`StepHeader`/`StepFooter`/`StepBody`; os passos já alcançados ficam abertos e marcados como
//     feitos;
//   - o progresso fica guardado por emissor: sair e voltar retoma o passo em que parou (ESP-14, regra 1); quem
//     começou e quem mexeu por último aparecem abaixo dos passos;
//   - mais de um emissor: o seletor do cabeçalho troca de implantação ou começa outra ("Novo emissor");
//   - "Não vou emitir nota agora" (passo 1) encerra a implantação daquele emissor (o checklist marca os itens de
//     emissão como "não se aplica" sozinho);
//   - quem não tem `issue_edit` (Contador, Faturista, consulta) não executa passos: vê o aviso e o atalho para o
//     checklist (premissa PF9-11).
// Parâmetros: `?emissor=<uuid>` retoma aquele emissor; `?novo=1` começa outro; `?passo=<passo>` abre um passo já
// alcançado (atalho "Resolver" do checklist).
// -----------------------------------------------------------------------------

import { useCallback, useEffect, useMemo, useState } from 'react';

import { Box, Flex, Spinner, Stack, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { Button } from '@/components/Button';
import { Select } from '@/components/Form/Select';
import { FormContainer } from '@/components/Layout/FormContainer';
import { QueryErrorState } from '@/components/QueryErrorState';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { GuidedEmptyState } from '@/components/ui/GuidedEmptyState';
import { StepBody } from '@/components/ui/StepBody';
import { StepFooter } from '@/components/ui/StepFooter';
import { StepIndicator } from '@/components/ui/StepIndicator';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import {
  previousSetupStep,
  SETUP_STEPS,
  type SetupStep,
  setupStepNumber,
} from '@/utils/fiscalSetupChecklist';

import {
  FISCAL_CHECKLIST_ROUTE,
  fiscalSetupQueryKey,
  type FiscalSetupView,
  getFiscalSetup,
  goToSetupStep,
  type SetupProgressRef,
} from '@/pages/Fiscal/prototype/fiscalSetupService';
import { ISSUERS_ROUTE, issuerQueryKey } from '@/pages/Fiscal/prototype/issuerService';

import { AccountantStep } from './AccountantStep';
import { ActivitiesStep } from './ActivitiesStep';
import { CertificateStep } from './CertificateStep';
import { IssuerStep } from './IssuerStep';
import { PackageStep } from './PackageStep';
import { ProductionStep } from './ProductionStep';
import { apiRefusal, fill, isoToBr, type SetupStepProps, type StepHandler } from './setupShared';
import { TestInvoiceStep } from './TestInvoiceStep';

type Option = { value: string; label: string };

const NEW_ISSUER = '__novo';

const STEP_COMPONENT: Record<SetupStep, (props: SetupStepProps) => JSX.Element> = {
  issuer: IssuerStep,
  certificate: CertificateStep,
  activities: ActivitiesStep,
  package: PackageStep,
  accountant: AccountantStep,
  test_invoice: TestInvoiceStep,
  production: ProductionStep,
};

export function FiscalSetupWizard() {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalSetup;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const { can } = usePermissions();
  const canEdit = can('issue_edit');

  const issuerParam = params.get('emissor');
  const novo = params.get('novo') === '1';
  const stepParam = params.get('passo');

  const query = useQuery({
    queryKey: [fiscalSetupQueryKey.view, issuerParam, novo, stepParam],
    queryFn: () => getFiscalSetup({ issuer: issuerParam, novo, step: stepParam }),
    enabled: canEdit,
    refetchOnWindowFocus: false,
    gcTime: 0,
  });

  const [view, setView] = useState<FiscalSetupView | null>(null);
  const [handler, setHandler] = useState<StepHandler | null>(null);
  const [busy, setBusy] = useState(false);
  // Implantação concluída que a pessoa reabriu por um passo do indicador.
  const [reviewing, setReviewing] = useState(false);
  const [navigationError, setNavigationError] = useState<string | null>(null);

  useEffect(() => {
    if (query.data) setView(query.data);
  }, [query.data]);

  // Outra implantação (outro emissor): começa fora da revisão.
  const viewKey = view?.key;
  useEffect(() => {
    setReviewing(false);
  }, [viewKey]);

  // O que o assistente muda aparece em Emissores, no detalhe do emissor e no checklist.
  useEffect(
    () => () => {
      void queryClient.invalidateQueries({ queryKey: [issuerQueryKey.list] });
      void queryClient.invalidateQueries({ queryKey: [issuerQueryKey.detail] });
      void queryClient.invalidateQueries({ queryKey: [fiscalSetupQueryKey.checklist] });
    },
    [queryClient]
  );

  const syncUrl = useCallback(
    (next: FiscalSetupView) => {
      const uuid = next.issuer?.uuid;
      if (!uuid) return;
      if (params.get('emissor') === uuid && !params.has('novo') && !params.has('passo')) return;
      setParams({ emissor: uuid }, { replace: true });
    },
    [params, setParams]
  );

  const applyView = useCallback(
    (next: FiscalSetupView, review = false) => {
      setNavigationError(null);
      setView(next);
      setReviewing(review);
      syncUrl(next);
    },
    [syncUrl]
  );

  const goTo = useCallback(
    (step: SetupStep) => {
      if (!viewKey) return;
      setNavigationError(null);
      goToSetupStep(viewKey, step)
        .then((next) => applyView(next, true))
        .catch((error) => setNavigationError(apiRefusal(error).message));
    },
    [applyView, viewKey]
  );

  const bind = useCallback((next: StepHandler) => setHandler(next), []);
  const onView = useCallback((next: FiscalSetupView) => setView(next), []);

  const steps = useMemo(
    () => SETUP_STEPS.map((step) => ({ key: step, label: text.steps[step] })),
    [text.steps]
  );

  const progressLabel = (progress: SetupProgressRef) => {
    const name = progress.issuer_name || text.switcher.unnamed;
    if (progress.not_issuing) return fill(text.switcher.notIssuing, { name });
    if (progress.finished) return fill(text.switcher.finished, { name });
    return fill(text.switcher.inProgress, { name, step: setupStepNumber(progress.step) });
  };

  const switcherOptions: Option[] = [
    ...(view?.progresses ?? []).map((progress) => ({
      value: progress.key,
      label: progressLabel(progress),
    })),
    ...((view?.progresses ?? []).some((p) => !p.issuer_uuid && !p.finished)
      ? []
      : [{ value: NEW_ISSUER, label: text.switcher.newIssuer }]),
  ];

  function switchTo(value: string | null) {
    if (!value || value === view?.key) return;
    const progress = view?.progresses.find((p) => p.key === value);
    if (value === NEW_ISSUER || (progress && !progress.issuer_uuid)) setParams({ novo: '1' });
    else if (progress?.issuer_uuid) setParams({ emissor: progress.issuer_uuid });
  }

  async function next() {
    if (!handler) return;
    setBusy(true);
    try {
      const result = await handler.submit();
      if (result) applyView(result);
    } finally {
      setBusy(false);
    }
  }

  function back() {
    if (!view) return;
    const previous = previousSetupStep(view.step);
    if (!previous) navigate(ISSUERS_ROUTE);
    else goTo(previous);
  }

  const checklistButton = (
    <Button
      title={text.actions.checklist}
      variant="secondary"
      type="button"
      onClick={() => navigate(FISCAL_CHECKLIST_ROUTE)}
    />
  );

  // ---- quem só consulta ----
  if (!canEdit) {
    return (
      <FormContainer title={text.pageTitle} subtitle={text.pageSubtitle}>
        <Box px={5} pb={5} data-tour="fiscal-setup-wizard" data-tour-step="read-only">
          <BlockNotice
            mt={0}
            reason={text.readOnly.reason}
            nextStep={text.readOnly.nextStep}
            action={{ label: text.actions.checklist, to: FISCAL_CHECKLIST_ROUTE }}
          />
        </Box>
      </FormContainer>
    );
  }

  if (!view) {
    return (
      <FormContainer title={text.pageTitle} subtitle={text.pageSubtitle}>
        <Box px={5} pb={5}>
          {query.isError ? (
            <QueryErrorState
              error={query.error}
              message={text.loadError}
              onRetry={() => query.refetch()}
              isRetrying={query.isFetching}
              retryLabel={text.actions.retry}
            />
          ) : (
            <Flex justify="center" py={16}>
              <Spinner />
            </Flex>
          )}
        </Box>
      </FormContainer>
    );
  }

  const done = view.finished && !reviewing;
  const issuerName = view.issuer ? view.issuer.trade_name || view.issuer.name : '';
  const Current = STEP_COMPONENT[view.step];
  const reachedIndex = SETUP_STEPS.indexOf(view.reached);
  const isStepDisabled = (step: SetupStep) =>
    view.not_issuing ? step !== 'issuer' : SETUP_STEPS.indexOf(step) > reachedIndex;
  const isStepDone = (step: SetupStep) =>
    (view.finished && !view.not_issuing) || SETUP_STEPS.indexOf(step) < reachedIndex;
  // Começando outro emissor com uma implantação parada no meio (ex.: saiu e voltou pelo "Novo"): retomar é um clique.
  // Parada no passo 1 não conta (é o emissor que já existia, só aberto no assistente).
  const stopped =
    !view.issuer && !done
      ? view.progresses.filter(
          (p) =>
            p.issuer_uuid &&
            !p.finished &&
            !p.not_issuing &&
            p.step !== 'issuer' &&
            p.key !== view.key
        )
      : [];
  const people = [
    view.started_by
      ? fill(text.startedBy, { name: view.started_by.name, date: isoToBr(view.started_by.at) })
      : null,
    view.updated_by
      ? fill(text.updatedBy, { name: view.updated_by.name, date: isoToBr(view.updated_by.at) })
      : null,
  ].filter(Boolean);

  return (
    <FormContainer
      title={text.pageTitle}
      subtitle={text.pageSubtitle}
      headerActions={
        <Flex gap={3} align="center" wrap="wrap">
          <Box w="280px" data-tour="fiscal-setup-switcher">
            <Select
              name="setup_issuer"
              placeholder={text.switcher.label}
              options={switcherOptions}
              value={switcherOptions.find((o) => o.value === view.key) ?? null}
              onChange={(option) => switchTo((option as Option | null)?.value ?? null)}
              noClearable
            />
          </Box>
          {checklistButton}
        </Flex>
      }
      footer={
        done ? undefined : (
          <StepFooter
            stepLabel={fill(text.stepCounter, {
              current: setupStepNumber(view.step),
              total: SETUP_STEPS.length,
            })}
            backLabel={view.step === 'issuer' ? text.actions.exit : text.actions.back}
            nextLabel={handler?.nextLabel ?? text.actions.next}
            onBack={back}
            onNext={() => void next()}
            backDisabled={busy}
            nextLoading={busy}
            nextDisabled={busy || !handler || !!handler.nextDisabled}
          />
        )
      }
    >
      {/* Concluída, a tela fica sem rodapé e o FormContainer não dá respiro ao corpo: o respiro vem daqui. */}
      <Stack
        gap={6}
        px={done ? 5 : 0}
        pb={done ? 5 : 0}
        data-tour="fiscal-setup-wizard"
        data-tour-step={done ? 'done' : view.step}
      >
        <Stack gap={2}>
          <Box
            bg="cardBG"
            borderWidth="1px"
            borderColor="border.muted"
            borderRadius="2xl"
            px={{ base: 4, md: 6 }}
            py={3}
          >
            <StepIndicator<SetupStep>
              spread
              labelPlacement="below"
              ariaLabel={text.stepsLabel}
              steps={steps}
              value={done ? (view.not_issuing ? 'issuer' : 'production') : view.step}
              onChange={(step) => goTo(step)}
              isStepDisabled={isStepDisabled}
              isStepDone={isStepDone}
            />
          </Box>
          {people.length > 0 && (
            <Text fontSize="sm" color="fg.muted" data-testid="setup-people">
              {people.join(' · ')}
            </Text>
          )}
        </Stack>

        {stopped.map((progress) => (
          <BlockNotice
            key={progress.key}
            mt={0}
            tone="ok"
            reason={fill(text.resume.reason, {
              name: progress.issuer_name || text.switcher.unnamed,
              step: setupStepNumber(progress.step),
              label: text.steps[progress.step],
            })}
            action={{
              label: text.resume.action,
              onClick: () => progress.issuer_uuid && setParams({ emissor: progress.issuer_uuid }),
            }}
          />
        ))}

        {navigationError && <BlockNotice mt={0} reason={navigationError} />}

        {done ? (
          <GuidedEmptyState
            icon={view.not_issuing ? 'inbox' : 'check-circle'}
            title={view.not_issuing ? text.done.notIssuingTitle : text.done.issuingTitle}
            description={fill(
              view.not_issuing ? text.done.notIssuingDescription : text.done.issuingDescription,
              { name: issuerName }
            )}
            action={{
              label: text.actions.checklist,
              onClick: () => navigate(FISCAL_CHECKLIST_ROUTE),
            }}
            secondaryAction={{
              label: text.actions.otherIssuer,
              onClick: () => setParams({ novo: '1' }),
            }}
          />
        ) : (
          // Bloco comum em volta: dentro da pilha (flex), a margem automática do StepBody encolheria o passo ao
          // tamanho do conteúdo e a largura mudaria a cada passo.
          <Box>
            <StepBody>
              <Current
                key={`${view.key}-${view.step}`}
                view={view}
                onView={onView}
                bind={bind}
                goTo={goTo}
              />
            </StepBody>
          </Box>
        )}
      </Stack>
    </FormContainer>
  );
}

export default FiscalSetupWizard;
