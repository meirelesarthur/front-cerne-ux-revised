# Regras fiscais (antes "Exceções fiscais")

Atualizado em 30/12/2026 · Status: em uso (tela de produção, igual à do front oficial) + simulador (não portar)

Relacionados: [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md) (ordem da tributação do item),
[tabelas-da-reforma.md](tabelas-da-reforma.md), [nfe-emissao.md](nfe-emissao.md), [kit-fiscal.md](kit-fiscal.md),
[fiscal-fila-de-producao.md](fiscal-fila-de-producao.md) (onda F5)

## Regras vigentes

**29/12/2026 — igual ao front oficial (decisão do dono: cadastros fiscais iguais em função, nomes e posição).**

- O cadastro volta a se chamar **"Regras fiscais"** e a lista tem **Nome e Status**, com busca e paginação. As **Exceções
  fiscais saíram** do produto, com e sem `FISCAL_PROTOTYPE`.
- Caminhos: lista em `/cadastros-base/regras-fiscais`; criar em `/modelos/novo`; editar em `/modelos/:taxRuleId`. Os
  endereços antigos (`/modelos`, `/novo`, `/<uuid>` da exceção) voltam para a lista. Permissões `tax-rules_*`.
- **Modalidade Pauta bloqueada:** aparece na lista de modalidades desabilitada, com o motivo. O cadastro antigo que já a
  usa mostra o valor e o aviso para trocar.
- **Códigos de tamanho fixo:** CEST com 7 dígitos, cClassTrib com 6 e CST do IS com 3. Incompleto não grava; vazio
  passa.
- **Tributação do item na nota e na prévia da Operação:** regra da Operação para a UF do emissor → produto → grupo do
  produto, campo a campo. Não há camada de exceção.
- O simulador recusa o mesmo que a tela, com a mesma frase.

**Regras substituídas (Exceções fiscais, 03 a 08/12/2026).** Todas: Substituída em 29/12/2026 (front oficial).

- ~~D-03, alternativa A: as Regras Fiscais viram a camada de exceção que participa da nota (03/12/2026), com o nome único
  "Exceções fiscais" no menu, na tela e na Operação (07/12/2026).~~
- ~~A exceção em vigor que cobre o item vence a regra da Operação, o produto e o grupo; a nota e a prévia mostram "Da
  exceção" com o nome na dica (07/12/2026; entre 04 e 07/12 a exceção não participava da nota).~~
- ~~Escopo por produtos, grupos, tipos de produto, Operações e UFs de emissão; vigência com início e fim; situação ativa,
  agendada, encerrada ou desativada.~~
- ~~Duas exceções só conflitam quando definem o mesmo campo para o mesmo produto, Operação e UF; o conflito bloqueia a
  gravação.~~
- ~~Ficha com as abas Dados, A quem se aplica, Tributação e Histórico; "Vale a partir de" só na criação; motivo e impacto
  em toda gravação; ações no rodapé (08/12/2026).~~
- ~~Premissas PF5-30 a PF5-39 e PF5-43 a PF5-45.~~ Deixam de existir com a tela.

## O que mudou

| Tela | O que a pessoa vê |
|---|---|
| Lista | Nome, Status e ações; busca; "Novo" com `tax-rules_create` |
| Criar e editar | Identificação, tributação de hoje, reforma (IBS/CBS/IS) e Zona Franca; Pauta desabilitada com o motivo; códigos de tamanho fixo conferidos |

- **Telas (de produção, voltaram à rota):** `src/pages/BaseRegistrations/TaxRules/index.tsx` e
  `CreateOrUpdateTaxRules.tsx`; conferência em `src/validations/schemas/BaseRegistrations/tax-rule-schema.ts`; regra
  pura `src/utils/modalityBcPauta.ts`.
- **Rotas:** `src/router/index.tsx`.
- **Simulador (não portar):** `src/mocks/dev-api/handlers/taxRulesDemo.ts`, com "Venda de grãos (pauta antiga)" para o
  aviso da Pauta.
- **Apagados, sem nenhum uso:** as telas `TaxRules/prototype/*`, `taxExceptionService.ts`, `taxExceptionsDemo.ts`,
  `taxExceptionScope.ts` e os testes deles. Em `src/utils/taxPrecedence.ts` ficou só a origem `exception` nos tipos,
  porque a NF-e ainda a cita.
- **Textos:** do módulo `taxExceptions` restou `historyFields`, usado pelo Histórico de alterações.

## Como validar

`yarn dev` com `VITE_DEV_MOCKS=true`; login `responsavel.fiscal@cerne-demo.test` (qualquer senha).

1. Abrir `/cadastros-base/regras-fiscais`: lista com Nome e Status. `/cadastros-base/regras-fiscais/novo` volta para a
   lista.
2. Abrir "Milho em grão — venda interna": em Modalidade, "Pauta (Valor)" aparece desabilitada, com o motivo.
3. Abrir "Venda de grãos (pauta antiga)": o valor aparece com o aviso para trocar.
4. Escrever CEST com 5 dígitos e salvar: o campo acusa; com 7, grava; vazio, grava.
5. Operações › prévia de um item e NF-e: nenhum valor com a origem "Da exceção".

Testes: `npx vitest run src/pages/BaseRegistrations/TaxRules src/utils/taxPrecedence.test.ts`.

## A fazer

- [x] **Front (menu, 30/12/2026):** o item `cad-fis-exc` "Exceções fiscais" virou `cad-fis-reg` "Regras fiscais" em
  `src/config/v2/navigationTree.ts`.
- [x] **Front (NF-e):** ~~tirar a origem "Da exceção" da nota~~ (feito em 30/12/2026, `nfeDemo.ts`) e do tipo em `taxPrecedence.ts`; no kit, a etiqueta continua sem uso.
- [ ] **Front (navegador):** conferir os passos 1 a 5.

**Pendências de decisão:** —

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 03/12/2026 | (commit da onda F5 fiscal) | Doc novo: Regras Fiscais como camada de exceção (ESP-10 alternativa A) |
| 04/12/2026 | (commit das presunções) | Presunção 6: a exceção não entra na nota até o especialista fiscal dizer onde |
| 07/12/2026 | (a commitar) | Decisões do dono: a exceção vale na nota e vence; escopo por grupo; conflito por campo; nome "Exceções fiscais"; ficha com abas |
| 08/12/2026 | (branch `produto-ajustes-visuais`, a commitar) | Ações da ficha da exceção no rodapé fixo |
| 30/12/2026 | (a commitar) | Igual ao front oficial (decisão de 29/12/2026): voltam as Regras fiscais (Nome e Status), saem as Exceções fiscais, Pauta bloqueada, códigos de tamanho fixo; texto antigo resumido e riscado (o detalhe fica no histórico do git) |
