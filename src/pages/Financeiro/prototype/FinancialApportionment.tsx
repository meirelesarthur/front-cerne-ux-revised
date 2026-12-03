// src/pages/Financeiro/prototype/FinancialApportionment.tsx
// -----------------------------------------------------------------------------
// PROTÓTIPO FISCAL (onda F2, 02/12/2026; não portar enquanto a API não existir) — a peça única de rateio (C-18,
// ESP-30) nas telas financeiras: Contas a Pagar, Contas a Receber, Adiantamento e Mov. Caixa / Bancário. Cada
// tela continua dona do seu formulário (o mesmo envio de hoje); com `FISCAL_PROTOTYPE`, no lugar da sua aba de
// rateio ela mostra esta ponte, que traduz as linhas do formulário para a C-18 e de volta:
//   - categorias e centros vêm da estrutura gerencial (`/prototype/management/categories/options` e
//     `/prototype/cost-centers/options` da fazenda ativa), com a conta e "Custeio / Investimento" da categoria
//     em leitura (D-19, D-21);
//   - a regra de soma é a única (`apportionmentRules`): fecha 100% e o total do documento;
//   - linha que já veio gravada mostra a origem "Do documento"; a que a pessoa muda, "Ajustado" (ESP-30,
//     regra 6);
//   - quem não pode alterar (ou título com baixa) vê a mesma peça em leitura (regra 7 e 8).
// A conta contábil não é mais escolhida aqui (D-19 = vem da categoria); o envio manda a conta vazia e a API
// deriva da categoria (premissa PF2-5).
// -----------------------------------------------------------------------------

import { useEffect, useMemo, useRef } from 'react';

import { useQuery } from '@tanstack/react-query';

import { CostApportionment } from '@/components/ui/CostApportionment';

import { useAuth } from '@/hooks/useAuth';

import {
  type ApportionmentCategory,
  type ApportionmentLine,
  type ApportionmentOrigin,
  round2,
  spreadByPercent,
} from '@/utils/apportionmentRules';

import {
  listApportionmentCategories,
  listApportionmentCenters,
  managementQueryKey,
} from '@/pages/Fiscal/prototype/managementStructureService';

/** Linha de rateio normalizada (o que cada formulário guarda, sem o formato próprio dele). */
export interface FormApportionmentRow {
  category: { uuid: string; name?: string | null } | null;
  center: { uuid: string; name?: string | null } | null;
  value: number;
  percent: number;
}

export interface FinancialApportionmentProps {
  kind: 'expense' | 'income';
  /** Total do documento (o rateio fecha 100% e este valor). */
  total: number;
  rows: FormApportionmentRow[];
  onChange: (rows: FormApportionmentRow[]) => void;
  readOnly?: boolean;
  disabled?: boolean;
  /** Recusa do formulário ou do servidor sobre o rateio. */
  error?: string;
  /** Fazenda dos centros; sem ela, a fazenda ativa. */
  farmUuid?: string | null;
  name?: string;
}

const key = (row: Pick<FormApportionmentRow, 'category' | 'center' | 'percent'>) =>
  `${row.category?.uuid ?? ''}|${row.center?.uuid ?? ''}|${Math.round((row.percent || 0) * 100)}`;

export function FinancialApportionment({
  kind,
  total,
  rows,
  onChange,
  readOnly,
  disabled,
  error,
  farmUuid,
  name = 'financial-apportionment',
}: FinancialApportionmentProps) {
  const { activeFarmUuid } = useAuth();
  const farm = farmUuid ?? activeFarmUuid ?? '';

  const categoriesQuery = useQuery({
    queryKey: [managementQueryKey.categoryOptions, kind],
    queryFn: () => listApportionmentCategories(kind),
    refetchOnWindowFocus: false,
  });
  const centersQuery = useQuery({
    queryKey: [managementQueryKey.centerOptions, farm],
    queryFn: () => listApportionmentCenters(farm),
    enabled: !!farm,
    refetchOnWindowFocus: false,
  });
  const categories = categoriesQuery.data ?? [];
  const centers = useMemo(() => (centersQuery.data ?? []).map((c) => ({ uuid: c.uuid, name: c.name })), [centersQuery.data]);

  // As linhas que chegaram gravadas são "Do documento"; o que a pessoa muda vira "Ajustado" (ESP-30, regra 6).
  // Até a primeira mudança da pessoa, o que está no formulário é o que veio gravado (inclusive a hidratação
  // da edição, que chega depois); a partir dela, o conjunto fica fixo.
  const loadedKeys = useRef<Set<string>>(new Set());
  const touched = useRef(false);
  if (!touched.current) {
    loadedKeys.current = new Set(rows.filter((row) => row.category || row.center).map(key));
  }

  // O total do documento mudou (ex.: o valor do título foi digitado depois): com os percentuais fechando 100%,
  // os valores acompanham o total — o percentual é o que a pessoa decidiu. Fora disso, nada muda sozinho.
  const lastTotal = useRef(total);
  useEffect(() => {
    if (lastTotal.current === total) return;
    lastTotal.current = total;
    const percents = round2(rows.reduce((sum, row) => sum + (Number(row.percent) || 0), 0));
    const values = round2(rows.reduce((sum, row) => sum + (Number(row.value) || 0), 0));
    if (rows.length === 0 || percents !== 100 || values === round2(total)) return;
    const spread = spreadByPercent(
      rows.map((row) => ({ category: null, cost_center: null, value: row.value, percent: row.percent, origin: null })),
      total
    );
    onChange(rows.map((row, index) => ({ ...row, value: spread[index].value })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total]);

  const lines: ApportionmentLine[] = rows.map((row) => {
    const category: ApportionmentCategory | null = row.category
      ? (categories.find((c) => c.uuid === row.category?.uuid) ?? {
          uuid: row.category.uuid,
          name: row.category.name ?? row.category.uuid,
          classification: null,
          account: null,
        })
      : null;
    const center = row.center
      ? (centers.find((c) => c.uuid === row.center?.uuid) ?? { uuid: row.center.uuid, name: row.center.name ?? row.center.uuid })
      : null;
    const origin: ApportionmentOrigin | null = loadedKeys.current.has(key(row)) ? 'document' : row.category || row.center ? 'adjusted' : null;
    return { category, cost_center: center, value: row.value, percent: row.percent, origin };
  });

  return (
    <CostApportionment
      name={name}
      total={total}
      lines={lines}
      onChange={(next) => {
        touched.current = true;
        onChange(
          next.map((line) => ({
            category: line.category ? { uuid: line.category.uuid, name: line.category.name } : null,
            center: line.cost_center ? { uuid: line.cost_center.uuid, name: line.cost_center.name } : null,
            value: line.value,
            percent: line.percent,
          }))
        );
      }}
      categories={categories}
      centers={centers}
      readOnly={readOnly}
      disabled={disabled}
      loading={categoriesQuery.isLoading}
      error={error}
    />
  );
}

/** Percentual de uma parte do total (2 casas), para os formulários que só guardam o valor. */
export const shareOf = (value: number, total: number) => (total ? Math.round((value * 10000) / total) / 100 : 0);
