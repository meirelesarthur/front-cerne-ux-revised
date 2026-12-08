// @vitest-environment jsdom
// Padrão único de rodapé e botões de ação (decisão do dono, 08/12/2026):
// docs/ux/funcionalidades/rodape-e-botoes-de-acao.md
import { ChakraProvider } from '@chakra-ui/react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { actionFromLabel, Button } from '@/components/Button';
import { ButtonIconModeProvider, ButtonLegacyIconProvider } from '@/components/ButtonIconMode';

import { languages } from '@/constants/languages';
import { actionIcons, defaultLabelActions, getActionIcon } from '@/design/actionIcons';
import { icons } from '@/design/icons';
import { system } from '@/theme';

import { ActionFooter } from './ActionFooter';
import { stepCounterLabel, StepFooter } from './StepFooter';

afterEach(cleanup);

function renderKit(ui: React.ReactElement) {
  return render(<ChakraProvider value={system}>{ui}</ChakraProvider>);
}

/** Posição do ícone em relação ao rótulo dentro do botão: 'start', 'end' ou 'none'. */
function iconSide(button: HTMLElement): 'start' | 'end' | 'none' {
  const children = Array.from(button.children).filter((el) => el.tagName !== 'STYLE');
  const iconIndex = children.findIndex((el) => el.tagName.toLowerCase() === 'svg');
  const labelIndex = children.findIndex((el) => el.tagName.toLowerCase() === 'span');
  if (iconIndex < 0) return 'none';
  return iconIndex < labelIndex ? 'start' : 'end';
}

describe('mapa central ação → ícone', () => {
  it('toda ação aponta para um papel que existe em design/icons', () => {
    for (const [action, spec] of Object.entries(actionIcons)) {
      expect(icons[spec.icon], `ação ${action}`).toBeTruthy();
    }
  });

  it('só "seguir adiante" leva o ícone à direita', () => {
    expect(getActionIcon('next')?.position).toBe('end');
    expect(getActionIcon('continue')?.position).toBe('end');
    for (const action of ['save', 'back', 'previous', 'cancel', 'delete', 'cancel-balance', 'link-invoice'] as const) {
      expect(getActionIcon(action)?.position, action).toBe('start');
    }
  });

  it('rótulos genéricos dos 3 idiomas resolvem a ação', () => {
    expect(actionFromLabel('Salvar')).toBe('save');
    expect(actionFromLabel('Save')).toBe('save');
    expect(actionFromLabel('Guardar')).toBe('save');
    expect(actionFromLabel('Cancelar')).toBe('cancel');
    expect(actionFromLabel('Voltar')).toBe('back');
    expect(actionFromLabel('Próximo')).toBe('next');
    expect(actionFromLabel('Anterior')).toBe('previous');
    expect(actionFromLabel('Mapa de preços')).toBeUndefined();
    expect(Object.values(defaultLabelActions).every((action) => action in actionIcons)).toBe(true);
  });

  it('a palavra que abre o rótulo resolve a ação, nos 3 idiomas (segunda rodada)', () => {
    // PT
    expect(actionFromLabel('Gerar Parcelas')).toBe('generate');
    expect(actionFromLabel('Exportar Dados')).toBe('export');
    expect(actionFromLabel('Voltar para a listagem')).toBe('back');
    expect(actionFromLabel('Nova cotação')).toBe('add');
    expect(actionFromLabel('+ Adicionar item')).toBe('add');
    expect(actionFromLabel('Tentar novamente')).toBe('retry');
    expect(actionFromLabel('Aplicar filtro')).toBe('filter');
    expect(actionFromLabel('Limpar todos os filtros')).toBe('clear-filters');
    // EN e ES: o "Voltar" das fichas de detalhe não é o texto genérico
    expect(actionFromLabel('Back')).toBe('back');
    expect(actionFromLabel('Back to list')).toBe('back');
    expect(actionFromLabel('Volver')).toBe('back');
    expect(actionFromLabel('Volver al listado')).toBe('back');
    expect(actionFromLabel('Try again')).toBe('retry');
    expect(actionFromLabel('Intentar de nuevo')).toBe('retry');
    expect(actionFromLabel('New Harvest')).toBe('add');
    expect(actionFromLabel('Nueva Zafra')).toBe('add');
  });

  it('a expressão mais longa vence a palavra solta', () => {
    expect(actionFromLabel('Cancelar saldo')).toBe('cancel-balance');
    expect(actionFromLabel('Cancelar cotação')).toBe('cancel');
    expect(actionFromLabel('Vincular nota')).toBe('link-invoice');
    expect(actionFromLabel('Vincular a outro título')).toBe('link');
    expect(actionFromLabel('Gerar Financeiro')).toBe('generate-financial');
    expect(actionFromLabel('Baixar DANFE')).toBe('download');
    expect(actionFromLabel('Baixar selecionados')).toBe('write-off');
    expect(actionFromLabel('Usar a sugestão de menor custo')).toBe('use-suggestion');
  });

  it('toda palavra de ação dos 3 idiomas aponta para uma ação do mapa, e os idiomas têm as mesmas chaves', () => {
    const keys = (['BR', 'US', 'ES'] as const).map((code) => {
      const words = languages[code].defaltStrings.actionWords;
      for (const action of Object.keys(words)) expect(action in actionIcons, `${code}: ${action}`).toBe(true);
      return Object.keys(words).sort().join(',');
    });
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).toBe(keys[0]);
  });

  it('modo `basic` (login) só resolve os genéricos da primeira rodada', () => {
    expect(actionFromLabel('Salvar', 'basic')).toBe('save');
    expect(actionFromLabel('Voltar', 'basic')).toBe('back');
    expect(actionFromLabel('Voltar ao login', 'basic')).toBeUndefined();
    expect(actionFromLabel('Enviar', 'basic')).toBeUndefined();
  });
});

