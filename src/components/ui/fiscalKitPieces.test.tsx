// @vitest-environment jsdom
// Estados das peças fiscais do kit (ESP-01; onda F1 da fila fiscal, 02/12/2026): sem galeria na tela, os
// estados de cada peça ficam provados aqui.
import { ChakraProvider } from '@chakra-ui/react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';

import { system } from '@/theme';

import { AdvancedSection } from './AdvancedSection';
import { BlockNotice } from './BlockNotice';
import { ChangeHistory } from './ChangeHistory';
import { CompletenessIndicator } from './CompletenessIndicator';
import { EffectiveDateField } from './EffectiveDateField';
import { ImpactPanel } from './ImpactPanel';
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
});

describe('C-01 ValueOrigin', () => {
  it('usa a etiqueta da especificação e diz a UF da regra', () => {
    wrap(<ValueOrigin origin="operation" uf="TO" />);
    expect(screen.getByText('Da Operação · TO')).toBeTruthy();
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
