// @vitest-environment jsdom
// Peças do checklist de configuração (07/12/2026, leitura fácil): resumo com barra, item a fazer com o próximo
// passo destacado e item resolvido. Sem galeria na tela, os estados ficam provados aqui.
import { ChakraProvider } from '@chakra-ui/react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import {
  ChecklistDoneRow,
  ChecklistGroup,
  ChecklistProgress,
  ChecklistTaskRow,
} from './SetupChecklist';

afterEach(cleanup);

const wrap = (ui: ReactNode) => render(<ChakraProvider value={system}>{ui}</ChakraProvider>);

describe('ChecklistProgress', () => {
  it('mostra o que falta em letra grande e a barra com a porcentagem', () => {
    wrap(
      <ChecklistProgress
        done={7}
        total={12}
        complete={false}
        title="Faltam 5 itens"
        progressLabel="7 de 12 itens feitos"
      />
    );
    expect(screen.getByText('Faltam 5 itens')).toBeTruthy();
    expect(screen.getByTestId('checklist-progress').textContent).toBe('7 de 12 itens feitos');
    const bar = screen.getByRole('progressbar');
    expect(bar.getAttribute('aria-valuenow')).toBe('58');
    expect(screen.getByText('58%')).toBeTruthy();
    expect(screen.getByTestId('checklist-summary').getAttribute('data-complete')).toBe('false');
  });

  it('completo: 100% e a descrição', () => {
    wrap(
      <ChecklistProgress
        done={12}
        total={12}
        complete
        title="Configuração completa"
        progressLabel="12 de 12 itens feitos"
        description="Tudo feito."
      />
    );
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('100');
    expect(screen.getByText('Tudo feito.')).toBeTruthy();
    expect(screen.getByTestId('checklist-summary').getAttribute('data-complete')).toBe('true');
  });

  it('sem itens aplicáveis conta como 100%', () => {
    wrap(<ChecklistProgress done={0} total={0} complete title="Completa" progressLabel="0 de 0" />);
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('100');
  });
});

describe('ChecklistTaskRow', () => {
  it('próximo passo: número, rótulo, área, detalhes e as duas ações', () => {
    const resolve = vi.fn();
    const skip = vi.fn();
    wrap(
      <ChecklistGroup title="Obrigatórios para emitir nota" count={1}>
        <ChecklistTaskRow
          number={1}
          title="Nota de teste autorizada"
          area="Emissor"
          details={['Sem nota de teste, a produção não liga.', 'Falta em: Boa Vista Grãos']}
          highlight
          highlightLabel="Próximo passo"
          action={{ label: 'Resolver', onClick: resolve }}
          secondaryAction={{ label: 'Não se aplica', onClick: skip }}
          dataAttributes={{ 'data-checklist-item': 'test_invoice' }}
        />
      </ChecklistGroup>
    );
    expect(screen.getByRole('heading', { name: /Obrigatórios para emitir nota/ })).toBeTruthy();
    expect(screen.getByText('(1)')).toBeTruthy();
    expect(screen.getByText('Próximo passo')).toBeTruthy();
    expect(screen.getByText('Emissor')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Nota de teste autorizada' })).toBeTruthy();
    expect(screen.getByText('Falta em: Boa Vista Grãos')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Resolver' }));
    fireEvent.click(screen.getByRole('button', { name: 'Não se aplica' }));
    expect(resolve).toHaveBeenCalledTimes(1);
    expect(skip).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[data-checklist-item="test_invoice"]')).toBeTruthy();
  });

  it('sem destaque, não mostra o rótulo do próximo passo; só leitura, sem botões', () => {
    wrap(
      <ChecklistTaskRow number={2} title="Emissão em produção" highlightLabel="Próximo passo" />
    );
    expect(screen.queryByText('Próximo passo')).toBeNull();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.getByText('2')).toBeTruthy();
  });
});

describe('ChecklistDoneRow', () => {
  it('feito: ícone com o nome da situação e a área', () => {
    wrap(<ChecklistDoneRow title="Emissor cadastrado" area="Emissor" tone="done" toneLabel="Feito" />);
    expect(screen.getByText('Emissor cadastrado')).toBeTruthy();
    expect(screen.getByLabelText('Feito')).toBeTruthy();
    expect(screen.getByText('Emissor')).toBeTruthy();
  });

  it('não se aplica: nota com o motivo e a ação de voltar a valer', () => {
    const undo = vi.fn();
    wrap(
      <ChecklistDoneRow
        title="Categorias com linha do resultado"
        tone="skipped"
        toneLabel="Não se aplica"
        note="Motivo: não usa · marcado por Ana em 07/12/2026"
        action={{ label: 'Voltar a valer', onClick: undo }}
      />
    );
    expect(screen.getByLabelText('Não se aplica')).toBeTruthy();
    expect(screen.getByText(/Motivo: não usa/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Voltar a valer' }));
    expect(undo).toHaveBeenCalledTimes(1);
  });
});
