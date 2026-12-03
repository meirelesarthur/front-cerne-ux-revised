// src/pages/CadastrosBase/Emissores/prototype/implantacao/setupShared.ts
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F9, 03/12/2026; não portar enquanto a API não existir) — peças comuns aos passos do
// assistente de implantação fiscal: o contrato entre o passo e o rodapé (o passo diz o que "Continuar" faz) e a
// leitura da recusa do simulador.
// -----------------------------------------------------------------------------

import { useEffect, useRef } from 'react';

import { isAxiosError } from 'axios';

import { extractApiErrorMessage } from '@/utils/extractApiErrorMessage';
import type { SetupStep } from '@/utils/fiscalSetupChecklist';

import type { FiscalSetupView } from '@/pages/Fiscal/prototype/fiscalSetupService';

import { ymdToBr } from '../issuerView';

/** O que "Continuar" faz no passo: grava e devolve a implantação atualizada (`null` = ficou no passo, com a recusa). */
export interface StepHandler {
  submit: () => Promise<FiscalSetupView | null>;
  nextDisabled?: boolean;
  nextLabel?: string;
}

export interface SetupStepProps {
  view: FiscalSetupView;
  /** A implantação mudou sem sair do passo (ex.: a nota de teste voltou da SEFAZ). */
  onView: (view: FiscalSetupView) => void;
  /** O passo registra o que "Continuar" faz. */
  bind: (handler: StepHandler) => void;
  goTo: (step: SetupStep) => void;
}

/** Traz a recusa para a vista quando ela aparece (passos longos: a recusa fica abaixo da lista). */
export function useRevealOnChange<T extends HTMLElement>(value: unknown) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (value) ref.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
  }, [value]);
  return ref;
}

/** Data e hora ISO → DD/MM/AAAA. */
export const isoToBr = (iso: string | null | undefined) => (iso ? ymdToBr(iso.slice(0, 10)) : '');

/** Troca `{chave}` pelos valores. */
export function fill(
  template: string,
  values: Record<string, string | number | null | undefined>
): string {
  return Object.entries(values).reduce(
    (text, [key, value]) =>
      text.split(`{${key}}`).join(value === null || value === undefined ? '' : String(value)),
    template
  );
}

/** A recusa do simulador: a frase principal, os campos e a lista da conferência (nota de teste). */
export function apiRefusal(error: unknown): {
  message: string | null;
  fields: Record<string, string>;
  check: string[];
} {
  const data = isAxiosError(error)
    ? (error.response?.data as { message?: unknown; errors?: unknown } | undefined)
    : undefined;
  const errors = (data?.errors && typeof data.errors === 'object' ? data.errors : {}) as Record<
    string,
    unknown
  >;
  const fields: Record<string, string> = {};
  for (const [field, value] of Object.entries(errors)) {
    if (field === 'check') continue;
    const first = Array.isArray(value)
      ? value.find((v): v is string => typeof v === 'string')
      : typeof value === 'string'
        ? value
        : undefined;
    if (first) fields[field] = first;
  }
  const check = Array.isArray(errors.check)
    ? errors.check.filter((v): v is string => typeof v === 'string')
    : [];
  const message =
    typeof data?.message === 'string' && data.message
      ? data.message
      : (extractApiErrorMessage(error) ?? null);
  return { message, fields, check };
}
