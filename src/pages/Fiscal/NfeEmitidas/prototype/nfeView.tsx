// src/pages/Fiscal/NfeEmitidas/prototype/nfeView.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F6, 03/12/2026; não portar enquanto a API não existir) — leitura compartilhada da NF-e
// (T-10, T-11): situação com a cor, número e série, datas no formato brasileiro, troca das marcas `{nome}` das
// frases e o nome de quem está fazendo (vai para o histórico da nota).
// -----------------------------------------------------------------------------

import { format } from 'date-fns';

import { StatusTag } from '@/components/ui/StatusTag';

import { useAuth } from '@/hooks/useAuth';

import formatCurrencyBRL from '@/utils/formatCurrencyBRL';

import type { ModuleNfeEmission } from '@/@types/language/module-nfe-emission';

import type { NfeAuthor, NfeStatus } from '@/pages/Fiscal/prototype/nfeService';

export const NFE_STATUS_COLOR: Record<NfeStatus, string> = {
  draft: 'semanticNeutral.500',
  processing: 'blue.600',
  authorized: 'green.600',
  rejected: 'red.600',
  cancelled: 'semanticNeutral.400',
};

export function NfeStatusTag({ status, text }: { status: NfeStatus; text: ModuleNfeEmission }) {
  return <StatusTag size="sm" label={text.status[status]} color={NFE_STATUS_COLOR[status]} />;
}

/** Troca as marcas `{nome}` da frase. */
export function fill(
  template: string,
  params: Record<string, string | number | null | undefined>
): string {
  return template.replace(/\{(\w+)\}/g, (whole, name: string) =>
    params[name] === undefined || params[name] === null ? whole : String(params[name])
  );
}

export const money = (value: number | null | undefined) => formatCurrencyBRL(Number(value) || 0);

/** AAAA-MM-DD (ou ISO) → DD/MM/AAAA, sem passar a data pura pelo fuso. */
export function dateBr(value: string | null | undefined): string {
  if (!value) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value.split('-').reverse().join('/');
  return format(new Date(value), 'dd/MM/yyyy');
}

export function dateTimeBr(value: string | null | undefined): string {
  if (!value) return '';
  return format(new Date(value), 'dd/MM/yyyy HH:mm');
}

/** "1249 · Série 1", ou "Sem número" antes da transmissão. */
export function numberLabel(
  number: number | null,
  series: number | null,
  text: ModuleNfeEmission
): string {
  if (number === null) return text.list.noNumber;
  return fill(text.list.numberSeries, { number, series: series ?? '—' });
}

/** Quantidade no formato brasileiro (até 4 casas). */
export const quantityBr = (value: number) =>
  value.toLocaleString('pt-BR', { maximumFractionDigits: 4 });

/** Quem está fazendo (o simulador grava no histórico). */
export function useNfeAuthor(): NfeAuthor {
  const { user } = useAuth();
  return { name: user?.username ?? '' };
}
