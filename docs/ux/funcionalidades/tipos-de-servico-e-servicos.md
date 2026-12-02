# Tipos de serviço e Serviços (cadastros)

Atualizado em 02/12/2026 · Status: protótipo (não portar) + Apontamento real (portar)

Relacionados: [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) (decisões
de 24 e 26/11 e mapa de impacto), [ordem-de-servico-apontamento.md](ordem-de-servico-apontamento.md) (Apontamento,
Web × App), [suprimentos-ondas-reuniao-01-12.md](suprimentos-ondas-reuniao-01-12.md) (plano em ondas)

> As telas de cadastro são de apresentação, só com dados de demonstração: tudo fica na memória do navegador e
> recarregar a página volta ao início. O que é **proposta para a API** está marcado. A mudança do **Apontamento**
> (campos `service_type_uuid` e `service_uuid`) é código real e vale para o front oficial, que já faz o mesmo.

## Regras vigentes

**Referência oficial (esteira 115, 25-26/11/2026, sem decisão pendente):** a API e o front oficiais renomearam
`operations` para **Tipos de serviço** (`service_types`, rota `/service-types`, permissões `service-types_*`, tela
`/cadastros-base/tipos-de-servico`) e `activities` para **Serviços** (`services`, rota `/services`, permissões
`services_*`, tela `/cadastros-base/servicos`). O antigo Gerais › "Serviços" virou **"Despesas de Serviço"**
(`/cadastros-base/despesas-de-servico`). As rotas `/operations*` e `/activities*` saíram da API.

**Decisões do dono de 02/12/2026**

- **02/12 — A "Operação" agrícola virou Tipos de serviço e sai do menu.** Com o protótipo ligado, o menu Agrícolas
  mostra só "Tipos de Serviço" e "Serviços". `/cadastros-base/operacoes` deixa de abrir a tela agrícola antiga e fica
  **livre** (sem redirecionamento), porque vai ser das Operações fiscais. `/cadastros-base/atividades` redireciona
  para Serviços. Sem o protótipo, menu e rotas ficam como estavam.
- **02/12 — Um Tipo de serviço por Serviço; um Tipo tem N Serviços** (1:N, como o oficial). O Serviço tem um
  `service_type_uuid` único e obrigatório. O Tipo de serviço mostra, só para leitura, quantos e quais Serviços tem
  (coluna "Serviços" na lista e seção "Serviços deste tipo" na edição). Para ligar ou desligar, edita-se o Serviço.
- **02/12 — O "Uso" sai do Tipo de serviço** (campo, coluna, filtro, regras e textos), como na API oficial, que grava
  `use = 1` (Ambos) e não lê mais o campo. As regras que dependiam do Uso **deixam de existir** (ver "O que mudou").
- **02/12 — Valor/Hectare e Tipo de custo ficam no Serviço**, obrigatórios como no oficial: Valor/Hectare `>= 0`
  (zero vale) e Tipo de custo **Custeio, Investimento ou À Definir** (padrão À Definir). A lista mostra os dois e
  filtra por Tipo de custo.
- **02/12 — Os parâmetros do Apontamento e o "Gera execução" ficam no Tipo de serviço** (como já estavam; a decisão
  fala em 16; no protótipo, sem o Uso, são 14 parâmetros do Apontamento mais o "Gera execução"). Isso
  **substitui o item 4 da DEC-003** ("os parâmetros ficam no Serviço", 24/11). Esses campos são **proposta para a
  API**: o oficial ainda não os tem.

**Alinhamento com o oficial (02/12)**

- **Caminhos:** Tipos de serviço em `/cadastros-base/tipos-de-servico`; Serviços em `/cadastros-base/servicos` (o
  caminho provisório `/cadastros-base/servicos-agricolas` redireciona). Com o protótipo, o antigo Gerais › "Serviços"
  passa a **"Despesas de Serviço"** em `/cadastros-base/despesas-de-servico`; o caminho antigo dele
  (`/cadastros-base/servicos`) colide com o dos Serviços e por isso **não** redireciona. Os textos da tela e do menu
  já dizem "Despesas de Serviço" com ou sem o protótipo, como no oficial.
