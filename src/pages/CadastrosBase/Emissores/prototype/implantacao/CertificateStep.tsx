// src/pages/CadastrosBase/Emissores/prototype/implantacao/CertificateStep.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F9, 03/12/2026; não portar enquanto a API não existir) — passo 2 do assistente de
// implantação fiscal (ESP-14, regra 3, aceite 3): o certificado A1 com verificação (válido segue; vencido é recusado
// com o motivo e o caminho, C-16) e a série padrão com o último número usado. A senha só é conferida: nunca sai da
// tela nem é guardada (premissa PF9-6). A recusa é a regra pura `firstSetupCertificateMessage` (a mesma do simulador).
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';

import { Flex, Stack } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { FileUpload } from '@/components/Form/FileUpload';
import { Input } from '@/components/Form/Input';
import { MaskedInput } from '@/components/Form/MaskedInput';
import { FormSection } from '@/components/FormSection';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { StepHeader } from '@/components/ui/StepHeader';

import { useLanguage } from '@/hooks/useLanguage';

import { seriesProblems } from '@/utils/issuerActivation';
import {
  firstSetupCertificateMessage,
  setupCertificateMessage,
  setupCertificateProblem,
} from '@/utils/fiscalSetupChecklist';

import {
  type SetupCertificateCheck,
  saveSetupCertificate,
  verifySetupCertificate,
} from '@/pages/Fiscal/prototype/fiscalSetupService';
import { setupCertificateTexts } from '@/pages/Fiscal/prototype/fiscalSetupTexts';

import { ymdToBr } from '../issuerView';
import { apiRefusal, fill, type SetupStepProps } from './setupShared';

const CERTIFICATE_ACCEPT = '.pfx,.p12';
const CERTIFICATE_MAX_MB = 5;

