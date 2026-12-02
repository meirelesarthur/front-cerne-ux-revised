# Parametrizações de compra (Fluxo de compra, Faixas de cotação e Alçadas de aprovação)

Atualizado em 02/12/2026 · Status: protótipo (não portar) + proposta para a API

Relacionados: [suprimentos-ondas-reuniao-01-12.md](suprimentos-ondas-reuniao-01-12.md) (plano; esta é a Onda 6),
[cotacao-de-compra.md](cotacao-de-compra.md) (onde as regras são aplicadas),
[ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) (Solicitação e Ordem),
[operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md) (o Tipo de operação, base das alçadas)

> A reunião de Suprimentos de 01/12/2026 separou as regras de compra em três parametrizações, para não misturar: o
> **fluxo** (perfil e aprovação automática), as **faixas de cotação** (quantas cotações cada faixa de valor exige) e as
> **alçadas de aprovação** (por tipo de operação, quem aprova cada faixa e quantos precisam aprovar). As três ficam no
> grupo **Parametrizações** do menu Suprimentos e valem na Cotação. Tudo só liga com `PURCHASE_ORDER_PROTOTYPE` e os
> dados de demonstração; recarregar a página volta ao inicial.

## Regras vigentes

- **01/12 — Três parametrizações separadas:** Fluxo de compra, Faixas de cotação e Alçadas de aprovação, cada uma com a
  sua tela, no grupo "Parametrizações" de Suprimentos.
- **01/12 — Fluxo de compra:** perfil (Simples, Padrão, Completo) e aprovação automática por **valor + prazo +
  contagem** (decisão de 26/11, mantida). **Ao trocar o perfil, a tela avisa que o que está pendente segue no fluxo
  novo.**
- **01/12 — O texto "Quem aprova" deixa de ser fixo:** o Fluxo de compra mostra as alçadas cadastradas, nível por nível,
  com o link para a tela delas. ~~Tabela fixa "Encarregado / Diretoria acima de R$ 100.000 / Ciência do gestor"~~.
- **01/12 — Faixas de cotação:** faixas livres de valor ("até X", "de X a Y", "acima de Z"; a pessoa adiciona e remove)
  e, em cada uma, o **mínimo de cotações respondidas**. **Sem o mínimo, a compra não avança** (a Cotação não gera as
  Ordens). Exemplo da reunião: até R$ 500, 1; de R$ 500 a R$ 2.000, 3. ~~"Cotação por faixa de valor" dentro da tela
  de fluxo, só com limites fixos e sem gravar~~.
- **01/12 — Alçadas de aprovação:** por **tipo de operação** (consumo, insumos, imobilizado, serviço…), as faixas de
  valor, **quem aprova** cada faixa e **quantos aprovadores são necessários** (2 = dupla ciência). Junta com o cadastro
  de Autorizadores (ver "Junção com Autorizadores").
- **01/12 — Na Cotação:** dentro da aprovação automática, as Ordens nascem direto; acima dela, a Cotação fica
  **"Aguardando aprovação"** com os aprovadores da alçada (tipo da Operação da Cotação + faixa do valor) e as Ordens só
  nascem quando o número necessário aprovar. Detalhe em [cotacao-de-compra.md](cotacao-de-compra.md).

### Premissas da Onda 6 (revisáveis, a confirmar com o dono)

- **P6-1 — Menu e permissão:** grupo `adm-sup-par` (o pai não navega; nó com `children`) com `adm-sup-flx`,
  `adm-sup-fxc` e `adm-sup-alc`, todos com as permissões do antigo "Fluxo da ordem de compra"
  (`PURCHASE_ORDER_PERMISSIONS`). Nenhuma permissão nova.
- **P6-2 — "O que está pendente segue no fluxo novo":** vale ao **salvar**; pendente = Cotações **Abertas ou Em
  análise** (passam ao perfil novo). Cotação "Aguardando aprovação" mantém a rodada em curso; Solicitações ainda não
  convertidas e Ordens não mudam; a Cotação direta nova nasce no perfil do Fluxo. No protótipo o perfil é **um só**,
  não por fazenda (ver pendência 1).
- **P6-3 — Faixas:** cada faixa guarda só o limite de cima, **inclusive** ("até R$ 10.000" inclui R$ 10.000); a seguinte
  começa onde ela termina e a última é sempre aberta — por isso não há buraco nem sobreposição. Remover uma faixa junta
  com a de cima. Mínimo de cotações: inteiro de 1 ou mais. As mesmas faixas para todas as operações e fazendas.
