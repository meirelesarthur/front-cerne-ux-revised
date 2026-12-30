// @vitest-environment jsdom
// T-776-FE-02 — CT-e: IBS/CBS (editáveis). Desde os ajustes fiscais de 18–21/12/2026 (como no oficial), o campo
// "Operação" lista só Operações de frete e trocar a Operação NÃO preenche os campos; a hidratação traz os 11 campos e
// a unidade de medida pelo rótulo (T-776-API-04c).
import { ReactNode, useState } from 'react';

import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { languages } from '@/constants/languages';

import CreateOrUpdateCte, { CTE_OPERATION_FILTER, mapCteOperationOption } from './CreateOrUpdateCte';

const getCteMock = vi.fn();
const { listOperationOptionsPaginatedMock, selectPropsByName } = vi.hoisted(() => ({
  listOperationOptionsPaginatedMock: vi.fn(),
  selectPropsByName: {} as Record<string, any>,
}));

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ languageGB: languages.BR, languageInUse: 'BR' }),
}));
vi.mock('@/hooks/usePermissions', () => ({ usePermissions: () => ({ can: () => true }) }));

// Ajustes fiscais de 18–21/12/2026: o seletor de Operação do CT-e usa o lookup de Operações com `document=cte`.
vi.mock('@/services/v2/Operations/operation-options-service', () => ({
  listOperationOptionsPaginated: listOperationOptionsPaginatedMock,
}));
vi.mock('@/services/v2/Fiscal/cte-service', () => ({
  createCte: vi.fn(),
  updateCte: vi.fn(),
  getCte: (...args: unknown[]) => getCteMock(...args),
  getCitiesOptions: vi.fn(),
  getClientAddressForCte: vi.fn(),
  getClientsOptions: vi.fn().mockResolvedValue([]),
  getEquipmentsOptions: vi.fn(),
}));

// react-select assíncrono não é o alvo deste teste: o mock expõe a troca de natureza.
vi.mock('@/components/Form/SelectAsyncPaginate', () => ({
  SelectAsyncPaginate: (props: { name: string; onChange: (o: unknown) => void }) => {
    selectPropsByName[props.name] = props;
    const { name, onChange } = props;
    return (
      <div>
        <button
          type="button"
          data-testid={`pick-${name}-a`}
          onClick={() => onChange({ value: 'nat-a', label: 'Natureza A' })}
        />
      </div>
    );
  },
}));

const natureA = {
  c_class_trib: '000001',
  cst_ibs_cbs: '000',
  perc_ibs_uf: 0.1,
  perc_ibs_mun: 0.2,
  perc_cbs: 0.9,
  perc_reducao_aliq_ibs_uf: 10,
  perc_reducao_aliq_ibs_mun: 20,
  perc_reducao_aliq_cbs: 30,
  perc_dif_ibs_uf: 1,
  perc_dif_ibs_mun: 2,
  perc_dif_cbs: 3,
};

function Wrapper({ children, path }: { children: ReactNode; path: string }) {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } })
  );
  return (
    <QueryClientProvider client={client}>
      <ChakraProvider value={system}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/fiscal/ctes/create" element={children} />
            <Route path="/fiscal/ctes/:id" element={children} />
          </Routes>
        </MemoryRouter>
      </ChakraProvider>
    </QueryClientProvider>
  );
}

function input(container: HTMLElement, name: string): HTMLInputElement {
  return container.querySelector(`input[name="${name}"]`) as HTMLInputElement;
}