- **Permissões:** `service-types_view/create/edit/delete` e `services_view/create/edit/delete`, como no oficial
  (`service-types_*` foi acrescentado ao `permissionsCatalog.json`; `services_*` já existia). "Despesas de Serviço"
  segue com `service_view` (o oficial usa `service-expenses_*`; ver "A fazer").
- **Limites:** Tipo de serviço Nome 30 e Descrição 50; Serviço Nome 50 e Descrição 50 (`ServiceTypeRequest` e
  `ServiceRequest`).
- **Exclusão:** Tipo de serviço com Serviço ligado **não pode ser excluído** (como `DeleteServiceTypeAction`). A
  lista abre um aviso ("Não é possível excluir…") no lugar da confirmação, e o simulador responde 422 se a exclusão
  chegar mesmo assim.
- **Serviço usado em lançamentos não troca de Tipo de serviço** (como `AssertServiceTypeChangeAllowedAction`): o
  simulador responde 422 no campo `service_type_uuid` com a mensagem da API, e ela aparece no próprio campo.
- **Contrato do simulador no formato do oficial:** `ServiceTypeResource` (id, uuid, name, description, is_enabled,
  order, grouper_id, grouper_uuid, grouper_name) e `ServiceResource` (uuid, name, description, is_enabled,
  vl_hectare, type, type_label, service_type_uuid, service_type, created_at, updated_at); mais, no Tipo, os
  parâmetros do protótipo e `services_count` (proposta). Caminhos do cadastro: `/prototype/service-types` e
  `/prototype/services` (não colidem com a API real quando ela atende primeiro).
- **Apontamento (código real):** envia e lê `service_type_uuid`/`service_uuid` (`service_type`/`service` na
  resposta) e mostra "Tipo de serviço" e "Serviço", nos 3 idiomas, como o front oficial
  (`AppropriationHeaderFields.tsx` e `AppropriationRules.php`). O seletor de Serviço filtra pelo
  `service_type_uuid` do Tipo escolhido (antes, `operation_id` numérico).

**Regras de 27/11 que continuam**

- Tela do Tipo de serviço: linha de cima com Nome, Descrição, Ordem (automática, somente leitura), Status e
  Agrupador; abaixo, "O que o Apontamento pede", "Lançamentos obrigatórios", "Execução" e a prévia "Como fica o
  Apontamento".
- Texto máximo não pode ser menor que o mínimo (máximo 0 = sem limite); fotos e textos nunca negativos; "Salvar"
  trava enquanto houver erro nesses números.
- "Gera execução": Sim, o serviço comprado por Ordem de compra desse tipo gera a execução (Apontamento) ao ser
  recebido; Não, a Ordem só registra a compra e o custo. Não muda o Apontamento.
- A prévia "Como fica o Apontamento" lista o que será pedido com os parâmetros marcados e muda na hora.
- Número da Ordem automático e somente leitura (próximo número livre; na edição mantém o que tem).

**Regras substituídas**

- ~~**26/11 — Um Serviço pode estar em vários Tipos de serviço** (muitos-para-muitos).~~ Substituída em 02/12 (1:N).
- ~~**27/11 — "Exige lote" só com Uso Pecuária ou Ambos; safra, cultura e área só com Agricultura ou Ambos; ao trocar
  o Uso, o que deixou de se aplicar é desligado sozinho.**~~ Substituída em 02/12 (o Uso saiu).
- ~~**27/11 — "Valor/Hectare" e "Tipo (À Definir)" saíram do Serviço** (só descrição e situação).~~ Substituída em
  02/12 (voltam, obrigatórios).
- ~~**27/11 (dono) — "Operação" continua existindo, ao lado de Tipos de serviço e Serviços.**~~ Substituída em 02/12
  (sai do menu com o protótipo).
