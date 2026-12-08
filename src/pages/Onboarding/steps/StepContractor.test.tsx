// @vitest-environment jsdom
// F5 — passo 4: PF/PJ deduzido do documento (com dígito verificador), celular obrigatório,
// CEP → rua/bairro/cidade IBGE, sem e-mail de contato.
import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { getLanguageRouter } from '@/utils/get-language-route';

import { languageContextTypes } from '@/constants/languages';

const lang = getLanguageRouter(languageContextTypes.BR)!;
vi.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ languageGB: lang }) }));

const searchSignupCities = vi.hoisted(() => vi.fn());
vi.mock('@/services/v2/Signup/signup-public-service', () => ({ searchSignupCities }));

import { StepContractor } from './StepContractor';

import { fieldInput, inputByName } from '../test-helpers';
import { EMPTY_CONTRACTOR, type ContractorData } from '../types';

const t = lang.subscription.onboarding.contractor;
const s = lang.subscription.signup.contractor;

const viacep = {
  cep: '78000-000',
  logradouro: 'Rodovia MT-010',
  complemento: '',
  bairro: 'Centro',
  localidade: 'Cuiabá',
  uf: 'MT',
  ibge: '5103403',
};

function renderStep(
  lookupCep = vi.fn().mockResolvedValue(viacep),
  serverErrors: Record<string, string> = {},
  initial: ContractorData = EMPTY_CONTRACTOR
) {
  const onSubmit = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ChakraProvider value={system}>
        <StepContractor
          initial={initial}
          defaultContactName="Maria Produtora"
          serverErrors={serverErrors}
          submitting={false}
          onSubmit={onSubmit}
          lookupCep={lookupCep}
        />
      </ChakraProvider>
    </QueryClientProvider>
  );
  return { onSubmit, lookupCep };
}

function typeCommon(cellphone = '65999990000') {
  fireEvent.change(inputByName('cpfCnpj'), { target: { value: '11222333000181' } });
  fireEvent.change(fieldInput(/^Razão social/), {
    target: { value: 'Agropecuária Santa Fé Ltda' },
  });
  if (cellphone) fireEvent.change(inputByName('cellphone'), { target: { value: cellphone } });
  fireEvent.change(inputByName('cep'), { target: { value: '78000000' } });
  fireEvent.change(fieldInput(/^Número/), { target: { value: 'S/N' } });
}

// jsdom não tem `scrollTo` (o Select do Chakra/zag chama ao selecionar).
Element.prototype.scrollTo = () => {};

// Nenhuma das duas mensagens de cidade (modo automático ou manual) visível.
function expectNoCityError() {
  expect(screen.queryByText(s.errors.city)).toBeNull();
  expect(screen.queryByText(s.errors.cityManual)).toBeNull();
}

const rioVerde = { ibge: '5218805', name: 'Rio Verde', uf: 'GO' };

afterEach(() => {
  cleanup();
  searchSignupCities.mockReset();
});

// Escolhe UF e cidade no modo manual (K-13).
async function pickManualCity(uf = 'GO', typed = 'rio', cityName = 'Rio Verde') {
  const ufTrigger = document.querySelector('[data-scope="select"][data-part="trigger"]');
  fireEvent.click(ufTrigger as HTMLElement);
  fireEvent.click(await screen.findByRole('option', { name: new RegExp(`^${uf} — `) }));
  const cityInput = await waitFor(() => {
    const el = document.querySelector('input[name="contractorCity"]') as HTMLInputElement | null;
    if (!el || el.disabled) throw new Error('cidade ainda desabilitada');
    return el;
  });
  fireEvent.focus(cityInput);
  fireEvent.click(cityInput);
  fireEvent.change(cityInput, { target: { value: typed } });
  // debounce de 300 ms: a busca `rio` só sai depois da pausa (a da UF vai sem `search`)
  expect(searchSignupCities).not.toHaveBeenCalledWith('GO', 'rio');
  await waitFor(() => expect(searchSignupCities).toHaveBeenCalledWith('GO', 'rio'));
  fireEvent.click(await screen.findByRole('option', { name: cityName }));
  await waitFor(() => expect(cityInput.value).toBe(cityName));
}

