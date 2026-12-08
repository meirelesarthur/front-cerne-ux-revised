# Fornecedores (ficha com abas e cadastro único)

Atualizado em 08/12/2026 · Status: protótipo (não portar: lista e ficha com cabeçalho e abas, atrás de
`FISCAL_PROTOTYPE`); sem a flag, a lista e o formulário de produção, como antes

Relacionados: [produtos.md](produtos.md) (D-50: aba Fornecedores da ficha do produto),
[cotacao-de-compra.md](cotacao-de-compra.md) (fornecedor padrão no "Aceitar e cotar", propostas e "Aceita
fornecimento parcial"), [cotacao-publica-fornecedor.md](cotacao-publica-fornecedor.md) (link público e contatos do
envio), [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) (Ordem),
[../componentes-ds.md](../componentes-ds.md) (`RecordHeader`, `RecordTabList`)

## Regras vigentes

- **08/12/2026 (dono) — Um cadastro só de fornecedores.** Produtos, Solicitação, Cotação, Ordem de compra, Nota de
  entrada e NF-e usam o mesmo cadastro. Mudar o nome, um contato ou a situação na ficha do fornecedor muda o que essas
  telas mostram.
- **08/12/2026 (dono) — Ficha no padrão do projeto:** uma ficha só para detalhe, edição e criação, com cabeçalho
  (**não fixo**: rola com a página) e abas: **Geral · Endereços e contatos · Condições comerciais · Produtos fornecidos
  · Cotações e ordens · Dados bancários · Histórico**.
- **Geral:** razão social (ou nome completo, na pessoa física), nome fantasia, tipo de pessoa, CNPJ ou CPF com o dígito
  verificador conferido, inscrição estadual (ou "Isento"; pessoa física não tem), regime tributário, e-mail, telefone
  e as categorias de fornecimento (insumos, peças e manutenção, combustível, máquinas, serviços, frete, veterinária;
  ao menos uma). O documento não se repete entre fornecedores.
- **Endereços e contatos:** endereços (sede, retirada/expedição, cobrança) com logradouro, cidade e UF obrigatórios;
  contatos com nome, cargo, e-mail e telefone. **Um contato, e só um, recebe o link de cotação**, e ele precisa de
  e-mail ou telefone.
- **Condições comerciais:** condição de pagamento padrão, prazo médio de entrega (dias, maior que zero), frete padrão
  (CIF ou FOB), pedido mínimo e o padrão de **"Aceita fornecimento parcial"**, que **pré-preenche a proposta** do
  fornecedor quando ele é convidado para uma cotação (o fornecedor, no link público, ou o comprador ainda trocam).
- **Produtos fornecidos:** a visão inversa do vínculo da ficha do produto (D-50) — produto, código do produto no
  fornecedor, embalagem, fator e se é o fornecedor padrão, com link para a ficha do produto. **É a mesma fonte de
  dados**: nada é copiado, e o vínculo só se edita na ficha do produto.
- **Cotações e ordens:** propostas respondidas ("N de M" convites), taxa de vitória (propostas que viraram ordem ÷
  respondidas), ordens abertas, ordens concluídas e entregas no prazo (ordens concluídas em que a mercadoria chegou
  até a previsão), mais as listas de cotações e de ordens, com link.
- **Dados bancários:** contas (banco, agência, conta, tipo) e a chave Pix; com contas, **uma, e só uma, é a padrão**
  dos pagamentos.
- **Histórico:** quem alterou, quando e o antes e depois de cada campo.
- **08/12/2026 (dono) — Nenhuma aba visível vazia.** No detalhe, a aba sem conteúdo não aparece (o fornecedor sem
  produto vinculado não mostra "Produtos fornecidos"; sem cotação nem ordem, não mostra "Cotações e ordens"). Na
  edição aparecem sempre as abas que a pessoa preenche; na criação, só elas.
- **Fornecedor inativo** deixa de ser oferecido nas novas cotações e ordens e não agrupa itens como fornecedor
  padrão (o item cai em "Sem fornecedor definido"); os pedidos que já existem continuam como estão.
- **Lista:** fornecedor (razão social e fantasia), CNPJ/CPF, cidade/UF, o que fornece, nº de produtos vinculados e
  situação. Abre só com os **ativos**; filtros por situação, o que fornece e tipo de pessoa; busca por nome, código,
  cidade ou documento. Lista sem nada: estado vazio com a próxima ação.