- ~~**27/11 — Caminho provisório dos Serviços: `/cadastros-base/servicos-agricolas`.**~~ Substituída em 02/12
  (`/cadastros-base/servicos`, como no oficial).
- ~~**26/11 — API, tabelas e permissões seguem com os nomes antigos** (`operations_*`, `activities_*`).~~ Superada
  pela esteira 115 do oficial (25-26/11): tudo foi renomeado.
- ~~**24/11 — Os parâmetros ficam no Serviço** (DEC-003, item 4).~~ Substituída em 26/11 e confirmada em 02/12.

## O que mudou

### Regras que dependiam do Uso (02/12)

| Regra de 27/11 (com Uso) | Agora (sem Uso) |
|---|---|
| Uso Pecuária travava e desligava safra, cultura e área utilizada | Nada é travado: os quatro interruptores ficam livres |
| Uso Agricultura travava e desligava "Exige lote" | Idem |
| Trocar o Uso desligava sozinho o que deixava de valer | Não existe mais (não há o que trocar) |
| A prévia escondia o que não se aplicava ao Uso | A prévia mostra tudo o que está marcado |
| Lista e filtros tinham "Uso" | Saíram; a lista ganhou a coluna "Serviços" |

O critério passa a ser o **próprio parâmetro**: quem marca "Exige lote" diz que o serviço é de pecuária; quem marca
safra, cultura ou área, que é de lavoura (os textos de ajuda dizem isso). Equivale ao antigo "Ambos", que é o que a
API grava. `serviceTypeParams.ts` perdeu `use`, `fieldAppliesToUse` e `normalizeParamsForUse` e ganhou
`SERVICE_TYPE_LIMITS` e `canDeleteServiceType`.

### Cadastros (protótipo, não portar)

- **Tipos de serviço** (`src/pages/CadastrosBase/TiposServico/**`): sem Uso; limites 30/50; permissões
  `service-types_*`; coluna "Serviços" (quantos estão ligados); aviso de exclusão bloqueada; seção "Serviços deste
  tipo" (só leitura) na edição; tipos no formato de `ServiceTypeResource` (`src/@types/v2/ServiceTypes`).
- **Serviços** (`src/pages/CadastrosBase/ServicosAgricolas/**`, pasta com o nome antigo): rota
  `/cadastros-base/servicos`; um Tipo de serviço (seleção única, obrigatória; o tipo atual aparece mesmo inativo);
  Valor/Hectare (campo monetário) e Tipo de custo; limites 50/50; permissões `services_*`; lista com Tipo de serviço,
  Valor/Hectare e Tipo de custo; filtro por Tipo de custo; 422 do servidor mostrado no campo. Regras puras com teste
  em `serviceRules.ts`.
- **Simulador** (`src/mocks/dev-api/handlers/serviceTypesDemo.ts`): 15 Tipos de serviço (o novo "Irrigação" não
  tem serviço e pode ser excluído) e 28 Serviços, cada um com um tipo, valor por hectare e tipo de custo; 5 deles
  marcados como já usados em lançamentos (ex.: "Aplicação de herbicida"). Responde também, só leitura, os caminhos
  oficiais `GET /service-types` e `GET /services` (filtro `service_type_uuid`) para o Apontamento, sempre que os
  mocks estão ligados (o mock sintético ainda não conhece esses caminhos).
- **Menu e rotas** (`navigationTree.ts`, `navigationPermissions.ts`, `router/index.tsx`): `cad-agr-ope` e
  `cad-agr-ati` saem com o protótipo; `cad-agr-tpserv` e `cad-agr-serv` nos caminhos do oficial;
  `/cadastros-base/atividades/*` e `/cadastros-base/servicos-agricolas/*` redirecionam para Serviços;
  `/cadastros-base/operacoes` fica sem rota com o protótipo.