export function CertificateStep({ view, bind }: SetupStepProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalSetup;
  const T = text.certificate;
  const texts = useMemo(
    () => setupCertificateTexts(text, languageGB.fiscalIssuers),
    [text, languageGB.fiscalIssuers]
  );

  const issuer = view.issuer;
  const defaultSeries = issuer?.series.find((s) => s.is_active && s.is_default) ?? null;

  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [checked, setChecked] = useState<SetupCertificateCheck | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [fileError, setFileError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [seriesNumber, setSeriesNumber] = useState<number | null>(defaultSeries?.number ?? 1);
  const [lastNumber, setLastNumber] = useState<number | null>(defaultSeries?.last_number ?? 0);
  const [seriesError, setSeriesError] = useState<string | undefined>();
  const [lastNumberError, setLastNumberError] = useState<string | undefined>();
  const [refusal, setRefusal] = useState<string | null>(null);

  // O certificado que vale no passo: o verificado agora ou o que o emissor já tem.
  const certificate = checked ?? issuer?.certificate ?? null;
  const problem = certificate ? setupCertificateProblem(certificate.valid_until) : null;

  async function verify() {
    setRefusal(null);
    const missingFile = !file ? T.errors.file : undefined;
    const missingPassword = !password ? T.errors.password : undefined;
    setFileError(missingFile);
    setPasswordError(missingPassword);
    if (missingFile || missingPassword || !file) return;
    setVerifying(true);
    try {
      // Só o nome do arquivo e se há senha: a senha não sai da tela (PF9-6).
      setChecked(
        await verifySetupCertificate(view.key, {
          file_name: file.name,
          has_password: password.length > 0,
        })
      );
    } catch (error) {
      const found = apiRefusal(error);
      setFileError(found.fields.file);
      setPasswordError(found.fields.password);
      if (!found.fields.file && !found.fields.password) setRefusal(found.message);
    } finally {
      setVerifying(false);
    }
  }

  useEffect(() => {
    bind({
      submit: async () => {
        setRefusal(null);
        const series = { number: seriesNumber ?? 0, last_number: lastNumber ?? -1 };
        const check = seriesProblems([{ ...series, is_default: true, is_active: true }], true);
        const seriesItem = check.items[0];
        setSeriesError(
          seriesItem === 'number' || seriesItem === 'duplicate'
            ? texts.series[seriesItem]
            : undefined
        );
        setLastNumberError(
          seriesItem === 'last_number' || seriesItem === 'last_number_decreased'
            ? texts.series[seriesItem]
            : undefined
        );
        const message = firstSetupCertificateMessage(
          {
            certificate_valid_until: certificate?.valid_until ?? null,
            series: [{ ...series, is_default: true, is_active: true }],
          },
          texts
        );
        if (message) {
          if (!certificate) setFileError(message);
          return null;
        }
        try {
          return await saveSetupCertificate(view.key, { certificate: checked, series });
        } catch (error) {
          setRefusal(apiRefusal(error).message);
          return null;
        }
      },
    });
  }, [bind, certificate, checked, lastNumber, seriesNumber, texts, view.key]);

  const seriesInUse = !!defaultSeries?.in_use;

  return (
    <Stack gap={6}>
      <StepHeader title={T.title} subtitle={T.subtitle} />

      <FormSection title={T.file} hint={T.fileHint} columns={1}>
        <Stack gap={4} data-tour="fiscal-setup-certificate">
          <FileUpload
            accept={CERTIFICATE_ACCEPT}
            maxSizeMb={CERTIFICATE_MAX_MB}
            file={file}
            onFileSelected={(next) => {
              setFile(next);
              setChecked(null);
              setFileError(undefined);
            }}
            onRemove={() => {
              setFile(null);
              setChecked(null);
            }}
            error={fileError}
            dropzoneTitle={T.dropzoneTitle}
            dropzoneDraggingTitle={T.dropzoneDragging}
            changeLabel={T.changeFile}
            removeLabel={T.removeFile}
            errorTypeMessage={T.errorType}
            errorSizeMessage={T.errorSize}
          />
          <Flex gap={3} align="flex-end" wrap="wrap">
            <Stack flex="1" minW="240px" maxW="360px">
              <Input
                name="certificate_password"
                type="password"
                autoComplete="off"
                label={T.password}
                placeholder={T.passwordPlaceholder}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setPasswordError(undefined);
                  setChecked(null);
                }}
                error={passwordError}
                isRequired
              />
            </Stack>
            <Button
              title={T.verify}
              variant="secondary"
              type="button"
              loading={verifying}
              onClick={verify}
              mb={passwordError ? 6 : 0}
            />
          </Flex>

          {certificate && !problem && (
            <BlockNotice
              mt={0}
              tone="ok"
              reason={fill(checked ? T.valid : T.current, {
                name: certificate.name,
                date: ymdToBr(certificate.valid_until),
              })}
            />
          )}
          {certificate && problem && (
            <BlockNotice
              mt={0}
              reason={setupCertificateMessage(problem, certificate.valid_until, texts)}
              nextStep={T.expiredNextStep}
            />
          )}
          {refusal && <BlockNotice mt={0} reason={refusal} />}
        </Stack>
      </FormSection>

      <FormSection title={T.seriesTitle} hint={T.seriesHint} columns={2}>
        <MaskedInput
          kind="integer"
          name="series_number"
          label={T.series}
          value={seriesNumber}
          onValueChange={(value) => {
            setSeriesNumber(value);
            setSeriesError(undefined);
          }}
          max={999}
          error={seriesError}
          disabled={seriesInUse}
          isRequired
        />
        <MaskedInput
          kind="integer"
          name="series_last_number"
          label={T.lastNumber}
          tooltip={T.lastNumberHint}
          value={lastNumber}
          onValueChange={(value) => {
            setLastNumber(value);
            setLastNumberError(undefined);
          }}
          error={lastNumberError}
          disabled={seriesInUse}
          isRequired
        />
      </FormSection>
    </Stack>
  );
}

export default CertificateStep;
