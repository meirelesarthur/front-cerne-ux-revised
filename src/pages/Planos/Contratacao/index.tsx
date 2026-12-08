// src/pages/Planos/Contratacao/index.tsx
// -----------------------------------------------------------------------------
// Página "Contratar ou alterar plano" (rota `/planos/contratar`) — F3 de
// 109/CONTRATOS/FRONT-precificacao.md (UT-000893/894; envio da UT-000896).
// Referência UX: front-cerne-ux-revised@3fb2a50ca42468fae1002ca1f52526855f489cb4
// (`src/pages/Planos/Contratacao/*` + doc `funcionalidades/contratacao-plano.md`).
//
// Esta casca só resolve os DADOS e os estados de tela; o configurador está em
// `Configurator.tsx`:
//  - loading: Skeleton enquanto o catálogo (e a assinatura atual, se permitida) carrega;
//  - erro do catálogo (rede, 5xx, catálogo incompatível): mensagem + "Tentar de novo";
//  - 404 `CATALOG_NOT_PUBLISHED`: seed de referência, aviso e envio desligado (D-FE-03);
//  - `GET /subscription` só com `subscription_view`; falha nele não bloqueia a simulação
//    (a tela segue como contratação nova);
//  - simular: qualquer autenticado; enviar: `subscription_manage` (D-FE-04).
// -----------------------------------------------------------------------------

import { Box, Flex, Grid, Skeleton, Text } from '@chakra-ui/react';

import { Button } from '@/components/Button';
import { FormContainer } from '@/components/Layout/FormContainer';
import { Icon } from '@/components/ui/Icon';

import { useLanguage } from '@/hooks/useLanguage';
import { usePermissions } from '@/hooks/usePermissions';

import { checkLoadingStatus } from '@/utils/checkLoadingStatus';

import { Configurator, type ConfiguratorOnboarding } from './Configurator';
import { useCurrentSubscription, useSubscriptionCatalog } from './useSubscriptionCatalog';

export const SUBSCRIPTION_VIEW = 'subscription_view';
export const SUBSCRIPTION_MANAGE = 'subscription_manage';

export interface ContratacaoPlanoProps {
  /** Modo "Criar conta" (F5): o configurador vira a 1ª etapa do onboarding. */
  onboarding?: ConfiguratorOnboarding;
}

export default function ContratacaoPlano({ onboarding }: ContratacaoPlanoProps = {}) {
  const { languageGB } = useLanguage();
  const text = languageGB.subscription;
  const { can } = usePermissions();

  // No onboarding não há sessão: nem assinatura atual nem permissão de envio.
  const canView = !onboarding && can(SUBSCRIPTION_VIEW);
  const canSubmit = !onboarding && can(SUBSCRIPTION_MANAGE);

  const catalogQuery = useSubscriptionCatalog();
  const currentQuery = useCurrentSubscription(canView);

  const isLoading = checkLoadingStatus([
    catalogQuery,
    canView ? currentQuery : { isLoading: false },
  ]);

  if (isLoading) {
    return (
      <FormContainer fullBleed title={text.pageTitle} subtitle={text.pageSubtitle}>
        <Grid
          templateColumns={{ base: '1fr', lg: 'minmax(0, 1fr) 360px' }}
          gap={6}
          p={{ base: 4, md: 7 }}
          aria-busy="true"
          data-testid="contratacao-loading"
        >
          <Flex direction="column" gap={4}>
            <Skeleton height="72px" borderRadius="xl" />
            <Skeleton height="140px" borderRadius="xl" />
            <Skeleton height="120px" borderRadius="xl" />
            <Skeleton height="80px" borderRadius="xl" />
          </Flex>
          <Skeleton height="480px" borderRadius="xl" />
        </Grid>
      </FormContainer>
    );
  }

  // Erro sem dado nenhum (um refetch que falha com dado em cache mantém a simulação).
  if (!catalogQuery.data) {
    return (
      <FormContainer fullBleed title={text.pageTitle} subtitle={text.pageSubtitle}>
        <Flex
          role="alert"
          direction="column"
          align="center"
          justify="center"
          gap={4}
          py={16}
          px={6}
          textAlign="center"
        >
          <Box color="feedBack.errorMain">
            <Icon name="alert" size="xl" />
          </Box>
          <Text fontSize="md" fontWeight="semibold">
            {text.api.catalogLoadError}
          </Text>
          <Button
            title={text.api.retry}
            variant="secondary"
            type="button"
            onClick={() => catalogQuery.refetch()}
          />
        </Flex>
      </FormContainer>
    );
  }

  return (
    <Configurator
      catalogState={catalogQuery.data}
      currentSubscription={canView && currentQuery.data ? currentQuery.data : null}
      canSubmit={canSubmit}
      canViewSubscription={canView}
      onboarding={onboarding}
    />
  );
}
