// @vitest-environment jsdom
// src/pages/Planos/Contratacao/PlansOverview.test.tsx
// -----------------------------------------------------------------------------
// UT-000982 — "Resumo dos planos" (modelo único, por quantidade): tabela de preço por plano com
// os valores do catálogo (seed e alterado), sem texto de faixa e sem teto/comercial.
// -----------------------------------------------------------------------------

import { ChakraProvider } from '@chakra-ui/react';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { system } from '@/theme';

import { seedQuantityCatalogState } from './catalog-adapter';
import { PlansOverview } from './PlansOverview';

import type { PlanTier } from './catalog';
import type { QuantityCatalogState } from './catalog-adapter';

// jsdom sob Node recente expõe um `localStorage` sem API: storage em memória.
class MemoryStorage implements Storage {
  private store = new Map<string, string>();
  get length() {
    return this.store.size;
  }
  clear(): void {
    this.store.clear();
  }
  getItem(key: string): string | null {
    return this.store.has(key) ? this.store.get(key)! : null;
  }
  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }
  removeItem(key: string): void {
    this.store.delete(key);
  }
  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
}
Object.defineProperty(window, 'localStorage', {
  value: new MemoryStorage(),
  writable: true,
  configurable: true,
});

const tagline: Record<PlanTier, string> = { Pro: 'p', Deluxe: 'd', Enterprise: 'e' };

const renderOverview = (state: QuantityCatalogState) =>
  render(
    <ChakraProvider value={system}>
      <PlansOverview catalogState={state} tagline={tagline} />
    </ChakraProvider>
  );

// Células (texto) da linha cujo primeiro valor é `label`, dentro da tabela.
function rowOf(table: HTMLElement, label: string): string[] {
  const row = within(table)
    .getAllByRole('row')
    .find((r) => within(r).queryAllByRole('cell')[0]?.textContent === label);
  if (!row) throw new Error(`linha não encontrada: ${label}`);
  return within(row)
    .getAllByRole('cell')
    .map((c) => c.textContent ?? '');
}

afterEach(cleanup);

describe('PlansOverview — por quantidade', () => {
  it('mostra a tabela de preço por plano com os valores do catálogo (seed)', () => {
    renderOverview(seedQuantityCatalogState());
    const table = screen.getByRole('table', { name: 'Preço de referência por plano' });

    expect(rowOf(table, 'Base mensal, atividade única').slice(1)).toEqual([
      'R$ 189',
      'R$ 390',
      'R$ 890',
    ]);
    expect(rowOf(table, 'Base mensal, mista (agricultura + pecuária)').slice(1)).toEqual([
      'R$ 259',
      'R$ 520',
      'R$ 1.190',
    ]);
    expect(rowOf(table, 'Incluído no plano, cabeças').slice(1)).toEqual([
      '500 cab',
      '1.000 cab',
      '2.000 cab',
    ]);
    expect(rowOf(table, 'Incluído no plano, hectares').slice(1)).toEqual([
      '200 ha',
      '400 ha',
      '800 ha',
    ]);
    expect(rowOf(table, 'Cada 100 cab adicionais').slice(1)).toEqual([
      'R$ 20 até 3.000 cab · R$ 8 acima',
      'R$ 25 até 3.000 cab · R$ 9 acima',
      'R$ 32 até 3.000 cab · R$ 11 acima',
    ]);
    expect(rowOf(table, 'Cada 100 ha adicionais').slice(1)).toEqual([
      'R$ 32 até 3.000 ha · R$ 24 acima',
      'R$ 42 até 3.000 ha · R$ 28 acima',
      'R$ 58 até 3.000 ha · R$ 36 acima',
    ]);
    expect(rowOf(table, 'Na mista, adicionais').slice(1)).toEqual([
      '30% de desconto',
      '30% de desconto',
      '30% de desconto',
    ]);
    expect(rowOf(table, 'Anual, meses cobrados').slice(1)).toEqual([
      '10 meses',
      '10 meses',
      '10 meses',
    ]);
    // acessos incluídos e preço do acesso extra vêm do catálogo
    const { seatsIncluded, extraSeatPrice } = seedQuantityCatalogState().catalog;
    expect(rowOf(table, 'Acessos incluídos').slice(1)).toEqual(
      (['Pro', 'Deluxe', 'Enterprise'] as const).map((t) =>
        seatsIncluded[t] === Infinity ? 'ilimitados' : String(seatsIncluded[t])
      )
    );
    expect(rowOf(table, 'Acesso extra').slice(1)).toEqual(
      (['Pro', 'Deluxe', 'Enterprise'] as const).map((t) =>
        extraSeatPrice[t] ? `R$ ${extraSeatPrice[t]}` : '—'
      )
    );
    expect(
      screen.getByText(/O plano inclui uma quantidade de cabeças e hectares; acima disso/)
    ).toBeTruthy();
  });

  it('não mostra nenhum texto de faixa nem teto/comercial', () => {
    renderOverview(seedQuantityCatalogState());
    expect(document.body.textContent ?? '').not.toMatch(/faixa/i);
    expect(screen.queryByRole('table', { name: /mista: agricultura/i })).toBeNull();
    expect(screen.queryByText(/proposta/i)).toBeNull();
    expect(screen.queryByText(/comercial/i)).toBeNull();
  });

  it('os valores seguem o catálogo: mudar o catálogo muda a tabela', () => {
    const state = seedQuantityCatalogState();
    const changed: QuantityCatalogState = {
      ...state,
      catalog: {
        ...state.catalog,
        basePrice: { ...state.catalog.basePrice, Pro: 199 },
        included: {
          ...state.catalog.included,
          Pro: { cab: 600, ha: 250 },
        },
        mixedAddonFactor: 0.8,
        annualBilledMonths: 11,
        addonPrice: {
          ...state.catalog.addonPrice,
          cab: {
            ...state.catalog.addonPrice.cab,
            Pro: [{ upToTotal: null, unitPrice: 17 }],
          },
        },
      },
    };
    renderOverview(changed);
    const table = screen.getByRole('table', { name: 'Preço de referência por plano' });
    expect(rowOf(table, 'Base mensal, atividade única')[1]).toBe('R$ 199');
    expect(rowOf(table, 'Incluído no plano, cabeças')[1]).toBe('600 cab');
    expect(rowOf(table, 'Cada 100 cab adicionais')[1]).toBe('R$ 17');
    expect(rowOf(table, 'Na mista, adicionais')[1]).toBe('20% de desconto');
    expect(rowOf(table, 'Anual, meses cobrados')[1]).toBe('11 meses');
  });
});
