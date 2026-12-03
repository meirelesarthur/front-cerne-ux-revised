// @vitest-environment jsdom
// Estados das peças fiscais do kit (ESP-01; onda F1 da fila fiscal, 02/12/2026): sem galeria na tela, os
// estados de cada peça ficam provados aqui.
import { ChakraProvider } from '@chakra-ui/react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DetailGrid } from '@/components/Form/DetailGrid';
import { PercentInput } from '@/components/Form/PercentInput';
import { system } from '@/theme';
import type { FiscalCodeEntry } from '@/utils/fiscalCodeRules';

import { AdvancedSection } from './AdvancedSection';
import { BlockNotice } from './BlockNotice';
import { ChangeHistory } from './ChangeHistory';
import { CompletenessIndicator } from './CompletenessIndicator';
import { EffectiveDateField } from './EffectiveDateField';
import { EnvironmentBanner } from './EnvironmentBanner';
import { FiscalCodeSelect } from './FiscalCodeSelect';
import { ImpactPanel } from './ImpactPanel';
import { PreValidationPanel, preValidationCounts } from './PreValidationPanel';
import { SidePanel } from './SidePanel';
import { ValueOrigin } from './ValueOrigin';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

const wrap = (ui: ReactNode) =>
  render(
    <ChakraProvider value={system}>
      <MemoryRouter>{ui}</MemoryRouter>
    </ChakraProvider>
  );

describe('C-16 BlockNotice', () => {
  it('traz motivo, próximo passo e o caminho certo (nova aba)', () => {
    wrap(
      <BlockNotice
        reason="Diesel S10 não aparece na busca."
        nextStep="Use outra Operação na linha."
        action={{ label: 'Ver tipo de operação', to: '/cadastros-base/tipos-de-operacao/demo-ot-002', newTab: true }}
      />
    );
    expect(screen.getByText('Diesel S10 não aparece na busca.')).toBeTruthy();
    expect(screen.getByText('Use outra Operação na linha.')).toBeTruthy();
    const link = screen.getByText('Ver tipo de operação').closest('a');
    expect(link?.getAttribute('href')).toBe('/cadastros-base/tipos-de-operacao/demo-ot-002');
    expect(link?.getAttribute('target')).toBe('_blank');
  });

  it('com linhas (aditivo F5), cada caso aparece depois do motivo com a sua ação', () => {
    const first = vi.fn();
    const second = vi.fn();
    wrap(
      <BlockNotice
        reason="Há 2 grupos de Operações ativas com o mesmo tipo, direção e CFOP:"
        items={[
          { key: 'a', text: 'Venda de milho, Venda de soja', action: { label: 'Desativar cópias', onClick: first } },
          { key: 'b', text: 'Compra de sementes, Compra de defensivos', action: { label: 'Desativar cópias', onClick: second } },
        ]}
        nextStep="Mantenha uma e desative as cópias."
      />
    );
    expect(screen.getByText('Venda de milho, Venda de soja')).toBeTruthy();
    expect(screen.getByText('Compra de sementes, Compra de defensivos')).toBeTruthy();
    const actions = screen.getAllByText('Desativar cópias');
    expect(actions).toHaveLength(2);
    fireEvent.click(actions[1]);
    expect(second).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
  });
});

describe('C-01 ValueOrigin', () => {
  it('usa a etiqueta da especificação e diz a UF da regra', () => {
    wrap(<ValueOrigin origin="operation" uf="TO" />);
    expect(screen.getByText('Da Operação · TO')).toBeTruthy();
  });

  it('com o nome da exceção (aditivo F5), a dica diz de qual exceção veio e quem alterou', () => {
    wrap(<ValueOrigin origin="exception" name="Diferimento da soja em TO" />);
    expect(screen.getByText('Da exceção').getAttribute('aria-label')).toBe('Da exceção: Diferimento da soja em TO');
  });

  it('sem nome nem autor, a etiqueta não tem dica', () => {
    wrap(<ValueOrigin origin="package" uf="GO" />);
    expect(screen.getByText('Padrão do pacote · GO').getAttribute('aria-label')).toBeNull();
  });
});

describe('C-02 FiscalCodeSelect com códigos indisponíveis (aditivo F5)', () => {
  const entries: FiscalCodeEntry[] = [
    { kind: 'cst_icms', code: '00', description: 'Tributada integralmente', regimes: ['normal'], valid_from: '2000-01-01' },
    {
      kind: 'cst_icms',
      code: '10',
      description: 'Tributada e com cobrança do ICMS por substituição tributária',
      regimes: ['normal'],
      valid_from: '2000-01-01',
    },
  ];
  const select = (value: string) =>
    wrap(
      <FiscalCodeSelect
        name="icms_cst"
        label="Situação tributária do ICMS (CST)"
        kind="cst_icms"
        entries={entries}
        context={{ regime: 'normal' }}
        value={value}
        onChange={() => {}}
        unavailableCodes={['10']}
        unavailableLabel="Indisponível"
        unavailableError="Cenário que o Cerne não emite."
      />
    );

  it('código indisponível escolhido: o campo acusa, com a frase de quem usa', () => {
    select('10');
    expect(screen.getByText('Cenário que o Cerne não emite.')).toBeTruthy();
  });

  it('código disponível: sem aviso', () => {
    select('00');
    expect(screen.queryByText('Cenário que o Cerne não emite.')).toBeNull();
  });
});