- Na edição e na criação, depois da primeira tentativa de salvar, cada aba mostra quantos erros tem; Salvar confere a
  ficha inteira e abre a primeira aba com erro. O simulador recusa o mesmo, com a mesma frase.

### Premissas revisáveis (assumidas na implementação de 08/12/2026)

| # | Premissa | Onde |
|---|---|---|
| PFO-1 | A ficha fica atrás de `FISCAL_PROTOTYPE` (a mesma flag da ficha do produto, de quem ela lê os vínculos) | `router/index.tsx` |
| PFO-2 | Aba sem conteúdo some no detalhe, em vez de mostrar um estado vazio com ação | `supplierRecordTabs` |
| PFO-3 | Taxa de vitória = propostas que viraram ordem ÷ propostas respondidas; "virou ordem" = o pedido (ou um filho dele) é ordem deste fornecedor | `demoSupplierPurchases` |
| PFO-4 | Entrega no prazo = a primeira nota (ou conferência) da ordem concluída chegou até a previsão de entrega | `demoSupplierPurchases` |
| PFO-5 | O regime tributário tem a opção "Pessoa física (sem regime)"; pessoa física não tem inscrição estadual | `supplierRecordRules.ts` |
| PFO-6 | Desativar não pede motivo; o histórico do fornecedor fica só na ficha (não entra no Histórico de alterações geral) | `suppliersDemo.ts` |
| PFO-7 | Banco e chave Pix são texto livre (sem conferir a chave pelo tipo) | `SupplierRecordSections.tsx` |

## O que mudou

### Lista (`/cadastros-base/fornecedores`, com a flag)

- `prototype/FornecedoresList.tsx`: `PageHeader` com o contador e "Novo fornecedor", três `ViewSelect` (situação com
  contagem, o que fornece, tipo de pessoa), `ListToolbar` (busca), `SimpleTable` (a linha abre o detalhe),
  `StatusTag` e `GuidedEmptyState` (sem resultado com filtro: "Limpar filtros"; cadastro vazio: "Novo fornecedor").

### Ficha (`/cadastros-base/fornecedores/:uuid/detalhe`, `/:uuid` e `/novo`, com a flag)

- `prototype/FornecedorFicha.tsx`: `RecordHeader` (código, razão social, situação, documento, cidade/UF, o que fornece
  e a última alteração com `LastChange`; ações Editar e Desativar/Ativar, ou Cancelar e Salvar) e `RecordTabList` com
  o contador de erros por aba; `DeleteConfirmDialog` ao desativar.
- `prototype/SupplierRecordSections.tsx`: o conteúdo das abas, só com o kit — `FormSection`, `Input`, `Select`,
  `NumberInput`, `ToggleRow`, `RepeaterList` (endereços, contatos e contas na edição), `SimpleTable` (as mesmas listas
  em leitura, os produtos, as cotações e as ordens), `DetailGrid` (o resumo de cotações e ordens), `StatusTag` e
  `ChangeHistory`.
- `prototype/supplierRecordService.ts`: tipos e chamadas (`/prototype/suppliers…`).
- Regras puras em `src/utils/supplierRecordRules.ts` (com teste): tipos da ficha, abas por modo
  (`supplierRecordTabs`), conferência (`supplierRecordProblems`), normalização, cidade/UF, taxa de vitória e entregas
  no prazo, e os geradores de CNPJ e CPF fictícios com dígito válido.
- Textos nos 3 idiomas e no tipo: módulo `supplierRecord` (`languageSupplierRecord.ts`,
  `@types/language/module-supplier-record`).
- Kit: `ChangeHistory` passou a aceitar entradas sem a área (o fornecedor não está no histórico geral); nada muda
  para quem já usava.
- Rotas (`router/index.tsx`): com a flag, a lista, `/novo` e `/:providerUuid` abrem as telas novas; rota nova
  `/:providerUuid/detalhe` (permissão `providers_view`). Menu e permissões (`providers_view`, `providers_create`,
  `providers_edit`) não mudaram.

### Simulador (não portar)

- `src/mocks/dev-api/handlers/suppliersDemoStore.ts` (novo): **o cadastro único** — 15 fornecedores fictícios de
  fazenda e o histórico. Os 8 de antes mantêm uuid, nome, documento, e-mail, telefone e contatos (o link público de
  demonstração continua valendo); entraram VetCampo (veterinária, GO), AeroAgro (aviação agrícola, MT), LabSolo
  (análises, SP), José Raimundo Alves (pessoa física, empreiteiro de colheita), Casa do Fazendeiro (inativo),
  Horizonte Contabilidade (sem produto vinculado e sem cotação) e AgroConsult. Horizonte e AgroConsult são os mesmos
  do Contas a pagar de demonstração.