describe('Button — ícone pela ação', () => {
  it('rótulo genérico ganha ícone sozinho, à esquerda; "Próximo" à direita', () => {
    renderKit(
      <>
        <Button title="Salvar" />
        <Button title="Próximo" />
        <Button title="Mapa de preços" />
        <Button title="Mapa de preços agora" action="quote-map" />
        <Button title="Gerar Parcelas" />
        <Button title="Cancelar" action="none" />
      </>,
    );
    expect(iconSide(screen.getByRole('button', { name: 'Salvar' }))).toBe('start');
    expect(iconSide(screen.getByRole('button', { name: 'Próximo' }))).toBe('end');
    expect(iconSide(screen.getByRole('button', { name: 'Mapa de preços' }))).toBe('none');
    expect(iconSide(screen.getByRole('button', { name: 'Mapa de preços agora' }))).toBe('start');
    expect(iconSide(screen.getByRole('button', { name: 'Gerar Parcelas' }))).toBe('start');
    expect(iconSide(screen.getByRole('button', { name: 'Cancelar' }))).toBe('none');
  });

  it('modo legado (Relatórios e Dashboards): só o `icon` antigo, à direita; nada automático', () => {
    const LegacyGlyph = () => <svg data-testid="legacy" />;
    renderKit(
      <ButtonLegacyIconProvider>
        <Button title="Exportar" icon={LegacyGlyph} />
        <Button title="Salvar" />
        <Button title="Imprimir" action="print" />
      </ButtonLegacyIconProvider>,
    );
    expect(iconSide(screen.getByRole('button', { name: 'Exportar' }))).toBe('end');
    expect(iconSide(screen.getByRole('button', { name: 'Salvar' }))).toBe('none');
    expect(iconSide(screen.getByRole('button', { name: 'Imprimir' }))).toBe('none');
  });

  it('fora do modo legado, o `icon` antigo fica à esquerda', () => {
    const LegacyGlyph = () => <svg data-testid="legacy" />;
    renderKit(
      <ButtonLegacyIconProvider legacy={false}>
        <Button title="Exportar" icon={LegacyGlyph} />
      </ButtonLegacyIconProvider>,
    );
    expect(iconSide(screen.getByRole('button', { name: 'Exportar' }))).toBe('start');
  });

  it('modo `basic` (login): rótulo próprio não ganha ícone', () => {
    renderKit(
      <ButtonIconModeProvider mode="basic">
        <Button title="Voltar ao login" />
        <Button title="Voltar" />
      </ButtonIconModeProvider>,
    );
    expect(iconSide(screen.getByRole('button', { name: 'Voltar ao login' }))).toBe('none');
    expect(iconSide(screen.getByRole('button', { name: 'Voltar' }))).toBe('start');
  });
});

describe('ActionFooter e StepFooter', () => {
  it('ActionFooter: informação antes, botões na ordem dada (principal por último)', () => {
    renderKit(
      <ActionFooter info="3 itens">
        <Button title="Cancelar saldo" action="cancel-balance" variant="outline_danger" />
        <Button title="Voltar" variant="secondary" />
        <Button title="Vincular nota" action="link-invoice" />
      </ActionFooter>,
    );
    expect(screen.getByText('3 itens')).toBeTruthy();
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Cancelar saldo',
      'Voltar',
      'Vincular nota',
    ]);
  });

  it('StepFooter: contador, Voltar com seta à esquerda e Próximo com seta à direita', () => {
    const onBack = vi.fn();
    const onNext = vi.fn();
    renderKit(
      <StepFooter
        stepLabel={stepCounterLabel('Etapa {current} de {total}', 1, 6)}
        backLabel="Voltar"
        nextLabel="Próximo"
        onBack={onBack}
        onNext={onNext}
      />,
    );
    expect(screen.getByText('Etapa 1 de 6')).toBeTruthy();
    const [back, next] = screen.getAllByRole('button');
    expect(back.textContent).toBe('Voltar');
    expect(next.textContent).toBe('Próximo');
    expect(iconSide(back)).toBe('start');
    expect(iconSide(next)).toBe('end');
    back.click();
    next.click();
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it('StepFooter: rótulo próprio cai no padrão (voltar/seguir) e `nextFormId` envia o formulário', () => {
    renderKit(
      <StepFooter
        stepLabel="Etapa 2 de 2"
        backLabel="Sair do assistente"
        nextLabel="Avançar"
        onBack={() => undefined}
        nextFormId="form-etapa"
      />,
    );
    const [back, next] = screen.getAllByRole('button');
    expect(iconSide(back)).toBe('start');
    expect(iconSide(next)).toBe('end');
    expect(next.getAttribute('type')).toBe('submit');
    expect(next.getAttribute('form')).toBe('form-etapa');
  });
});