describe('C-03 ImpactPanel', () => {
  it('sem nada afetado, uma linha só', () => {
    wrap(<ImpactPanel items={[{ key: 'drafts', label: '0 notas em digitação', count: 0 }]} />);
    expect(screen.getByText('Sem documentos afetados')).toBeTruthy();
    expect(screen.queryByText('Notas já emitidas não mudam.')).toBeNull();
  });

  it('com impacto, lista o que muda, com link, e lembra que nota emitida não muda', () => {
    wrap(<ImpactPanel items={[{ key: 'drafts', label: '3 notas em digitação', count: 3, to: '/fiscal/nfe-emitidas' }]} notify={['Helena Prado']} />);
    expect(screen.getByText('3 notas em digitação')).toBeTruthy();
    expect(screen.getByText('Ver lista').closest('a')?.getAttribute('href')).toBe('/fiscal/nfe-emitidas');
    expect(screen.getByText('Serão avisados: Helena Prado')).toBeTruthy();
    expect(screen.getByText('Notas já emitidas não mudam.')).toBeTruthy();
  });
});

describe('C-04 ChangeHistory', () => {
  it('mostra antes e depois, autor, vigência futura e motivo', () => {
    wrap(
      <ChangeHistory
        today="2026-12-02"
        fieldLabel={(field) => ({ description: 'Descrição' })[field] ?? field}
        entries={[
          {
            uuid: 'e1',
            area: 'operation',
            record_uuid: 'op',
            record_label: 'Venda de soja',
            changes: [{ field: 'description', before: null, after: 'Soja em grão' }],
            author: { name: 'Helena Prado' },
            at: '2026-12-01T11:40:00.000Z',
            effective_from: '2026-12-15',
            reason: 'Texto da safra nova.',
          },
        ]}
      />
    );
    expect(screen.getByText('Descrição:')).toBeTruthy();
    expect(screen.getByText('(vazio)')).toBeTruthy();
    expect(screen.getByText('Soja em grão')).toBeTruthy();
    expect(screen.getByText('Helena Prado · Passa a valer em 15/12/2026')).toBeTruthy();
    expect(screen.getByText('Texto da safra nova.')).toBeTruthy();
  });

  it('vazio diz que não há alteração', () => {
    wrap(<ChangeHistory entries={[]} fieldLabel={(f) => f} />);
    expect(screen.getByText('Nenhuma alteração registrada.')).toBeTruthy();
  });
});

describe('C-10 CompletenessIndicator', () => {
  it('pronto ou com o que falta', () => {
    wrap(
      <>
        <CompletenessIndicator missing={[]} />
        <CompletenessIndicator missing={['NCM', 'Origem']} />
      </>
    );
    expect(screen.getByText('Pronto para nota')).toBeTruthy();
    expect(screen.getByText('Faltam 2 informações')).toBeTruthy();
  });

  it('estado neutro quando o registro não precisa de nota (F4)', () => {
    wrap(<CompletenessIndicator missing={['NCM']} notApplicableLabel="Não sai com nota" />);
    expect(screen.getByText('Não sai com nota')).toBeTruthy();
    expect(screen.queryByText('Falta 1 informação')).toBeNull();
  });
});

describe('C-09 EnvironmentBanner', () => {
  it('sempre visível em homologação', () => {
    wrap(<EnvironmentBanner environment="homologacao" />);
    expect(screen.getByText('Homologação — notas sem validade fiscal')).toBeTruthy();
  });

  it('não aparece em produção', () => {
    wrap(<EnvironmentBanner environment="producao" />);
    expect(screen.queryByTestId('environment-banner')).toBeNull();
  });
});

describe('C-14 AdvancedSection', () => {
  it('nasce recolhida, avisa erro e valor alterado mesmo recolhida e lembra a escolha', () => {
    const { unmount } = wrap(
      <AdvancedSection title="Tributação" storageKey="teste.tributacao" hasErrors hasChanges>
        <span>conteúdo</span>
      </AdvancedSection>
    );
    const header = screen.getByRole('button', { name: /Tributação/ });
    expect(header.getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByText('Corrija os campos desta seção')).toBeTruthy();
    expect(screen.getByText('Com valores alterados')).toBeTruthy();
    fireEvent.click(header);
    expect(header.getAttribute('aria-expanded')).toBe('true');
    unmount();
    wrap(
      <AdvancedSection title="Tributação" storageKey="teste.tributacao">
        <span>conteúdo</span>
      </AdvancedSection>
    );
    expect(screen.getByRole('button', { name: /Tributação/ }).getAttribute('aria-expanded')).toBe('true');
  });

  it('selo ao lado do título, visível com a seção recolhida (F4)', () => {
    wrap(
      <AdvancedSection title="Reforma tributária" storageKey="teste.reforma" badge="Ainda não obrigatório para você">
        <span>conteúdo</span>
      </AdvancedSection>
    );
    expect(screen.getByRole('button', { name: /Reforma tributária/ }).getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByText('Ainda não obrigatório para você')).toBeTruthy();
  });
});

