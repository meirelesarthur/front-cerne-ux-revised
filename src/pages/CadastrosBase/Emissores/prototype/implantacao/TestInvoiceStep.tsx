// src/pages/CadastrosBase/Emissores/prototype/implantacao/TestInvoiceStep.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F9, 03/12/2026; não portar enquanto a API não existir) — passo 6 do assistente de
// implantação fiscal (ESP-14, regra 8, aceite 5; T-02): emitir a nota de teste em homologação sem sair do assistente.
// Autorizada, mostra o número e abre a nota; rejeitada, mostra o motivo em linguagem simples (as mesmas frases da
// rejeição da NF-e, onda F7) e o atalho para corrigir (inscrição estadual → passo 1) e emitir de novo. A nota de teste
// é a emissão de NF-e de sempre, com o cliente e o item de teste do pacote (premissa PF9-7).
// -----------------------------------------------------------------------------

import { useEffect, useState } from 'react';

import { Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { ViewField } from '@/components/Form/ViewField';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { EnvironmentBanner } from '@/components/ui/EnvironmentBanner';
import { StepHeader } from '@/components/ui/StepHeader';

import { useLanguage } from '@/hooks/useLanguage';

import { goToSetupStep, issueSetupTestInvoice } from '@/pages/Fiscal/prototype/fiscalSetupService';

import { apiRefusal, fill, isoToBr, type SetupStepProps } from './setupShared';

const NFE_ROUTE = '/fiscal/nfe-emitidas';

export function TestInvoiceStep({ view, onView, bind, goTo }: SetupStepProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalSetup;
  const T = text.testInvoice;
  const rejectionText = languageGB.nfeEmission.rejection;

  const issuer = view.issuer;
  const inProduction = issuer?.environment === 'producao';
  const test = view.test_invoice;
  const authorized = test?.status === 'authorized';
  const defaultSeries = issuer?.series.find((s) => s.is_active && s.is_default) ?? null;

  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<{ message: string | null; check: string[] } | null>(null);

  async function emit() {
    setBusy(true);
    setRefusal(null);
    try {
      onView(await issueSetupTestInvoice(view.key));
    } catch (error) {
      const found = apiRefusal(error);
      setRefusal({ message: found.message, check: found.check });
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    bind({
      nextDisabled: !(authorized || inProduction),
      submit: async () => {
        try {
          return await goToSetupStep(view.key, 'production');
        } catch (error) {
          setRefusal({ message: apiRefusal(error).message, check: [] });
          return null;
        }
      },
    });
  }, [authorized, bind, inProduction, view.key]);

  const rejection = test?.status === 'rejected' ? test.rejection : null;
  const rejectionReason = rejection
    ? rejection.reason && rejectionText.reasons[rejection.reason]
      ? fill(rejectionText.reasons[rejection.reason], rejection.params)
      : rejectionText.unknown
    : null;
  const rejectionNext = rejection
    ? rejection.reason && rejectionText.next[rejection.reason]
      ? rejectionText.next[rejection.reason]
      : rejectionText.support
    : null;

  const noOperation = !view.test_invoice_operation && !inProduction;

  return (
    <Stack gap={6}>
      <StepHeader title={T.title} subtitle={T.subtitle} />
      <EnvironmentBanner environment={issuer?.environment ?? null} sticky={false} mb={0} />

      <Stack gap={5} data-tour="fiscal-setup-test-invoice">
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
          <ViewField
            label={T.issuer}
            value={issuer?.trade_name || issuer?.name || '—'}
          />
          <ViewField
            label={T.invoice}
            value={
              test?.number
                ? fill(T.invoiceValue, { number: test.number, serie: test.series ?? defaultSeries?.number ?? '—' })
                : T.notPrepared
            }
          />
          <ViewField label={T.operation} value={view.test_invoice_operation?.name ?? '—'} />
          <ViewField label={T.recipient} value={T.recipientValue} />
          <ViewField label={T.item} value={T.itemValue} />
        </SimpleGrid>

        {inProduction ? (
          <BlockNotice mt={0} tone="ok" reason={T.inProduction} />
        ) : noOperation ? (
          <BlockNotice
            mt={0}
            reason={T.errors.noOperation}
            action={{ label: T.goToOperations, onClick: () => goTo('package') }}
          />
        ) : authorized && test ? (
          <BlockNotice
            mt={0}
            tone="ok"
            reason={fill(T.authorized, { number: test.number, date: isoToBr(test.authorized_at) })}
            action={{ label: T.viewInvoice, to: `${NFE_ROUTE}/${test.uuid}`, newTab: true }}
          />
        ) : rejection && test ? (
          <BlockNotice
            mt={0}
            // O motivo do aviso é um parágrafo: título e motivo vão em linhas de texto (span em bloco), não em div.
            reason={
              <>
                <Text as="span" display="block" fontSize="inherit" fontWeight="semibold">
                  {fill(T.rejectedTitle, { number: test.number })}
                </Text>
                <Text as="span" display="block" fontSize="inherit" fontWeight="normal" mt={1}>
                  {rejectionReason}
                </Text>
              </>
            }
            nextStep={rejectionNext}
            action={
              rejection.reason === 'issuer_ie'
                ? { label: T.fixIssuer, onClick: () => goTo('issuer') }
                : { label: T.viewInvoice, to: `${NFE_ROUTE}/${test.uuid}`, newTab: true }
            }
            secondaryAction={{ label: T.emitAgain, onClick: () => void emit() }}
          />
        ) : (
          <Flex>
            <Button title={T.emit} type="button" loading={busy} onClick={() => void emit()} />
          </Flex>
        )}

        {refusal && (
          <BlockNotice
            mt={0}
            reason={refusal.message ?? T.errors.notIssuing}
            items={
              refusal.check.length > 1
                ? refusal.check.map((line, index) => ({ key: String(index), text: line }))
                : undefined
            }
          />
        )}
      </Stack>
    </Stack>
  );
}

export default TestInvoiceStep;