- **P6-4 — Dupla ciência no Completo:** a alçada diz quantos aprovam; no perfil **Completo** são pelo menos 2 quando a
  faixa tem 2 ou mais aprovadores (o 1º dá a ciência, o 2º aprova; a faixa de etapas mostra Ciência e depois
  Aprovação). Qualquer ordem entre os aprovadores da faixa. Simples: sem mínimo de cotações e sem aprovação.
- **P6-5 — Valor da Cotação:** para a faixa de cotação e para o que a tela mostra, é o **melhor preço de cada item** (a
  sugestão do "Finalizar e gerar ordens"; sem preço por item, o menor total recebido). A aprovação automática e a
  alçada são decididas ao finalizar, pelo **total das Ordens escolhidas**.
- **P6-6 — Aprovação automática:** a soma do prazo conta as Cotações finalizadas sem aprovador (por Cotação). Valor de
  demonstração **R$ 15.000 no mês, período fechado** (~~R$ 10.000, só na tela e sem gravar~~), para a COT-0004
  (~R$ 11 mil) gerar direto e a Cotação da 0022 (~R$ 82 mil) ir para a alçada.
- **P6-7 — Recusa:** uma recusa encerra a rodada; a Cotação volta a "Em análise", não gera Ordens e pode ser finalizada
  de novo (nova rodada). O histórico guarda todas as decisões, com o motivo.
- **P6-8 — Sem alçada para o tipo:** a Cotação acima da aprovação automática **não finaliza** e diz qual tipo falta
  cadastrar. Pedem alçada os tipos de **entrada que geram financeiro** (bonificação, não).
- **P6-9 — Quem decide:** no protótipo, "Aprovar como <pessoa>" para qualquer aprovador da faixa que ainda não decidiu;
  na API, é o usuário logado, conferido contra a alçada.
- **P6-10 — Aprovadores de demonstração:** as 5 pessoas fixas do mock (João — Encarregado, Ana — Gerente da fazenda,
  Marina — Diretoria, Carlos — Comprador, Usuário UX). Não se lê `/request-authorizers` (no modo demonstração ele vem do
  mock sintético, com nomes aleatórios).

### Junção com Autorizadores (`cad-pes-aut`) — como fica no produto

O cadastro de Autorizadores (Cadastros › Pessoas, `/cadastros-base/autorizadores`, `RequestAuthorizer` na API) **já
guarda quem aprova**: `user`, `is_active`, `farms[]` (fazenda e **nível** 1–4), `max_value` (alçada máxima),
`number_quotes` (nº de cotações), `expense_organizer`, `is_conditional` e `rules[]` (condição por tipo de chamado).
Proposta (a tela de produção **não foi apagada**):

| Hoje no Autorizador | No produto final |
|---|---|
| `user`, `is_active`, `farms[].farm_uuid` | **Ficam:** quem pode aprovar e em quais fazendas. A lista de aprovadores das Alçadas = autorizadores ativos da fazenda da Cotação. |
| `max_value` e `farms[].level` | **Saem** para as Alçadas: a faixa de valor e o nível passam a ser da alçada (tipo de operação × faixa), não da pessoa. |
| `number_quotes` | **Sai** para as Faixas de cotação (o mínimo é da faixa de valor, não do aprovador). |
| `is_conditional` + `rules[]` (tipo de chamado) | **A decidir** (pendência 4): o "tipo de chamado" da Solicitação virou "Produto ou serviço" e a Operação; a condição tende a ser substituída pelo tipo de operação da alçada. |
| `expense_organizer` | Fica (não é alçada). |

## O que mudou

### Menu e rotas (protótipo)

- Suprimentos › **Parametrizações** (`adm-sup-par`, ícone de ajustes): **Fluxo de compra** (`adm-sup-flx`,
  `/administrativo/ordens-de-compra/parametros`; ~~"Fluxo da ordem de compra"~~), **Faixas de cotação** (`adm-sup-fxc`,
  `/parametros/faixas-de-cotacao`) e **Alçadas de aprovação** (`adm-sup-alc`, `/parametros/alcadas`). Textos do menu e
  das centrais nos 3 idiomas (`languageSidebar.ts`, `languageSidebarDescriptions.ts`).

### Fluxo de compra

- Ficou só: o diagrama dos perfis, o **perfil** (3 cartões) e a **aprovação automática** (valor, prazo, contagem e a
  frase da janela). Ao escolher um perfil diferente do gravado, aviso: "Ao salvar, o que está pendente segue no fluxo
  novo: as cotações abertas ou em análise passam ao perfil X."
- **"Quem aprova"** (tabela do kit): tipo de operação, nível, valor ("Até…", "De… a…", "Acima de…"), quem aprova e
  "necessários" ("2 de 2"), lido das Alçadas; botão "Abrir as alçadas de aprovação".
