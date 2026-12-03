// src/pages/CadastrosBase/Emissores/prototype/IssuerActivationPanel.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F4, 03/12/2026; não portar enquanto a API não existir) — ativar produção e voltar para
// homologação, por emissor (ESP-12, regra 3; Q-12):
//   - ativar é uma ação própria, com confirmação REFORÇADA (C-05, `activate_production`): "Notas emitidas a partir
//     de agora têm validade fiscal", o resumo e o motivo (vai para o histórico);
//   - sem certificado válido, sem série padrão ativa ou sem nota de teste autorizada, a ação fica bloqueada com o
//     motivo e o caminho (C-16; aceite 2);
//   - voltar para homologação também é reforçada (`change_environment`) e pede motivo.
// Quem só consulta não vê as ações.
// Onda F9 (03/12/2026): o assistente de implantação fiscal usa este mesmo painel no passo 7; lá, "Emitir nota de
// teste" volta ao passo 6 (`onIssueTest`) em vez de abrir a nota.
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Box, Flex, Stack, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { Textarea } from '@/components/Form/Textarea';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { ProportionalConfirmDialog } from '@/components/ui/ProportionalConfirmDialog';
import { toaster } from '@/components/ui/toaster';

import { useLanguage } from '@/hooks/useLanguage';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import { type ProductionBlocker, productionBlockers } from '@/utils/issuerActivation';

import { activateIssuerProduction, backIssuerToHomologation, type IssuerDetailView } from '@/pages/Fiscal/prototype/issuerService';

import { ymdToBr } from './issuerView';

/**
 * Emitir a nota de teste: a emissão de NF-e de sempre (o ambiente do emissor decide que é teste). Desde a onda F6
 * (03/12/2026), a nota nova já abre com este emissor (`?emissor=<uuid>`).
 */
const TEST_INVOICE_ROUTE = '/fiscal/nfe-emitidas/novo';

type Dialog = 'activate' | 'back' | null;

