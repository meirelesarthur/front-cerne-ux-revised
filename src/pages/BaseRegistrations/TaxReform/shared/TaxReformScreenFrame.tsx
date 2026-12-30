// src/pages/BaseRegistrations/TaxReform/shared/TaxReformScreenFrame.tsx
// -----------------------------------------------------------------------------
// Tabelas da reforma (porte do front oficial, ajustes fiscais 18-21/12/2026) — a casca das oito telas (OBFI5050 a
// OBFI5130), com o kit do ux-revised: `ContainerGrid` + `HeaderGrid` + `PageHeader` (título = nome do item de menu,
// descrição = o subtítulo do oficial), as versões do padrão da GB e da cópia da empresa, a linha "só consulta" para
// quem não tem `tax-reform_edit` e a nota da cópia da empresa ("Cada empresa edita a sua cópia…", na ajuda do título).
// Abas Dados | Histórico (29/12/2026, como o oficial): `historyConfigs` diz de quais tabelas a tela mostra o histórico.
// Sem `tax-reform_view`: aviso de acesso (C-16), nada é buscado.
// -----------------------------------------------------------------------------

import { type ReactNode, useState } from 'react';

import { Box, Flex, Stack, Text } from '@chakra-ui/react';

import { ContainerGrid } from '@/components/ContainerGrid';
import { HeaderGrid } from '@/components/HeaderGrid';
import { BlockNotice } from '@/components/ui/BlockNotice';
import { Icon } from '@/components/ui/Icon';
import { PageHeader } from '@/components/ui/PageHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';

import type { TaxReformResourceConfig } from './taxReformFields';
import { copyVersionText } from './taxReformFormat';
import { TaxReformHistory } from './TaxReformHistory';
import { useTaxReformSummary } from './useTaxReform';
import { useTaxReformContext } from './useTaxReformContext';

export interface TaxReformScreenFrameProps {
  title: string;
  subtitle?: string;
  /** Ações do cabeçalho (ex.: atalho para outra tabela). */
  headerActions?: ReactNode;
  /** Regra da tabela, mostrada no ícone de ajuda do título junto da nota da cópia da empresa. */
  hint?: string;
  /** Tabelas da tela para a aba Histórico (uma = direto; mais de uma = seletor de tabela). */
  historyConfigs: TaxReformResourceConfig[];
  children: ReactNode;
}

type Tab = 'data' | 'history';

export function TaxReformScreenFrame({ title, subtitle, headerActions, hint, historyConfigs, children }: TaxReformScreenFrameProps) {
  const { text, canView, canEdit } = useTaxReformContext();
  const [tab, setTab] = useState<Tab>('data');
  const summary = useTaxReformSummary(canView);

  const standardVersion = summary.data?.standard_version?.code ?? null;
  const copyVersion = copyVersionText(summary.data?.copy?.version);
  const versions = [
    standardVersion ? text.copy.standardVersion.replace('{version}', standardVersion) : null,
    copyVersion ? text.copy.appliedVersion.replace('{version}', copyVersion) : null,
  ].filter((part): part is string => !!part);

  return (
    <ContainerGrid>
      <HeaderGrid header={headerActions}>
        <PageHeader title={title} description={subtitle} hint={canView ? [hint, text.footnote].filter(Boolean).join(' ') : undefined} />
      </HeaderGrid>

      {!canView ? (
        <Box data-testid="tax-reform-no-access">
          <BlockNotice reason={text.noAccess.title} nextStep={text.noAccess.reason} mt={0} />
        </Box>
      ) : (
        <Stack gap={6} pb={6}>
          {!canEdit && (
            <Flex align="center" gap={2} color="fg.muted" data-testid="tax-reform-read-only">
              <Icon name="lock" size={14} />
              <Text fontSize="sm">{text.readOnly}</Text>
            </Flex>
          )}
          <Flex justify="space-between" align="center" gap={3} wrap="wrap">
            <SegmentedControl<Tab>
              ariaLabel={title}
              value={tab}
              onChange={setTab}
              options={[
                { key: 'data', label: text.tabs.data },
                { key: 'history', label: text.tabs.history },
              ]}
            />
            {versions.length > 0 && (
              <Text fontSize="sm" color="fg.muted" data-testid="tax-reform-versions">
                {versions.join(' · ')}
              </Text>
            )}
          </Flex>
          {tab === 'data' ? children : <TaxReformHistory configs={historyConfigs} />}
        </Stack>
      )}
    </ContainerGrid>
  );
}

export default TaxReformScreenFrame;