describe('CreateOrUpdateCte — Operação de frete e IBS/CBS', () => {
  beforeEach(() => {
    getCteMock.mockReset();
  });
  afterEach(cleanup);

  // Ajustes fiscais de 18–21/12/2026 (como no oficial): o campo "Operação" lista só Operações de frete e a escolha
  // não consulta a Operação nem preenche os campos IBS/CBS.
  it('seletor de Operação: lookup de frete ativas, rótulo "Operação" e "{código} - {nome}"', () => {
    render(
      <Wrapper path="/fiscal/ctes/create">
        <CreateOrUpdateCte />
      </Wrapper>
    );
    const props = selectPropsByName.natureza;
    expect(props.service).toBe(listOperationOptionsPaginatedMock);
    expect(props.label).toBe('Operação');
    expect(props.findParams('frete')).toEqual({ document: 'cte', is_active: true, search: 'frete' });
    expect(props.mapOptions({ uuid: 'op-8', code: 8, name: 'Frete de insumos' })).toEqual({
      value: 'op-8',
      label: '8 - Frete de insumos',
    });
    expect(CTE_OPERATION_FILTER).toEqual({ document: 'cte', is_active: true });
    expect(mapCteOperationOption({ uuid: 'x', code: null, name: 'Sem número' } as never).label).toBe('Sem número');
  });

  it('trocar a Operação NÃO preenche os campos IBS/CBS', async () => {
    const { container } = render(
      <Wrapper path="/fiscal/ctes/create">
        <CreateOrUpdateCte />
      </Wrapper>
    );

    fireEvent.click(screen.getByTestId('pick-natureza-a'));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(input(container, 'cClassTrib').value).toBe('');
  });

  it('hidratação: traz os campos IBS/CBS gravados e a unidade pelo rótulo (01 -> KG)', async () => {
    getCteMock.mockResolvedValue({
      data: {
        uuid: '019f62a6-1111-7023-8abc-0123456789ab',
        natureza: { uuid: 'nat-a', descricao: 'Natureza A' },
        globalizado: 0,
        cst: '00',
        perc_icms: 12,
        ...natureA,
        v_ibs: 1,
        v_cbs: 2,
        ibs_cbs_origin: 'company_off',
        remetente: { uuid: 'r', nome: 'Rem' },
        destinatario: { uuid: 'd', nome: 'Dest' },
        chaves_nfe: [],
        tpDoc: '00',
        descOutros: null,
        nDoc: null,
        vDocFisc: 0,
        equipment: { uuid: 'e', description: 'Caminhão' },
        produto_predominante: 'Soja',
        tomador: 0,
        valor_carga: 100,
        valor_transporte: 10,
        valor_receber: 10,
        modal: '01',
        medidas: [
          { uuid: 'm1', cod_unidade: '01', tipo_medida: 'PESO BRUTO', quantidade_carga: 5 },
        ],
        componentes: [{ uuid: 'c1', nome: 'Frete', valor: 10 }],
        rua_tomador: 'Rua',
        numero_tomador: '1',
        bairro_tomador: 'B',
        cep_tomador: '1',
        cidade_tomador: { uuid: 'ci', name: 'Cidade' },
        data_prevista_entrega: '2026-10-20',
        municipio_envio: { uuid: 'ci', name: 'Cidade' },
        municipio_inicio: { uuid: 'ci', name: 'Cidade' },
        municipio_fim: { uuid: 'ci', name: 'Cidade' },
        retira: false,
        detalhes_retira: null,
        observacao: null,
      },
    });
    const { container } = render(
      <Wrapper path="/fiscal/ctes/019f62a6-1111-7023-8abc-0123456789ab">
        <CreateOrUpdateCte />
      </Wrapper>
    );

    await waitFor(() => expect(input(container, 'cClassTrib').value).toBe('000001'));
    // rótulo (KG), nunca o código cru (01), na unidade de medida hidratada
    expect(screen.getAllByText('KG').length).toBeGreaterThan(0);
    expect(screen.queryAllByText('01')).toHaveLength(0);
    expect(screen.getAllByText('000 - Tributação integral').length).toBeGreaterThan(0);
    expect(input(container, 'percReducaoAliqCbs').value).toMatch(/30/);
    // 29/12/2026: aviso da origem, com o link para os parâmetros da empresa.
    const notice = languages.BR.ctes.cte.ibsCbsNotice;
    expect(screen.getByText(notice.companyOff)).toBeTruthy();
    expect(screen.getByText(notice.openParameters).closest('a')?.getAttribute('href')).toBe('/cadastros-base/ibs-cbs-padrao');
  });

  it('CT-e novo: sem aviso de origem e com uma linha de medida e uma de componente', () => {
    render(
      <Wrapper path="/fiscal/ctes/create">
        <CreateOrUpdateCte />
      </Wrapper>
    );
    const form = languages.BR.ctes.cte.form;
    expect(screen.queryByTestId('cte-ibs-cbs-notice')).toBeNull();
    expect(screen.queryByText(form.medidas.emptyText)).toBeNull();
    expect(screen.queryByText(form.componentes.emptyText)).toBeNull();
  });
});