export function IssuerActivationPanel({
  issuer,
  canEdit,
  onEdit,
  onChanged,
  onIssueTest,
}: {
  issuer: IssuerDetailView;
  canEdit: boolean;
  /** Abre a edição (o caminho quando falta série padrão). */
  onEdit: () => void;
  onChanged: () => Promise<void>;
  /** Emitir a nota de teste sem sair de onde está (assistente de implantação); sem a prop, abre a nota nova. */
  onIssueTest?: () => void;
}) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalIssuers;
  const reasonLabel = text.activation.reasonLabel;
  const reasonRequired = languageGB.fiscalKit.changeLog.errors.reason;
  const [dialog, setDialog] = useState<Dialog>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!dialog) return;
    setReason('');
    setError(undefined);
  }, [dialog]);

  if (!issuer.issues_invoice || !canEdit) return null;

  const blockers = productionBlockers({
    issues_invoice: issuer.issues_invoice,
    environment: issuer.environment,
    certificate_valid_until: issuer.certificate?.valid_until ?? null,
    has_test_invoice: !!issuer.test_invoice,
    series: issuer.series,
  });

  const nextStep = (blocker: ProductionBlocker) =>
    blocker === 'certificate_missing' || blocker === 'certificate_expired'
      ? text.activation.nextSteps.certificate
      : blocker === 'no_default_series'
        ? text.activation.nextSteps.series
        : blocker === 'no_test_invoice'
          ? text.activation.nextSteps.testInvoice
          : null;

  async function confirm(kind: 'activate' | 'back') {
    if (!reason.trim()) {
      setError(reasonRequired);
      return;
    }
    setBusy(true);
    try {
      if (kind === 'activate') await activateIssuerProduction(issuer.uuid, reason.trim());
      else await backIssuerToHomologation(issuer.uuid, reason.trim());
      await onChanged();
      toaster.success({ title: kind === 'activate' ? text.activation.doneToast : text.backToHomologation.doneToast });
      setDialog(null);
    } catch (err) {
      setError(extractApiErrorMessage(err) ?? reasonRequired);
    } finally {
      setBusy(false);
    }
  }

  const reasonField = (
    <Textarea
      name="environment_reason"
      label={reasonLabel}
      placeholder={text.activation.reasonPlaceholder}
      value={reason}
      onChange={(event) => {
        setReason(event.target.value);
        setError(undefined);
      }}
      isRequired
      error={error}
      rows={3}
      maxLength={500}
    />
  );

  const defaultSeries = issuer.series.find((s) => s.is_active && s.is_default);

  return (
    <Box data-testid="issuer-activation">
      {issuer.environment === 'homologacao' && blockers.length > 0 && (
        <BlockNotice
          mt={0}
          // O motivo e o próximo passo do aviso são parágrafos: cada linha vai num span em bloco, e não num div ou
          // noutro parágrafo (HTML válido, como o motivo da rejeição no assistente, F9).
          reason={blockers.map((blocker, index) => (
            <Text key={blocker} as="span" display="block" fontSize="inherit" fontWeight="inherit" mt={index ? 1 : 0}>
              {text.activation.blockers[blocker]}
            </Text>
          ))}
          nextStep={blockers
            .map((blocker) => ({ blocker, step: nextStep(blocker) }))
            .filter((line): line is { blocker: ProductionBlocker; step: string } => !!line.step)
            .map(({ blocker, step }, index) => (
              <Text key={blocker} as="span" display="block" fontSize="inherit" mt={index ? 1 : 0}>
                {step}
              </Text>
            ))}
          action={
            blockers.includes('no_test_invoice')
              ? onIssueTest
                ? { label: text.actions.issueTest, onClick: onIssueTest }
                : { label: text.actions.issueTest, to: `${TEST_INVOICE_ROUTE}?emissor=${issuer.uuid}` }
              : undefined
          }
          secondaryAction={blockers.includes('no_default_series') ? { label: text.actions.edit, onClick: onEdit } : undefined}
        />
      )}

      <Flex gap={3} wrap="wrap">
        {issuer.environment === 'homologacao' && blockers.length === 0 && (
          <Button title={text.actions.activate} type="button" onClick={() => setDialog('activate')} />
        )}
        {issuer.environment === 'producao' && (
          <Button title={text.actions.backToHomologation} variant="secondary" type="button" onClick={() => setDialog('back')} />
        )}
      </Flex>

      <ProportionalConfirmDialog
        isOpen={dialog === 'activate'}
        onClose={() => setDialog(null)}
        action="activate_production"
        title={text.activation.title}
        description={
          <Stack gap={4}>
            <Text>{text.activation.description}</Text>
            {reasonField}
          </Stack>
        }
        summary={[
          text.activation.summaryIssuer.replace('{name}', issuer.trade_name || issuer.name),
          ...(defaultSeries
            ? [text.activation.summarySeries.replace('{number}', String(defaultSeries.number)).replace('{next}', String(defaultSeries.last_number + 1))]
            : []),
          ...(issuer.certificate ? [text.activation.summaryCertificate.replace('{date}', ymdToBr(issuer.certificate.valid_until))] : []),
          text.activation.summaryValidity,
        ]}
        confirmLabel={text.activation.confirm}
        loading={busy}
        onConfirm={() => confirm('activate')}
      />
      <ProportionalConfirmDialog
        isOpen={dialog === 'back'}
        onClose={() => setDialog(null)}
        action="change_environment"
        title={text.backToHomologation.title}
        description={
          <Stack gap={4}>
            <Text>{text.backToHomologation.description}</Text>
            {reasonField}
          </Stack>
        }
        summary={[text.backToHomologation.summaryValidity, text.backToHomologation.summaryTest]}
        confirmLabel={text.backToHomologation.confirm}
        loading={busy}
        onConfirm={() => confirm('back')}
      />
    </Box>
  );
}

export default IssuerActivationPanel;
