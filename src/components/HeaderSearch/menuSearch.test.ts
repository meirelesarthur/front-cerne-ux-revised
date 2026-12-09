// Busca global: consultas de aceite sobre o menu real em português.
import { describe, expect, it } from 'vitest';

import { menuModules } from '@/config/v2/navigationTree';
import { languageSidebar } from '@/constants/languages/languagePtBr/languageSidebar';

import {
  buildMenuSearchIndex,
  matchesSearchQuery,
  normalizeSearchText,
  rankMenuSearch,
  stemSearchWord,
} from './menuSearch';

const index = buildMenuSearchIndex(menuModules, languageSidebar.navigation, languageSidebar.aliases);
const first = (query: string) => rankMenuSearch(index, query)[0]?.id;
// Telas que só existem com o protótipo da ordem de compra ligado.
const has = (id: string) => index.some((item) => item.id === id);

describe('busca global do menu', () => {
  it('normaliza acento, caixa, hífen e pontuação', () => {
    expect(normalizeSearchText('Solicitações')).toBe('solicitacoes');
    expect(normalizeSearchText('NF-e')).toBe('nfe');
    expect(normalizeSearchText('Lote / Área')).toBe('lote area');
  });

  it('singular e plural têm o mesmo radical', () => {
    expect(stemSearchWord('solicitacoes')).toBe(stemSearchWord('solicitacao'));
    expect(stemSearchWord('ordens')).toBe(stemSearchWord('ordem'));
    expect(stemSearchWord('armazens')).toBe(stemSearchWord('armazem'));
    expect(stemSearchWord('animais')).toBe(stemSearchWord('animal'));
    expect(stemSearchWord('fornecedores')).toBe(stemSearchWord('fornecedor'));
  });

  it.each([
    ['solicitacao', 'adm-sup-sol'],
    ['SOLICITAÇÕES', 'adm-sup-sol'],
    ['baixa de estoque', 'adm-est-bai'],
    ['transferencia entre armazens', 'adm-est-trm'],
    ['funcionario', 'cad-pes-fun'],
    ['FAZENDA', 'cad-est-faz'],
    ['nota fiscal', 'fis-nfe-emi'],
    ['NF-E', 'fis-nfe-emi'],
    ['boleto', 'fin-pag'],
    ['pagar contas', 'fin-pag'],
    ['gado', 'ope-pec-ges'],
    ['chuva', 'ope-plu'],
    ['almoxarifado', 'cad-est-arm'],
    ['combustivel', 'fro-aba'],
    ['trator', 'fro-man'],
    ['ordem de servico', 'ope-agr-apo'],
    ['centro custo', 'cad-est-cc'],
    ['usuarios', 'cad-pes-usr'],
    ['estoque', 'adm-estoque'],
  ])('"%s" traz primeiro %s', (query, id) => {
    expect(first(query)).toBe(id);
  });

  it.runIf(has('adm-sup-oc'))('"ordem de compra" e "ordens de compra" trazem primeiro a Ordem de compra', () => {
    expect(first('ordem de compra')).toBe('adm-sup-oc');
    expect(first('ordens de compra')).toBe('adm-sup-oc');
  });

  it('quem procura pelo nome antigo de uma tela renomeada continua achando', () => {
    expect(first('Emissores NFe')).toBe('cad-fis-emi');
    expect(first('perfil de usuario')).toBe('cad-pes-per');
  });

  it('telas do menu vêm antes de dashboards e relatórios', () => {
    const results = rankMenuSearch(index, 'financeiro');
    const firstSecondary = results.findIndex((item) => item.secondary);
    const lastPrimary = results.map((item) => !item.secondary).lastIndexOf(true);
    expect(results.length).toBeGreaterThan(0);
    expect(firstSecondary === -1 || firstSecondary > lastPrimary).toBe(true);
  });

  it('não repete endereço e não devolve nada para consulta vazia ou sem sentido', () => {
    const paths = rankMenuSearch(index, 'documentos').map((item) => item.path);
    expect(paths.filter((path, i) => paths.indexOf(path) !== i)).toEqual([]);
    expect(rankMenuSearch(index, '   ')).toEqual([]);
    expect(rankMenuSearch(index, 'xyzabc123')).toEqual([]);
  });

  it('realça a palavra do nome que casa com a consulta', () => {
    expect(matchesSearchQuery('Solicitações', 'solicitacao')).toBe(true);
    expect(matchesSearchQuery('NF-e', 'nfe')).toBe(true);
    expect(matchesSearchQuery('Compra', 'solicitacao')).toBe(false);
  });
});