describe('PercentInput (aditivo F4)', () => {
  it('com onClear, apagar tudo deixa o campo vazio em vez de 0,00%', () => {
    const onClear = vi.fn();
    const onValueChange = vi.fn();
    wrap(<PercentInput name="icms" value={12} onValueChange={onValueChange} onClear={onClear} />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '' } });
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('sem onClear, continua devolvendo 0 (comportamento de antes)', () => {
    const onValueChange = vi.fn();
    wrap(<PercentInput name="icms" value={12} onValueChange={onValueChange} />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '' } });
    expect(onValueChange).toHaveBeenCalledWith(0);
  });
});

describe('DetailGrid com valor que não é texto (F4)', () => {
  it('selo vai num bloco, não dentro de parágrafo', () => {
    wrap(<DetailGrid items={[{ label: 'Ambiente', value: <div data-testid="selo">Produção</div> }, { label: 'UF', value: 'TO' }]} />);
    expect(screen.getByTestId('selo').parentElement?.tagName).toBe('DIV');
    expect(screen.getByText('TO').tagName).toBe('P');
  });
});

describe('C-15 EffectiveDateField', () => {
  it('"Agora" é hoje; data passada é recusada no campo', () => {
    const { unmount } = wrap(<EffectiveDateField name="vigencia" value="2026-12-02" today="2026-12-02" onChange={() => {}} />);
    expect(screen.getByRole('tab', { name: 'Agora' }).getAttribute('aria-selected')).toBe('true');
    unmount();
    wrap(<EffectiveDateField name="vigencia" value="2026-11-30" today="2026-12-02" onChange={() => {}} />);
    expect(screen.getByRole('tab', { name: 'A partir de uma data' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText('Escolha hoje ou uma data futura.')).toBeTruthy();
  });
});

describe('C-06 PreValidationPanel (F6)', () => {
  const goTo = vi.fn();
  const groups = [
    {
      key: 'items',
      title: 'Produtos',
      entries: [
        { key: 'w', message: 'Cliente sem e-mail.', blocking: false },
        { key: 'b', message: 'Item 1: Milho em grão está sem NCM.', blocking: true, action: { label: 'Ir para o campo', onClick: goTo } },
      ],
    },
    { key: 'empty', title: 'Financeiro', entries: [] },
  ];

  it('conta, mostra o que impede primeiro, esconde grupo vazio e leva ao campo', () => {
    wrap(<PreValidationPanel title="Conferência" groups={groups} />);
    expect(screen.getByText('1 pendência impede seguir. 1 aviso, que não impede.')).toBeTruthy();
    expect(screen.queryByText('Financeiro')).toBeNull();
    const items = screen.getAllByRole('listitem');
    expect(items[0].textContent).toContain('Impede');
    expect(items[0].textContent).toContain('sem NCM');
    expect(items[1].textContent).toContain('Aviso');
    fireEvent.click(screen.getByText('Ir para o campo'));
    expect(goTo).toHaveBeenCalled();
  });

  it('pronta, resumo da tela e conferindo', () => {
    const first = wrap(<PreValidationPanel title="Conferência" groups={[]} />);
    expect(screen.getByText('Nada impede seguir.')).toBeTruthy();
    first.unmount();
    const second = wrap(<PreValidationPanel title="Conferência" groups={groups} summary="2 coisas para ver." />);
    expect(screen.getByText('2 coisas para ver.')).toBeTruthy();
    second.unmount();
    wrap(<PreValidationPanel title="Conferência" groups={groups} loading />);
    expect(screen.getByText('Conferindo…')).toBeTruthy();
    expect(screen.queryByText('Ir para o campo')).toBeNull();
  });

  it('contagens puras', () => {
    expect(preValidationCounts(groups)).toEqual({ blocking: 1, warnings: 1 });
    expect(preValidationCounts([])).toEqual({ blocking: 0, warnings: 0 });
  });
});

describe('SidePanel (F6)', () => {
  it('aberto mostra título, conteúdo e rodapé; fechar avisa a tela', () => {
    const onClose = vi.fn();
    wrap(
      <SidePanel isOpen onClose={onClose} title="Completar Milho em grão" subtitle="Vale para todas as notas." footer={<button type="button">Salvar</button>}>
        <p>Campos do produto</p>
      </SidePanel>
    );
    expect(screen.getByText('Completar Milho em grão')).toBeTruthy();
    expect(screen.getByText('Campos do produto')).toBeTruthy();
    expect(screen.getByText('Salvar')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Fechar painel'));
    expect(onClose).toHaveBeenCalled();
  });

  it('fechado não mostra nada', () => {
    wrap(
      <SidePanel isOpen={false} onClose={() => {}} title="Completar">
        <p>Campos do produto</p>
      </SidePanel>
    );
    expect(screen.queryByText('Campos do produto')).toBeNull();
  });
});
