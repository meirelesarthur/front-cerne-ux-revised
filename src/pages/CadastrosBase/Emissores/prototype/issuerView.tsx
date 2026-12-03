// src/pages/CadastrosBase/Emissores/prototype/issuerView.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F4, 03/12/2026; não portar enquanto a API não existir) — leitura do emissor usada pela
// lista e pelo detalhe (ESP-12, regra 1): ambiente e certificado à primeira vista. Certificado vencido ou perto de
// vencer aparece em destaque, com a data.
// -----------------------------------------------------------------------------

import { Flex, Text } from '@chakra-ui/react';

import { Badge } from '@/components/ui/Badge';

import { useLanguage } from '@/hooks/useLanguage';

import { certificateStatus, type IssuerEnvironment } from '@/utils/issuerActivation';

/** AAAA-MM-DD → DD/MM/AAAA. */
export const ymdToBr = (ymd: string | null | undefined) => (ymd ? ymd.split('-').reverse().join('/') : '');

export function EnvironmentBadge({ environment }: { environment: IssuerEnvironment }) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalIssuers.environment;
  return <Badge label={text[environment]} variant={environment === 'producao' ? 'success' : 'warning'} />;
}

/** Situação do certificado em texto e tom (vencido em vermelho, vencendo em amarelo, válido neutro). */
export function useCertificateLabel() {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalIssuers.certificate;
  return (validUntil: string | null | undefined) => {
    const { status, days } = certificateStatus(validUntil);
    const date = ymdToBr(validUntil);
    if (status === 'missing') return { status, label: text.none, variant: 'danger' as const, date: '' };
    if (status === 'expired') return { status, label: text.expiredOn.replace('{date}', date), variant: 'danger' as const, date };
    if (status === 'expiring') {
      const label = days === 0 ? text.expiresToday : days === 1 ? text.expiresTomorrow : text.expiresIn.replace('{count}', String(days));
      return { status, label, variant: 'warning' as const, date };
    }
    return { status, label: text.validUntil.replace('{date}', date), variant: 'neutral' as const, date };
  };
}

export function CertificateBadge({ validUntil }: { validUntil: string | null | undefined }) {
  const describe = useCertificateLabel();
  const { status, label, variant, date } = describe(validUntil);
  return (
    <Flex direction="column" align="flex-start" gap={1}>
      <Badge label={label} variant={variant} />
      {status === 'expiring' && (
        <Text fontSize="xs" color="fg.muted">
          {date}
        </Text>
      )}
    </Flex>
  );
}
