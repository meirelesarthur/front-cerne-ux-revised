# Produto: ficha com cabeçalho fixo e abas — o que mudou (para o time de desenvolvimento)

Data: 07/12/2026 · Branch: `produto-abas` (5 commits sobre a `main`; 40 arquivos, +4.875 / −456) · Status: **protótipo (não portar como está)**

Fontes: briefing de UX v1.10 (T-09, ESP-03, ESP-08, ESP-11, ESP-19; D-50, D-51, D-52) e o doc da funcionalidade
[`docs/ux/funcionalidades/produtos.md`](../funcionalidades/produtos.md), que tem as regras vigentes, as premissas PR-1 a
PR-11 e os passos de validação. Este arquivo é o resumo para quem vai construir.

## 1. Por que mudou

- O cadastro era um **formulário em 3 etapas** (Identificação · Estoque e Financeiro · Fiscal) também na edição, e o
  detalhe era uma **página longa** sem cabeçalho. Editar um campo exigia percorrer etapas.
- O banco (dump de 01/12/2026) mostrou códigos fiscais como texto livre e sujos: CST "07"/"7", CFOP "0", CEST sem
  nenhum código real, "SEM GTIN" escrito em 23.532 produtos; a API aceita texto em quase todos esses campos.
- O ERP de referência guarda no produto o que evita digitação depois: código do produto em cada fornecedor,
  embalagens com fator e peso, controle de lote/validade e dados agronômicos.

## 2. Decisões do dono (07/12/2026)

| Decisão | O que diz |
|---|---|
| **D-50** (fecha a Q-30) | O produto guarda o **código do produto em cada fornecedor**, com unidade e fator. A nota de entrada casa o item primeiro por fornecedor + código do XML (cProd), já convertendo a unidade; só sem vínculo vale a semelhança de descrição ≥ 90% (D-39), e a escolha da pessoa grava o vínculo |
| **D-51** (amplia a D-33) | O Grupo de produto carrega, além do tipo fiscal, um **modelo de tributação padrão**. O produto **herda** e guarda só a exceção ("Do grupo" / "Do produto" / "Usar o do grupo"). NCM, CEST, ANP e GTIN são sempre do produto. Ordem: CFOP da Operação → regra da Operação para a UF → tributação do produto (própria ou herdada do grupo) |
| **D-52** | Cada grupo tem **um único tipo fiscal**. Grupos-padrão: Insumos agrícolas, Insumos pecuários e Insumos de industrialização → insumo; Insumos gerais → uso e consumo (a validar); Máquinas, equipamentos e veículos → imobilizado; Peças e manutenção → uso e consumo; Combustíveis e lubrificantes → uso e consumo; Produção → produção própria; Serviços → serviço. Sem "Revenda" e sem "Exportação" (exportar é dito pela Operação) |

## 3. O que a pessoa vê

**Ficha única** para detalhe, edição, criação e duplicação (`/cadastros-base/produtos/:uuid/detalhe`, `/:uuid`, `/novo`,
`/novo?de=<uuid>`).

- **Cabeçalho fixo:** código, descrição, situação, grupo, tipo fiscal com a origem, unidade de estoque, completude
  fiscal ("Pronto para nota" / "Faltam N" / "Não sai com nota") e última alteração; ações Duplicar, Desativar, Editar
  (Salvar/Cancelar na edição).
- **Abas:** Geral · Unidades e embalagens · Estoque e rastreio · Fornecedores · Fiscal · Agronômico (só para
  defensivo, semente e fertilizante) · Operações · Histórico. Na edição, cada aba mostra quantos erros tem depois da
  primeira tentativa de salvar, e Salvar leva à primeira aba com erro.

| Aba | Conteúdo |
|---|---|
| Geral | Descrição, marca/fabricante, referência; grupo, categoria, classe |
| Unidades e embalagens | Unidade de estoque e tributável; embalagens com tipo de conversão, fator, peso bruto e líquido, GTIN (com dígito verificador) ou "Sem GTIN" escolhido na lista, situação |
| Estoque e rastreio | O que a entrada exige (lote, validade, fabricação; germinação e pureza para semente); **por fazenda:** estoque mínimo, armazém e centro de custo padrão; categoria financeira (da empresa) |
| Fornecedores | Fornecedor, código do produto no fornecedor, embalagem do fornecedor, conversão, fator; exatamente um padrão |
| Fiscal | A etapa fiscal já aprovada: "sai com nota?", completude, seletor de códigos, tributação com origem "Do grupo"/"Do produto", aplicar modelo, copiar, apagar com confirmação, gravação com motivo e vigência |
| Agronômico | Princípios ativos com concentração e unidade, registro MAPA, classe toxicológica, "Exige receituário agronômico"; cultivar para semente |
| Operações | Operações em que o produto pode ser usado (pelo tipo fiscal que vale) |
| Histórico | Histórico das alterações com motivo |

