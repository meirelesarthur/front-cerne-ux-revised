# Operações e Tipos de operação (cadastros fiscais)

Atualizado em 01/12/2026 · Status: protótipo (não portar)

Relacionados: [suprimentos-ondas-reuniao-01-12.md](suprimentos-ondas-reuniao-01-12.md) (plano em ondas da reunião de
Suprimentos), [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) (Ordem de compra)

> Tela de apresentação, só com dados de demonstração. Tudo fica na memória do navegador: recarregar a página volta ao
> início. Nada vai para a API e nada disso deve ser portado enquanto o backend não existir.

## Regras vigentes

- **01/12 — Operação é o nome; a regra mora no Tipo de operação** (reunião de Suprimentos). A Operação é o que a
  pessoa lê na ordem de compra e nas notas (é a antiga natureza de operação, com outro nome). O Tipo de operação guarda
  a configuração: direção, produto ou serviço, finalidade e o que gera.
- **01/12 — Uma Operação serve a todos os documentos:** ordem de compra, nota de entrada, nota de saída, nota de
  serviço, frete e RPA.
- **01/12 — Cada Operação tem um único Tipo de operação, obrigatório.** O nome da Operação é livre.
- **01/12 — O que o Tipo de operação gera:** financeiro (conta a pagar ou a receber), estoque (entrada ou saída do
  item), fiscal (escrituração) e contábil (lançamento). Num tipo novo, a finalidade sugere os efeitos: bonificação não
  gera financeiro; consumo, imobilizado e frete não movimentam estoque. A pessoa pode mudar depois.
- **01/12 — Tipo em uso não se exclui:** a lista avisa que é preciso trocar o tipo das operações antes.
- **Provisório:** as telas ficam em Cadastros › Fiscais, ao lado de Natureza de Operação, e usam as permissões dela
  (`natop_*`). O caminho de Operações é `/cadastros-base/operacoes-fiscais`, porque `/cadastros-base/operacoes` é a
  operação agrícola.

## O que mudou

**Menu Cadastros › Fiscais:** dois itens novos depois de "Natureza de Operação": "Operações" (`cad-fis-ope`) e "Tipos
de operação" (`cad-fis-tpo`). Os dois só aparecem com o protótipo ligado (`PURCHASE_ORDER_PROTOTYPE`).
Arquivos: `src/config/v2/navigationTree.ts`, `src/config/v2/navigationPermissions.ts`, `languageSidebar.ts` e
`languageSidebarDescriptions.ts` nos 3 idiomas.

**Tipos de operação** (`/cadastros-base/tipos-de-operacao`):

- Lista com Nome (e descrição), Direção, Produto ou serviço, Finalidade, Gera (etiquetas) e Status. A busca procura no
  nome e na descrição.
- Formulário com Nome, Descrição e Status; seção "Regra do tipo" (Direção, Produto ou serviço, Finalidade) e seção "O
  que gera" (4 interruptores `ToggleRow`, cada um com explicação no ícone de ajuda).
- Arquivos: `src/pages/CadastrosBase/OperacoesFiscais/TiposOperacaoList.tsx`, `CreateOrUpdateTipoOperacao.tsx`.

**Operações** (`/cadastros-base/operacoes-fiscais`):

- Lista com Nome (e descrição), Tipo de operação, Direção, Produto ou serviço e Status. Direção e produto/serviço vêm do
  tipo, só para leitura.
- Formulário com Nome, Tipo de operação (obrigatório), Descrição e Status. Abaixo, o quadro "O que esta operação faz"
  mostra a regra do tipo escolhido.
- Arquivos: `OperacoesList.tsx`, `CreateOrUpdateOperacao.tsx`.

**Peças comuns** (mesma pasta): `operationRules.ts` (listas fixas, sugestão de efeitos pela finalidade; teste em
`operationRules.test.ts`), `operationService.ts` (chamadas e rotas), `EffectBadges.tsx` (etiquetas com o `Badge` do
kit), `HeaderTable.tsx` (botão Novo e clique na linha).

