// @vitest-environment jsdom
// C-11 IntentSelect (onda F5 da fila fiscal, 03/12/2026): seletor por intenção — grupos, descrição de uso, exemplo,
// busca sem acento e sem caixa, item indisponível com selo e travado, erro e desabilitado.
// O motor do combobox (zag) não responde a eventos sintéticos no jsdom: a escolha e a busca ficam provadas pelas
// regras puras que o componente usa (`resolveIntentChoice`, `visibleIntentItems`); a lista aberta, pela renderização.
import { ChakraProvider } from '@chakra-ui/react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { IntentSelect, type IntentSelectItem, intentItemMatches, resolveIntentChoice, visibleIntentItems } from './IntentSelect';

beforeAll(() => {
  // jsdom não implementa `scrollTo` (zag rola a lista ao destacar um item).
  if (!HTMLElement.prototype.scrollTo) HTMLElement.prototype.scrollTo = () => undefined;
  if (!HTMLElement.prototype.scrollIntoView) HTMLElement.prototype.scrollIntoView = () => undefined;
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

const GROUPS = [
  { key: 'vender', label: 'Vender' },
  { key: 'comprar', label: 'Comprar e receber' },
  { key: 'parceria', label: 'Parceria rural' },
];

const ITEMS: IntentSelectItem[] = [
  {
    value: 'm-venda',
    label: 'Venda de produção própria',
    group: 'vender',
    description: 'Venda de grãos colhidos na fazenda.',
    example: 'Ex.: soja para a trading.',
  },
  {
    value: 'm-acucar',
    label: 'Venda de açúcar',
    group: 'vender',
    description: 'Venda de açúcar da usina.',
    example: 'Ex.: açúcar cristal.',
    badge: 'Já criada',
  },
  {
    value: 'm-insumos',
    label: 'Compra de insumos',
    group: 'comprar',
    description: 'Compra de adubos e defensivos.',
    example: 'Ex.: ureia.',
  },
  {
    value: 'm-importados',
    label: 'Compra de insumos importados',
    group: 'comprar',
    description: 'Entrada de mercadoria do exterior.',
    example: 'Ex.: defensivo importado.',
    unavailable: true,
  },
];

function renderSelect(props: Partial<Parameters<typeof IntentSelect>[0]> = {}) {
  const onChange = vi.fn();
  const view = render(
    <ChakraProvider value={system}>
      <MemoryRouter>
        <IntentSelect name="template_uuid" label="Modelo" groups={GROUPS} items={ITEMS} value={null} onChange={onChange} {...props} />
      </MemoryRouter>
    </ChakraProvider>
  );
  return { onChange, ...view };
}

function openList(container: HTMLElement) {
  const trigger = container.querySelector('[data-part="trigger"]');
  if (!trigger) throw new Error('gatilho do seletor não encontrado');
  fireEvent.pointerDown(trigger, { button: 0, pointerType: 'mouse' });
  fireEvent.click(trigger);
}

describe('C-11 regras do seletor', () => {
  it('busca no nome, na descrição e no exemplo, sem acento e sem caixa', () => {
    expect(intentItemMatches(ITEMS[1], 'ACUCAR')).toBe(true);
    expect(intentItemMatches(ITEMS[0], 'graos colhidos')).toBe(true);
    expect(intentItemMatches(ITEMS[0], 'trading')).toBe(true);
    expect(intentItemMatches(ITEMS[0], 'importado')).toBe(false);
    expect(intentItemMatches(ITEMS[0], '   ')).toBe(true);
  });

  it('cada palavra da busca pode estar em lugar diferente, inclusive no nome do grupo', () => {
    expect(intentItemMatches(ITEMS[0], 'trading graos')).toBe(true);
    expect(intentItemMatches(ITEMS[0], 'vender soja', 'Vender')).toBe(true);
    expect(intentItemMatches(ITEMS[0], 'vender soja')).toBe(false);
    expect(intentItemMatches(ITEMS[0], 'vender milho', 'Vender')).toBe(false);
    expect(visibleIntentItems(ITEMS, GROUPS, 'comprar ureia').map((i) => i.value)).toEqual(['m-insumos']);
  });

  it('a lista mostra só os itens de grupo conhecido que atendem a busca', () => {
    expect(visibleIntentItems(ITEMS, GROUPS, 'acucar da usina').map((i) => i.value)).toEqual(['m-acucar']);
    expect(visibleIntentItems(ITEMS, GROUPS, 'insumos').map((i) => i.value)).toEqual(['m-insumos', 'm-importados']);
    expect(visibleIntentItems(ITEMS, [{ key: 'vender', label: 'Vender' }], '').map((i) => i.value)).toEqual(['m-venda', 'm-acucar']);
  });

  it('escolher item disponível vale; indisponível ou desconhecido é ignorado; limpar vale', () => {
    expect(resolveIntentChoice(ITEMS, 'm-insumos')).toEqual({ accept: true, value: 'm-insumos' });
    expect(resolveIntentChoice(ITEMS, 'm-importados')).toEqual({ accept: false, value: null });
    expect(resolveIntentChoice(ITEMS, 'nao-existe')).toEqual({ accept: false, value: null });
    expect(resolveIntentChoice(ITEMS, undefined)).toEqual({ accept: true, value: null });
  });
});

describe('C-11 IntentSelect', () => {
  it('fechado, mostra o rótulo, o item escolhido e o erro', () => {
    const { container } = renderSelect({ value: 'm-insumos', error: 'Escolha o modelo da Operação.' });
    expect(screen.getByText('Modelo')).toBeTruthy();
    const input = container.querySelector('input[data-part="input"]') as HTMLInputElement;
    expect(input.value).toBe('Compra de insumos');
    expect(screen.getByText('Escolha o modelo da Operação.')).toBeTruthy();
  });

  it('sem item escolhido, mostra a frase de busca do kit', () => {
    const { container } = renderSelect();
    const input = container.querySelector('input[data-part="input"]') as HTMLInputElement;
    expect(input.getAttribute('placeholder')).toBe('Busque pelo nome ou pelo que você quer fazer');
  });

  it('aberto, agrupa pela intenção com a descrição, o exemplo e os selos; grupo sem item some', async () => {
    const { container } = renderSelect();
    openList(container);
    expect(await screen.findByText('Comprar e receber')).toBeTruthy();
    expect(screen.getByText('Vender')).toBeTruthy();
    expect(screen.queryByText('Parceria rural')).toBeNull();
    expect(screen.getByText('Venda de grãos colhidos na fazenda.')).toBeTruthy();
    expect(screen.getByText('Ex.: soja para a trading.')).toBeTruthy();
    expect(screen.getByText('Já criada')).toBeTruthy();
    expect(screen.getByText('Indisponível')).toBeTruthy();
  });

  it('item indisponível aparece travado; o disponível, não', async () => {
    const { container } = renderSelect();
    openList(container);
    const locked = await screen.findByRole('option', { name: /Compra de insumos importados/ });
    expect(locked.getAttribute('data-unavailable')).toBe('true');
    expect(locked.hasAttribute('data-disabled') || locked.getAttribute('aria-disabled') === 'true').toBe(true);
    const free = screen.getByRole('option', { name: /Compra de insumos Compra de adubos/ });
    expect(free.hasAttribute('data-disabled')).toBe(false);
  });

  it('desabilitado, o campo não abre', () => {
    const { container } = renderSelect({ isDisabled: true });
    const input = container.querySelector('input[data-part="input"]') as HTMLInputElement;
    expect(input.disabled).toBe(true);
  });
});
