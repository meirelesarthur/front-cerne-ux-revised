import { describe, expect, it } from 'vitest';

import {
  childCode,
  inStage,
  nextChildSeq,
  nextStage,
  PURCHASE_STAGES,
  previousStageEntry,
  splitOrdersBySupplier,
  stagePath,
  stagesOfApiStatus,
} from './purchaseStage';

describe('objeto único de compra — etapas (decisão do dono de 02/12/2026)', () => {
  it('as três etapas, na ordem do processo', () => {
    expect(PURCHASE_STAGES).toEqual(['solicitacao', 'cotacao', 'ordem']);
  });

  it('"Aceitar e cotar" leva a Solicitação para a Cotação; "Finalizar" leva a Cotação para a Ordem', () => {
    expect(nextStage('solicitacao', 'acceptAndQuote')).toBe('cotacao');
    expect(nextStage('cotacao', 'finish')).toBe('ordem');
  });

  it('fora da etapa certa, não anda', () => {
    expect(nextStage('cotacao', 'acceptAndQuote')).toBeNull();
    expect(nextStage('ordem', 'acceptAndQuote')).toBeNull();
    expect(nextStage('solicitacao', 'finish')).toBeNull();
    expect(nextStage('ordem', 'finish')).toBeNull();
  });

  it('cada tela lista só os objetos da sua etapa', () => {
    const rows = [
      { code: '0012', stage: 'ordem' as const },
      { code: '0013', stage: 'cotacao' as const },
      { code: '0015', stage: 'solicitacao' as const },
      { code: '0012-2', stage: 'ordem' as const },
    ];
    expect(inStage(rows, 'solicitacao').map((r) => r.code)).toEqual(['0015']);
    expect(inStage(rows, 'cotacao').map((r) => r.code)).toEqual(['0013']);
    expect(inStage(rows, 'ordem').map((r) => r.code)).toEqual(['0012', '0012-2']);
  });

  it('cada um mostra só o passo anterior', () => {
    const ana = { uuid: 'ana', name: 'Ana' };
    const carlos = { uuid: 'carlos', name: 'Carlos' };
    const history = [
      { stage: 'solicitacao' as const, at: '2026-11-23T10:00:00', user: ana },
      { stage: 'cotacao' as const, at: '2026-11-23T11:00:00', user: carlos },
      { stage: 'ordem' as const, at: '2026-11-25T09:00:00', user: carlos },
    ];
    expect(previousStageEntry(history, 'ordem')?.stage).toBe('cotacao');
    expect(previousStageEntry(history, 'cotacao')?.stage).toBe('solicitacao');
    expect(previousStageEntry(history, 'solicitacao')).toBeNull();
    // Nasceu na Cotação (direta): a Cotação não tem passo anterior.
    expect(previousStageEntry([history[1]], 'cotacao')).toBeNull();
    // Ordem avulsa (nasceu na Ordem).
    expect(previousStageEntry([history[2]], 'ordem')).toBeNull();
  });
});

describe('divisão por fornecedor ao finalizar (premissa de 02/12/2026)', () => {
  it('com um fornecedor, o objeto inteiro vira a Ordem (sem filhos)', () => {
    const { main, children } = splitOrdersBySupplier([{ name: 'AgroNutri', total: 100 }]);
    expect(main?.name).toBe('AgroNutri');
    expect(children).toEqual([]);
  });

  it('o objeto fica com o fornecedor de maior valor; os outros viram filhos do maior para o menor', () => {
    // 0022 no roteiro: Sementes Brasil R$ 39.600, Campo Forte R$ 36.240, AgroNutri R$ 6.430,50.
    const { main, children } = splitOrdersBySupplier([
      { name: 'AgroNutri', total: 6430.5 },
      { name: 'Sementes Brasil', total: 39600 },
      { name: 'Campo Forte', total: 36240 },
    ]);
    expect(main?.name).toBe('Sementes Brasil');
    expect(children.map((c) => [c.order.name, c.seq])).toEqual([
      ['Campo Forte', 2],
      ['AgroNutri', 3],
    ]);
  });

  it('empate no valor: fica a primeira escolhida', () => {
    const { main, children } = splitOrdersBySupplier([
      { name: 'A', total: 50 },
      { name: 'B', total: 50 },
    ]);
    expect(main?.name).toBe('A');
    expect(children[0].order.name).toBe('B');
  });

  it('sem Ordem, nada muda', () => {
    expect(splitOrdersBySupplier([])).toEqual({ main: null, children: [] });
  });

  it('código do filho: o do pai com o número do fornecedor', () => {
    expect(childCode('0022', 2)).toBe('0022-2');
    expect(childCode('0012', 3)).toBe('0012-3');
  });

  it('próximo número de filho: 2 sem filhos; depois o maior + 1 (só os do próprio pai)', () => {
    expect(nextChildSeq('0022', ['0012', '0022'])).toBe(2);
    expect(nextChildSeq('0022', ['0022', '0022-2', '0022-3', '0012-4'])).toBe(4);
    expect(nextChildSeq('0022', ['0022-x', '00220'])).toBe(2);
  });
});

describe('tela da etapa e mapa etapa × situação da API (proposta)', () => {
  it('o mesmo uuid abre a tela da etapa', () => {
    expect(stagePath('solicitacao', 'u1')).toBe('/administrativo/solicitacao/u1/visualizar');
    expect(stagePath('cotacao', 'u1')).toBe('/administrativo/ordens-de-compra/cotacoes/u1');
    expect(stagePath('ordem', 'u1')).toBe('/administrativo/ordens-de-compra/ordens/u1');
  });

  it('situações de uma etapa só', () => {
    expect(stagesOfApiStatus(1)).toEqual(['solicitacao']);
    expect(stagesOfApiStatus(2)).toEqual(['cotacao']);
    expect(stagesOfApiStatus(3)).toEqual(['cotacao']);
    expect(stagesOfApiStatus(11)).toEqual(['cotacao']);
    for (const status of [6, 7, 8]) expect(stagesOfApiStatus(status)).toEqual(['ordem']);
  });

  it('a situação sozinha não decide a etapa: a 4 e as finais (por isso a etapa explícita na API)', () => {
    expect(stagesOfApiStatus(4)).toEqual(['solicitacao', 'cotacao']);
    for (const status of [5, 9, 10]) expect(stagesOfApiStatus(status)).toEqual(['solicitacao', 'cotacao', 'ordem']);
    expect(stagesOfApiStatus(99)).toEqual([]);
  });
});