**Kit usado:** `PageHeader`, `ListToolbar`, `Table`, `StatusTag`, `Badge`, `FormContainer`, `FormSection`,
`ToggleRow`, `Select`, `Input`.

**Textos:** módulo `fiscalOperations` nos 3 idiomas (`languageFiscalOperations.ts`) e tipo em
`src/@types/language/module-fiscal-operations/index.ts`.

**Dados de demonstração (não portar):** `src/mocks/dev-api/handlers/fiscalOperationsDemo.ts`, caminhos
`/prototype/operation-types` e `/prototype/fiscal-operations`. São 7 tipos (Compra para consumo, Compra de insumos,
Compra de imobilizado, Bonificação recebida, Serviço tomado, Frete sobre compra, Venda de produção) e 13 operações
(4 entraram na Onda 2, para as Ordens de compra de demonstração: combustíveis e lubrificantes, peças de reposição,
aplicação por terceiros e energia elétrica).

**Seletor de Operação da Ordem de compra (Onda 2, 01/12):** `GET /prototype/fiscal-operations/options?direction=entrada`
devolve só as operações ativas, de tipo ativo, com a direção pedida (`{ uuid, name, operation_type }`). Serviço
`listOperationOptions` em `operationService.ts`. O mock também exporta `DEMO_OPERATION` e `demoOperationRef`, que
`purchaseOrdersDemo.ts` usa para pôr a operação nas Ordens. **02/12 (Onda 5):** a opção traz também
`generates_financial` (do Tipo): a Ordem de compra usa para saber se a linha é **bonificação** (fora do total financeiro
e das parcelas). O mock ganhou `DEMO_OPERATION.bonificacao` ("Bonificação de fornecedor") e
`demoOperationGeneratesFinancial`.

## Como validar

1. Com os dados de demonstração, abrir Cadastros › Fiscais › Tipos de operação: 7 tipos. "Bonificação recebida" gera
   Estoque, Fiscal e Contábil, mas não Financeiro.
2. Novo tipo: trocar a Finalidade para Bonificação desliga "Gera financeiro"; para Consumo, desliga "Movimenta estoque".
3. Excluir "Compra de insumos": aparece o aviso de tipo em uso e nada é excluído.
4. Operações › Novo: escolher "Compra de insumos" mostra Entrada · Produto · Insumo e as etiquetas. Salvar volta à
   lista com a operação nova.
5. Ordens de compra › Nova ordem avulsa: o seletor Operação lista só as operações ativas de entrada (não aparece
   "Venda de soja").
6. Testes: `npx vitest run src/pages/CadastrosBase/OperacoesFiscais` e `npx tsc --noEmit -p .`.

## A fazer

- [ ] **Produto:** decidir se "Operações" substitui a "Natureza de Operação" no menu (um cadastro só) ou se as duas
  convivem até a frente fiscal terminar.
- [ ] **Produto:** o menu passa a ter duas "Operações" (Agrícolas, que é a operação de campo, e Fiscais). Decidir o nome
  definitivo de uma delas.
- [x] **Front:** usar a Operação na Ordem de compra, no lugar de Tipo e Categoria (Onda 2 do plano, 01/12).
- [ ] **Front:** usar a Operação na Cotação, quando ela virar tela própria (Onda 4 do plano).
- [ ] **Front:** restringir os tipos de operação pelo tipo de produto do item (Onda 4 do plano).
- [ ] **Frente fiscal:** detalhe por tipo de operação (CFOP por cenário, tributação por UF, operação vinculada,
  finalidade da nota), conforme o levantamento fiscal.
- [ ] **Backend:** tabelas, permissões próprias e API dos dois cadastros.

**Pendências de decisão:** as duas primeiras caixas acima.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 01/12/2026 | `36d29f1` | Cadastros simples de Operações e Tipos de operação em Cadastros › Fiscais, com dados de demonstração |
| 01/12/2026 | (commit da Onda 2) | Onda 2: opções de Operação por direção para a Ordem de compra (`/options?direction=`), 4 operações novas de demonstração |
| 02/12/2026 | (este commit) | Onda 5: `generates_financial` na opção de Operação (linha de bonificação da Ordem de compra) |