- **Despesas de Serviço** (`src/pages/BaseRegistrations/ServiceExpenses/**`): textos "Despesas de Serviço" nos 3
  idiomas (como o oficial), item `cad-ger-svc` com rótulo traduzido, e caminho por `serviceExpenseRoutes.ts`
  (`/cadastros-base/despesas-de-servico` com o protótipo; `/cadastros-base/servicos` sem). Ao portar, use só o
  caminho do oficial.

### Apontamento (código real, portar)

- `AppropriationHeaderFields.tsx`, `CreateOrUpdateAppropriation.tsx`, `FinishAppropriation.tsx`,
  `AppropriationDetalhe.tsx`, `appropriation-form-mapper.ts`, `appropriation-service.ts`, `appropriation-schema.ts` e
  `@types/v2/Appropriations`: `operation_uuid`/`activity_uuid` viram `service_type_uuid`/`service_uuid`;
  `operation`/`activity` da resposta viram `service_type`/`service`.
- Seletores lendo a API nova: `src/services/v2/ServiceTypes/service-type-service.ts` (`listServiceTypes`) e
  `src/services/v2/Services/service-service.ts` (`listServices`), iguais aos do oficial (só a leitura).
- Rótulos "Tipo de serviço" e "Serviço" (e "Buscar tipo de serviço"/"Buscar serviço") nos 3 idiomas
  (`languageAppropriations.ts`; chaves `operation`/`activity` mantidas, como no oficial).
- Teste: `appropriation-service-type-fields.test.ts` (envio, leitura, seletores e textos).

## Como validar

Subir o front em modo demonstração (`VITE_DEMO_MODE=true` ou `VITE_DEV_MOCKS=true`) e entrar com o login de teste.

**Menu e rotas**

1. Cadastros Base › Agrícolas: só "Tipos de Serviço" e "Serviços" (sem "Operações" nem "Atividades"). Gerais:
   "Despesas de Serviço".
2. Abrir `/cadastros-base/operacoes`: não aparece a tela agrícola antiga. `/cadastros-base/atividades` e
   `/cadastros-base/servicos-agricolas` levam a Serviços. "Despesas de Serviço" abre em
   `/cadastros-base/despesas-de-servico`, com o título "Despesas de Serviço"; "Novo" e editar ficam nesse caminho.

**Tipos de serviço**

1. 15 linhas, 10 por página; colunas Nome, Agrupador, Ordem, Serviços, Gera execução e Status. Sem "Uso" na lista
   nem nos Filtros.
2. Filtrar "Gera execução = Não": Armazenagem, Construção Instalações e Manutenção Instalações.
3. "Novo(a)": Ordem 23 e travada; Nome aceita até 30 caracteres. Ligar "Exige lote" e "Exige safra" juntos: nenhum
   trava; a prévia mostra os dois. Texto mínimo 50 e máximo 20: erro e "Salvar" trava.
4. Editar "Pulverização": "Serviços deste tipo" mostra 3 serviços (aplicação de herbicida, fungicida e inseticida).
5. Excluir "Pulverização": aparece "Não é possível excluir" com a contagem. Excluir "Irrigação": pede confirmação e
   exclui.

**Serviços**

1. 28 linhas; colunas Nome, Descrição, Tipo de serviço, Valor/Hectare (R$), Tipo de custo e Status.
2. Filtrar por Tipo de custo "Investimento": Calagem, Construção de curral, Destocamento, Enleiramento e
   Terraceamento.
3. "Novo(a)": Tipo de custo vem "À Definir" e Valor/Hectare R$ 0,00. Salvar sem Tipo de serviço: "Escolha o tipo
   de serviço". Escolher um tipo e salvar; a contagem do tipo sobe na lista de Tipos.
4. Editar "Aplicação de herbicida" e trocar o Tipo de serviço: ao salvar, o campo mostra "O serviço já foi usado em
   lançamentos e não pode mudar de tipo de serviço." Trocar o tipo de "Capina manual" funciona.

**Apontamento**

