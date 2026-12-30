// @vitest-environment jsdom
// Aviso do IBS/CBS do CT-e (29/12/2026, como no front oficial): origem, link conforme a permissão, recusa do servidor
// visível e textos completos em PT, EN e ES.
import type { ComponentProps } from 'react';

import { ChakraProvider } from '@chakra-ui/react';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';

import { system } from '@/theme';

import { languages } from '@/constants/languages';

import type { LanguageDate } from '@/@types/language';

import { CteIbsCbsNotice } from './CteIbsCbsNotice';

const renderNotice = (
  props: Omit<ComponentProps<typeof CteIbsCbsNotice>, 'languageGB'>,
  languageGB: LanguageDate = languages.BR
) =>
  render(
    <ChakraProvider value={system}>
      <MemoryRouter>
        <CteIbsCbsNotice languageGB={languageGB} {...props} />
      </MemoryRouter>
    </ChakraProvider>
  );

const linkOf = (label: string) => screen.getByText(label).closest('a')?.getAttribute('href');

describe('CteIbsCbsNotice', () => {
  afterEach(cleanup);

  const notice = languages.BR.ctes.cte.ibsCbsNotice;

  it('calculado pela empresa ou digitado: só a frase, sem link', () => {
    renderNotice({ origin: 'company', canOpenParameters: true });
    expect(screen.getByText(notice.company)).toBeTruthy();
    expect(screen.queryByText(notice.openParameters)).toBeNull();
    cleanup();
    renderNotice({ origin: 'typed' });
    expect(screen.getByText(notice.typed)).toBeTruthy();
  });

  it('empresa em "Não": link para os parâmetros com permissão; sem ela, a quem pedir', () => {
    renderNotice({ origin: 'company_off', canOpenParameters: true });
    expect(screen.getByText(notice.companyOff)).toBeTruthy();
    expect(linkOf(notice.openParameters)).toBe('/cadastros-base/ibs-cbs-padrao');
    expect(screen.queryByText(notice.noPermission)).toBeNull();
    cleanup();
    renderNotice({ origin: 'company_off' });
    expect(screen.getByText(notice.noPermission)).toBeTruthy();
    expect(screen.queryByText(notice.openParameters)).toBeNull();
  });

  it('CT-e antigo (origem nula): nada; a recusa do servidor aparece mesmo assim', () => {
    renderNotice({ origin: null });
    expect(screen.queryByTestId('cte-ibs-cbs-notice')).toBeNull();
    cleanup();
    renderNotice({ origin: null, serverError: 'O par 410/410031 não é aceito no CT-e.' });
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain(notice.serverErrorTitle);
    expect(alert.textContent).toContain('O par 410/410031 não é aceito no CT-e.');
  });

  it.each([
    ['BR', languages.BR],
    ['US', languages.US],
    ['ES', languages.ES],
  ] as const)('textos completos em %s', (_label, languageGB) => {
    const text = languageGB.ctes.cte.ibsCbsNotice;
    Object.values(text).forEach((value) => expect(value.trim().length).toBeGreaterThan(0));
    renderNotice({ origin: 'company_off', canOpenParameters: true }, languageGB);
    expect(screen.getByText(text.companyOff)).toBeTruthy();
  });
});