- Saíram ~~"Cotação por faixa de valor"~~ e ~~"Níveis de alçada" (tabela fixa)~~ (e as chaves i18n `quotesTitle`,
  `quotesHint`, `quotesColumn`, `upTo`, `between`, `above`, `noQuote`, `levelsTitle`, `whenColumn`, `levels`,
  `levelWhen`; `upTo`/`between`/`above` foram para `prototype.parameters`).
- "Salvar" **grava** nos dados de demonstração (`PUT /prototype/purchase-parameters/flow`). ~~Só mostrava o aviso~~.

### Faixas de cotação

- Lista de faixas (`RepeaterList` do kit): "Faixa N · Até R$ X" com o limite ("Até (valor)") e o "Mínimo de cotações
  respondidas"; a última diz "Última faixa: sem teto". "Adicionar faixa" entra antes da última com o dobro do último
  limite; a lixeira remove e junta com a vizinha.
- Ao salvar, valida: limite maior que zero e maior que o da faixa anterior; mínimo de 1 ou mais (a mensagem diz qual
  faixa). Grava em `PUT /prototype/purchase-parameters/quote-bands`.

### Alçadas de aprovação

- Um cartão por alçada: **Tipo de operação** (só os de entrada que geram financeiro, sem repetir), "Remover alçada" e os
  níveis (`RepeaterList`): limite, **Aprovadores** (seleção múltipla, "Nome — papel") e **Aprovadores necessários**
  ("2 = dupla ciência"). "Adicionar alçada" pega o primeiro tipo livre.
- Validação ao salvar: tipo escolhido e sem repetir, faixas válidas, ao menos um aprovador e necessários de 1 ao nº de
  aprovadores (a mensagem diz alçada e nível). Grava em `PUT /prototype/purchase-parameters/approval-rules`.
- Bloco "De onde vêm os aprovadores" explica a junção com Autorizadores e abre a tela deles.

### Ajuste visual (sobra da Onda 5)

- Etiqueta **"Bonificação"** da Ordem: `Badge` do kit na variante `info` (azul claro). ~~`StatusTag` com `blue.600`, o
  mesmo token da situação 7 (verde no tema)~~.

### Arquivos

| Peça | Onde |
|---|---|
| Regras puras (faixa de um valor, validação das faixas, adicionar/remover, mínimo de cotações, alçada de um valor, quantos aprovam, decisão ao finalizar, progresso da aprovação) | `src/pages/Administrativo/OrdensCompra/parametrizacoes/purchaseParameters.ts` (com teste) |
| Caminhos, chaves e chamadas; texto de uma faixa | `OrdensCompra/parametrizacoes/purchaseParametersService.ts` |
| Telas | `OrdensCompra/PurchaseOrderFlowSettings.tsx` (Fluxo de compra), `parametrizacoes/QuoteBandsSettings.tsx`, `parametrizacoes/ApprovalTiersSettings.tsx` |
| Na Cotação | `Cotacoes/prototype/QuotationApprovalPanel.tsx`, `QuotationEntityDetail.tsx`, `FinishQuotationDialog.tsx`, `quotationEntity.ts`, `quotationEntityRules.ts`; etapas em `Solicitacao/prototype/purchaseOrderSteps.ts` |
| Dados de demonstração | `src/mocks/dev-api/handlers/purchaseParametersDemo.ts` (novo: parâmetros, pessoas e rotas), `purchaseOrdersDemo.ts` (Cotação: valor, faixa, alçada, rodada de aprovação, `approve`/`reject`), `fiscalOperationsDemo.ts` (`DEMO_OPERATION_TYPE`, `demoOperationTypeOf`) |
| Menu, permissão, rotas | `config/v2/navigationTree.ts`, `navigationPermissions.ts`, `router/index.tsx` |
| i18n | `languageRequestPurchases.ts` (3 idiomas: `settings`, `parameters`, `quotationEntity`) + tipo `module-request-purchases`; `languageSidebar*.ts` (3 idiomas) |
| Kit | `FormContainer`, `RepeaterList`, `SimpleTable`, `StatusTag`, `Badge`, `MaskedInput`, `Select` (múltiplo), `StepTrack` |

### Dados de demonstração

- **Fluxo:** perfil Padrão; aprovação automática R$ 15.000, mensal, período fechado.
- **Faixas de cotação:** até R$ 10.000 → 1; de R$ 10.000 a R$ 50.000 → 2; acima de R$ 50.000 → 3.
- **Alçadas:** Compra de insumos — até R$ 10.000: João (1 de 1); até R$ 50.000: João ou Marina (1 de 2); acima:
  Marina e João (2 de 2). Compra para consumo — até R$ 20.000: João; acima: Ana ou Marina (1 de 2). Serviço tomado —
  qualquer valor: Ana. Imobilizado e Frete sem alçada.
