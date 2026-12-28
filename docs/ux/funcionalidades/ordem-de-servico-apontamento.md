# Fim da Ordem de Serviço: Apontamento, Solicitação e Ordem de compra

Atualizado em 28/12/2026 (abas por Tipo de serviço e Interrompido) · Status: feito + protótipo (não portar) + proposta

Relacionados: [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md)
(Solicitação × Ordem de compra, Tipos de serviço, Serviços e Operações),
[central-de-agrupador.md](central-de-agrupador.md) (centrais do menu),
[tipos-de-ocorrencia-e-interrupcao.md](tipos-de-ocorrencia-e-interrupcao.md) (ocorrência que interrompe)

## Regras vigentes

**Fim da OS e o que entra no lugar**

- **24/11 — A Ordem de Serviço acabou.** As telas saíram do menu e das rotas (código mantido, chave
  `SERVICE_ORDERS_ENABLED = false`).
- **24/11 — Trabalho da equipe entra pelo Apontamento.** O Apontamento vale para **Agricultura e Pecuária** e é ele que
  vai para o campo no lugar da OS: o escritório cria e escolhe o responsável; a equipe recebe no app Operação, faz o
  trabalho e registra o que usou (seção "Web × App").
- ~~**24/11 — Produto ou serviço de fora entra pela "Ordem de compra" (antiga Solicitação de compra, renomeada).**~~
  **Substituída em 26/11** (conversa do dono com o CEO): produto ou serviço de fora entra pela **Solicitação de
  compra**, que continua com esse nome; dela nascem as **Ordens de compra**, uma por fornecedor. A Ordem também pode
  começar sozinha (avulsa). Detalhe no doc relacionado.
- **24/11 — No serviço comprado, o Recebimento confirma que o serviço foi feito.** Desde 26/11 o recebimento é ação da
  **Ordem de compra**.
- **26/11 — A nova OS é a Ordem do tipo Serviço:** entra na categoria **Serviço**, sem categoria nova; se o **Tipo de
  serviço** tiver **"Gera execução = Sim"**, o serviço recebido gera a execução (Apontamento); com "Não", a ordem só
  registra a compra e o custo.

**Tipo de serviço, Serviço e Apontamento**

- **24/11 — Renomeação:** o cadastro de Operações passa a se chamar **"Tipos de serviço"** e o de Atividades,
  **"Serviços"**; ~~muda só o que a pessoa vê (API, tabelas e permissões com o nome antigo)~~. **Superada pela esteira
  115 do oficial (25-26/11):** API, tabelas e permissões também mudaram (`service_types`/`services`,
  `service-types_*`/`services_*`).
- **02/12/2026 — O Apontamento envia e lê `service_type_uuid` e `service_uuid`** (na resposta, `service_type` e
  `service`) e mostra os campos **"Tipo de serviço"** e **"Serviço"**, como o front oficial; o Serviço é filtrado pelo
  Tipo escolhido. Os campos antigos saíram da API. Detalhe em
  [tipos-de-servico-e-servicos.md](tipos-de-servico-e-servicos.md).
