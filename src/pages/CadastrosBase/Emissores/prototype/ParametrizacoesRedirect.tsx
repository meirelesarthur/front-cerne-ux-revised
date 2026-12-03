// src/pages/CadastrosBase/Emissores/prototype/ParametrizacoesRedirect.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F4, 03/12/2026; não portar enquanto a API não existir) — "Parametrizações do sistema"
// (menu `cad-ger-par`) com a flag ligada (ESP-12, aceite 4 parcial; D-18). A tela de produção só tinha o ICMS
// desonerado, que agora é do emissor: o item do menu continua (até D-14) e abre o emissor padrão de quem está
// logado direto na seção do ICMS desonerado. Sem emissor padrão, abre a lista de emissores.
// -----------------------------------------------------------------------------

import { useEffect } from 'react';

import { Flex, Spinner } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { getDefaultIssuer, issuerQueryKey, ISSUERS_ROUTE } from '@/pages/Fiscal/prototype/issuerService';

export default function ParametrizacoesRedirect() {
  const navigate = useNavigate();
  const query = useQuery({
    queryKey: [issuerQueryKey.defaultIssuer],
    queryFn: getDefaultIssuer,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (query.isLoading) return;
    const uuid = query.data?.uuid;
    navigate(uuid ? `${ISSUERS_ROUTE}/${uuid}?secao=icms-desonerado` : ISSUERS_ROUTE, { replace: true });
  }, [query.isLoading, query.data, navigate]);

  return (
    <Flex justify="center" py={16}>
      <Spinner />
    </Flex>
  );
}
