// src/pages/CadastrosBase/TiposServico/serviceTypeParams.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (27/11/2026, revisto em 02/12/2026; não portar) — regras PURAS dos parâmetros do Tipo
// de serviço (o antigo cadastro de Operações). Sem React e sem API, para testar fácil.
//
// O Tipo de serviço guarda tudo o que o Apontamento pede (exige safra, cultura, lote e área
// utilizada, lançamentos obrigatórios, gera produção, ocorrência, assinatura, aviso, fotos e tamanho
// do texto) e o "Gera execução" — decisão do dono de 02/12/2026, que substitui o item 4 da DEC-003
// ("parâmetros no Serviço"). Esses campos são PROPOSTA para a API: o oficial ainda não os tem.
//
// 02/12/2026 (dono): o "Uso" (Agricultura, Pecuária, Ambos) saiu do Tipo de serviço, como na API
// oficial (que grava `use = 1`, Ambos, e não lê mais o campo). Com isso, as regras "uso × campos"
// (travar e desligar safra, cultura e área em Pecuária e lote em Agricultura) deixaram de existir:
// todos os parâmetros ficam livres, como era o "Ambos". Tabela completa em
// docs/ux/funcionalidades/tipos-de-servico-e-servicos.md.
// -----------------------------------------------------------------------------

/** Limites da API oficial (`ServiceTypeRequest`): Nome 30, Descrição 50. */
export const SERVICE_TYPE_LIMITS = { name: 30, description: 50 } as const;

export interface ServiceTypeParams {
  /** Safra obrigatória. */
  requires_harvest: boolean;
  /** Cultura obrigatória. */
  requires_cultivation: boolean;
  /** Lote obrigatório (serviços de pecuária). */
  requires_batch: boolean;
  /** Área utilizada obrigatória; senão o campo some. */
  requires_used_area: boolean;
  /** Lançamentos obrigatórios: ao menos um item em cada grupo marcado. */
  required_labor: boolean;
  required_machines: boolean;
  required_inputs: boolean;
  /** Mostra o grupo Produção no Apontamento. */
  generates_production: boolean;
  /** Ocorrência com diagnóstico (ou ação corretiva) obrigatória. */
  requires_occurrence: boolean;
  /** Assinatura do responsável no app. */
  requires_signature: boolean;
  /** Avisa alguém ao concluir. */
  notify_on_finish: boolean;
  /** Quantidade mínima de fotos. */
  min_photos: number;
  /** Tamanho da descrição, em caracteres (0 = sem limite). */
  text_min: number;
  text_max: number;
  /** Sim: o serviço comprado por Ordem de compra deste tipo gera a execução ao ser recebido. */
  generates_execution: boolean;
  /**
   * "Exige validação" (decisão do dono de 07/12/2026, D5; proposta para a API): o Apontamento que vem do app
   * chega como Executado e só vale depois da validação no escritório. Não confundir com `generates_execution`
   * (que fala da Ordem de compra). O que é criado no web não passa pela validação (D7).
   */
  requires_validation: boolean;
}

export const DEFAULT_SERVICE_TYPE_PARAMS: ServiceTypeParams = {
  requires_harvest: false,
  requires_cultivation: false,
  requires_batch: false,
  requires_used_area: false,
  required_labor: false,
  required_machines: false,
  required_inputs: false,
  generates_production: false,
  requires_occurrence: false,
  requires_signature: false,
  notify_on_finish: false,
  min_photos: 0,
  text_min: 0,
  text_max: 0,
  generates_execution: true,
  requires_validation: false,
};

export type ServiceTypeParamsError = 'textMaxLessThanMin' | 'minPhotosNegative' | 'textNegative';

/** Regras de tela: texto máximo >= mínimo (quando há máximo), fotos e textos nunca negativos. */
export function validateServiceTypeParams(params: ServiceTypeParams): ServiceTypeParamsError[] {
  const errors: ServiceTypeParamsError[] = [];
  if (params.min_photos < 0) errors.push('minPhotosNegative');
  if (params.text_min < 0 || params.text_max < 0) errors.push('textNegative');
  if (params.text_max > 0 && params.text_max < params.text_min) errors.push('textMaxLessThanMin');
  return errors;
}

export type AppointmentPreviewKey =
  | 'harvest'
  | 'cultivation'
  | 'batch'
  | 'usedArea'
  | 'labor'
  | 'machines'
  | 'inputs'
  | 'production'
  | 'occurrence'
  | 'signature'
  | 'photos'
  | 'text'
  | 'notify'
  | 'validation';

export interface AppointmentPreviewItem {
  key: AppointmentPreviewKey;
  /** Fotos: quantidade mínima. */
  count?: number;
  /** Texto: mínimo e máximo de caracteres (0 = sem limite). */
  min?: number;
  max?: number;
}

/** "Como fica o Apontamento": o que será obrigatório (ou aparecerá) com estes parâmetros. */
export function appointmentPreview(p: ServiceTypeParams): AppointmentPreviewItem[] {
  const items: AppointmentPreviewItem[] = [];
  if (p.requires_harvest) items.push({ key: 'harvest' });
  if (p.requires_cultivation) items.push({ key: 'cultivation' });
  if (p.requires_batch) items.push({ key: 'batch' });
  if (p.requires_used_area) items.push({ key: 'usedArea' });
  if (p.required_labor) items.push({ key: 'labor' });
  if (p.required_machines) items.push({ key: 'machines' });
  if (p.required_inputs) items.push({ key: 'inputs' });
  if (p.generates_production) items.push({ key: 'production' });
  if (p.requires_occurrence) items.push({ key: 'occurrence' });
  if (p.requires_signature) items.push({ key: 'signature' });
  if (p.min_photos > 0) items.push({ key: 'photos', count: p.min_photos });
  if (p.text_min > 0 || p.text_max > 0) items.push({ key: 'text', min: p.text_min, max: p.text_max });
  if (p.notify_on_finish) items.push({ key: 'notify' });
  if (p.requires_validation) items.push({ key: 'validation' });
  return items;
}

/** Textos da prévia (`serviceTypes.serviceType.form.preview`), no idioma da pessoa. */
export interface AppointmentPreviewTexts {
  items: Record<Exclude<AppointmentPreviewKey, 'photos' | 'text'>, string>;
  photos: string;
  textRange: string;
  textMin: string;
  textMax: string;
}

/**
 * Rótulo de um item da prévia. Usado no cadastro do Tipo de serviço ("Como fica o Apontamento") e no próprio
 * Apontamento (o que o tipo pede), para os dois dizerem a mesma coisa (07/12/2026).
 */
export function appointmentPreviewLabel(item: AppointmentPreviewItem, texts: AppointmentPreviewTexts): string {
  switch (item.key) {
    case 'photos':
      return texts.photos.replace('{count}', String(item.count ?? 0));
    case 'text': {
      const min = item.min ?? 0;
      const max = item.max ?? 0;
      if (min > 0 && max > 0) return texts.textRange.replace('{min}', String(min)).replace('{max}', String(max));
      return min > 0 ? texts.textMin.replace('{min}', String(min)) : texts.textMax.replace('{max}', String(max));
    }
    default:
      return texts.items[item.key];
  }
}

/**
 * Tipo de serviço com Serviço ligado não pode ser excluído (API oficial, `DeleteServiceTypeAction`:
 * serviço vinculado é vínculo ativo). Quem quer excluir muda o tipo desses serviços ou os exclui antes.
 */
export function canDeleteServiceType(servicesCount: number | null | undefined): boolean {
  return (servicesCount ?? 0) === 0;
}
