// src/pages/Onboarding/useSignupLegal.ts
// `GET /public/signup/legal`: versões/URLs de termos e política, suporte e captcha. Sem retry
// automático (a tela mostra "Tentar de novo"); `refetch` também recarrega após 422
// `CONSENT_VERSION_OUTDATED`.
import { useQuery } from '@tanstack/react-query';

import { getSignupLegal } from '@/services/v2/Signup/signup-public-service';

import type { SignupLegal } from '@/@types/v2/Signup';

export const SIGNUP_LEGAL_QUERY_KEY = 'signup-legal';

export function useSignupLegal() {
  return useQuery<SignupLegal>({
    queryKey: [SIGNUP_LEGAL_QUERY_KEY],
    queryFn: async () => (await getSignupLegal()).data,
    staleTime: 5 * 60 * 1000,
    retry: false,
    refetchOnWindowFocus: false,
  });
}
