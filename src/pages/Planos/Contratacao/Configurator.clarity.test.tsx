// @vitest-environment jsdom
// src/pages/Planos/Contratacao/Configurator.clarity.test.tsx
// Clareza do plano e módulos como sugestão (08/12/2026, docs/ux/funcionalidades/onboarding-criar-conta.md):
//  - cartão de plano com "Tudo do X, mais:" e nome acessível só com nome e preço;
//  - "Comparar planos" abre a matriz módulo a módulo agrupada por área;
//  - módulos: "Mais usados" da atividade primeiro, outras atividades recolhidas, onde o módulo já vem incluso;
//  - aviso de troca: oferta (plano de cima custa um pouco mais) e economia (sai mais barato), troca num clique.

import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';

import { system } from '@/theme';

import { seedQuantityCatalogState } from './catalog-adapter';
import { Configurator } from './Configurator';
import { groupByArea, moduleArea, servesActivity } from './moduleAreas';

const apiCatalog = { ...seedQuantityCatalogState(), source: 'api' as const, isReference: false };

function renderConfigurator() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <ChakraProvider value={system}>
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <Configurator catalogState={apiCatalog} currentSubscription={null} canSubmit />
        </MemoryRouter>
      </QueryClientProvider>
    </ChakraProvider>
  );
}

const goToModules = () => fireEvent.click(screen.getByRole('tab', { name: /Módulos/ }));
const check = (key: string) => fireEvent.click(document.getElementById(`module-${key}`)!);

afterEach(cleanup);

describe('moduleAreas', () => {
  it('módulo desconhecido cai em "Outros" e serve a qualquer atividade', () => {
    expect(moduleArea('novo-modulo')).toBe('other');
    expect(servesActivity('novo-modulo', 'cab')).toBe(true);
  });

  it('pecuária não serve à agricultura e vice-versa; na mista tudo serve', () => {
    expect(servesActivity('conf', 'ha')).toBe(false);
    expect(servesActivity('bal', 'cab')).toBe(false);
    expect(servesActivity('conf', 'mix')).toBe(true);
    expect(servesActivity('ofx', 'ha')).toBe(true);
  });

  it('agrupa na ordem das áreas, sem área vazia', () => {
    const groups = groupByArea(apiCatalog.catalog.modules);
    expect(groups.map((g) => g.area)).toEqual(['management', 'livestock', 'crops', 'operation']);
  });
});

describe('Cartões de plano', () => {
  it('mostram o que cada plano acrescenta, sem o que é igual em todos', () => {
    renderConfigurator();
    const deluxe = screen.getByRole('radio', { name: /Deluxe/ });
    expect(deluxe.textContent).toContain('Tudo do Pro, mais:');
    expect(deluxe.textContent).toContain('Conciliação bancária');
    // a GIA vem em todos os planos: não diferencia, não entra no cartão
    expect(deluxe.textContent).not.toContain('GIA');
    // nome acessível = nome e preço (a lista não entra no nome)
    expect(screen.getAllByRole('radio', { name: /Pro/ })).toHaveLength(1);
  });

  it('"Comparar planos" abre a matriz por área', async () => {
    renderConfigurator();
    fireEvent.click(screen.getByTestId('plan-compare-open'));
    const matrix = await screen.findByTestId('plan-module-matrix');
    expect(within(matrix).getByText('Pecuária')).toBeTruthy();
    expect(within(matrix).getByText('Agricultura e fruta')).toBeTruthy();
    expect(within(matrix).getByText('Confinamento')).toBeTruthy();
  });
});

describe('Resumo "O que você escolheu"', () => {
  it('uma linha por escolha: plano, quantidade com o adicional, acessos e módulos que o plano traz', () => {
    renderConfigurator();
    fireEvent.click(screen.getByRole('radio', { name: /Deluxe/ }));
    const cab = (screen.queryAllByLabelText('Quantidade de cabeças') as HTMLInputElement[]).find(
      (el) => el.type === 'text'
    )!;
    fireEvent.change(cab, { target: { value: '1500' } });
    fireEvent.blur(cab);
    const panel = screen.getByRole('complementary', { name: 'Resumo da configuração' });
    const text = panel.textContent ?? '';
    expect(text).toContain('O que você escolheu');
    expect(text).toContain('Plano Deluxe');
    expect(text).toContain('1.500 cabeças');
    expect(text).toContain('1.000 no plano + 5 blocos de 100');
    expect(text).toContain('10 acessos');
    // detalhe do plano e o que vem nele, como no cartão (08/12/2026)
    expect(text).toContain('Gerencial e custos · Assistente GIA');
    expect(text).toContain('O que vem no Deluxe');
    expect(text).toContain('Tudo do Pro, mais:');
    expect(within(panel).getByTestId('summary-plan-includes').textContent).toContain(
      'Conciliação bancária'
    );
    // sem os grupos antigos de incluído/contratado/extras
    expect(text).not.toContain('Acessos contratados');
  });
});

describe('Módulos como sugestão', () => {
  it('pecuária: "Mais usados" primeiro e agricultura recolhida', () => {
    renderConfigurator();
    goToModules();
    const recommended = screen.getByTestId('modules-recommended');
    expect(recommended.textContent).toContain('Mais usados em pecuária');
    expect(recommended.textContent).toContain('Confinamento');
    expect(recommended.textContent).toContain('Incluso no Deluxe');
    expect(document.getElementById('module-bal')).toBeNull();
    fireEvent.click(screen.getByTestId('modules-other-toggle'));
    expect(document.getElementById('module-bal')).not.toBeNull();
  });

  it('avulsos que o plano de cima inclui: oferta e, quando sai mais barato, economia; troca num clique', () => {
    renderConfigurator();
    goToModules();
    expect(screen.queryByTestId('upgrade-hint')).toBeNull();

    check('conf'); // Pro R$ 189 + 199 = 388; Deluxe R$ 390
    let hint = screen.getByTestId('upgrade-hint');
    expect(hint.dataset.tone).toBe('offer');
    expect(hint.textContent).toContain('R$ 199');
    expect(hint.textContent).toContain('R$ 2');

    check('rep'); // + 99 = 487 > 390
    hint = screen.getByTestId('upgrade-hint');
    expect(hint.dataset.tone).toBe('saving');
    expect(hint.textContent).toContain('R$ 97');

    fireEvent.click(within(hint).getByRole('button', { name: 'Mudar para o Deluxe' }));
    // no Deluxe os dois passam a vir incluídos (marcados e travados), assim como o DRE
    expect((document.getElementById('module-conf') as HTMLInputElement).disabled).toBe(true);
    expect((document.getElementById('module-dre') as HTMLInputElement).disabled).toBe(true);
    expect(screen.queryByTestId('upgrade-hint')).toBeNull();
  });
});
