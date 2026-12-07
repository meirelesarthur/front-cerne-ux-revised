// src/pages/Operacional/Appropriations/appropriationServiceTypeLayout.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO (07/12/2026; não portar enquanto a API não tiver os parâmetros) — o Apontamento muda conforme o
// Tipo de serviço. Regras PURAS (sem React e sem API), lidas pela visualização e pelo formulário.
//
// Fonte: decisão do dono de 02/12/2026 (os parâmetros do Apontamento ficam no Tipo de serviço; substitui o
// item 4 da DEC-003) e docs/ux/funcionalidades/tipos-de-servico-e-servicos.md. O que cada parâmetro faz:
//   - safra e cultura: o campo existe sempre; o parâmetro o torna obrigatório;
//   - área utilizada: obrigatória com o parâmetro; sem ele, o campo some;
//   - lote: só existe com o parâmetro (serviço de pecuária; proposta, a API ainda não tem `batch_uuid`);
//   - mão de obra, máquinas e insumos: as abas existem sempre; o parâmetro pede ao menos um lançamento;
//   - produção: a aba só aparece com "Gera produção";
//   - ocorrência: a aba existe sempre; o parâmetro a torna obrigatória;
//   - fotos e assinatura: aba "Registro de campo" só quando o tipo pede foto ou assinatura (proposta).
// Sem os parâmetros (protótipo desligado ou tipo não carregado), a tela fica como sempre foi.
// -----------------------------------------------------------------------------

import type { ServiceTypeParams } from '@/pages/CadastrosBase/TiposServico/serviceTypeParams';

export type AppropriationTabKey = 'labor' | 'equipment' | 'stock' | 'occurrences' | 'production' | 'fieldRecord';

export interface AppropriationTabRule {
  show: boolean;
  /** Pede ao menos um lançamento (ou a ocorrência) para concluir. */
  required: boolean;
}

export interface AppropriationLayout {
  /** `true` quando os parâmetros do Tipo de serviço foram lidos. */
  byServiceType: boolean;
  fields: {
    harvest: { required: boolean };
    cultivation: { required: boolean };
    usedArea: { show: boolean; required: boolean };
    batch: { show: boolean; required: boolean };
  };
  tabs: Record<AppropriationTabKey, AppropriationTabRule>;
  minPhotos: number;
  requiresSignature: boolean;
  /** Tamanho da descrição (0 = sem limite). */
  textMin: number;
  textMax: number;
  /** "Exige validação" (07/12/2026, D5): o que vem do app passa pela validação no escritório. */
  requiresValidation: boolean;
}

const TAB_ORDER: AppropriationTabKey[] = ['labor', 'equipment', 'stock', 'occurrences', 'production', 'fieldRecord'];

/** Como era antes dos parâmetros: tudo à vista, nada obrigatório por tipo, sem lote nem registro de campo. */
export const DEFAULT_APPROPRIATION_LAYOUT: AppropriationLayout = {
  byServiceType: false,
  fields: {
    harvest: { required: false },
    cultivation: { required: false },
    usedArea: { show: true, required: false },
    batch: { show: false, required: false },
  },
  tabs: {
    labor: { show: true, required: false },
    equipment: { show: true, required: false },
    stock: { show: true, required: false },
    occurrences: { show: true, required: false },
    production: { show: true, required: false },
    fieldRecord: { show: false, required: false },
  },
  minPhotos: 0,
  requiresSignature: false,
  textMin: 0,
  textMax: 0,
  requiresValidation: false,
};

export function appropriationLayout(params: ServiceTypeParams | null | undefined): AppropriationLayout {
  if (!params) return DEFAULT_APPROPRIATION_LAYOUT;
  const fieldRecord = params.min_photos > 0 || params.requires_signature;
  return {
    byServiceType: true,
    fields: {
      harvest: { required: params.requires_harvest },
      cultivation: { required: params.requires_cultivation },
      usedArea: { show: params.requires_used_area, required: params.requires_used_area },
      batch: { show: params.requires_batch, required: params.requires_batch },
    },
    tabs: {
      labor: { show: true, required: params.required_labor },
      equipment: { show: true, required: params.required_machines },
      stock: { show: true, required: params.required_inputs },
      occurrences: { show: true, required: params.requires_occurrence },
      production: { show: params.generates_production, required: params.generates_production },
      fieldRecord: { show: fieldRecord, required: fieldRecord },
    },
    minPhotos: Math.max(0, params.min_photos),
    requiresSignature: params.requires_signature,
    textMin: Math.max(0, params.text_min),
    textMax: Math.max(0, params.text_max),
    requiresValidation: params.requires_validation,
  };
}

/**
 * Abas visíveis, na ordem da tela. Na visualização (`counts` informado), uma aba que o tipo não pede ainda
 * aparece se o apontamento tiver lançamento nela (dado antigo ou tipo trocado): nada gravado fica escondido.
 */
export function visibleAppropriationTabs(
  layout: AppropriationLayout,
  counts?: Partial<Record<AppropriationTabKey, number>>
): AppropriationTabKey[] {
  return TAB_ORDER.filter((key) => layout.tabs[key].show || (counts?.[key] ?? 0) > 0);
}

// ---- dados só do protótipo -----------------------------------------------------------------------------

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

/** O que o app registra ao executar (07/12/2026, proposta). */
export interface PrototypeAppropriationExecution {
  executed_by: { uuid: string; name: string };
  started_at: string;
  ended_at: string;
  start_location?: GeoPoint | null;
  end_location?: GeoPoint | null;
  problems?: string | null;
  corrective_actions?: string | null;
}

/** Cópia dos lançamentos planejados ao despachar (D4, 07/12/2026); casa pelo uuid da pessoa, máquina ou produto. */
export interface PrototypeAppropriationPlanned {
  labor?: { person_uuid: string; quantity: number; total_quantity: number }[];
  equipment?: { equipment_uuid: string; quantity: number }[];
  stock?: { product_uuid: string; quantity: number; total_quantity: number }[];
}

export type AppropriationReviewDecision = 'validated' | 'correction' | 'rejected';

/** Uma rodada de validação no escritório (07/12/2026, proposta). `items`: chaves de `reviewItemKey`. */
export interface PrototypeAppropriationReview {
  round: number;
  decision: AppropriationReviewDecision;
  reason?: string | null;
  grade?: number | null;
  comment?: string | null;
  user: { uuid: string; name: string };
  at: string;
  items?: string[];
}

/** Campos que o Apontamento ganha com os parâmetros e que a API ainda não tem (proposta). */
export interface PrototypeAppropriationExtras {
  batch?: { uuid: string; description: string } | null;
  field_photos?: { url: string; caption: string; taken_at: string }[];
  signature?: { name: string; signed_at: string } | null;
  /** 07/12/2026 (D7): só o que vem do app (`app`) passa pela validação; o criado no web segue como hoje. */
  origin?: 'app' | 'web';
  execution?: PrototypeAppropriationExecution | null;
  planned?: PrototypeAppropriationPlanned | null;
  reviews?: PrototypeAppropriationReview[];
}