- `suppliersDemo.ts` (novo): rotas `GET/POST /prototype/suppliers`, `GET/PUT /prototype/suppliers/:uuid` e
  `PUT …/enabled`; a ficha junta os dados com os produtos (`demoProductsOfSupplier`, da ficha do produto) e com as
  cotações e ordens (`demoSupplierPurchases`, dos pedidos de compra).
- `purchaseOrdersDemo.ts`: `PROVIDERS` virou uma visão do cadastro (os contatos são os "vendedores"); as opções de
  fornecedor trazem só os ativos; o convidado nasce com o "Aceita fornecimento parcial" padrão da ficha.
- `productCatalogDemoData.ts` e `productFiscalDemo.ts`: a ficha do produto guarda só o uuid do fornecedor no vínculo
  e lista os fornecedores do cadastro.

### Dados de demonstração

| Código | Fornecedor | Pessoa | Cidade/UF | Fornece | O que mostra |
|---|---|---|---|---|---|
| 0001 | AgroNutri Insumos Ltda | PJ | Uberlândia/MG | Insumos, Serviços | 2 endereços, 2 contas, ordens e cotações |
| 0003 | Cerrado Agro Comércio | PF (CPF) | Rio Verde/GO | Insumos, Serviços | aceita fornecimento parcial; contato sem e-mail |
| 0006 | TratorMaq Peças Agrícolas | PJ | Uberlândia/MG | Peças, Máquinas, Serviços | 18 produtos; fornecedor padrão das peças da 0026 |
| 0007 | AgroVale Distribuidora | PJ | Patos de Minas/MG | Insumos, Veterinária, Máquinas | 3 contatos (um sem e-mail, um sem telefone) |
| 0012 | José Raimundo Alves | PF | Monte Carmelo/MG | Serviços | pessoa física, sem inscrição, conta poupança |
| 0013 | Casa do Fazendeiro Ferragens Ltda | PJ | Ituiutaba/MG | Peças | **inativo**; conta sem chave Pix |
| 0014 | Horizonte Contabilidade Rural | PJ | Uberaba/MG | Serviços | **sem produtos e sem cotações**: 5 abas |

Os demais: 0002 Campo Forte (Uberaba/MG), 0004 Sementes Brasil Central (Goiânia/GO), 0005 Posto Estrada Real
(Araguari/MG), 0008 Transportes Rio Grande (Frutal/MG), 0009 VetCampo (Catalão/GO), 0010 AeroAgro (Rondonópolis/MT),
0011 LabSolo (Ribeirão Preto/SP) e 0015 AgroConsult (Rio Verde/GO). Tudo fictício: documentos inventados com dígito
válido, e-mails `.test`, bancos, contas e chaves Pix inventados. Recarregar a página volta os dados ao inicial.

## Como validar

1. Cadastros Base › Pessoas › **Fornecedores**: 14 ativos, com documento, cidade/UF, o que fornece e o nº de produtos
   (TratorMaq 18, Horizonte 0). Situação "Inativos": só a Casa do Fazendeiro; "Todos": 15. "O que fornece: Frete": só a
   Transportes Rio Grande. Tipo de pessoa "Pessoa física": Cerrado Agro e José Raimundo. Busca "tratormaq" ou "39.061".
2. Abrir a **TratorMaq** (`/cadastros-base/fornecedores/demo-prov-tratormaq/detalhe`): cabeçalho com CNPJ,
   Uberlândia/MG e a última alteração; as 7 abas. Geral (Simples Nacional, inscrição estadual, três categorias);
   Endereços e contatos (sede e retirada; Vinícius Araújo com "Recebe o link de cotação"); Condições comerciais (28
   dias, 4 dias, FOB, R$ 300,00, aceita fornecimento parcial); Produtos fornecidos (18, com o código no fornecedor,
   embalagem, fator e "Padrão"; o código do produto abre a ficha dele); Cotações e ordens (2 de 2 respondidas, taxa de
   vitória 0%, 1 ordem concluída, entregas no prazo 100% (1 de 1); cotações 0024 e 0023 e a ordem 0029, com link);
   Dados bancários (uma conta, padrão, chave Pix pelo CNPJ); Histórico (2 alterações).