**Grupo de produto:** nova seção "Tributação padrão" (origem, unidade tributável, situações do ICMS, PIS, COFINS e
IPI e alíquota do ICMS). Trocar com produtos que seguem o grupo abre o diálogo de impacto ("N produtos seguem o
grupo"), vigência e motivo, e grava histórico em cada produto.

**Lista:** colunas código, descrição, grupo, tipo, unidade, nota fiscal e situação; filtro "Incompletos para nota".

## 4. Arquivos

| Commit | Conteúdo | Portável? |
|---|---|---|
| `e90ef09` feat(ui) | Kit: `src/components/ui/RecordHeader.tsx` (cabeçalho fixo), `RecordTabList.tsx` (abas com contador de erros) e teste | **Sim** |
| `c1fa8e0` feat(produtos) | Regras puras: `src/utils/productRecordRules.ts` (ficha, embalagens, GTIN, fornecedores, rastreio, por fazenda) e `productFiscalCompleteness.ts` (herança do grupo), com testes | **Sim** (regras) |
| `853bf6f` feat(dev-api) | Simulador: 9 grupos-padrão, tributação no grupo, 38 produtos de fazenda (`productCatalogDemoData.ts`, `productGroupsDemo*.ts`, `productFiscalDemo.ts`, `fiscalCatalogsDemo.ts`) | Não |
| `705f245` feat(grupos) | Ficha do grupo com "Tributação padrão" (`CreateOrUpdateProductGroups.tsx`, tipos e textos) | Tela: referência |
| `76c56c1` feat(produtos) | Ficha: `prototype/ProdutoFicha.tsx`, `ProductRecordSections.tsx`, `productRecordService.ts`; ajustes em `ProductFiscalStep`, `ProductFiscalSummary`, `ProdutosList`; rotas; textos `productRecord` (3 idiomas); docs | Tela: referência |

Tudo da ficha fica atrás da flag `FISCAL_PROTOTYPE`; sem a flag, as telas de produção não mudam.

## 5. O que o backend precisa (não existe hoje)

| Necessidade | Situação atual (API e banco) | Proposta |
|---|---|---|
| Código do produto por fornecedor (D-50) | Não há tabela; a nota casa por descrição | Tabela `product_supplier_codes` (produto, fornecedor, código, embalagem/unidade, tipo de conversão, fator, padrão) com unicidade fornecedor + código; uso no casamento da nota de entrada |
| Tributação padrão no grupo (D-51) | `group_products` só tem descrição; `tax_rules` existe com 0 linhas e nunca é usada | Colunas de tributação no grupo; no produto, campo nulo = herda do grupo; resolver o valor efetivo na emissão e na completude |
| Grupos-padrão (D-52) | 7 grupos reais que misturam tipos | Tipo fiscal obrigatório no grupo; carga dos grupos-padrão; migração dos produtos dos grupos misturados |
| Embalagens completas | `packages` só com descrição, unidade e tamanho; GTIN é texto no produto | Tipo de conversão, fator, peso bruto/líquido, GTIN validado ou "Sem GTIN" por embalagem |
| Rastreio exigido na entrada | Produto só tem `has_lot`; o estoque já guarda lote e validade | Marcações de lote, validade, fabricação (e germinação/pureza) no produto; a entrada pede só o que o produto exige |
| Estoque mínimo, armazém e centro de custo por fazenda | Colunas únicas no produto, que é da empresa, mas o armazém é de uma fazenda; armazém padrão nunca preenchido | Tabela produto × fazenda |
| Dados agronômicos | `active_principle` texto único, 100% vazio; o grupo de receituário da NF-e existe, mas nada no produto o aciona | Tabela de princípios ativos do produto; registro MAPA; classe toxicológica (lista); marca "exige receituário" que abre o grupo da NF-e |
| Códigos fiscais por lista | API aceita texto livre em CST, CFOP, CEST, benefício, reforma; percentuais sem limite | Validação por tabela oficial, sem "0" ou vazio provisório; limpeza dos dados legados |

## 6. Fora desta entrega e pendências

- **Nota de entrada casando por fornecedor + código:** só documentado; o simulador já expõe `demoProductBySupplierCode`.
- `ProdutoFormPrototype.tsx` ficou sem rota (a remover); a ficha não tem teste de tela (coberta por regras e simulador).
- O modal "Criar produto a partir do XML" continua com a aba fiscal de produção.
- **Especialista fiscal:** tributação padrão de cada grupo e NCM dos exemplos são de demonstração (PR-10); Q-34
  (receituário na NF-e) e Q-35 (CST de PIS/COFINS sugerido pelo NCM).
- **Dono:** "Insumos gerais" como uso e consumo; premissas PR-1 a PR-11 em `produtos.md`.

## 7. Como validar

1. `yarn dev` com os mocks (ver `docs/ux/README.md`); login `responsavel.fiscal@cerne-demo.test`, qualquer senha.
2. Estrutura › Produtos: 38 produtos; "Incompletos para nota" deixa 000102, 000202 e 000512.
3. Abrir o herbicida glifosato (000510): todas as abas preenchidas, inclusive Fornecedores e Agronômico.
4. Ureia (000501): exceção de ICMS ao grupo ("Do produto" com "Usar o do grupo").
5. Grupos › Insumos agrícolas › "Tributação padrão": trocar um valor e conferir o diálogo de impacto.

Verificado em 07/12/2026: tipos (`tsc`) limpos; 271 testes do simulador e das regras e 46 do kit e de Produtos
passando; ficha conferida no navegador (cabeçalho, abas Fornecedores e Agronômico) em 1440 px.