1. Novo Apontamento: os campos se chamam "Tipo de serviço" e "Serviço"; escolher "Pulverização" e abrir "Serviço":
   só os 3 serviços dele. Trocar o tipo limpa o Serviço.
2. Na rede, o envio leva `service_type_uuid` e `service_uuid` (sem `operation_uuid`/`activity_uuid`).

Testes automáticos: `npx vitest run src/pages/CadastrosBase/TiposServico src/pages/CadastrosBase/ServicosAgricolas
src/pages/Operacional/Appropriations src/config`.

## A fazer

- [ ] **Backend:** parâmetros do Apontamento e "Gera execução" em `service_types` (ou `service_type_settings` 1:1),
  devolvidos nas opções e na sincronização do app (`AppropriationsPullResource`); `services_count` (ou lista) no
  recurso do Tipo, se a tela mantiver a coluna. Hoje só existem no simulador.
- [ ] **Apontamento (web) lendo os parâmetros** do Tipo de serviço escolhido, no lugar das regras fixas no código (ex.:
  área utilizada obrigatória).
- [ ] **App lendo os parâmetros:** baixar na sincronização e aplicar a mesma regra offline; validar no
  `AppropriationRules` e no `AppropriationSyncHandler`.
- [ ] **Ordem de compra do tipo Serviço** com o campo "Serviço" e, no recebimento, execução só quando o tipo tiver "Gera
  execução = Sim" (rever com a despesa que já cria Apontamento, para não gerar em dobro).
- [ ] **Portar para o front oficial** só o que é real: o Apontamento já está igual ao oficial; as telas de cadastro, o
  simulador, as rotas condicionais e o menu condicional não vão. `serviceExpenseRoutes.ts` vira o caminho fixo do
  oficial.
- [ ] **Outras telas deste repo ainda com `operation_uuid`/`activity_uuid` e `/operations`/`/activities`** (quebram
  contra a API atual): Pastagem, Ordem de serviço, Minhas OS, Planejamentos, Rateios, Contas a pagar, Notas de entrada,
  Áreas e as telas antigas de Operações e Atividades. Fora deste trabalho; alinhar ao oficial em frente própria.
- [ ] **Despesas de Serviço com `service-expenses_*`**, como no oficial (hoje `service_view`, que o oficial não tem
  mais no catálogo).
- [ ] **Mock sintético:** regenerar `generated/schemas.json` (`node scripts/dev-mocks/extract-schemas.mjs`) para conhecer
  os serviços novos; até lá, o simulador do protótipo atende `/service-types` e `/services`.

### Pendências de decisão

- Com o Uso fora, nada impede marcar "Exige lote" junto de safra, cultura ou área (antes, o Uso "Ambos" também
  permitia). Decidir se a tela deve avisar ou impedir essa combinação.
- "Exige ocorrência ou ação corretiva": um interruptor só ou dois.
- Se o aviso "Avisar ao concluir" precisa dizer para quem (pessoa, e-mail, grupo).
- Apontamentos antigos sem Tipo de serviço gravado: a API completa com o tipo do Serviço quando não vem (D-N2 da
  UT-001008); confirmar se a tela deve mostrar esse tipo completado.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 27/11/2026 | `250c2a5` | Protótipo das telas de Tipos de serviço e Serviços, simulador, menu condicional, textos nos 3 idiomas e este doc |
| 27/11/2026 | `73e8088`, `3ac7720` | Operação continua no menu, ao lado de Tipos de serviço e Serviços |
| 02/12/2026 | (este commit) | Decisões do dono de 02/12 (Operação agrícola fora do menu e da rota; 1:N; Uso fora; Valor/Hectare e Tipo de custo no Serviço; parâmetros no Tipo substituem o item 4 da DEC-003) e alinhamento com o oficial (caminhos, `service-types_*`/`services_*`, limites, exclusão bloqueada, contrato do simulador, "Despesas de Serviço"); Apontamento enviando e lendo `service_type_uuid`/`service_uuid` |
