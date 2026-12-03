import { describe, expect, it } from 'vitest';

import {
  addDaysYmd,
  canActivateProduction,
  certificateStatus,
  daysBetween,
  firstProductionBlockerMessage,
  firstSeriesMessage,
  type IssuerActivationInput,
  type IssuerActivationTexts,
  productionBlockers,
  seriesOk,
  seriesProblems,
} from './issuerActivation';

const TODAY = '2026-12-03';

const READY: IssuerActivationInput = {
  issues_invoice: true,
  environment: 'homologacao',
  certificate_valid_until: '2027-08-31',
  has_test_invoice: true,
  series: [{ number: 1, last_number: 12, is_default: true, is_active: true }],
};

const TEXTS: IssuerActivationTexts = {
  blockers: {
    not_issuing: 'Este emissor não emite nota.',
    already_production: 'Este emissor já está em produção.',
    certificate_missing: 'Sem certificado digital.',
    certificate_expired: 'O certificado digital venceu.',
    no_default_series: 'Nenhuma série padrão.',
    no_test_invoice: 'Ainda não há nota de teste autorizada em homologação.',
  },
  series: {
    default_count: 'Escolha uma série padrão.',
    number: 'A série vai de 1 a 999.',
    duplicate: 'Esta série já está na lista.',
    last_number: 'Informe o último número emitido.',
    last_number_decreased: 'O último número não pode voltar.',
  },
};

describe('datas', () => {
  it('conta dias corridos e soma dias', () => {
    expect(daysBetween(TODAY, '2026-12-23')).toBe(20);
    expect(daysBetween(TODAY, '2026-12-01')).toBe(-2);
    expect(addDaysYmd(TODAY, 20)).toBe('2026-12-23');
    expect(addDaysYmd('2026-12-31', 1)).toBe('2027-01-01');
  });
});

describe('certificateStatus', () => {
  it('sem certificado, vencido, vencendo e válido', () => {
    expect(certificateStatus(null, TODAY)).toEqual({ status: 'missing', days: null });
    expect(certificateStatus('2026-12-02', TODAY)).toEqual({ status: 'expired', days: -1 });
    expect(certificateStatus('2026-12-03', TODAY)).toEqual({ status: 'expiring', days: 0 });
    expect(certificateStatus('2026-12-23', TODAY)).toEqual({ status: 'expiring', days: 20 });
    expect(certificateStatus('2027-01-02', TODAY)).toEqual({ status: 'expiring', days: 30 });
    expect(certificateStatus('2027-01-03', TODAY)).toEqual({ status: 'valid', days: 31 });
  });
});

describe('productionBlockers', () => {
  it('libera com certificado válido, série padrão e nota de teste', () => {
    expect(productionBlockers(READY, TODAY)).toEqual([]);
    expect(canActivateProduction(READY, TODAY)).toBe(true);
  });

  it('certificado vencendo ainda libera', () => {
    expect(canActivateProduction({ ...READY, certificate_valid_until: '2026-12-23' }, TODAY)).toBe(true);
  });

  it('bloqueia sem nota de teste e sem certificado válido', () => {
    expect(productionBlockers({ ...READY, has_test_invoice: false }, TODAY)).toEqual(['no_test_invoice']);
    expect(productionBlockers({ ...READY, certificate_valid_until: null }, TODAY)).toEqual(['certificate_missing']);
    expect(productionBlockers({ ...READY, certificate_valid_until: '2026-11-30', has_test_invoice: false }, TODAY)).toEqual([
      'certificate_expired',
      'no_test_invoice',
    ]);
  });

  it('bloqueia sem série padrão ativa', () => {
    expect(productionBlockers({ ...READY, series: [{ number: 1, last_number: 0, is_default: true, is_active: false }] }, TODAY)).toEqual([
      'no_default_series',
    ]);
  });

  it('não ativa quem não emite nem quem já está em produção', () => {
    expect(productionBlockers({ ...READY, issues_invoice: false }, TODAY)).toEqual(['not_issuing']);
    expect(productionBlockers({ ...READY, environment: 'producao' }, TODAY)).toEqual(['already_production']);
  });

  it('a frase é a do primeiro bloqueio', () => {
    expect(firstProductionBlockerMessage({ ...READY, has_test_invoice: false }, TEXTS, TODAY)).toBe(TEXTS.blockers.no_test_invoice);
    expect(firstProductionBlockerMessage(READY, TEXTS, TODAY)).toBeNull();
  });
});

describe('seriesProblems', () => {
  it('exige exatamente uma série padrão ativa quando emite nota', () => {
    expect(seriesOk(seriesProblems(READY.series, true))).toBe(true);
    expect(seriesProblems([], true).list).toBe('default_count');
    expect(
      seriesProblems(
        [
          { number: 1, last_number: 0, is_default: true, is_active: true },
          { number: 2, last_number: 0, is_default: true, is_active: true },
        ],
        true
      ).list
    ).toBe('default_count');
  });

  it('série de 1 a 999, sem repetir, e último número que nunca volta', () => {
    const previous = [{ number: 1, last_number: 12, is_default: true, is_active: true }];
    expect(seriesProblems([{ ...previous[0], number: 0 }], true).items).toEqual({ 0: 'number' });
    expect(seriesProblems([previous[0], { ...previous[0], is_default: false }], true).items).toEqual({ 1: 'duplicate' });
    expect(seriesProblems([{ ...previous[0], last_number: 10 }], true, previous).items).toEqual({ 0: 'last_number_decreased' });
    expect(firstSeriesMessage(seriesProblems([{ ...previous[0], last_number: 10 }], true, previous), TEXTS)).toBe(
      TEXTS.series.last_number_decreased
    );
  });
});
