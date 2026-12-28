# Tipos de ocorrência e apontamento Interrompido

Atualizado em 28/12/2026 · Status: protótipo (não portar)

Relacionados: [ordem-de-servico-apontamento.md](ordem-de-servico-apontamento.md) (Apontamento),
[tipos-de-servico-e-servicos.md](tipos-de-servico-e-servicos.md) (abas por Tipo de serviço),
[ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) (Solicitação de compra)

## Regras vigentes

**Decisão do dono de 28/12/2026 (opção A)**

- **28/12 — Situação nova "Interrompido" (`I`).** Quando o campo registra uma ocorrência de um tipo que interrompe, o
  apontamento sai de execução, guarda o que já foi lançado e volta a executar depois. Não é "Cancelado", que continua
  sendo o fim sem volta, nem "Pausado", que fica para parada curta (ex.: chuva).
- **28/12 — A ocorrência tem tipo**, e o tipo é cadastrado.
- **28/12 — Da ocorrência se abre a solicitação de compra**, já com os itens e as quantidades que faltaram.

**Detalhamento do Atlas (28/12; revisável pelo dono)**

- O Tipo de ocorrência diz: interrompe a execução, pede os itens em falta, permite solicitar compra (só se pede itens)
  e pede diagnóstico. De início: Falta de material, Quebra de máquina, Praga ou doença e Outro.
- Só a ocorrência de um tipo que **pede diagnóstico** atende o Tipo de serviço que exige ocorrência: falta de material
  não cumpre o diagnóstico da Pulverização.
- Quem abre a solicitação e marca a ocorrência como resolvida é o **escritório**; quem retoma a execução é o **campo**.
  Resolver exige dizer como (o material pode ter vindo de outro armazém, sem compra).
- Uma solicitação por ocorrência. A Operação e o encarregado são escolha de quem pede.
- Interrompido não é editável no web e não tem "Voltar status".
- Tipo já usado em ocorrência não pode ser excluído (só desativado). Nome até 30 caracteres, descrição até 50.
- Ocorrência antiga, sem tipo, aparece como sempre (diagnóstico, recomendação, prioridade e fotos).

## O que mudou

- **Cadastros Base › Agrícolas › Tipos de Ocorrência** (`src/pages/CadastrosBase/TiposOcorrencia/**`, rota
  `/cadastros-base/tipos-de-ocorrencia`, permissões `occurrence-types_*`): lista e formulário com o kit
  (`PageHeader`, `ListToolbar`, `FormSection`, `ToggleRow`). Regras em `occurrenceTypeRules.ts`.
- **Visualização do Apontamento** (`AppropriationDetalhe.tsx`): em Interrompido, faixa (`BlockNotice`) com o motivo,
  quem e quando; botões "Abrir solicitação de compra" e "Marcar como resolvida" (`ResolveOccurrenceModal.tsx`). Com a
  solicitação aberta, a faixa leva a ela; resolvida, diz que espera o campo retomar. Regras em
  `appropriationOccurrence.ts`.
- **Aba Ocorrências:** tipo, itens em falta, solicitação e como foi resolvida (`AppropriationViewSections.tsx`); no
  formulário, o tipo e os itens (`AppropriationOccurrencesTab.tsx`, `OccurrenceMissingItems.tsx`).
- **Lista de Apontamentos:** situação Interrompido na legenda e no filtro.
- **Nova solicitação** (`CreateOrUpdateSolicitacao.tsx`): vem preenchida e, salva, fica ligada à ocorrência; a faixa
  "Origem: apontamento …" leva de volta.
- **Simulador:** `occurrenceTypesDemo.ts`; em `appropriationsDemo.ts`, o AP-0158 (parado por falta de cloreto) e as
  rotas `PATCH /appropriations/:uuid/occurrences/:uuid/resolve` e `/purchase-request`.

## Como validar

1. Operacional › Apontamentos: AP-0158 está "Interrompido". Abrir: a faixa mostra o motivo; a aba Ocorrências mostra
   5.400 kg de cloreto de potássio em falta.
2. "Abrir solicitação de compra": itens, descrição e justificativa preenchidos. Escolher a Operação e o encarregado e
   salvar: volta ao AP-0158 com o número da solicitação na faixa; "Ver solicitação" mostra a origem.
3. "Marcar como resolvida": pede como foi resolvida; a faixa passa a esperar o campo retomar.
4. Cadastros Base › Agrícolas › Tipos de Ocorrência: desligar "Pede os itens em falta" desliga e trava "Permite
   solicitar compra". Excluir "Falta de material" é recusado.

Testes automáticos: `src/mocks/dev-api/handlers/occurrenceTypesDemo.test.ts` e `appropriationsDemo.test.ts`.

## A fazer

- [ ] **App Operação:** registrar a ocorrência com tipo e itens, interromper e retomar; tirar "Falta de insumo" e
  "Quebra de máquina" dos motivos de pausa.
- [ ] **App Administrativo:** ver a ocorrência, abrir a solicitação e resolver.
- [ ] **Backend:** cadastro de tipos de ocorrência; tipo, itens, solução e solicitação na ocorrência; situação
  Interrompido (hoje só existem Aberto, Finalizado e Apropriado); origem na Solicitação de compra.

### Pendências de decisão

- Se o recebimento da compra deve resolver a ocorrência sozinho ou só avisar o escritório (hoje: o escritório resolve).

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 28/12/2026 | (este commit) | Tipos de ocorrência, situação Interrompido e solicitação de compra a partir da ocorrência |
