// -----------------------------------------------------------------------------
// DEV MOCKS — ENTRADA DE ESTOQUE (29/12/2026; não portar). Mesmo contrato da API do front oficial:
//   GET /stock-entries?type[]=&search=&date_from=&date_to=&page=&per_page=
// Junta as três listas que o simulador já tem (notas de entrada, entradas sem nota e devoluções internas), para a linha
// abrir sempre um lançamento que existe. As linhas vêm da mais nova para a mais antiga.
// -----------------------------------------------------------------------------

import type { StockEntryOpenKind, StockEntryRow, StockEntryType } from '@/@types/v2/StockEntries';

import type { MockRoute } from '../index';
import { syntheticHandle } from '../synthetic';

type Raw = Record<string, unknown>;

const SOURCES: { type: StockEntryType; kind: StockEntryOpenKind; path: string; label: string }[] = [
  { type: 'with_invoice', kind: 'invoice', path: '/invoices', label: 'Com nota' },
  { type: 'without_invoice', kind: 'input_entry', path: '/input-entries', label: 'Sem nota' },
  { type: 'internal_return', kind: 'devolution', path: '/devolutions', label: 'Devolução interna ao estoque' },
];

const text = (value: unknown): string | null =>
  typeof value === 'string' && value ? value : typeof value === 'number' ? String(value) : null;

/** Nome dentro de uma referência (`{name}`, `{people: {name}}`) ou o próprio texto. */
function nameOf(value: unknown): string | null {
  if (!value || typeof value !== 'object') return text(value);
  const ref = value as Raw;
  return text(ref.name) ?? nameOf(ref.people);
}

const amount = (row: Raw): number | null => {
  const value = [row.vl_total, row.total_amount, row.total].find((item) => typeof item === 'number');
  return (value as number | undefined) ?? null;
};

function rowsOf({ type, kind, path, label }: (typeof SOURCES)[number]): StockEntryRow[] {
  const response = syntheticHandle({ method: 'get', path, params: { per_page: 100 }, body: undefined });
  const list = (response?.data as { data?: Raw[] } | undefined)?.data;
  return (Array.isArray(list) ? list : []).map((row) => {
    const uuid = String(row.uuid ?? row.id);
    return {
      type,
      type_label: label,
      uuid,
      code: text(row.code),
      number: kind === 'invoice' ? text(row.number) : null,
      series: kind === 'invoice' ? text(row.series ?? row.serie) : null,
      date: text(row.date ?? row.delivery_date ?? row.created_at)?.slice(0, 10) ?? null,
      provider: nameOf(row.provider) ?? nameOf(row.requester) ?? nameOf(row.user),
      total: amount(row),
      open: { kind, uuid },
    };
  });
}

const asList = (value: unknown): string[] => (Array.isArray(value) ? value.map(String) : value ? [String(value)] : []);

export const stockEntriesDemoRoutes: MockRoute[] = [
  {
    method: 'get',
    pattern: /^\/stock-entries$/,
    usesSynthetic: true,
    handler: ({ params }) => {
      const types = asList(params.type ?? params['type[]']);
      const search = String(params.search ?? '').trim().toLowerCase();
      const from = text(params.date_from);
      const to = text(params.date_to);
      const rows = SOURCES.filter((source) => types.length === 0 || types.includes(source.type))
        .flatMap(rowsOf)
        .filter((row) => !from || (row.date ?? '') >= from)
        .filter((row) => !to || (row.date ?? '') <= to)
        .filter(
          (row) => !search || [row.number, row.code, row.provider].some((value) => value?.toLowerCase().includes(search))
        )
        .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
      const perPage = Number(params.per_page) || 10;
      const page = Number(params.page) || 1;
      return {
        body: rows.slice((page - 1) * perPage, page * perPage),
        meta: {
          current_page: page,
          last_page: Math.max(1, Math.ceil(rows.length / perPage)),
          per_page: perPage,
          total: rows.length,
        },
      };
    },
  },
];