- Na Cotação: COT-0002 (R$ 108.800, 2 respondidas) fica bloqueada (exige 3); COT-0004 (R$ 11.112, consumo) gera direto;
  a Cotação da 0022 (R$ 82.270,50, insumos) pede Marina e João.

## Como validar

1. Menu Suprimentos › **Parametrizações** com Fluxo de compra, Faixas de cotação e Alçadas de aprovação.
2. **Faixas de cotação:** as 3 faixas; "Adicionar faixa" cria "De R$ 50.000 a R$ 100.000" e a última vira "Acima de R$
   100.000"; remover a última volta a 3 (a 3ª fica "Acima de R$ 50.000"); limite da faixa 2 menor que o da 1 → "O
   limite da faixa 2 precisa ser maior que o da faixa anterior."; corrigir e salvar → "Parâmetros salvos".
3. **Alçadas:** as 3 alçadas; "Adicionar alçada" (Compra de imobilizado) e salvar sem aprovador → "Alçada 4, nível 1:
   escolha ao menos um aprovador."; escolher Marina e salvar → "Parâmetros salvos".
4. **Fluxo de compra:** "Quem aprova" mostra as 4 alçadas nível por nível (inclusive a nova); escolher "Completo" mostra
   o aviso "o que está pendente segue no fluxo novo"; sem as seções de cotação por faixa e de níveis fixos.
5. **Na Cotação:** ver os passos 12 a 14 de [cotacao-de-compra.md](cotacao-de-compra.md) (COT-0002 bloqueada; COT-0004
   gera direto; COT-0005 da 0022 com dupla aprovação e recusa).
6. **OC-0030:** a etiqueta "Bonificação" em azul claro.
7. Passos 2 a 6 conferidos no navegador em 02/12/2026 (a troca de perfil foi conferida só até o aviso, sem salvar).
8. Testes: `npx vitest run src/pages/Administrativo/OrdensCompra src/pages/Administrativo/Cotacoes src/pages/Administrativo/Solicitacao/prototype`.

## A fazer

- [x] **Front (Onda 6, 02/12):** grupo Parametrizações; Fluxo de compra só com perfil e aprovação automática e o "Quem
      aprova" lido das alçadas; Faixas de cotação e Alçadas de aprovação em telas próprias, gravando na demonstração;
      regras ligadas na Cotação; etiqueta "Bonificação" no `Badge`.
- [ ] **Backend:** parâmetros do fluxo por fazenda (perfil e aprovação automática), faixas de cotação e alçadas
      (tipo de operação × faixa × aprovadores × necessários), com histórico de alteração.
- [ ] **Backend:** aplicar o perfil novo ao que está pendente (P6-2) e a soma da aprovação automática no prazo.
- [ ] **Backend/Front:** a junção com Autorizadores (tabela acima): aprovadores = autorizadores ativos da fazenda;
      `max_value`, `level` e `number_quotes` deixam o autorizador.
- [ ] **Front:** ao portar, ler os aprovadores de `GET /request-authorizers` (só ativos, da fazenda) no lugar da lista
      fixa do mock.

### Pendências de decisão

1. **Perfil por fazenda.** A reunião disse "parametrizável por fazenda"; a tela não tem fazenda (um perfil só).
   Recomendação: escolher a fazenda no topo da tela (a fazenda ativa do cabeçalho) e gravar por fazenda.
2. **Faixas de cotação por tipo de operação ou por fazenda?** Hoje valem para tudo. Recomendação: manter globais na
   primeira versão.
3. **Ordem dos aprovadores e recusa.** Hoje qualquer ordem e uma recusa encerra a rodada. Alternativa: aprovação em
   sequência (nível a nível). Recomendação: manter qualquer ordem e recusa única.
4. **Condição por tipo de chamado do Autorizador** (`is_conditional`/`rules`): substituir pelo tipo de operação da
   alçada? Recomendação: sim, depois de conferir se algum cliente usa a condição hoje.
5. **Valor da Cotação para a faixa** (P6-5): o melhor de cada item ou o menor total de quem cotou tudo. Recomendação:
   o melhor de cada item (é o que o "Finalizar" sugere).
6. **Ordem avulsa e alçada.** A avulsa não passa por aprovação no protótipo. Decidir se a avulsa acima da aprovação
   automática também pede a alçada.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 02/12/2026 | (commit da Onda 6) | Doc criado: grupo Parametrizações (Fluxo de compra, Faixas de cotação, Alçadas de aprovação), regras ligadas na Cotação, junção com Autorizadores, premissas P6-1 a P6-10 |
