// src/pages/Onboarding/useBillingConfig.ts
// `GET /public/billing/config` (chave publicável do Stripe, moeda, flag do teste e carência).
// `staleTime: Infinity`: a configuração não muda durante o cadastro. O pedido é feito já no
// passo 1 (a tela chama o hook ao montar) para aquecer o cache antes do passo de pagamento.
import { useQuery } from '@tanstack/react-query';

import { getPublicBillingConfig } from '@/services/v2/Billing/billing-public-service';

import type { PublicBillingConfig } from '@/@types/v2/Billing';

export const BILLING_CONFIG_QUERY_KEY = 'public-billing-config';

export function useBillingConfig() {
  return useQuery<PublicBillingConfig>({
    queryKey: [BILLING_CONFIG_QUERY_KEY],
    queryFn: async () => (await getPublicBillingConfig()).data,
    staleTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
  });
}
