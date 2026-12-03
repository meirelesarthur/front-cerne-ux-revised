// src/components/ui/EnvironmentBanner.tsx
// C-09 — Faixa de ambiente (Doc. 2, §6.3; onda F4 da fila fiscal, 03/12/2026). Evita emitir no ambiente errado:
// em homologação, uma faixa fixa "Homologação — notas sem validade fiscal" fica sempre visível no topo do
// conteúdo (critério geral 9); em produção, não aparece. Usada no emissor (F4) e, nas próximas ondas, na emissão
// e nos eventos (F6). Portável.
//
// Composição: `Icon` + `HintIcon` (C-07) do kit, tokens `feedBack.warn`/`feedBack.warnMain`. Estados: homologação
// (visível), produção (nada), fixa no rolar (`sticky`, padrão) ou no fluxo.

import { Flex, Text } from '@chakra-ui/react';

import { useLanguage } from '@/hooks/useLanguage';

import { HintIcon } from './HintIcon';
import { Icon } from './Icon';

export type FiscalEnvironment = 'producao' | 'homologacao';

export interface EnvironmentBannerProps {
  /** Ambiente do emissor; a faixa só aparece em homologação. */
  environment: FiscalEnvironment | null | undefined;
  /** Fica presa no topo ao rolar (padrão). */
  sticky?: boolean;
  /** Espaço abaixo. Padrão 4. */
  mb?: number | string;
}

/** A faixa aparece? (só em homologação). */
export const environmentBannerVisible = (environment: FiscalEnvironment | null | undefined) => environment === 'homologacao';

export function EnvironmentBanner({ environment, sticky = true, mb = 4 }: EnvironmentBannerProps) {
  const { languageGB } = useLanguage();
  const text = languageGB.fiscalKit.environment;

  if (!environmentBannerVisible(environment)) return null;

  return (
    <Flex
      role="status"
      align="center"
      gap={2}
      px={4}
      py={2}
      mb={mb}
      borderRadius="lg"
      bg="feedBack.warn"
      color="feedBack.warnMain"
      position={sticky ? 'sticky' : undefined}
      top={sticky ? 0 : undefined}
      zIndex={sticky ? 2 : undefined}
      data-testid="environment-banner"
    >
      <Icon name="warning" size={16} />
      <Text fontSize="sm" fontWeight="semibold" flex="1" minW={0}>
        {text.homologation}
      </Text>
      <HintIcon label={text.hint} size={14} />
    </Flex>
  );
}

export default EnvironmentBanner;