- **24/11 — Apontamento com um campo só, "Serviço",** que mostra "Tipo de serviço · Serviço" (ex.: "Pulverização ·
  Aplicação de herbicida") ~~e continua enviando `operation_uuid` e `activity_uuid`~~ (proposta, ainda não feita).
- ~~**24/11 — O campo único se chamaria "Tipo de serviço".**~~ **Substituída em 24/11** pela regra acima (campo
  "Serviço"; "Tipo de serviço" é o cadastro).
- **26/11 — O Tipo de serviço guarda todos os parâmetros** do que o Apontamento pede (~~uso,~~ safra, cultura, lote,
  área, lançamentos obrigatórios, produção, ocorrência, fotos, texto, assinatura, aviso) e o **"Gera execução"**;
  ~~**o Serviço é só descrição e situação**~~. ~~Parâmetros no Serviço (24/11)~~ — substituída em 26/11.
  **02/12/2026 (dono):** confirmado no Tipo de serviço (substitui o item 4 da DEC-003; proposta para a API); o Uso
  saiu; o Serviço tem um Tipo, Valor/Hectare e Tipo de custo.
- ~~**24/11 — O "Serviço" do Apontamento filtra pelo uso** (Agricultura ou Pecuária), como a operação faz hoje.~~
  Sem objeto desde 02/12/2026: o Uso saiu do Tipo de serviço (como no oficial); o Serviço filtra pelo Tipo escolhido.

**Visualização do Apontamento e variação pelo Tipo de serviço (07/12/2026, pedido do dono)**

- **07/12 — A visualização usa os inputs**, como as demais visualizações desenhadas (padrão de
  `DetalheEntradaInsumos`/`ProdutoDetalhe`): mesmos campos, rótulos e abas do formulário, em campo somente leitura,
  um cartão por lançamento; ações no rodapé (Voltar, Excluir, Voltar status, Apropriar, Editar). ~~Seções em sequência
  com tabelas e centro de custo pelo uuid truncado~~ — substituído em 07/12. Portar.
- **07/12 — O Apontamento muda conforme o Tipo de serviço** (aplica a decisão de 02/12 de que os parâmetros ficam no
  Tipo de serviço; protótipo, não portar até a API ter os parâmetros):
  - safra e cultura: o campo existe sempre; o parâmetro o torna obrigatório (marcado com *);
  - área utilizada: obrigatória com o parâmetro; sem ele, o campo some;
  - lote: só aparece com "Exige lote" (pecuária);
  - mão de obra, máquinas, insumos e ocorrência: com o parâmetro, a aba ganha * (pede ao menos um lançamento).
    ~~As abas existem sempre~~ — substituída em 07/12 pela regra "Abas opcionais" abaixo (sempre só na edição);
  - produção: a aba só aparece com "Gera produção";
  - fotos e assinatura: aba "Registro de campo" só quando o tipo pede foto ou assinatura;
  - a ajuda do campo "Tipo de serviço" diz o que o tipo pede, com as mesmas frases da prévia do cadastro do Tipo;
  - na visualização, uma aba que o tipo não pede ainda aparece se o apontamento tiver lançamento nela.
- ~~**07/12 — Ambiente de revisão com um apontamento de exemplo por Tipo de serviço** (14 apontamentos)~~ —
  substituída em 07/12 pela regra abaixo (17 apontamentos).
- **07/12 — Nenhuma aba vazia (dono):** ao ver ou editar um Apontamento, toda aba que aparece tem conteúdo; aba que
  não se aplica ao tipo não aparece. ~~Pela regra vigente, MO, Máquinas, Insumos e Ocorrências aparecem sempre (o
  tipo só as torna obrigatórias)~~ — substituída em 07/12 pela regra "Abas opcionais" abaixo. Produção só com "Gera
  produção", Registro de campo só com foto ou assinatura, Execução só no que veio do app. O ambiente de revisão tem
  **17 apontamentos** (um ou mais por Tipo de serviço), cada um com
  itens em toda aba visível, todas as situações (Aberto, Executado, Correção pedida, Recusado, Finalizado, Apropriado)
  e previsto × realizado para cima e para baixo. Dados fictícios.
- **28/12 — Abas dinâmicas pelo Tipo de serviço (dono):** MO, Máquinas, Insumos, Ocorrências e Produção têm, no tipo,
  **não usa**, **opcional** ou **obrigatória**. "Não usa" some também na edição; "opcional" aparece na edição e, na
  visualização, só com lançamento; "obrigatória" aparece sempre, com *. Aba com lançamento gravado nunca some.
  "Gera produção" virou a aba Produção obrigatória. São **18 apontamentos** de exemplo (o novo, AP-0158, Interrompido).
- **07/12 — Abas opcionais (dono, recomendação aceita; a parte da edição foi substituída em 28/12):** MO, Máquinas, Insumos e Ocorrências.
  - **Visualização:** a aba some quando o tipo de serviço não a exige **e** o apontamento não tem lançamento nela;
    com lançamento, aparece (nada gravado fica escondido).
  - ~~**Edição:** as quatro continuam aparecendo sempre, para permitir lançar.~~ Substituída em 28/12.
  - Aba exigida pelo tipo aparece sempre, com *, mesmo sem lançamento.
  - Sem os parâmetros do tipo (protótipo desligado ou tipo não carregado) não se sabe o que ele exige: a tela fica
    como sempre foi, com as quatro abas à vista.

**Executado no app × validado no escritório (07/12/2026, decisões D1–D8 pela recomendação do Atlas, aceitas pelo
dono; protótipo, não portar até a API ter as situações e as rotas)**

- **Caminho:** só para o apontamento que veio do app **e** cujo Tipo de serviço tem **"Exige validação"**:
  Aberto → **Executado** (aguardando validação) → **Validado** (= Finalizado de hoje) → Apropriado; ou Executado →
  **Correção pedida** (volta ao app) → Executado de novo; ou Executado → **Recusado** (encerra sem efeito no estoque).
- **D1 — Permissão própria `appropriations_validate`.** No protótipo, as ações aparecem também para quem tem
  `appropriations_edit` (o usuário de demonstração ainda não tem a chave nova).
- **D2 — Existe Recusar**, além de Pedir correção; as duas pedem motivo.
- **D3 — O estoque baixa só na validação** (para o que passa pela validação); a recusa não mexe no estoque.
- **D4 — O previsto é uma cópia dos lançamentos planejados ao despachar**; a tela mostra previsto × realizado.
- **D5 — Parâmetro novo "Exige validação"** no Tipo de serviço (não é o "Gera execução", que fala da compra).
- **D6 — Na validação, nota de 1 a 5 e comentário são opcionais.**
- **D7 — Só o que vem do app (origem `app`) passa pela validação**; o criado no web segue como hoje (Finalizar).
- **D8 — Prazo e aviso de atraso:** fora do escopo agora.
- Executado, Correção pedida e Recusado **não são editáveis no web** e não têm "Voltar status"; em Correção pedida não
  há ação no web (espera o reenvio pelo app).

**Operação na compra**

- **24/11 — Nasce o cadastro novo "Operações"** (não é o antigo, que virou "Tipos de serviço"): obrigatório, só
  Operação (sem Atividade), classifica o custo (categoria financeira e centro de custo padrão) e vai para a despesa
  gerada. Ordens antigas sem operação abrem normalmente e só exigem o campo ao serem editadas.
- **26/11 — A Operação é da Ordem de compra** (a entidade nova, de fornecedor único, gerada ou avulsa), não da
  Solicitação; segue da Ordem para a despesa. A regra de 24/11 foi escrita quando "Ordem de compra" era o nome da
  Solicitação.

## O que mudou

### Central "Trabalho e compras" e fim da OS (feito, 24/11)

- **Central** em `/operacional/central` (guarda `appropriations_view` ou `request-purchases_view`): dois cards do kit
  (`components/ui/ModuleLinkCard.tsx`) — Apontamento e compra — e o botão **"Como funciona"**, que abre um modal com a
  jornada Pedir → Cotar → Aprovar → Comprar → Receber → Pagar (na ordem dos status) e atalhos (Apontamentos,
  Solicitações, Meus processos, Recebimentos). Arquivos: `pages/Operacional/ServiceOrdersHub/*`.
- **Menu:** grupo **"Trabalho e compras"** (Central e Apontamentos); o grupo de OS só aparece com a chave ligada
  (`config/v2/serviceOrdersFeature.ts`, `navigationTree.ts`, `navigationPermissions.ts`).
- **Rotas desligadas:** `/operacional/lista-os`, `/minhas-os`, `/monitoramento`, `/avaliacoes`.
- **Apontamento:** estado vazio explica Apontamento × compra; a confirmação de "Finalizar" diz o efeito (estoque) e o
  próximo passo.
- ~~**Nome:** "Solicitação de compra" → "Ordem de compra" nos 3 idiomas (`scripts/ux-docs/rename-ordem-compra.py`,
  `521ead7`).~~ **Desfeito em 26/11** (`2920f89`): os textos voltaram a "Solicitação"; o menu de Suprimentos mostra
  "Solicitações de compra" e, com o protótipo ligado, "Ordens de compra" (a entidade nova).
- Ainda **sem ajuste** ao conceito de 26/11: o card e a jornada da Central falam em "Ordem de compra" e abrem o
  formulário de Solicitação (ver "A fazer").

### Visualização do Apontamento com inputs e variação pelo Tipo de serviço (07/12)

- **Visualização** (`/operacional/apontamentos/:id/detalhe`): título "Apontamento AP-…", subtítulo "Tipo de serviço ·
  Serviço", situação no topo; abas Identificação, lançamentos (com a quantidade e * quando obrigatória), Registro de
  campo (quando o tipo pede) e Movimentações em linha do tempo (`EventTimeline` + `StatusTag` do kit). Campos em
  `InputReadOnly` (com reticências e dica no valor longo) e `Textarea` desabilitado; cartão por lançamento com o
  contorno do kit. Arquivos: `pages/Operacional/Appropriations/AppropriationDetalhe.tsx` e
  `AppropriationViewSections.tsx` (novo).
- **Regra pura** (protótipo): `appropriationServiceTypeLayout.ts` (`appropriationLayout`,
  `visibleAppropriationTabs`), com teste; desde 07/12 a mesma função esconde, só na visualização (quando recebe a
  contagem de lançamentos), a aba opcional que o tipo não exige e está sem lançamento, sem mudança nas telas
  (`AppropriationDetalhe.tsx` já passa a contagem; o formulário não usa a função). `useAppropriationLayout.ts` lê
  os parâmetros do Tipo
  (`/prototype/service-types/:uuid`) só com `PURCHASE_ORDER_PROTOTYPE`; sem a chave, tudo como antes.
- **Formulário**: `AppropriationHeaderFields.tsx` (prop opcional `layout`: obrigatórios marcados, área utilizada só
  quando pedida, ajuda no Tipo de serviço) e `CreateOrUpdateAppropriation.tsx` (aba Produção só com "Gera produção",
  * nas abas obrigatórias). A busca do saldo de estoque passou a tolerar item sem produto.
- **Prévia do Tipo**: o rótulo de cada item da prévia virou função pura (`appointmentPreviewLabel` em
  `serviceTypeParams.ts`), usada pelo cadastro do Tipo e pelo Apontamento.
- **Textos novos** nos 3 idiomas e no tipo (`languageAppropriations.ts`, `module-appropriations`): Lote, Registro de
  campo, fotos e assinatura, "Este tipo de serviço pede: …".
- **Simulador** (não portar): `mocks/dev-api/handlers/appropriationsDemo.ts`, um apontamento por Tipo de serviço
  (lista, detalhe, excluir, finalizar, apropriar e voltar situação, em memória), com lote, fotos de campo e assinatura
  de exemplo; `demoServiceWithType` em `serviceTypesDemo.ts` liga o apontamento ao tipo atual (mudar um parâmetro no
  cadastro do Tipo muda o Apontamento na hora).

### Validação do que vem do app (07/12, protótipo, não portar)

- **Situações novas** `E` (Executado), `C` (Correção pedida) e `R` (Recusado): tipo em
  `@types/v2/Appropriations/index.d.ts`, cor e "sem Voltar status" em `appropriationStatus.ts`, legenda e filtro de
  situação (`FilterSideAppropriations.tsx`), rótulos nos 3 idiomas.
- **Regra pura** `appropriationValidation.ts` (com teste): `needsValidation`, ações por situação
  (`availableAppropriationActions`), `plannedVsRealized`, validação do formulário de revisão, linha do tempo que junta
  movimentos e revisões (`appropriationHistory`).
- **Visualização** (`AppropriationDetalhe.tsx`, `AppropriationViewSections.tsx`):
  - faixa no topo com o `BlockNotice` do kit — Executado: "Executado no app por {nome} em {data}, {hora}. Aguardando
    validação."; Correção pedida: "Correção pedida em {data}: {motivo}. Aguardando o reenvio pelo app."; Recusado;
  - aba **Execução** (só origem app): Executado por, Início, Fim, Duração, Local de início e de fim (com "Ver no mapa",
    OpenStreetMap), Problemas encontrados e Ações corretivas;
  - **Previsto × realizado** nos cartões de MO, Máquinas e Insumos: campo "Previsto" e a etiqueta da diferença
    ("+20% do previsto"; acima em vermelho, abaixo em verde, igual em neutro);
  - **rodapé em Executado:** Recusar e Pedir correção (contorno) e Validar (primário), que abrem o modal novo
    `ReviewAppropriationExecutionModal.tsx` (nota 1–5 opcional em `SegmentedControl`, comentário; motivo obrigatório e
    lançamentos com problema por `Checkbox` do kit; na recusa, a dica do motivo diz que nada sai do estoque). Ao salvar,
    atualiza lista e detalhe (mesmas chaves do "Voltar status") e mostra o aviso;
  - **Movimentações:** cada rodada de validação entra na linha do tempo (decisão em `StatusTag`, rodada, "★ 5/5",
    motivo ou comentário e os lançamentos marcados).
- **Lista** (`index.tsx`): etiqueta "App" (`Badge` do kit, dica "Feito no aplicativo de campo") ao lado do código;
  Excluir some em Executado e Correção pedida.
- **Kit (novos, portáveis):** `components/ui/PlannedValueField.tsx` (previsto com a etiqueta da diferença) e
  `components/ui/LocationField.tsx` (coordenadas com "Ver no mapa").
- **Serviço HTTP** (`services/v2/Appropriations/appropriation-service.ts`): `validateAppropriation`,
  `requestAppropriationCorrection`, `rejectAppropriation` (proposta para a API); hook `useReviewAppropriation`.
- **Layout pelo Tipo**: `requiresValidation` em `appropriationServiceTypeLayout.ts`; dados de protótipo novos em
  `PrototypeAppropriationExtras` (`origin`, `execution`, `planned`, `reviews`).
- **Simulador** (não portar): `appropriationsDemo.ts` com AP-0141 (Executado), AP-0145 (Correção pedida), AP-0142
  (Apropriado depois de duas rodadas), origem em todos e as rotas `validate`, `request-correction` e `reject` (422 fora
  de Executado ou sem motivo); `serviceTypesDemo.ts` com "Exige validação" em Pulverização, Tratos Culturais,
  Colheita Mecanizada e Identificação Animal. Teste: `appropriationsDemo.test.ts`.

### Nenhuma aba vazia nos apontamentos de demonstração (07/12, simulador, não portar)

- **Regra de exibição conferida, sem mudança:** `appropriationServiceTypeLayout.ts` já esconde Produção sem "Gera
  produção" e Registro de campo sem foto ou assinatura; a aba Execução só existe na origem app. MO, Máquinas,
  Insumos e Ocorrências aparecem sempre (decisão de 07/12), então os dados foram completados.
- **Simulador** (`mocks/dev-api/handlers/appropriationsDemo.ts`): os 14 apontamentos ganharam o que faltava em cada
  aba (mão de obra do operador, máquinas com horímetro coerente com as datas, insumos como diesel, inoculante, KCl,
  mourões, arame, lenha e sacaria, e uma ocorrência com diagnóstico, recomendação e prioridade); Colheita Mecanizada
  ganhou uma segunda linha de produção em toneladas. Novos: **AP-0155** Revisão de máquinas (Finalizado; óleo,
  filtros e graxa; horímetro do teste), **AP-0156** Adubação de cobertura com KCl (Executado no app, **abaixo** do
  previsto: 100 × 120 kg/ha, máquinas 7,6 × 9 h) e **AP-0157** Aplicação de fungicida (Recusado: vento acima do
  limite).
- **Tipos de serviço** (`serviceTypesDemo.ts`): tipo novo **"Manutenção de Máquinas"** (pede máquinas e insumos) com
  o serviço "Revisão de máquinas".
- **Teste** (`appropriationsDemo.test.ts`): para cada apontamento, lê os parâmetros do Tipo e confere que toda aba
  visível tem ao menos um item, que nenhuma aba aparece só por causa do dado, foto e assinatura quando o tipo pede,
  tamanho da descrição, Execução na origem app e previsto × realizado para cima e para baixo.

### Proposta anterior (histórico, 23 e 24/11)

- **001 (23/11):** OS como contratação de serviço, com tela "Começar aqui" (`ChoiceCardGroup`, `StepIndicator`) e
  pré-seleção do tipo Serviço na Solicitação pela URL (`initialRequestType.ts`, só na criação).
- **002 (24/11):** "Começar aqui" virou **Central**, com três cards e a ajuda num modal; nasceu o `ModuleLinkCard`.
- Substituídas pela decisão de 24/11 (fim da OS); o que ficou foi a Central, o `ModuleLinkCard` e a pré-seleção do
  tipo.

### Refinamento da compra com referência no ERP de revendas (proposta de 24/11; protótipo em 25 e 26/11)

O que o ERP tem e a compra do Cerne não mostrava. O protótipo (não portar) já cobre a maior parte, **na Ordem de
compra** desde 26/11.

| Ponto | No ERP | Situação |
|-------|--------|----------|
| Fornecedor e comprador | Na própria ordem | Fornecedor no detalhe da **Ordem**; comprador na faixa da **Solicitação** (protótipo) |
| Previsão de entrega | Faturamento e recebimento | **Uma por Ordem**, com "Definir/Alterar previsão" (protótipo); API a fazer |
| Itens com saldo | Pedido, recebido e saldo | Recebido e Saldo na **Ordem**; "Em ordem / Sem ordem" na Solicitação (protótipo) |
| Totais | Produtos, frete, seguro, outras | Aba Pagamento da **Ordem**, com conferência parcelas × (itens + despesas) (protótipo) |
| Autorizadores | Alçada, data, situação, observação | Aprovações na aba Histórico da Solicitação (protótipo) |
| Reabrir e cancelar | Na própria ordem | Reabrir na Solicitação; Cancelar saldo na Ordem (protótipo) |
| Operação | — | Na **Ordem de compra** (decidido em 26/11); campo e API a fazer |
| Justificativa por item | Por produto | Mantida geral; avaliar depois |
| Serviço | — | No tipo Serviço, falar "Confirmar serviço" e "Serviço feito" no recebimento (a fazer) |
| Fiscal (ICMS, IPI, CBS/IBS) | Por item | Fora do escopo: o Cerne não emite a NF da compra |

## Como validar

1. O menu não mostra Ordens de Serviço; `/operacional/lista-os` não abre.
2. Operacional › Trabalho e compras › **Central**: dois cards (só os da sua permissão); "Como funciona" abre o modal
   com a jornada e os atalhos.
3. Suprimentos mostra **"Solicitações de compra"**; Novo abre "Nova Solicitação de Compra".
4. Apontamentos sem registros: o estado vazio explica Apontamento × compra.
5. Testes: `npx vitest run src/pages/Operacional/ServiceOrdersHub src/config/v2/groupHub.test.ts
   src/components/Suprimentos/StepBackDialog.test.tsx`.
6. **Apontamento por Tipo de serviço** (modo demonstração): Operacional › Apontamentos lista 17 apontamentos
   (AP-0141 a AP-0157). Abrir cada um: nenhuma aba visível fica vazia (AP-0155: peças e horímetro; AP-0156:
   "Previsto 120" no KCl com a diferença para baixo; AP-0157: Recusado). Abrir a visualização e conferir:
   - AP-0141 (Pulverização): Safra, Cultura e Área utilizada com *; abas "Máq/Implementos *", "Insumos *" e
     "Ocorrências *"; sem Produção; a ajuda do Tipo de serviço lista o que ele pede;
   - AP-0142 (Colheita Mecanizada): abas Produção (Matriz de Qualidade em campos) e Registro de campo (assinatura);
   - AP-0143 (Identificação Animal): campo Lote com *, sem Área utilizada, "MO/Serviços *";
   - AP-0153 (Construção Instalações): Registro de campo com 2 de 2 fotos; AP-0154 (Manutenção Instalações): nada
     obrigatório (abas sem *, mas preenchidas) e sem Área utilizada;
   - Editar o AP-0143: sem a aba Produção, "MO/Serviços *" e sem Área utilizada.
   - Ligar "Gera produção" no Tipo "Identificação Animal" (Cadastros › Tipos de serviço) e reabrir o AP-0143: a aba
     Produção aparece.
   - **Abas opcionais:** criar um apontamento de um tipo que não exige nada (ex.: Manutenção Instalações) sem
     nenhum lançamento e abrir a visualização: só Identificação e Movimentações (sem MO, Máquinas, Insumos e
     Ocorrências). Editar o mesmo apontamento: as quatro abas aparecem; lançar um insumo, salvar e voltar à
     visualização: só a aba Insumos aparece. Em um tipo que exige (ex.: Identificação Animal, "MO/Serviços *"), a
     aba exigida aparece na visualização mesmo sem lançamento. Os 17 de demonstração não mudam (todas preenchidas).
7. **Validação do que vem do app** (modo demonstração):
   - Lista: AP-0141, AP-0142 e AP-0145 com a etiqueta "App"; filtro de situação com Executado, Correção pedida e
     Recusado;
   - AP-0141 (Pulverização, Executado): faixa "Executado no app por José Carlos Pereira…"; aba Execução com início,
     fim, duração 8 h 24 min, locais com "Ver no mapa" e problemas; Insumos: glifosato realizado 2,5 com "Previsto 2"
     e "+25% do previsto"; Máquinas: pulverizador "Previsto 7 H" e "+20% do previsto"; rodapé Recusar · Pedir correção
     · Validar. Validar com nota 5 → Finalizado, revisão na linha do tempo; recarregar a página volta ao início para
     testar Pedir correção (motivo obrigatório, marcar um lançamento) e Recusar;
   - AP-0145 (Capina, Correção pedida): faixa "Correção pedida em 06/12/2026: Falta a foto da quadra 4…", sem ações
     no rodapé; Movimentações com a rodada 1 e "Lançamentos com problema: Registro de campo";
   - AP-0142 (Colheita Mecanizada, Apropriado): Movimentações com a correção (rodada 1) e a validação (rodada 2,
     "★ 5/5", comentário);
   - AP-0143 (Brincagem, Aberto, criado no web): sem aba Execução e sem etiqueta "App";
   - Cadastros › Tipos de serviço › Pulverização: "Exige validação" ligado (seção Execução, com dica) e o item
     "Validação no escritório do que vem do aplicativo" na prévia.
8. Testes: `npx vitest run src/pages/Operacional/Appropriations src/pages/CadastrosBase/TiposServico
   src/mocks/dev-api/handlers/appropriationsDemo.test.ts`.

## A fazer

**Front (web)**

- [ ] Central: ajustar o card "Ordem de compra" e a jornada do modal ao conceito de 26/11 (o card abre a
  **Solicitação**; a Ordem nasce dela ou avulsa) — renomear ou separar em dois caminhos.
- [ ] Apontamento com o campo único "Serviço" (Tipo de serviço · Serviço). ~~lendo os parâmetros do Tipo de
  serviço~~ — feito no protótipo em 07/12 (visualização e formulário).
- [ ] Formulário do protótipo: campo Lote (pecuária), fotos e assinatura, e a trava de salvar/concluir quando faltar
  o que o tipo pede (hoje só marca com *).
- [ ] Criar e editar no ambiente de revisão ainda caem no mock sintético (o apontamento salvo não volta para a lista
  de demonstração).
- [ ] Cartão de lançamento das abas do formulário com o mesmo contorno da visualização (`border.subtle` não aparece
  no tema).
- [ ] Recebimento da Ordem do tipo Serviço com os termos "Confirmar serviço" e "Serviço feito".
- [ ] Apontamento pecuário: campo Uso e responsável no formulário, filtro pelo uso e campos agrícolas escondidos na
  Pecuária (depois da API).
- [ ] Validação: atalho "Para validar (n)" na lista de Apontamentos e card na Central.
- [ ] Validação: filtro de origem (App/Web) na lista (hoje só a etiqueta).
- [ ] Validação: mostrar o lançamento previsto que não foi realizado (hoje o previsto aparece só no lançamento que
  existe no realizado).
- [ ] Validação: tirar o atalho de protótipo `appropriations_edit` quando a permissão `appropriations_validate`
  existir.
- [ ] Aviso de atraso (D8, fora do escopo agora).
- [ ] Apontamento novo (criar): MO, Máquinas, Insumos e Ocorrências começam sem lançamento; hoje mostram o estado
  vazio ("Nenhum item nesta aba."). Na edição isso segue valendo (decisão de 07/12: as abas opcionais ficam para
  permitir lançar).

**Backend**

- [ ] Situações novas do Apontamento: Executado (E), Correção pedida (C), Recusado (R).
- [ ] Rotas `PATCH /appropriations/{uuid}/validate` (nota e comentário opcionais), `/request-correction` (motivo
  obrigatório, lançamentos marcados) e `/reject` (motivo obrigatório); 422 fora de Executado.
- [ ] Baixa de estoque movida para a validação no que passa por ela (D3); recusa sem efeito no estoque.
- [ ] Permissão `appropriations_validate` (D1).
- [ ] Campos `origin`, execução (quem, início, fim, local, problemas, ações corretivas), previsto copiado no despacho
  (D4) e revisões no detalhe; `origin` na lista.
- [ ] Parâmetro `requires_validation` no Tipo de serviço (D5).
- [ ] Pull "atribuídos a mim" no app, versão do contrato de sincronização e regra de conflito offline (apontamento
  mudado no web enquanto o app estava sem internet).

- [ ] "Gera execução" no Tipo de serviço e geração da execução (Apontamento) ao receber o serviço — sem gerar em dobro
  com o que a despesa já cria hoje.
- [ ] Apontamento com `batch_uuid` e categoria, responsável diferente de quem criou e lista "atribuídos a mim".
- [ ] Parâmetros do Apontamento no Tipo de serviço (proposta de 02/12) e validação por eles; fotos de campo e
  assinatura do responsável no Apontamento.
- [ ] Sincronização: baixar apontamentos Abertos atribuídos e aceitar atualização (hoje `POST /sync/appropriations` só
  cria).
- [ ] Desligar a criação de OS na API só depois que web e app estiverem sem OS.

**App (GB CERNE APP)**

- [ ] ADM: tirar o ladrilho "Ordem de Serviço" (12 → 11) e os indicadores de OS; "Apontamentos agrícolas" vira
  "Apontamentos" com "Novo apontamento".
- [ ] OPER: "Ordens de serviço" do Início vira "Para fazer" (apontamentos atribuídos); sai "Minhas OS" da
  Sincronização.
- [ ] Marcar como obsoletos os 18 fluxos de OS (ADM: FLX-042..046, 057, 142, 143, 176, 177; OPER: FLX-122, 124,
  150..155) **quando o app mudar e o dono autorizar**; revisar FLX-141 e os de Início e Sincronização.
- [ ] Fase 2: no OPER, "Pedir produto ou serviço" (Solicitação); no ADM, consultar e aprovar.
- [ ] Validação: tela "Para fazer"; registrar início, fim, local e assinatura; enviar como Executado; receber a
  correção (motivo e lançamentos marcados) e reenviar.

**Menu Operacional (trabalho futuro)**

- [ ] Rever o menu de ponta a ponta: o grupo de item único do Apontamento, as telas ligadas a ele dentro de
  Agricultura e a opção de um grupo "Trabalho e serviços"; sair junto do ajuste do app.

### Pendências de decisão

- Se **Pastagem, Planejamentos, Rateios, Áreas, Contas a pagar e NF de entrada** também passam a usar o campo único
  "Serviço" (Tipo de serviço · Serviço), ou só o Apontamento.
- Destino das OS já cadastradas: arquivar ou converter (uma OS Aberta pode virar apontamento Aberto).

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 23/11/2026 | — | 001: OS como contratação de serviço (proposta substituída) |
| 24/11/2026 | `0e32c3b` | 002: Central com cards e ajuda em modal; `ModuleLinkCard` |
| 24/11/2026 | `521ead7` | 003: fim da OS; "Solicitação de compra" renomeada para "Ordem de compra" (desfeito em 26/11) |
| 24/11/2026 | `f9e02ae` | Tipo de serviço e operação obrigatória na compra |
| 26/11/2026 | `2920f89` | Textos voltam a "Solicitação de compra" (conceito Solicitação × Ordem) |
| 26/11/2026 | `91bd88c` | Doc reescrito pela lei 6; regras de 26/11 (Solicitação × Ordem, "Gera execução", Serviço só descrição); proposta do ERP atualizada com o que o protótipo já cobre |
| 26/11/2026 | (este commit) | Operação é da Ordem de compra (decisão do dono) |
| 02/12/2026 | (commit de Tipos de serviço e Serviços) | Apontamento com `service_type_uuid`/`service_uuid` e rótulos "Tipo de serviço"/"Serviço" (como o oficial); "filtra pelo uso" sem objeto (Uso saiu) |
| 07/12/2026 | `098e66d` | Visualização com inputs; Apontamento conforme o Tipo de serviço (protótipo) e um apontamento de exemplo por tipo no ambiente de revisão |
| 07/12/2026 | (este commit) | Executado no app × validado no escritório (D1–D8): situações E/C/R, aba Execução, previsto × realizado, modal de validação, revisões no histórico, etiqueta "App" (protótipo) |
| 07/12/2026 | (este commit) | Nenhuma aba vazia: 14 apontamentos de demonstração completados, 3 novos (AP-0155 a AP-0157), tipo "Manutenção de Máquinas" e teste por aba (simulador, não portar) |
| 07/12/2026 | (este commit) | Abas opcionais (MO, Máquinas, Insumos, Ocorrências): na visualização somem quando o tipo não exige e não há lançamento; na edição continuam; regra em `visibleAppropriationTabs`, com teste; pendência de decisão resolvida |
| 28/12/2026 | (este commit) | Abas "não usa, opcional, obrigatória" pelo Tipo de serviço, também na edição; situação Interrompido (doc próprio) |

## Anexo: Web × App — catálogo de fluxos do GB CERNE APP (24/11)

Fonte: catálogo de fluxos do projeto GB CERNE APP no GB Manager (126 fluxos aprovados, versão v1). O app tem dois
aplicativos: **Administração (ADM)**, para o escritório, e **Operação (OPER)**, para o campo, que funciona sem internet
e envia tudo pela Sincronização. Os dois usam o mesmo banco do web.

| Tema | Web | App ADM | App OPER |
|------|-----|---------|----------|
| Ordem de Serviço | Fora do menu e das rotas | 1º ladrilho de Consultas: listar, criar em 7 etapas, cancelar, avaliar; indicadores na Visão geral | "Ordens de serviço" no Início, "Minhas OS", iniciar, checklist, problemas, anexos, concluir, histórico |
| Apontamento | Central › trabalho da equipe | Só consulta ("Apontamentos agrícolas") | Registro em 3 etapas e adição rápida; **só agrícola** |
| Solicitação e Ordem de compra | Central e Suprimentos | Não existe | Não existe |
| Recebimento | Confirma produto e serviço (na Ordem, protótipo) | Não existe | Não existe |

- **No app a OS é despacho de trabalho interno**, não contratação; com o fim da OS, o despacho passa ao Apontamento
  atribuído.
- **Concluir a OS não gera apontamento nem mexe em estoque**: os insumos da OS são planejamento; a baixa só acontece
  pelo Apontamento.
- **O Apontamento do app é só agrícola**; a OS aceitava Pecuária e Ambos (lote e categoria).
- **Não há compra no app**: quem está no campo não pede produto ou serviço de fora pelo celular.

**O Apontamento vai para o campo (decisão de 24/11), em 5 etapas:**

| Etapa | Quem | Onde | O que acontece |
|-------|------|------|----------------|
| 1. Planejar | Escritório | Web ou app Administração | Uso, local, serviço, data, **responsável** e o previsto. Fica **Aberto** |
| 2. Receber | Equipe | App Operação › Início | Aparece em "Para fazer" para o responsável |
| 3. Executar | Equipe | App Operação | Confirma ou corrige o realizado (quantidades, horímetro, insumos, produção, ocorrências, fotos); sem internet |
| 4. Enviar | Equipe | Sincronização | Volta ao escritório |
| 5. Fechar | Escritório | Web | **Finalizar** (estoque e produção) e **Apropriar** (custo na área ou no lote). Desde 07/12/2026, com "Exige validação" no Tipo de serviço, o que vem do app chega **Executado** e o escritório **valida** (o estoque baixa aqui), pede correção ou recusa |

**Uso Pecuária:** local = pasto, módulo ou curral; **lote** e **categoria**; sem cultura, safra e área utilizada;
serviços filtrados pelo uso; armazém de produção opcional. **Aproveita-se** a seção do Início, os botões "Iniciar" e
"Concluir" e a fila de envio da OS; o registro direto no campo (FLX-064, 065) continua.

**Onde o Apontamento usa Tipo de serviço e Serviço (web, desde 02/12/2026; antes operação e atividade):**
`AppropriationHeaderFields.tsx` (cascata `service_type_uuid` → `service_uuid`), `CreateOrUpdateAppropriation.tsx`,
`FinishAppropriation.tsx`,
`appropriation-form-mapper.ts`, `appropriation-schema.ts` e `appropriation-service.ts`. No app Operação, a Etapa 1 do
apontamento tem os mesmos dois seletores (FLX-064, 065, 141).