describe('StepContractor', () => {
  it('não tem campo de e-mail de contato (D-S6-12)', () => {
    renderStep();
    expect(screen.queryByLabelText(/E-mail do responsável/i)).toBeNull();
  });

  it('CNPJ vira PJ (mostra Nome fantasia); CPF fica PF (sem Nome fantasia)', () => {
    renderStep();
    expect(screen.queryByLabelText(/^Nome fantasia/)).toBeNull();
    fireEvent.change(inputByName('cpfCnpj'), { target: { value: '11222333000181' } });
    expect(fieldInput(/^Nome fantasia/)).toBeTruthy();
    fireEvent.change(inputByName('cpfCnpj'), { target: { value: '52998224725' } });
    expect(screen.queryByLabelText(/^Nome fantasia/)).toBeNull();
  });

  it('CEP completo busca o endereço e preenche rua, bairro e cidade (IBGE)', async () => {
    const { lookupCep } = renderStep();
    typeCommon();
    fireEvent.blur(inputByName('cep'));

    await waitFor(() =>
      expect((fieldInput(/^Endereço/) as HTMLInputElement).value).toBe('Rodovia MT-010')
    );
    expect(lookupCep).toHaveBeenCalledWith('78000000');
    expect((fieldInput(new RegExp(`^${s.district}`)) as HTMLInputElement).value).toBe('Centro');
    expect((fieldInput(/^Cidade/) as HTMLInputElement).value).toBe('Cuiabá — MT');
  });

  it('envia com cityIbge preenchido pelo CEP', async () => {
    const { onSubmit } = renderStep();
    typeCommon();
    fireEvent.blur(inputByName('cep'));
    await waitFor(() => expect((fieldInput(/^Endereço/) as HTMLInputElement).value).not.toBe(''));

    fireEvent.click(screen.getByText(s.submit));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      cityIbge: '5103403',
      number: 'S/N',
      legalName: 'Agropecuária Santa Fé Ltda',
      contactName: 'Maria Produtora',
    });
  });

  it('celular obrigatório: sem celular não envia', async () => {
    const { onSubmit } = renderStep();
    typeCommon('');
    fireEvent.blur(inputByName('cep'));
    await waitFor(() => expect((fieldInput(/^Endereço/) as HTMLInputElement).value).not.toBe(''));
    fireEvent.click(screen.getByText(s.submit));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getAllByText(t.errors.required).length).toBeGreaterThan(0);
  });

  it('CEP não encontrado: avisa e não deixa enviar sem cidade', async () => {
    const { onSubmit } = renderStep(vi.fn().mockResolvedValue(null));
    typeCommon();
    fireEvent.blur(inputByName('cep'));
    await screen.findByText(s.cepManual);
    fireEvent.change(fieldInput(/^Endereço/), { target: { value: 'Rua X' } });
    fireEvent.click(screen.getByText(s.submit));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  describe('K-13 — cidade manual quando o CEP não é encontrado', () => {
    it('CEP não encontrado mostra UF e cidade; a escolha libera o envio com cityIbge', async () => {
      searchSignupCities.mockResolvedValue({ success: true, message: null, data: [rioVerde] });
      const { onSubmit } = renderStep(vi.fn().mockResolvedValue(null));
      typeCommon();
      fireEvent.change(inputByName('cep'), { target: { value: '75901000' } });
      fireEvent.blur(inputByName('cep'));
      await screen.findByText(s.cepManual);
      fireEvent.change(fieldInput(/^Endereço/), { target: { value: 'Rua 1' } });

      await pickManualCity();

      fireEvent.click(screen.getByText(s.submit));
      await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
      expect(onSubmit.mock.calls[0][0]).toMatchObject({
        cityIbge: '5218805',
        cityLabel: 'Rio Verde — GO',
      });
    });

    it('sem escolher a cidade não envia e mostra o erro de cidade', async () => {
      searchSignupCities.mockResolvedValue({ success: true, message: null, data: [rioVerde] });
      const { onSubmit } = renderStep(vi.fn().mockResolvedValue(null));
      typeCommon();
      fireEvent.blur(inputByName('cep'));
      await screen.findByText(s.cepManual);
      fireEvent.change(fieldInput(/^Endereço/), { target: { value: 'Rua 1' } });
      fireEvent.click(screen.getByText(s.submit));
      expect(onSubmit).not.toHaveBeenCalled();
      expect(await screen.findByText(s.errors.cityManual)).toBeTruthy();
      expect(screen.queryByText(s.errors.city)).toBeNull();
    });

    it('TASK-111-FE-09: modo manual sem cidade foca o campo Cidade e não manda conferir o CEP', async () => {
      searchSignupCities.mockResolvedValue({ success: true, message: null, data: [rioVerde] });
      renderStep(vi.fn().mockResolvedValue(null));
      typeCommon();
      fireEvent.blur(inputByName('cep'));
      await screen.findByText(s.cepManual);
      fireEvent.change(fieldInput(/^Endereço/), { target: { value: 'Rua 1' } });
      fireEvent.click(screen.getByText(s.submit));
      await screen.findByText(s.errors.cityManual);
      // Sem estado escolhido a cidade está desabilitada: o foco vai ao seletor de Estado.
      await waitFor(() =>
        expect(document.activeElement).toBe(
          document.querySelector('[data-scope="select"][data-part="trigger"]')
        )
      );
    });

    it('falha de rede do ViaCEP também libera a escolha manual', async () => {
      renderStep(vi.fn().mockRejectedValue(new Error('offline')));
      typeCommon();
      fireEvent.blur(inputByName('cep'));
      expect(await screen.findByText(s.cepManual)).toBeTruthy();
    });

    it('erro na busca de cidades mostra mensagem e nova tentativa', async () => {
      searchSignupCities.mockRejectedValueOnce(new Error('boom'));
      searchSignupCities.mockResolvedValue({ success: true, message: null, data: [rioVerde] });
      renderStep(vi.fn().mockResolvedValue(null));
      typeCommon();
      fireEvent.blur(inputByName('cep'));
      await screen.findByText(s.cepManual);
      fireEvent.click(document.querySelector('[data-scope="select"][data-part="trigger"]')!);
      fireEvent.click(await screen.findByRole('option', { name: 'GO — Goiás' }));
      expect(await screen.findByText(s.cityLoadError)).toBeTruthy();
      fireEvent.click(screen.getByText(s.cityRetry));
      await waitFor(() => expect(searchSignupCities).toHaveBeenCalledTimes(2));
      await waitFor(() => expect(screen.queryByText(s.cityLoadError)).toBeNull());
    });

    it('CEP válido depois volta ao modo automático', async () => {
      const lookupCep = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(viacep);
      renderStep(lookupCep);
      typeCommon();
      fireEvent.blur(inputByName('cep'));
      await screen.findByText(s.cepManual);

      fireEvent.change(inputByName('cep'), { target: { value: '78000000' } });
      fireEvent.blur(inputByName('cep'));
      await waitFor(() => expect(screen.queryByText(s.cepManual)).toBeNull());
      expect((fieldInput(/^Cidade/) as HTMLInputElement).value).toBe('Cuiabá — MT');
      expect(document.querySelector('input[name="contractorCity"]')).toBeNull();
    });
  });

  describe('K-14 — limpa o endereço do CEP anterior', () => {
    it('CEP inexistente depois de um CEP válido deixa rua e bairro vazios', async () => {
      const lookupCep = vi.fn().mockResolvedValueOnce(viacep).mockResolvedValueOnce(null);
      renderStep(lookupCep);
      typeCommon();
      fireEvent.blur(inputByName('cep'));
      await waitFor(() =>
        expect((fieldInput(/^Endereço/) as HTMLInputElement).value).toBe('Rodovia MT-010')
      );

      fireEvent.change(inputByName('cep'), { target: { value: '99999999' } });
      fireEvent.blur(inputByName('cep'));
      await screen.findByText(s.cepManual);
      expect((fieldInput(/^Endereço/) as HTMLInputElement).value).toBe('');
      expect((fieldInput(new RegExp(`^${s.district}`)) as HTMLInputElement).value).toBe('');
    });

    it('rua digitada à mão antes do CEP fica', async () => {
      renderStep(vi.fn().mockResolvedValue(null));
      typeCommon();
      fireEvent.change(fieldInput(/^Endereço/), { target: { value: 'Rua Digitada' } });
      fireEvent.change(fieldInput(new RegExp(`^${s.district}`)), {
        target: { value: 'Bairro Digitado' },
      });
      fireEvent.blur(inputByName('cep'));
      await screen.findByText(s.cepManual);
      expect((fieldInput(/^Endereço/) as HTMLInputElement).value).toBe('Rua Digitada');
      expect((fieldInput(new RegExp(`^${s.district}`)) as HTMLInputElement).value).toBe(
        'Bairro Digitado'
      );
    });

    it('rua do ViaCEP editada pelo usuário também fica', async () => {
      const lookupCep = vi.fn().mockResolvedValueOnce(viacep).mockResolvedValueOnce(null);
      renderStep(lookupCep);
      typeCommon();
      fireEvent.blur(inputByName('cep'));
      await waitFor(() =>
        expect((fieldInput(/^Endereço/) as HTMLInputElement).value).toBe('Rodovia MT-010')
      );
      fireEvent.change(fieldInput(/^Endereço/), { target: { value: 'Rodovia MT-010, km 5' } });
      fireEvent.change(inputByName('cep'), { target: { value: '99999999' } });
      fireEvent.blur(inputByName('cep'));
      await screen.findByText(s.cepManual);
      expect((fieldInput(/^Endereço/) as HTMLInputElement).value).toBe('Rodovia MT-010, km 5');
    });
  });

  describe('K-15 — Enter durante a busca do CEP', () => {
    function delayed(value: unknown, ms = 150) {
      return vi.fn(() => new Promise((resolve) => setTimeout(() => resolve(value), ms)));
    }

    it('CEP + Enter sem blur: a mensagem de cidade nunca aparece e envia com cityIbge', async () => {
      const lookupCep = delayed(viacep);
      const { onSubmit } = renderStep(lookupCep as never);
      typeCommon();
      fireEvent.change(fieldInput(/^Endereço/), { target: { value: 'Rua X' } });

      fireEvent.submit(document.querySelector('form')!);
      expectNoCityError();
      expect(onSubmit).not.toHaveBeenCalled();
      expect(screen.getByText(s.submitting)).toBeTruthy();

      await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
      expectNoCityError();
      expect(onSubmit.mock.calls[0][0]).toMatchObject({ cityIbge: '5103403' });
      expect(lookupCep).toHaveBeenCalledTimes(1);
    });

    it('blur seguido de Enter aproveita a busca em curso (uma só chamada)', async () => {
      const lookupCep = delayed(viacep);
      const { onSubmit } = renderStep(lookupCep as never);
      typeCommon();
      fireEvent.change(fieldInput(/^Endereço/), { target: { value: 'Rua X' } });
      fireEvent.blur(inputByName('cep'));
      fireEvent.submit(document.querySelector('form')!);

      expectNoCityError();
      await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
      expect(lookupCep).toHaveBeenCalledTimes(1);
      expect(onSubmit.mock.calls[0][0]).toMatchObject({ cityIbge: '5103403' });
    });

    it('Enter com CEP não encontrado não envia e mostra a escolha manual', async () => {
      const { onSubmit } = renderStep(delayed(null) as never);
      typeCommon();
      fireEvent.submit(document.querySelector('form')!);
      expect(await screen.findByText(s.cepManual)).toBeTruthy();
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });

  describe('TASK-111-FE-08 — voltar à etapa, nome acessível e erro de cidade', () => {
    const sorriso: ContractorData = {
      ...EMPTY_CONTRACTOR,
      document: '11222333000181',
      legalName: 'Agropecuária Santa Fé Ltda',
      cellphone: '65999990000',
      zip: '78890-000',
      street: 'Rua das Flores',
      number: '10',
      cityIbge: '5107925',
      cityLabel: 'Sorriso — MT',
      manual: { uf: 'MT', city: 'Sorriso' },
      autoFilled: { street: null, district: null },
    };

    it('A3-02/B3-01: ao remontar, UF e cidade manuais voltam e o envio não refaz a busca do CEP', async () => {
      const lookupCep = vi.fn().mockResolvedValue(null);
      const { onSubmit } = renderStep(lookupCep, {}, sorriso);

      expect(screen.getByText(s.cepManual)).toBeTruthy();
      expect(screen.getByRole('combobox', { name: s.state }).textContent).toContain(
        'MT — Mato Grosso'
      );
      expect(
        (document.querySelector('input[name="contractorCity"]') as HTMLInputElement).value
      ).toBe('Sorriso');

      fireEvent.click(screen.getByText(s.submit));
      await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
      expect(lookupCep).not.toHaveBeenCalled();
      expectNoCityError();
      expect(onSubmit.mock.calls[0][0]).toMatchObject({
        cityIbge: '5107925',
        cityLabel: 'Sorriso — MT',
        manual: { uf: 'MT', city: 'Sorriso' },
      });
    });

    it('A3-02: sair do campo do CEP sem mudá-lo não refaz a busca nem apaga a cidade', async () => {
      const lookupCep = vi.fn().mockResolvedValue(null);
      renderStep(lookupCep, {}, sorriso);
      fireEvent.blur(inputByName('cep'));
      expect(lookupCep).not.toHaveBeenCalled();
      expect(
        (document.querySelector('input[name="contractorCity"]') as HTMLInputElement).value
      ).toBe('Sorriso');
    });

    it('a escolha manual feita agora sai no envio (`manual` com UF e cidade)', async () => {
      searchSignupCities.mockResolvedValue({ success: true, message: null, data: [rioVerde] });
      const { onSubmit } = renderStep(vi.fn().mockResolvedValue(null));
      typeCommon();
      fireEvent.change(inputByName('cep'), { target: { value: '75901000' } });
      fireEvent.blur(inputByName('cep'));
      await screen.findByText(s.cepManual);
      fireEvent.change(fieldInput(/^Endereço/), { target: { value: 'Rua 1' } });
      await pickManualCity();
      fireEvent.click(screen.getByText(s.submit));
      await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
      expect(onSubmit.mock.calls[0][0]).toMatchObject({ manual: { uf: 'GO', city: 'Rio Verde' } });
    });

    it('B3-04: depois de remontar, CEP não encontrado limpa rua e bairro que vieram do ViaCEP', async () => {
      const fromViaCep: ContractorData = {
        ...sorriso,
        street: 'Rua Paulista',
        district: 'Bela Vista',
        cityIbge: '3550308',
        cityLabel: 'São Paulo — SP',
        manual: null,
        autoFilled: { street: 'Rua Paulista', district: 'Bela Vista' },
      };
      renderStep(vi.fn().mockResolvedValue(null), {}, fromViaCep);
      fireEvent.change(inputByName('cep'), { target: { value: '75901000' } });
      fireEvent.blur(inputByName('cep'));
      await screen.findByText(s.cepManual);
      expect((fieldInput(/^Endereço/) as HTMLInputElement).value).toBe('');
      expect((fieldInput(new RegExp(`^${s.district}`)) as HTMLInputElement).value).toBe('');
    });

    it('B3-06: Estado e Cidade têm nome acessível e as opções mostram sigla e nome', async () => {
      searchSignupCities.mockResolvedValue({ success: true, message: null, data: [rioVerde] });
      renderStep(vi.fn().mockResolvedValue(null));
      typeCommon();
      fireEvent.blur(inputByName('cep'));
      await screen.findByText(s.cepManual);
      expect(screen.getByRole('combobox', { name: s.state })).toBeTruthy();
      expect(screen.getByRole('combobox', { name: t.fields.city })).toBeTruthy();
      fireEvent.click(document.querySelector('[data-scope="select"][data-part="trigger"]')!);
      expect(await screen.findByRole('option', { name: 'GO — Goiás' })).toBeTruthy();
      expect(screen.getByRole('option', { name: 'MT — Mato Grosso' })).toBeTruthy();
    });

    it('K-15: com erro de cidade já visível, o Enter durante a busca não o mostra; CEP desconhecido também não acusa na hora', async () => {
      const lookupCep = vi.fn(() => new Promise((resolve) => setTimeout(() => resolve(null), 120)));
      const { onSubmit } = renderStep(lookupCep as never);
      typeCommon();
      // 1º envio sem buscar antes: blur manual do CEP não ocorreu, a busca roda no envio e abre o manual.
      fireEvent.submit(document.querySelector('form')!);
      expectNoCityError();
      await screen.findByText(s.cepManual);
      expectNoCityError();
      expect(onSubmit).not.toHaveBeenCalled();
      // Já escolhendo nada, o envio seguinte (sem nova busca) acusa a cidade.
      fireEvent.click(screen.getByText(s.submit));
      expect(await screen.findByText(s.errors.cityManual)).toBeTruthy();
      // CEP novo + Enter: durante a busca o erro some.
      fireEvent.change(inputByName('cep'), { target: { value: '75901000' } });
      fireEvent.submit(document.querySelector('form')!);
      expectNoCityError();
      await waitFor(() => expect(screen.getByText(s.cepManual)).toBeTruthy());
    });
  });

  describe('TASK-111-FE-09 — foco no primeiro campo com erro', () => {
    it('tudo vazio: foco no CPF/CNPJ', async () => {
      renderStep();
      fireEvent.click(screen.getByText(s.submit));
      await waitFor(() => expect(document.activeElement).toBe(inputByName('cpfCnpj')));
    });

    it('só o número faltando: foco no Número, na ordem visual', async () => {
      renderStep();
      typeCommon();
      fireEvent.blur(inputByName('cep'));
      await waitFor(() => expect((fieldInput(/^Endereço/) as HTMLInputElement).value).not.toBe(''));
      fireEvent.change(fieldInput(/^Número/), { target: { value: '' } });
      fireEvent.click(screen.getByText(s.submit));
      await waitFor(() => expect(document.activeElement).toBe(fieldInput(/^Número/)));
    });

    it('CEP válido (cidade pelo CEP) com celular vazio: foco no celular', async () => {
      renderStep();
      typeCommon('');
      fireEvent.blur(inputByName('cep'));
      await waitFor(() => expect((fieldInput(/^Endereço/) as HTMLInputElement).value).not.toBe(''));
      fireEvent.click(screen.getByText(s.submit));
      await waitFor(() => expect(document.activeElement).toBe(inputByName('cellphone')));
    });
  });

  it('CEP incompleto sem cidade (modo automático) segue mandando conferir o CEP', async () => {
    renderStep();
    fireEvent.click(screen.getByText(s.submit));
    expect(await screen.findByText(s.errors.city)).toBeTruthy();
  });

  it('documento com dígito verificador inválido bloqueia', () => {
    const { onSubmit } = renderStep();
    fireEvent.change(inputByName('cpfCnpj'), { target: { value: '11222333000182' } });
    fireEvent.click(screen.getByText(s.submit));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(t.errors.document)).toBeTruthy();
  });

  it('422 do servidor por campo aparece no campo', () => {
    renderStep(undefined, { 'contractor.document': 'Documento já cadastrado' });
    expect(screen.getByText('Documento já cadastrado')).toBeTruthy();
  });
});

describe('StepContractor — menos digitação (08/12/2026)', () => {
  it('pessoa física já vem com o nome da conta; CNPJ tira o nome não mexido e o CPF devolve', () => {
    renderStep();
    expect((fieldInput(/^Nome completo/) as HTMLInputElement).value).toBe('Maria Produtora');
    fireEvent.change(inputByName('cpfCnpj'), { target: { value: '11222333000181' } });
    expect((fieldInput(/^Razão social/) as HTMLInputElement).value).toBe('');
    fireEvent.change(inputByName('cpfCnpj'), { target: { value: '52998224725' } });
    expect((fieldInput(/^Nome completo/) as HTMLInputElement).value).toBe('Maria Produtora');
  });

  it('nome digitado não some ao trocar para CNPJ', () => {
    renderStep();
    fireEvent.change(fieldInput(/^Nome completo/), { target: { value: 'Fazenda Boa Vista' } });
    fireEvent.change(inputByName('cpfCnpj'), { target: { value: '11222333000181' } });
    expect((fieldInput(/^Razão social/) as HTMLInputElement).value).toBe('Fazenda Boa Vista');
  });

  it('responsável em uma linha; vira campo quando outra pessoa responde pela conta', () => {
    renderStep();
    const line = screen.getByTestId('contractor-contact-line');
    expect(line.textContent).toContain('Responsável pela conta: Maria Produtora');
    expect(screen.queryByLabelText(t.fields.contactName)).toBeNull();
    fireEvent.click(screen.getByText(s.contactChange));
    expect((fieldInput(t.fields.contactName) as HTMLInputElement).value).toBe('Maria Produtora');
  });

  it('opcionais dizem "(opcional)" no rótulo', () => {
    renderStep();
    expect(fieldInput(`${t.fields.phone} (${s.optional})`)).toBeTruthy();
    expect(fieldInput(`${t.fields.complement} (${s.optional})`)).toBeTruthy();
    expect(fieldInput(`${s.district} (${s.optional})`)).toBeTruthy();
  });
});