3. Abrir a **Horizonte Contabilidade** (`…/demo-prov-horizonte/detalhe`): só Geral, Endereços e contatos, Condições
   comerciais, Dados bancários e Histórico.
4. **Editar** a Cerrado Agro (`/cadastros-base/fornecedores/demo-prov-cerrado`): as 7 abas, Cancelar e Salvar. Apagar
   a razão social e salvar: "Corrija os campos destacados…", a aba Geral com "1" e "Campo obrigatório."
5. **Novo fornecedor**: só as 4 abas de preencher; salvar vazio acusa razão social, documento, regime, inscrição
   estadual e categorias. CNPJ com dígito errado: "Documento inválido: confira os dígitos."
6. **Fonte única:** roteiros 25 e 26 de [cotacao-de-compra.md](cotacao-de-compra.md) e O de [produtos.md](produtos.md).
7. Testes: `npx vitest run src/utils/supplierRecordRules.test.ts src/mocks/dev-api/handlers/suppliersDemo.test.ts`
   (o segundo percorre os 15 fornecedores e confere que nenhuma aba visível fica vazia).

Conferido no navegador em 08/12/2026: passos 1 (lista dos ativos), 2 (as 7 abas da TratorMaq) e a abertura da edição
da Cerrado Agro (abas e botões). Os passos 3 a 5 (abas da Horizonte, recusas ao salvar e criação) estão cobertos por
teste das regras e do simulador, não foram conferidos no navegador.

## A fazer

- [ ] **Front (protótipo):** conferir no navegador os passos 3 a 5, os filtros da lista e a ficha em 768 px.
- [ ] **Front (protótipo):** máscara de CEP com busca do endereço e seletor de cidade/UF (hoje, texto), e o banco por
      lista.
- [ ] **Front (protótipo):** o fornecedor no Histórico de alterações geral (hoje o histórico fica só na ficha).
- [ ] **Front (protótipo):** os diálogos de cadastro rápido de fornecedor das outras telas (`ProviderFormModal`, em
      Contas a pagar, Movimento de caixa e "Gerar financeiro") seguem com o formulário de produção.
- [ ] **Front (protótipo):** o envio da cotação escolher por padrão o contato que "recebe o link de cotação" (o campo
      existe na ficha; o diálogo "Enviar" ainda lista todos os contatos sem marcar o padrão).
- [ ] **Backend:** cadastro do fornecedor com endereços, contatos (cargo e o que recebe o link de cotação), condições
      comerciais (condição de pagamento, prazo médio, frete, pedido mínimo, aceita fornecimento parcial), categorias
      de fornecimento e contas bancárias com chave Pix; histórico por campo.
- [ ] **Backend:** "Produtos fornecidos" como leitura do vínculo produto ↔ fornecedor do cadastro de produtos (D-50),
      sem tabela própria.
- [ ] **Backend:** indicadores do fornecedor (propostas respondidas, taxa de vitória, ordens abertas e concluídas,
      entregas no prazo) e as listas de cotações e ordens.
- [ ] **Backend:** o "Aceita fornecimento parcial" da proposta nascer do padrão do fornecedor.

### Pendências de decisão

- Confirmar as premissas PFO-1 a PFO-7 — em especial PFO-2 (aba vazia some, em vez de estado vazio com ação) e PFO-3
  e PFO-4 (como se contam a taxa de vitória e a entrega no prazo).
- Se a categoria de fornecimento deve filtrar os fornecedores oferecidos numa cotação (hoje é só informação e filtro
  da lista).

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 08/12/2026 | (branch `cotacao-por-proposta`, 2ª leva) | Doc criado. Decisões do dono: cadastro único de fornecedores no simulador; lista e ficha do fornecedor com cabeçalho e abas (Geral, Endereços e contatos, Condições comerciais, Produtos fornecidos, Cotações e ordens, Dados bancários, Histórico), nenhuma aba visível vazia, 15 fornecedores de demonstração; premissas PFO-1 a PFO-7 |
| 08/12/2026 | (branch `produto-ajustes-visuais`, a commitar) | Correção do dono: ações da ficha no rodapé fixo (`ActionFooter`), não no cabeçalho: Desativar (perigo) ou Ativar · Editar; edição Cancelar · Salvar. Regra em [rodape-e-botoes-de-acao.md](rodape-e-botoes-de-acao.md) |
