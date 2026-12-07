// src/pages/Operacional/Appropriations/useAppropriationLayout.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (07/12/2026; não portar enquanto a API não tiver os parâmetros) — lê os parâmetros do Tipo de serviço
// escolhido e devolve como o Apontamento fica (`appropriationServiceTypeLayout.ts`) e a frase "Este tipo de
// serviço pede: …" (mesmos rótulos da prévia do cadastro do Tipo). Com o protótipo desligado ou sem tipo, a tela
// fica como sempre foi.
// -----------------------------------------------------------------------------

import { useQuery } from '@tanstack/react-query';

import { useLanguage } from '@/hooks/useLanguage';

import { PURCHASE_ORDER_PROTOTYPE } from '@/config/v2/purchaseOrderPrototype';

import { getServiceType, serviceTypeQueryKey } from '@/pages/CadastrosBase/TiposServico/serviceTypeService';
import {
  appointmentPreview,
  appointmentPreviewLabel,
} from '@/pages/CadastrosBase/TiposServico/serviceTypeParams';

import { type AppropriationLayout, appropriationLayout } from './appropriationServiceTypeLayout';

export interface AppropriationLayoutState {
  layout: AppropriationLayout;
  /** "Este tipo de serviço pede: …" (vazio sem os parâmetros). */
  asksText: string;
  isLoading: boolean;
}

export function useAppropriationLayout(serviceTypeUuid: string | null | undefined): AppropriationLayoutState {
  const { languageGB } = useLanguage();
  const enabled = PURCHASE_ORDER_PROTOTYPE && !!serviceTypeUuid;

  const query = useQuery({
    queryKey: [serviceTypeQueryKey.detail, serviceTypeUuid, 'appropriation-layout'],
    queryFn: async () => (await getServiceType(serviceTypeUuid as string)).data,
    enabled,
    staleTime: 60_000,
  });

  const params = enabled ? (query.data ?? null) : null;
  const layout = appropriationLayout(params);
  const texts = languageGB.appropriations.appropriation.detail.byServiceType;
  const preview = params ? appointmentPreview(params) : [];
  const previewTexts = languageGB.serviceTypes.serviceType.form.preview;
  const asksText = !params
    ? ''
    : preview.length
      ? texts.asks.replace('{items}', preview.map((item) => appointmentPreviewLabel(item, previewTexts)).join(', '))
      : texts.asksNothing;

  return { layout, asksText, isLoading: enabled && query.isLoading };
}
