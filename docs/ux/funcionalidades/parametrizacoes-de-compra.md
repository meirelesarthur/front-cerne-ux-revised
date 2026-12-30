# Parametrizações de compra (Fluxo de compra, Faixas de cotação e Alçadas de aprovação)

Atualizado em 29/12/2026 · Status: protótipo (não portar) + proposta para a API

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

- **29/12/2026 — O front oficial é a referência destas telas.** O que ele tem e este front não tinha:
  - **O último nível da alçada pode ter teto.** O limite digitado no nível de cima vale: acima dele não há alçada e a
    compra é **bloqueada** ("Acima da maior alçada"), até alguém cadastrar um nível que cubra o valor. O nível "sem
    limite" é opcional. A tela avisa os dois casos: de cima com teto (o que passa dele não segue) e de cima sem limite
    (aprova qualquer valor acima). Vale igual no simulador e nos dados de demonstração.
  - **Aprovação automática tem chave liga/desliga.** Desligada, toda compra vai para a alçada; o valor, o prazo e a
    contagem ficam guardados e voltam ao ligar. Ligar exige valor maior que zero.
  - **Trocar o perfil pede confirmação** ao salvar (de qual para qual, e que vale na hora para todas as fazendas).
  - **Sair com alteração não salva pede confirmação** ("Sair sem salvar?").
  - **Tipos de compra sem alçada** aparecem num aviso no Fluxo de compra e nas Alçadas (fora do perfil Simples).
  - **No perfil Simples**, aprovação automática e alçadas ficam guardadas e recolhidas ("Ver regras guardadas").
  - **Simulador:** pergunta também a **Origem** (Cotação ou Ordem avulsa) e **Quem pede**; a data é de hoje em diante;
    cada pessoa fora da compra aparece com o motivo; avisa quando a tela tem alteração não salva. Quem pede não dá a 1ª
    aprovação da própria compra quando outro aprovador da faixa pode começar.
  - **Histórico:** "Restaurar esta versão" nas Faixas e nas Alçadas grava uma versão nova, com vigência e motivo.
  - **A exceção "Reabrir" saiu** do Fluxo de compra: pedido encerrado ou cancelado não reabre.
- **08/12/2026 — No Fluxo de compra, o próprio fluxo é clicável (decisão do dono):** os três cartões com a linha de
  etapas (Simples, Padrão, Completo) são a escolha do perfil; clicar (ou Tab + setas/Espaço) escolhe. O escolhido fica
  com a borda verde; o perfil gravado tem a etiqueta **"Em uso"** e um perfil escolhido e ainda não salvo tem
  **"Selecionado"** — só passa a valer no "Salvar" do rodapé (o aviso "Ao salvar, o que está pendente segue no fluxo
  novo…" continua). Cada cartão mostra "Nome · legenda curta" ("Padrão · Cotação e aprovação") e a descrição longa
  do perfil no hint ao lado. Título da área: "Escolha como funciona o fluxo da sua fazenda", com subtítulo curto.
  ~~Seção separada "Perfil do fluxo" com outros três cartões~~ (substituída em 08/12/2026).
- **08/12/2026 — Áreas em caixa cinza (decisão do dono):** no Fluxo de compra, o bloco do fluxo (cartões + "Em
  qualquer perfil") e a **Aprovação** (título "Aprovação", a frase "Até o valor, somado no prazo, a ordem segue sem
  aprovador; acima dele, vai para o aprovador." visível, Valor · Prazo · Contagem lado a lado num cartão branco e a
  linha do período que entra na soma) ficam cada um numa caixa de fundo cinza claro (`SettingsPanel`), com os
  cartões brancos por dentro. ~~Título "Aprovação automática" com a frase no hint~~ (substituído em 08/12/2026).
- **07/12/2026 — Faixas contíguas, começando no centavo seguinte (decisão do dono):** a primeira faixa vai até o
  limite dela (ex.: "Até R$ 10.000,00"); a segunda **não começa nos R$ 10.000,00, começa em R$ 10.000,01**; e assim
  em todas ("De R$ 10.000,01 a R$ 50.000,00", "Acima de R$ 50.000,00"). Vale para todo rótulo de faixa do sistema:
  Faixas de cotação, Alçadas de aprovação, simulador, finalização da Cotação, aprovação e Ordem avulsa (uma regra só:
  `bandStart` em `purchaseParameters.ts`, usada por `bandLabel`). Nas Faixas de cotação, cada faixa mostra o campo
  **"De (valor)"**, só para leitura, com esse início.
- **07/12/2026 — As faixas se reorganizam pelo valor (decisão do dono):** se a pessoa põe numa faixa um limite abaixo
  do da primeira ou de qualquer outra, ao sair do campo (e ao salvar) as faixas mudam de lugar pela ordem do valor e
  todas se recalculam, cada uma começando um centavo acima da anterior; a tela avisa "Faixas reorganizadas pelo
  valor.". Limite repetido vira uma faixa só, com o mínimo de cotações da faixa que a pessoa acabou de mudar
  (`arrangeBands`). O simulador faz o mesmo ao gravar. As Alçadas já se reorganizavam assim (`approvalTierLevels.ts`).
  ~~"O limite da faixa N precisa ser maior que o da faixa anterior." ao salvar com limite fora de ordem~~ (substituída
  em 07/12/2026: a tela reorganiza; a mensagem só aparece se a reorganização não puder rodar, com limite vazio).
- **07/12/2026 — O simulador é um botão, não um pedaço da página (decisão do dono):** nas **Alçadas de aprovação** e
  no **Fluxo de compra**, a barra de ações do topo tem o botão **"Simular aprovação"**, que abre o simulador num painel
  lateral, com os mesmos campos e o mesmo resultado. Ao fechar, a tela fica só com os parâmetros; ao reabrir, o
  simulador começa limpo. Motivo: embutido, ele aumentava a rolagem e confundia, por ser tela de parâmetro. Faixas de
  cotação e Aprovadores não têm simulador. O simulador usa o que está **salvo** (alteração ainda não salva na tela não
  entra). Só com `FISCAL_PROTOTYPE`.
- **08/12/2026 — Resultado do simulador na caixa cinza (decisão do dono):** o resultado deixa o painel verde-escuro de
  resumo e usa a mesma caixa cinza com cartões brancos do Fluxo e da Aprovação (`SettingsPanel` + `SettingsPanelCard`):
  um cartão com a rota e o motivo, um com "Quem aprova" (faixa, aprovações necessárias e nomes) e um com o mínimo de
  cotações e a data das alçadas em vigor.
- **03/12/2026 — Onda F10 da fila fiscal (só com `FISCAL_PROTOTYPE`; ESP-24, T-17):**
  - **Simulador** ~~no Fluxo de compra, depois de "Quem aprova"~~ (substituída em 07/12/2026: botão "Simular
    aprovação" na barra de ações, regra acima): valor, data, tipo de operação e fazenda → se seria
    aprovada automaticamente e por quê, ou quem aprova (faixa, aprovações necessárias, aprovadores da faixa e quem
    fica de fora por não controlar a fazenda), o mínimo de cotações e de quando são as alçadas usadas. Usa as faixas e
    as alçadas **em vigor na data** e a **mesma decisão** do envio da Cotação e da Ordem avulsa (regra 6, aceite 2).
    A ciência do encarregado aparece à parte: **"ciência" não conta como aprovação** (regra do dono).
  - **Vigência e histórico** (regra 8; C-15 e C-04) nas Faixas de cotação e nas Alçadas: salvar pergunta "Vale a partir
    de" (padrão agora; data passada recusada) e o motivo (opcional). Com data futura, fica **agendada**: a tela mostra
    o que vale hoje e avisa "Há uma alteração agendada para <data>"; a Cotação e a Ordem usam o que está em vigor. Nas
    alçadas, o diálogo mostra as compras aguardando aprovação, que **seguem com a alçada de quando foram enviadas**
    (aceite 5). Cada gravação entra no histórico (embaixo da tela e no histórico geral) e pode ser restaurada.
  - ~~**Modelos por porte no estado vazio das Alçadas** (regra 9): sem nenhuma alçada, "Comece por um modelo" com
    Pequena, Média e Grande; "Usar este modelo" cria uma alçada por tipo de compra com as faixas do porte, sem
    aprovador (a pessoa escolhe quem aprova antes de salvar).~~ Substituída em 04/12/2026 (decisão do dono, presunção
    21): sem modelos. Sem nenhuma alçada, a tela mostra "Nenhuma alçada cadastrada." e "Adicionar alçada"; a pessoa
    cria cada alçada pelo tipo de operação, com os níveis na linha de cadastro acima da tabela (Até · Aprovadores ·
    Necessários · Adicionar), como no desenho de 02/12.
  - **Modo leitura:** sem `tenant-parameters_edit`, Faixas e Alçadas abrem em leitura, sem "Salvar" (critério geral
    5), com a explicação na dica do cabeçalho.
  - **A UI de Alçadas continua a tabela com os campos acima dela** (regra do dono; o desenho não mudou).
  - **Parâmetros SLA (ESP-26):** o item já saía do menu com o protótipo de compra (Onda 1, 01/12); agora o endereço
    antigo `/administrativo/sla` também não abre a tela: leva ao Fluxo de compra (aceite 1). Relatórios e Dashboards
    não foram tocados (ver "Parâmetros SLA" em "O que mudou").
- **02/12/2026 — Onda F1 da fila fiscal (só com `FISCAL_PROTOTYPE`):** Fluxo de compra, Faixas de cotação, Alçadas de
  aprovação e Aprovadores têm o link **"O que significa?"** no cabeçalho, que abre o glossário canônico (ESP-07, aceite
  4; [kit-fiscal.md](kit-fiscal.md)). O aviso das parametrizações (`ParameterNotice`) usa a mensagem de bloqueio do kit
  (`BlockNotice`, C-16), sem mudar o visual.
- **01/12 — Três parametrizações separadas:** Fluxo de compra, Faixas de cotação e Alçadas de aprovação, cada uma com a
  sua tela, no grupo "Parametrizações" de Suprimentos.
- **01/12 — Fluxo de compra:** perfil (Simples, Padrão, Completo) e aprovação automática por **valor + prazo +
  contagem** (decisão de 26/11, mantida). **Ao trocar o perfil, a tela avisa que o que está pendente segue no fluxo
  novo.**
- **02/12 — O perfil do fluxo é por contratante** (decisão do dono): um perfil por cliente, que vale para todas as
  fazendas dele. ~~Parametrizável por fazenda (reunião de 01/12)~~. A tela de Fluxo de compra diz "Um perfil por
  contratante: vale para todas as fazendas dele." Os aprovadores continuam por fazenda (cada um só vale nas fazendas
  que controla).
- **02/12 — A Ordem de compra avulsa acima da aprovação automática passa pela alçada** (decisão do dono), com a mesma
  regra da Cotação: tipo de operação da Ordem, faixa pelo **total financeiro da Ordem** (sem a bonificação), aprovadores
  da faixa que controlam a fazenda da Ordem, ordem pela hierarquia e 2ª aprovação pelo encarregado de quem aprovou. A
  avulsa nasce "Aguardando aprovação" e só fica ativa (aguardando a compra) quando aprovada; recusa com motivo. Sem
  ciência (a ciência é depois da cotação, e a avulsa não tem cotação). Dentro da aprovação automática, nasce direto; a
  soma do prazo da aprovação automática é uma só para Cotações e Ordens avulsas. Detalhe em
  [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md).
- **01/12 — O texto "Quem aprova" deixa de ser fixo:** o Fluxo de compra mostra as alçadas cadastradas, nível por nível,
  com o link para a tela delas. ~~Tabela fixa "Encarregado / Diretoria acima de R$ 100.000 / Ciência do gestor"~~.
- **01/12 — Faixas de cotação:** faixas livres de valor ("até X", "de X a Y", "acima de Z"; a pessoa adiciona e remove)
  e, em cada uma, o **mínimo de cotações respondidas**. **Sem o mínimo, a compra não avança** (a Cotação não gera as
  Ordens). Exemplo da reunião: até R$ 500, 1; de R$ 500 a R$ 2.000, 3. ~~"Cotação por faixa de valor" dentro da tela
  de fluxo, só com limites fixos e sem gravar~~.
- **01/12 — Alçadas de aprovação:** por **tipo de operação** (consumo, insumos, imobilizado, serviço…), as faixas de
  valor, **quem aprova** cada faixa e **quantos aprovadores são necessários** (~~2 = dupla ciência~~). Junta com o
  cadastro de Autorizadores (ver "Junção com Autorizadores").
- **02/12 — Fusão com Autorizadores** (detalhe em [aprovadores-e-alcadas-fusao.md](aprovadores-e-alcadas-fusao.md)):
  os aprovadores vêm da tela nova **Aprovadores** (Compras › Parametrizações; o menu Cadastros Base › Pessoas ›
  Autorizadores morre) e só valem nas **fazendas que controlam**; a **Ciência** do encarregado do solicitante é etapa
  própria do perfil Completo, depois da cotação, e **não conta como aprovação**.
- **02/12 — Dupla aprovação = o aprovador da faixa + o encarregado dele:** a 1ª aprovação é de um aprovador liberado
  da faixa (quem é encarregado de outro aprovador da faixa espera por ele); a 2ª, do encarregado de quem aprovou
  primeiro, mesmo fora da faixa; com N, sobe a cadeia. Numa faixa de 2 ou mais, todo aprovador precisa de encarregado
  vinculado (a tela de Alçadas não salva sem). Faixa de 1 necessário termina na 1ª aprovação.
- **02/12 — O valor que vale é o total escolhido ao finalizar:** a faixa de cotação (mínimo de cotações), a alçada e a
  aprovação automática são decididas pelo **total das escolhas** do "Finalizar e gerar ordens" (o fornecedor de cada
  item, o que vira Ordem). ~~O melhor preço de cada item~~ fica só como estimativa no detalhe da Cotação. Ex.: menor
  preço soma R$ 48 mil, mas o comprador escolhe um fornecedor mais caro e o total vai a R$ 55 mil → vale R$ 55 mil.
- **02/12 — Níveis da alçada como cadastro + tabela** (pedido do dono: "Deixaria um modelo tabela dentro de cada nível
  com os campos acima da tabela; cadastrou, cai pra tabela o valor e a pessoa (pode selecionar múltiplos; o sistema se
  resolve por trás e dá liberdade ao usuário)"). Interpretação do Atlas, aplicada no protótipo: dentro de cada alçada,
  uma **linha de cadastro** (Até (valor) · Aprovadores, seleção múltipla · Aprovadores necessários, padrão 1 ·
  "Adicionar") **acima da tabela dos níveis**. "Até" vazio = nível **sem limite** (o de cima); só existe um. Ao
  adicionar, o sistema **ordena pelo valor e recalcula as faixas**; valor que **já tem nível junta** os aprovadores
  nele (sem repetir pessoa) e fica com o "necessários" informado por último; ~~sem nível sem limite, o de cima continua
  aberto (como antes)~~ (Substituída em 29/12/2026 (front oficial): o limite do nível de cima vale). Editar carrega o nível nos campos ("Salvar nível" + "Cancelar"); remover recalcula as faixas.
  ~~Um cartão por nível com os três campos editáveis em linha e a lixeira~~.
- **01/12 — Na Cotação:** dentro da aprovação automática, as Ordens nascem direto; acima dela, a Cotação fica
  **"Aguardando aprovação"** com os aprovadores da alçada (tipo da Operação da Cotação + faixa do valor) e as Ordens só
  nascem quando o número necessário aprovar. Detalhe em [cotacao-de-compra.md](cotacao-de-compra.md).

### Premissas da Onda 6 (revisáveis, a confirmar com o dono)

- **P6-1 — Menu e permissão:** grupo `adm-sup-par` (o pai não navega; nó com `children`) com `adm-sup-flx`,
  `adm-sup-fxc` e `adm-sup-alc`, todos com as permissões do antigo "Fluxo da ordem de compra"
  (`PURCHASE_ORDER_PERMISSIONS`). Nenhuma permissão nova.
- **P6-2 — "O que está pendente segue no fluxo novo":** vale ao **salvar**; pendente = Cotações **Abertas ou Em
  análise** (passam ao perfil novo). Cotação "Aguardando aprovação" mantém a rodada em curso; Solicitações ainda não
  convertidas e Ordens não mudam; a Cotação direta nova nasce no perfil do Fluxo. No protótipo o perfil é **um só**
  (~~não por fazenda, ver pendência 1~~ — 02/12: é o perfil do contratante, a decisão do dono; a demonstração tem um
  contratante só). A Ordem avulsa (02/12) usa o perfil do Fluxo na hora de criar: no Simples, nasce sem aprovação.
- **P6-3 — Faixas:** cada faixa guarda só o limite de cima, **inclusive** ("até R$ 10.000" inclui R$ 10.000); a seguinte
  começa onde ela termina e a última é sempre aberta — por isso não há buraco nem sobreposição. Remover uma faixa junta
  com a de cima. Mínimo de cotações: inteiro de 1 ou mais. As mesmas faixas para todas as operações e fazendas.
- ~~**P6-4 — Dupla ciência no Completo:** a alçada diz quantos aprovam; no perfil **Completo** são pelo menos 2 quando
  a faixa tem 2 ou mais aprovadores (o 1º dá a ciência, o 2º aprova; a faixa de etapas mostra Ciência e depois
  Aprovação). Qualquer ordem entre os aprovadores da faixa.~~ Substituída em 02/12/2026: a Ciência é etapa própria (o
  encarregado do solicitante, sem aprovar) e a quantidade é a da faixa, em qualquer perfil; a ordem segue a
  hierarquia (ver acima). Simples: sem mínimo de cotações e sem aprovação.
- ~~**P6-5 — Valor da Cotação:** para a faixa de cotação e para o que a tela mostra, é o **melhor preço de cada item** (a
  sugestão do "Finalizar e gerar ordens"; sem preço por item, o menor total recebido). A aprovação automática e a
  alçada são decididas ao finalizar, pelo **total das Ordens escolhidas**.~~ Substituída em 02/12/2026 (regra vigente
  acima): tudo — faixa de cotação, alçada e aprovação automática — pelo **total escolhido** ao finalizar; o melhor
  preço de cada item é só a estimativa do detalhe ("estimativa; vale o total escolhido ao finalizar").
- **P6-6 — Aprovação automática:** a soma do prazo conta as Cotações finalizadas sem aprovador (por Cotação). Valor de
  demonstração **R$ 15.000 no mês, período fechado** (~~R$ 10.000, só na tela e sem gravar~~), para a Cotação direta
  **0023** (~~COT-0004~~; desde o objeto único de 02/12/2026, o código é o do pedido) (~R$ 11 mil) gerar direto e a
  Cotação da 0022 (~R$ 82 mil) ir para a alçada.
- **P6-7 — Recusa:** uma recusa encerra a rodada; a Cotação volta a "Em análise", não gera Ordens e pode ser finalizada
  de novo (nova rodada). O histórico guarda todas as decisões, com o motivo.
- **P6-8 — Sem alçada para o tipo:** a Cotação acima da aprovação automática **não finaliza** e diz qual tipo falta
  cadastrar. Pedem alçada os tipos de **entrada que geram financeiro** (bonificação, não).
- **P6-9 — Quem decide:** no protótipo, "Aprovar como <pessoa>" para quem está na vez (02/12: 1ª por um aprovador
  liberado da faixa; na dupla aprovação, a 2ª pelo encarregado de quem aprovou; ~~qualquer aprovador da faixa que
  ainda não decidiu~~); na API, é o usuário logado, conferido contra a alçada e a vez.
- ~~**P6-10 — Aprovadores de demonstração:** as 5 pessoas fixas do mock (João — Encarregado, Ana — Gerente da fazenda,
  Marina — Diretoria, Carlos — Comprador, Usuário UX).~~ Substituída em 02/12/2026: os aprovadores são os registros da
  tela Aprovadores (dados de demonstração com CRUD em memória). Não se lê `/request-authorizers` (no modo demonstração
  ele vem do mock sintético, com nomes aleatórios).

### Premissas da onda F10 (revisáveis; quem decide entre parênteses)

- **PF10-4 (produto):** gravar com "vale a partir de" igual ou anterior a uma alteração agendada **substitui** a
  agendada (o diálogo avisa antes: "Há uma alteração agendada para <data>. Gravar com data até lá substitui o
  agendado."). Só existe uma alteração agendada por parametrização.
- ~~**PF10-5 (produto, com a equipe de operação):** os valores dos modelos por porte — Pequena: até R$ 5.000 com 1
  aprovação, acima também 1; Média: até R$ 10.000 e até R$ 50.000 com 1, acima 2; Grande: até R$ 20.000 com 1, até
  R$ 100.000 e acima 2 (`tierSizeTemplate`).~~ Decidida em 04/12/2026: os modelos saíram (presunção 21).
- **PF10-12 (produto):** mudar as faixas ou as alçadas não mexe nas compras já enviadas: a Cotação e a Ordem avulsa
  aguardando aprovação seguem com a alçada de quando foram enviadas (o diálogo de salvar as alçadas mostra quantas
  são).

### Junção com Autorizadores (`cad-pes-aut`) — como fica no produto

**02/12/2026: aplicada no protótipo** — tela Aprovadores e regras em
[aprovadores-e-alcadas-fusao.md](aprovadores-e-alcadas-fusao.md); a tabela abaixo é a proposta que a originou
(a condicional foi decidida: substituída pelo tipo de operação da alçada).

O cadastro de Autorizadores (Cadastros › Pessoas, `/cadastros-base/autorizadores`, `RequestAuthorizer` na API) **já
guarda quem aprova**: `user`, `is_active`, `farms[]` (fazenda e **nível** 1–4), `max_value` (alçada máxima),
`number_quotes` (nº de cotações), `expense_organizer`, `is_conditional` e `rules[]` (condição por tipo de chamado).
Proposta (a tela de produção **não foi apagada**):

| Hoje no Autorizador | No produto final |
|---|---|
| `user`, `is_active`, `farms[].farm_uuid` | **Ficam:** quem pode aprovar e em quais fazendas. A lista de aprovadores das Alçadas = autorizadores ativos da fazenda da Cotação. |
| `max_value` e `farms[].level` | **Saem** para as Alçadas: a faixa de valor e o nível passam a ser da alçada (tipo de operação × faixa), não da pessoa. |
| `number_quotes` | **Sai** para as Faixas de cotação (o mínimo é da faixa de valor, não do aprovador). |
| `is_conditional` + `rules[]` (tipo de chamado) | **A decidir** (pendência 4): o "tipo de chamado" da Solicitação virou ~~"Produto ou serviço" e~~ a Operação (decisão do dono de 02/12/2026: a Operação é o "tipo" da Solicitação e da Cotação); a condição tende a ser substituída pelo tipo de operação da alçada. |
| `expense_organizer` | Fica (não é alçada). |

## O que mudou

### Igual ao front oficial (protótipo, não portar, 29/12/2026)

- **Regras puras:** `parametrizacoes/purchaseParameters.ts` (teto do último nível; caminho `aboveLimit` em
  `finishDecision`; `isBlockedRoute` diz quais caminhos bloqueiam), `parametrizacoes/approvalTierLevels.ts`
  (`closedTopLimit`, `openTopFrom`), `parametrizacoes/approvers.ts` e `src/utils/approvalSimulator.ts` (Origem, Quem pede e
  motivo de cada pessoa fora da compra), `Solicitacao/prototype/autoApprovalWindow.ts` (chave da aprovação automática).
- **Telas:** `PurchaseOrderFlowSettings.tsx` (chave, confirmação da troca de perfil, regras guardadas no Simples),
  `parametrizacoes/ApprovalTiersSettings.tsx` e `ApprovalRuleLevels.tsx` (avisos do nível de cima),
  `parametrizacoes/ApprovalSimulatorSection.tsx` e `ApprovalSimulatorButton.tsx`, `parametrizacoes/ParameterVersioning.tsx`
  (restaurar versão) e `parametrizacoes/TypesWithoutRuleNotice.tsx` (novo, sobre o `BlockNotice` do kit).
- **Peças comuns:** `src/components/ConfirmLeaveDialog.tsx` (novo: confirmação ao sair sem salvar) e a prop opcional
  `renderAction` em `src/components/ui/ChangeHistory.tsx` e `src/pages/Fiscal/prototype/RecordHistory.tsx` (ação por
  versão no histórico).
- **Dados de demonstração:** `src/mocks/dev-api/handlers/purchaseParametersDemo.ts` aplica as mesmas recusas da tela.
- **Textos (3 idiomas + tipos):** `languageRequestPurchases.ts` (`settings`, `approvalTiers`) e `languageGovernance.ts`
  (`simulator`). No simulador, "Data da compra" virou **"Data prevista da compra"** e "Gera a ordem direto" virou **"Sem
  aprovação"**; "Histórico de aprovações" virou **"Histórico de decisões"**.

### Fluxo clicável e áreas em caixa cinza (protótipo, não portar; peças do kit portáveis, 08/12/2026)

- **Fluxo de compra** (`src/pages/Administrativo/OrdensCompra/PurchaseOrderFlowSettings.tsx`): os cartões do fluxo
  viram um `RadioCardGroup` (novo no kit) com o `StepTrack` no corpo; etiqueta `StatusTag` "Em uso" (verde quando é
  também o escolhido, cinza quando a pessoa escolheu outro) e "Selecionado" (verde) no escolhido não salvo. Sai a
  seção "Perfil do fluxo". O fluxo e a aprovação ficam em duas caixas `SettingsPanel` (novo); os campos da aprovação
  num `SettingsPanelCard` branco. "Quem aprova" continua como estava, abaixo.
- **Kit:** `src/components/ui/RadioCardGroup.tsx` (cartões de escolha única com corpo livre, `radiogroup`/`radio`,
  setas e Espaço) e `src/components/ui/SettingsPanel.tsx` (`SettingsPanel` + `SettingsPanelCard`); token semântico
  `settingsPanelBG` em `src/styles/theme/semantic/{light,dark}.ts` e `src/@types/theme.d.ts`.
- **Textos (3 idiomas + tipo `module-request-purchases`):** `settings.flowTitle` passa a "Escolha como funciona o fluxo
  da sua fazenda"; novos `flowSubtitle` e `pendingSelection` ("Selecionado"); `approvalTitle` passa a "Aprovação";
  sai `profileTitle` (o `profileHint` foi para o hint da área, junto do `flowHint`; `profiles` vai para o hint de
  cada cartão).

### Simulador em botão e painel lateral (protótipo, não portar, 07/12/2026)

- **Alçadas de aprovação** (`src/pages/Administrativo/OrdensCompra/parametrizacoes/ApprovalTiersSettings.tsx`): botão
  "Simular aprovação" na barra de ações do topo (`headerActions` do `FormContainer`), antes de "O que significa?".
  Aparece também para quem só consulta (simular não altera nada).
- **Fluxo de compra** (`src/pages/Administrativo/OrdensCompra/PurchaseOrderFlowSettings.tsx`): sai a seção "Simular
  aprovação" do fim da página; entra o mesmo botão na barra de ações do topo.
- **Botão e painel** (`parametrizacoes/ApprovalSimulatorButton.tsx`, novo): `Button` + `SidePanel` do kit (tamanho
  `lg`), título "Simular aprovação" com a explicação no `HintIcon`. O corpo é o `ApprovalSimulatorSection.tsx` de
  sempre, agora numa coluna só (campos, "Simular" e o `SummaryPanel` do resultado embaixo). Fecha pelo X ou Esc.
- Textos: nenhum novo (usa `governance.purchase.simulator` e o "Fechar" do `SidePanel`). Sem peça nova no kit.

### Onda F10 da fila fiscal (protótipo, não portar, 03/12/2026)

- **Fluxo de compra** (`PurchaseOrderFlowSettings.tsx`): ~~seção nova "Simular aprovação" (`Section` com hint)~~
  (substituída em 07/12/2026 pelo botão, acima), com
  `parametrizacoes/ApprovalSimulatorSection.tsx` (novo): `MaskedInput` (valor), `Input` de data, `Select` de tipo de
  operação e de fazenda, "Simular" e o resultado no `SummaryPanel` do kit (caminho, prazo da aprovação automática,
  quem aprova, fora desta fazenda, ciência à parte, mínimo de cotações, "Alçadas em vigor desde").
- **Faixas de cotação** (`QuoteBandsSettings.tsx`) e **Alçadas** (`ApprovalTiersSettings.tsx`): "Salvar" abre
  `ParameterSaveDialog` (em `parametrizacoes/ParameterVersioning.tsx`, novo, sobre o `ChangeSaveDialog` do kit, com a
  dica de vigência que fala de compras e sem a linha "Notas já emitidas não mudam"); o aviso da alteração agendada no
  topo (`ScheduledNotice`, `BlockNotice`); o histórico embaixo (`ParameterHistory`, peça C-04). Depois de gravar com
  data futura, o formulário volta ao que vale hoje. Sem `tenant-parameters_edit`: campos, "Adicionar faixa",
  lixeiras e a linha de cadastro dos níveis desabilitados (`fieldset`), sem "Salvar", e o `HintIcon` no cabeçalho.
- ~~**Alçadas — estado vazio:** "Comece por um modelo" (`RequestTabHeader` com hint + `ChoiceCardGroup` com os três
  portes + "Usar este modelo"), só com a flag, para quem pode editar.~~ Retirado em 04/12/2026 (presunção 21), com
  `tierSizeTemplate`, `TIER_SIZE_TEMPLATES`, o teste deles e os textos `governance.purchase.templates` (3 idiomas e
  tipo).
- **Regras puras:** ~~`tierSizeTemplate` e `TIER_SIZE_TEMPLATES` em `purchaseParameters.ts` (com teste)~~ (retirados
  em 04/12/2026); `src/utils/approvalSimulator.ts` (novo, com teste: a soma da aprovação automática no prazo que termina na data, a
  versão em vigor e a mesma `finishDecision`); `versionInForce`/`addVersion` em `changeLogRules.ts`.
- **Serviço** (`purchaseParametersService.ts`): `VersionMeta` (motivo e vigência) no PUT das faixas e das alçadas;
  `fetchParametersSchedule` e `simulateApprovalRoute`.
- **Dados de demonstração** (não portar): `purchaseParametersDemo.ts` guarda as versões com vigência e grava no
  histórico (a semente: a dupla aprovação acima de R$ 50.000 em insumos vale desde 28/11/2026, alterada por Marina
  Duarte); `GET /prototype/purchase-parameters/schedule`. `purchaseOrdersDemo.ts`:
  `GET /prototype/purchase-orders/approval-simulation` e as compras aguardando aprovação com quem está na vez.
- **Textos:** `languageGovernance.ts` (PT, EN, ES) + tipo `module-governance`, bloco `governance.purchase`
  (`simulator`, `effective`, `templates`).

### Parâmetros SLA (ESP-26)

- `src/router/index.tsx`: com `FISCAL_PROTOTYPE`, `/administrativo/sla` redireciona ao Fluxo de compra. O item do
  menu já saía com `PURCHASE_ORDER_PROTOTYPE` (Onda 1). A tela de produção não foi apagada.
- **Não tocado (regra do dono):** em Relatórios, "Relatório SLA" (`rel-sup-sla`, `/relatorios/suprimentos`) continua
  e abre; o painel de Suprimentos (`/dashboards/suprimentos`) abre (aceite 3, conferido no navegador). Na lista de
  Solicitações, a etiqueta "Atrasada" (pela previsão de entrega, `Solicitacao/index.tsx`) e a ação de linha
  "Relatório SLA" continuam: ver Pendências de decisão.

### Onda F1 da fila fiscal (protótipo, não portar, 02/12/2026)

- `GlossaryLink` (kit) no `headerActions` de `PurchaseOrderFlowSettings.tsx`, `QuoteBandsSettings.tsx` e
  `ApprovalTiersSettings.tsx` e ao lado de "Novo" em `ApproversList.tsx`, com `FISCAL_PROTOTYPE`.
- `ParameterNotice` (`ApprovalRoundPanel.tsx`) passa a renderizar o `BlockNotice` do kit (fonte única; mesmo visual).

### Menu e rotas (protótipo)

- Compras › **Parametrizações** (`adm-sup-par`, ícone de ajustes): **Fluxo de compra** (`adm-sup-flx`,
  `/administrativo/ordens-de-compra/parametros`; ~~"Fluxo da ordem de compra"~~), **Faixas de cotação** (`adm-sup-fxc`,
  `/parametros/faixas-de-cotacao`) e **Alçadas de aprovação** (`adm-sup-alc`, `/parametros/alcadas`). Textos do menu e
  das centrais nos 3 idiomas (`languageSidebar.ts`, `languageSidebarDescriptions.ts`).
- **02/12 (fusão):** item novo **Aprovadores** (`adm-sup-apr`, `/parametros/aprovadores`, antes de Alçadas), com as
  permissões de `request-authorizers_*`; Cadastros Base › Pessoas › Autorizadores (`cad-pes-aut`) sai do menu e a rota
  redireciona. Detalhe em [aprovadores-e-alcadas-fusao.md](aprovadores-e-alcadas-fusao.md).

### Fluxo de compra

- Ficou só: o diagrama dos perfis, o **perfil** (~~3 cartões~~; desde 08/12/2026 o próprio diagrama é a escolha —
  ver "Fluxo clicável e áreas em caixa cinza") e a **aprovação automática** (valor, prazo, contagem e a
  frase da janela). Ao escolher um perfil diferente do gravado, aviso: "Ao salvar, o que está pendente segue no fluxo
  novo: as cotações abertas ou em análise passam ao perfil X."
- **"Quem aprova"** (tabela do kit): tipo de operação, nível, valor ("Até…", "De… a…", "Acima de…"), quem aprova e
  "necessários" ("2 aprovação(ões)"; ~~"2 de 2"~~, 02/12), lido das Alçadas; botões "Abrir as alçadas de aprovação" e
  (02/12) "Abrir os aprovadores".
- **02/12 — Perfil Completo:** "Cotação, ciência do encarregado do solicitante e aprovação" (~~"dupla ciência (ciência
  e aprovação)"~~) e, no diagrama, "Ciência do encarregado do solicitante depois da cotação…".
- **02/12 — Perfil por contratante (decisão do dono):** a dica do perfil diz "Um perfil por contratante: vale para todas
  as fazendas dele. Escolha quanto controle a empresa quer em cada compra." (~~"…quanto controle a fazenda quer…"~~); o
  Simples fala em "operações pequenas" (~~"fazendas pequenas"~~). O "Quem aprova" diz que a cotação **e a ordem avulsa**
  vão para a alçada acima da aprovação automática. 3 idiomas.
- Saíram ~~"Cotação por faixa de valor"~~ e ~~"Níveis de alçada" (tabela fixa)~~ (e as chaves i18n `quotesTitle`,
  `quotesHint`, `quotesColumn`, `upTo`, `between`, `above`, `noQuote`, `levelsTitle`, `whenColumn`, `levels`,
  `levelWhen`; `upTo`/`between`/`above` foram para `prototype.parameters`).
- "Salvar" **grava** nos dados de demonstração (`PUT /prototype/purchase-parameters/flow`). ~~Só mostrava o aviso~~.

### Faixas de cotação

- Lista de faixas (`RepeaterList` do kit): "Faixa N · Até R$ X" com o início ("De (valor)", só leitura, `FieldNote`
  do kit; desde 07/12/2026), o limite ("Até (valor)") e o "Mínimo de cotações respondidas"; a última diz "Última
  faixa: sem teto". "Adicionar faixa" entra antes da última com o dobro do último limite; a lixeira remove e junta com
  a vizinha.
- Desde 07/12/2026: ao sair do "Até" e ao salvar, as faixas se reorganizam pelo valor (`arrangeBands`, com o aviso
  "Faixas reorganizadas pelo valor." por `toaster.info`); o rótulo "De … a …" começa no centavo seguinte (`bandStart`
  em `bandLabel`, `purchaseParametersService.ts`, e no texto do histórico do simulador, `purchaseParametersDemo.ts`).
- Ao salvar, valida: limite maior que zero; mínimo de 1 ou mais (a mensagem diz qual faixa). Grava em
  `PUT /prototype/purchase-parameters/quote-bands`, que também reorganiza.

### Alçadas de aprovação

- Um cartão por alçada: **Tipo de operação** (~~só os de entrada que geram financeiro~~; desde 02/12/2026, com a lista
  fixa de tipos, só os de **compra** — entrada com "Uso da compra", `isPurchaseType` — que geram financeiro, para
  Devolução de venda não entrar; sem repetir; ver [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md)), "Remover alçada" e os
  níveis (`RepeaterList`): limite, **Aprovadores** (seleção múltipla; 02/12: os ativos do cadastro de Aprovadores,
  ~~"Nome — papel"~~) e **Aprovadores necessários** (~~"2 = dupla ciência"~~; 02/12: "A 1ª é de um aprovador da faixa; a
  2ª em diante, do encarregado de quem aprovou"). "Adicionar alçada" pega o primeiro tipo livre.
- Validação ao salvar: tipo escolhido e sem repetir, faixas válidas, ao menos um aprovador e necessários de 1 ou mais
  (~~até o nº de aprovadores~~, 02/12) — a mensagem diz alçada e nível; e (02/12) **todo aprovador de faixa com 2 ou
  mais precisa de encarregado vinculado** (mensagem por pessoa e botão "Abrir a ficha de <pessoa>"). Grava em `PUT
  /prototype/purchase-parameters/approval-rules` (o servidor simulado confere as mesmas regras).
- Bloco "De onde vêm os aprovadores" abre a tela **Aprovadores** (02/12; ~~Autorizadores~~).
- **02/12 (decisão do dono):** a dica e o vazio dizem que a alçada vale também para a **ordem avulsa** ("Sem alçada, a
  cotação acima da aprovação automática não finaliza e a ordem avulsa não é criada."). 3 idiomas.
- **02/12 — Níveis como cadastro + tabela** (pedido do dono; `ApprovalRuleLevels.tsx`, regras puras em
  `approvalTierLevels.ts` com teste). ~~Cada nível era um cartão (`RepeaterList`) com Até (valor), Aprovadores e
  Aprovadores necessários editáveis em linha e a lixeira; a última faixa dizia "Última faixa: sem teto"~~. Agora, em
  cada alçada:
  - **Linha de cadastro** em cima: **Até (valor)** (`MaskedInput` moeda; vazio = "Sem limite"; dica no ícone do rótulo:
    "Deixe vazio para o nível sem limite (o de cima; só existe um).") · **Aprovadores** (`Select` múltiplo, só os ativos;
    várias pessoas de uma vez) · **Aprovadores necessários** (`MaskedInput` inteiro, padrão 1; a dica de antes foi para o
    ícone do rótulo) · **"Adicionar"**. Linha inválida não entra e diz por quê ("Escolha ao menos um aprovador.", "Informe
    quantos precisam aprovar (1 ou mais).", "O limite precisa ser maior que zero (ou deixe vazio para sem limite).").
    Frase fixa embaixo: "Cadastrou, cai na tabela: os níveis se ordenam pelo valor e as faixas se recalculam…".
  - **"O sistema se resolve por trás":** ordena os níveis pelo valor (sem limite por último) e recalcula as faixas
    ("Até R$ 10.000,00" / "De R$ 10.000,00 a R$ 50.000,00" / "Acima de R$ 50.000,00"); valor que já tem nível
    (inclusive "sem limite") **junta** os aprovadores nele, sem repetir pessoa, e fica com o "necessários" informado
    agora — a tela avisa "Esse valor já tinha nível: os aprovadores foram juntados no nível N.". ~~Sem nível sem limite, o
    de cima continua aberto (modelo de `normalizeBands`, inalterado para `finishDecision`, Cotação e Ordem avulsa); a
    tela avisa "O nível de cima fica sempre aberto: o limite de R$ X do nível N só passa a valer quando houver um nível sem
    limite" e o salvar grava o de cima aberto (como o servidor).~~ Substituída em 29/12/2026 (front oficial): o limite
    do nível de cima vale e é gravado; acima dele a compra é bloqueada.
  - **Tabela dos níveis** (`SimpleTable` do kit, coluna Nível fixa e larguras mínimas, rola na horizontal no celular):
    **Nível** · **Faixa** · **Aprovadores** (um nome por linha; inativo "(inativo)"; sem etiquetas) · **Necessários** ·
    **Ações** (`IconButtonTable` do kit com os ícones `edit` e `delete` e dica). Alçada sem nível: "Nenhum nível nesta
    alçada. Cadastre o primeiro nos campos acima." (o salvar acusa "A alçada N precisa de ao menos uma faixa.").
    "Adicionar alçada" nasce sem nível (~~com uma faixa aberta sem aprovador~~).
  - **Editar** carrega o nível nos campos de cima (o botão vira **"Salvar nível"** + **"Cancelar"**; a linha mostra "em
    edição"). Salvar a edição = tirar o nível e adicionar de novo: mesmo valor troca aprovadores e necessários; valor de
    outro nível junta com ele; valor novo muda o nível de lugar. Com um nível em edição, o "Salvar" da tela não grava
    ("Alçada N: salve ou cancele a edição do nível antes de salvar."). **Remover** tira da tabela e recalcula as faixas.
  - **Avisos na linha do nível**, embaixo do nome da pessoa, com o link **"Abrir a ficha"**: falta de encarregado na
    dupla aprovação ("Precisa de um encarregado vinculado: este nível exige dupla aprovação."; com 3 ou mais, "Precisa de
    N encarregados em cadeia…") — **bloqueia o Salvar** da tela, como antes (mensagem do rodapé igual à de antes);
    aprovador **inativo** ("Inativo: não aprova enquanto estiver inativo.") e **sem fazenda** ("Sem fazenda: não vale em
    nenhuma cotação.") — só avisam. ~~Quadro amarelo embaixo da tela, depois de tentar salvar, uma linha por pessoa com o
    botão "Abrir a ficha de <pessoa>"~~.
  - "Necessários" segue a validação de hoje: inteiro de 1 ou mais e, com 2 ou mais, todo aprovador do nível precisa da
    cadeia de encarregados (`tierMissingSupervisor`, a mesma regra de `tiersMissingSupervisor` e do servidor simulado).
  - Textos novos nos 3 idiomas + tipo (`approvalTiers`: `noLimitPlaceholder`, `limitTooltip`, `addLevel`, `saveLevel`,
    `entryHint`, `columns`, `levelsAriaLabel`, `editing`, `editLevel`, `removeLevel`, `noLevels`, `merged`,
    `openTopHint`, `openFile`, `draftErrors`, `issues`, `errors.editing`).

### Ajuste visual (sobra da Onda 5)

- Etiqueta **"Bonificação"** da Ordem: `Badge` do kit na variante `info` (azul claro). ~~`StatusTag` com `blue.600`, o
  mesmo token da situação 7 (verde no tema)~~.

### Arquivos

| Peça | Onde |
|---|---|
| Regras puras (faixa de um valor, validação das faixas, adicionar/remover, mínimo de cotações, alçada de um valor, quantos aprovam, decisão ao finalizar, progresso da aprovação; 02/12: plano pelo total escolhido, faixas sem encarregado, vez de aprovar, ciência, transições) | `src/pages/Administrativo/OrdensCompra/parametrizacoes/purchaseParameters.ts` (com teste) |
| Cadastro de Aprovadores (02/12) | `parametrizacoes/approvers.ts` (com teste), `ApproversList.tsx`, `ApproverForm.tsx` |
| Níveis da alçada como cadastro + tabela (02/12): adicionar/juntar/ordenar/remover/editar, faixas recalculadas, avisos por nível | `parametrizacoes/approvalTierLevels.ts` (com teste), `parametrizacoes/ApprovalRuleLevels.tsx`; `tierMissingSupervisor` em `purchaseParameters.ts` |
| Caminhos, chaves e chamadas; texto de uma faixa | `OrdensCompra/parametrizacoes/purchaseParametersService.ts` |
| Telas | `OrdensCompra/PurchaseOrderFlowSettings.tsx` (Fluxo de compra), `parametrizacoes/QuoteBandsSettings.tsx`, `parametrizacoes/ApprovalTiersSettings.tsx` (+ `ApprovalRuleLevels.tsx`) |
| Na Cotação | `Cotacoes/prototype/QuotationApprovalPanel.tsx`, `QuotationEntityDetail.tsx`, `FinishQuotationDialog.tsx`, `quotationEntity.ts`, `quotationEntityRules.ts`; etapas em `Solicitacao/prototype/purchaseOrderSteps.ts` |
| Dados de demonstração | `src/mocks/dev-api/handlers/purchaseParametersDemo.ts` (novo: parâmetros, pessoas e rotas), `purchaseOrdersDemo.ts` (Cotação: valor, faixa, alçada, rodada de aprovação, `approve`/`reject`), `fiscalOperationsDemo.ts` (`DEMO_OPERATION_TYPE`, `demoOperationTypeOf`) |
| Menu, permissão, rotas | `config/v2/navigationTree.ts`, `navigationPermissions.ts`, `router/index.tsx` |
| i18n | `languageRequestPurchases.ts` (3 idiomas: `settings`, `parameters`, `quotationEntity`) + tipo `module-request-purchases`; `languageSidebar*.ts` (3 idiomas) |
| Kit | `FormContainer`, `RepeaterList` (Faixas de cotação), `SimpleTable` (02/12: também os níveis das Alçadas), `IconButtonTable` + `Icon` (`edit`, `delete`, `warning`), `StatusTag`, `Badge`, `MaskedInput`, `Select` (múltiplo), `StepTrack`, `RadioCardGroup` e `SettingsPanel` (08/12) |

### Dados de demonstração

- **Fluxo:** perfil Padrão; aprovação automática R$ 15.000, mensal, período fechado.
- **Faixas de cotação:** até R$ 10.000 → 1; de R$ 10.000 a R$ 50.000 → 2; acima de R$ 50.000 → 3.
- **Alçadas:** Compra de insumos — até R$ 10.000: João (1); até R$ 50.000: João ou Marina (1; com a Marina
  encarregada do João, quem aprova é o João); acima: **João, Carlos e Beatriz, 2 aprovações** (02/12; a 2ª do
  encarregado de quem aprovou: João → Marina, Carlos → Ana; ~~Marina e João (2 de 2)~~). Compra para consumo — até R$
  20.000: João; acima: Ana ou Marina (1). Serviço tomado — qualquer valor: Ana. Imobilizado e Frete sem alçada.
- **Aprovadores (02/12):** ver a tabela em [aprovadores-e-alcadas-fusao.md](aprovadores-e-alcadas-fusao.md).
- Na Cotação (02/12/2026, objeto único: o código é o do pedido; ~~COT-0002, COT-0004~~): a **0013** (R$ 108.800, 2
  respondidas) não finaliza (o total escolhido exige 3 — 02/12: o "Finalizar" abre e o diálogo bloqueia); a **0023**
  (direta, R$ 11.112, consumo) gera direto; a 0022 (R$ 82.270,50, insumos; 02/12: perfil Completo) passa pela ciência do
  João e pede 2 aprovações (João ou Carlos, depois o encarregado de quem aprovou).

## Como validar

- **Igual ao front oficial (29/12/2026; conferido só por testes, falta conferir no navegador):**
  1. Fluxo de compra: desligar "Aprovação automática" → "Toda compra vai para a alçada de aprovação."; ligar de novo → o
     valor guardado volta. Escolher outro perfil e "Salvar" → pede confirmação. Mudar algo e sair → "Sair sem salvar?".
     Imobilizado e Frete aparecem em "Tipos de compra sem alçada".
  2. Alçadas: numa alçada, deixar o nível de cima com limite e salvar; no simulador, um valor acima dele →
     "Acima da maior alçada".
  3. Simulador: trocar Origem e Quem pede; data de ontem → "Escolha hoje ou uma data futura.".
  4. Histórico das Faixas ou das Alçadas: "Restaurar esta versão" → a versão restaurada entra como gravação nova.
  5. Testes: `npx vitest run src/pages/Administrativo/OrdensCompra/parametrizacoes src/utils/approvalSimulator.test.ts src/mocks/dev-api/handlers/purchaseParametersDemo.test.ts src/pages/Administrativo/Solicitacao/prototype/autoApprovalWindow.test.ts`.
- **Fluxo clicável (08/12/2026):** `/administrativo/ordens-de-compra/parametros` (1440 px, `responsavel.fiscal@cerne-demo.test`,
  qualquer senha). Caixa cinza com "Escolha como funciona o fluxo da sua fazenda"; Padrão com borda verde e "Em uso".
  Clicar Simples → borda verde vai para Simples com "Selecionado", Padrão fica com "Em uso" cinza e aparece o aviso
  "Ao salvar…". Teclado: Tab entra no escolhido, setas trocam. Clicar Completo e "Salvar" → Completo com "Em uso" e
  sem aviso (volte para Padrão e salve). Abaixo, caixa "Aprovação" com a frase visível e Valor · Prazo · Contagem num
  cartão branco. Testes: `npx vitest run src/pages/Administrativo/OrdensCompra`.
- **Onda F10 (03/12/2026, com `FISCAL_PROTOTYPE`):**
  1. **Simulador** (desde 07/12/2026 pelo botão): Alçadas de aprovação (`/administrativo/ordens-de-compra/parametros/alcadas`)
     ou Fluxo de compra › botão "Simular aprovação" no topo → abre o painel lateral; a página não tem mais a seção do
     simulador. No painel: R$ 60.000, Compra de insumos, Fazenda Santa Rita, hoje →
     "Vai para a alçada", faixa "Acima de R$ 50.000,00", 2 aprovações, João e Carlos, Beatriz "Fora desta fazenda",
     mínimo de 3 cotações. É o mesmo que a Cotação faria ao enviar (aceite 2).
  2. **Vigência:** Faixas de cotação, faixa 2 com mínimo 3, "Salvar" → "A partir de uma data" (amanhã) → a tela avisa
     "Há uma alteração agendada…" e continua mostrando o que vale hoje; o histórico embaixo mostra antes, depois,
     autor, "Passa a valer em" e o motivo. Salvar de novo com data até a agendada: o diálogo avisa que substitui.
  3. **Alçadas:** "Salvar" mostra "1 compra aguardando aprovação segue com a alçada de quando foi enviada" (aceite 5)
     e a dica de vigência fala de compras. Com data de amanhã, o simulador com a data de amanhã já usa a alçada nova
     ("Alçadas em vigor desde" amanhã).
  4. **Estado vazio:** remover todas as alçadas → "Nenhuma alçada cadastrada." e "Adicionar alçada", sem modelos
     (presunção 21, 04/12/2026).
  5. **Leitura:** entrar como `contador@cerne-demo.test` e abrir Faixas e Alçadas: tudo desabilitado, sem "Salvar".
  6. **SLA:** abrir `/administrativo/sla` → Fluxo de compra; o menu de Suprimentos não tem "Parâmetros SLA"; Relatórios
     › Compras › Relatório SLA e Dashboards › Suprimentos abrem.
  7. Testes: `npx vitest run src/utils/approvalSimulator.test.ts src/mocks/dev-api/handlers/purchaseParametersDemo.test.ts src/pages/Administrativo/OrdensCompra/parametrizacoes/purchaseParameters.test.ts`.
  8. Conferido no navegador em 03/12/2026: passos 1 a 6.

0. (02/12, onda F1, com `FISCAL_PROTOTYPE`) Fluxo de compra (`/administrativo/ordens-de-compra/parametros`): "O que
   significa?" no cabeçalho abre o glossário. Conferido no navegador em 02/12/2026.
1. Menu Compras › **Parametrizações** com Fluxo de compra, Faixas de cotação e Alçadas de aprovação.
2. **Faixas de cotação:** as 3 faixas, com "De (valor)" R$ 0,00, R$ 10.000,01 e R$ 50.000,01 e a faixa 2 como "De
   R$ 10.000,01 a R$ 50.000,00"; "Adicionar faixa" cria "De R$ 50.000,01 a R$ 100.000,00" e a última vira "Acima de
   R$ 100.000,00"; remover a última volta a 3 (a 3ª fica "Acima de R$ 50.000,00"). Pôr R$ 5.000,00 no "Até" da faixa
   2 e sair do campo: aviso "Faixas reorganizadas pelo valor.", a faixa vai para o começo ("Até R$ 5.000,00", com o
   mínimo dela) e a seguinte passa a "De R$ 5.000,01 a R$ 10.000,00". Pôr na faixa 2 o mesmo limite da 1: as duas
   viram uma. "Salvar" → "Parâmetros salvos". Na Alçada, a tabela mostra "De R$ …,01 a …" também.
3. **Alçadas:** as 3 alçadas, cada uma com a linha de cadastro e a tabela dos níveis (Compra de insumos: "Até R$
   10.000,00" João; "De R$ 10.000,00 a R$ 50.000,00" João e Marina; "Acima de R$ 50.000,00" João, Carlos e Beatriz, 2).
   "Adicionar alçada" (Compra de imobilizado) nasce sem nível ("Nenhum nível nesta alçada…") e salvar → "A alçada 4
   precisa de ao menos uma faixa."; "Adicionar" sem aprovador → "Escolha ao menos um aprovador."; escolher Marina, "Até"
   vazio, "Adicionar" → nível 1 "Qualquer valor"; salvar → "Parâmetros salvos". ~~"Alçada 4, nível 1: escolha ao menos um
   aprovador."~~ (02/12, níveis em tabela) Compra para consumo, editar o nível 2 → necessários 2 → "Salvar nível": a linha
   mostra, embaixo de Marina Duarte, "Precisa de um encarregado vinculado…" e "Abrir a ficha"; Salvar → "Marina Duarte
   precisa de um encarregado vinculado…" no rodapé e não grava.
4. **Alçadas — cadastro + tabela (02/12):** em Compra de insumos, "Até" R$ 20.000 com Ana e Beatriz de uma vez →
   "Adicionar": entra como nível 2 ("De R$ 10.000,00 a R$ 20.000,00") e o antigo nível 2 vira "De R$ 20.000,00 a R$
   50.000,00"; "Até" R$ 50.000 com Marina e Ana → "Esse valor já tinha nível: os aprovadores foram juntados no nível 3."
   (Marina não repete; Ana entra); editar o nível 2 (os campos de cima carregam; "Salvar nível" + "Cancelar"; a linha diz
   "em edição"); com o nível em edição, Salvar → "Alçada 1: salve ou cancele a edição do nível antes de salvar."; trocar
   para R$ 30.000 → "Salvar nível" → "De R$ 10.000,00 a R$ 30.000,00" e o seguinte "De R$ 30.000,00 a R$ 50.000,00";
   editar de novo para R$ 80.000 → o nível muda de lugar (vira o 3, "De R$ 50.000,00 a R$ 80.000,00", e o de cima "Acima
   de R$ 80.000,00"); remover esse nível → o de cima volta a "Acima de R$ 50.000,00". Serviço tomado: "Até" R$ 5.000
   com João → "Adicionar" (nível 1 "Até R$ 5.000,00", nível 2 "Acima de R$ 5.000,00" Ana); remover o nível 2 → ~~o nível 1
   vira "Qualquer valor" e aparece "O nível de cima fica sempre aberto…"~~ (29/12/2026) o nível 1 continua "Até
   R$ 5.000,00", com o aviso do teto; Salvar → "Parâmetros salvos" e o teto fica gravado.
5. **Fluxo de compra:** "Quem aprova" mostra as 4 alçadas nível por nível (inclusive a nova); escolher "Completo" mostra
   o aviso "o que está pendente segue no fluxo novo"; sem as seções de cotação por faixa e de níveis fixos. (02/12) O
   Completo diz "Ciência do encarregado do solicitante depois da cotação".
6. **Na Cotação:** ver os passos 12 a 14 de [cotacao-de-compra.md](cotacao-de-compra.md) (0013 bloqueada no diálogo;
   0023 gera direto; a Cotação 0022 com ciência, dupla aprovação pelo encarregado e recusa). ~~COT-0002, COT-0004,
   COT-0005~~ (02/12/2026: o código é o do pedido).
7. **Ordem 0030** (~~OC-0030~~): a etiqueta "Bonificação" em azul claro.
8. Passos 2, 3 e 5 a 7 conferidos no navegador em 02/12/2026 (a troca de perfil foi conferida só até o aviso, sem
   salvar). Em 02/12 (fusão): o bloqueio do passo 3, o texto do Completo e o passo 14 da Cotação conferidos de novo. Em
   02/12 (níveis em tabela): o passo 4 inteiro e, do passo 3, a alçada nova sem nível, o "Adicionar" sem aprovador e o
   aviso de encarregado na linha + bloqueio do Salvar (Compra para consumo, nível 2 com 2 necessários); em 1280px a
   tabela cabe sem rolar e o botão "Adicionar" desce para a linha de baixo (numa linha só a partir de ~1330px). Os avisos
   "inativo" e "sem fazenda" ficaram só no teste (os dados de demonstração não têm esse caso numa alçada).
9. Testes: `npx vitest run src/pages/Administrativo/OrdensCompra src/pages/Administrativo/Cotacoes src/pages/Administrativo/Solicitacao/prototype src/mocks`
   (02/12: `approvalTierLevels.test.ts`, os níveis da alçada).

## A fazer

- [ ] **Front:** conferir no navegador o que entrou em 29/12/2026 (roteiro acima).
- [x] **Front (Cotação e Ordem avulsa, 29/12/2026):** o bloqueio "acima da maior alçada" ao finalizar a Cotação e ao
      criar a Ordem avulsa (`isBlockedRoute`).
- [ ] **Front (produto confirma):** avaliar a caixa cinza (`SettingsPanel`) nas telas irmãs — Faixas de cotação
      (lista de faixas), Alçadas de aprovação (linha de cadastro + tabela dos níveis) e Aprovadores — para separar as
      áreas do mesmo jeito do Fluxo de compra; não mexido em 08/12/2026.
- [ ] **Front:** decidir se "Quem aprova", no Fluxo de compra, também entra numa caixa cinza (hoje segue como seção
      comum abaixo da Aprovação).
- [x] **Front (Onda 6, 02/12):** grupo Parametrizações; Fluxo de compra só com perfil e aprovação automática e o "Quem
      aprova" lido das alçadas; Faixas de cotação e Alçadas de aprovação em telas próprias, gravando na demonstração;
      regras ligadas na Cotação; etiqueta "Bonificação" no `Badge`.
- [ ] **Backend:** parâmetros do fluxo **por contratante** (perfil e aprovação automática; 02/12, ~~por fazenda~~),
      faixas de cotação e alçadas (tipo de operação × faixa × aprovadores × necessários), com histórico de alteração.
- [x] **Front (protótipo, 02/12):** a Ordem avulsa acima da aprovação automática passa pela alçada (mesma regra da
      Cotação, painel comum `ApprovalRoundPanel`); textos do perfil por contratante.
- [ ] **Backend:** a rodada de aprovação da Ordem avulsa (situações "Aguardando aprovação" e "Recusada" da Ordem, a vez
      pela cadeia de encarregados, a soma da aprovação automática com Cotações e avulsas).
- [ ] **Backend:** aplicar o perfil novo ao que está pendente (P6-2) e a soma da aprovação automática no prazo.
- [x] **Front (protótipo, 02/12):** a junção com Autorizadores — tela Aprovadores, aprovadores só nas fazendas que
      controlam, Ciência como etapa, dupla aprovação pelo encarregado, valor pelo total escolhido (ver
      [aprovadores-e-alcadas-fusao.md](aprovadores-e-alcadas-fusao.md)).
- [ ] **Backend:** a junção com Autorizadores (tabela acima): aprovadores = autorizadores ativos da fazenda;
      `max_value`, `level` e `number_quotes` deixam o autorizador; vez de aprovar pela cadeia de encarregados.
- [ ] **Front:** ao portar, ler os aprovadores de `GET /request-authorizers` (só ativos, da fazenda) no lugar dos dados
      de demonstração.
- [x] **Front (protótipo, onda F10, 03/12/2026):** simulador de aprovação no Fluxo de compra; vigência, aviso da
      alteração agendada e histórico em Faixas e Alçadas; ~~modelos por porte no estado vazio das Alçadas~~ (saíram em
      04/12/2026); modo leitura
      sem `tenant-parameters_edit`; `/administrativo/sla` redireciona ao Fluxo de compra.
- [ ] **Backend:** versões com vigência das faixas e das alçadas (motivo, autor, data), a compra enviada guardando a
      versão de quando foi enviada (PF10-12) e o simulador lendo as mesmas regras da Cotação.
- [ ] **Front:** cancelar uma alteração agendada (hoje só dá para substituir; restaurar a versão de antes devolve
      "Nenhum campo mudou.").
- [ ] **Backend:** desligar `/administrativo/sla` e o parâmetro de SLA quando o protótipo virar produto (a tela de
      produção continua no código).

### Pendências de decisão

1. ~~**Perfil por fazenda.** A reunião disse "parametrizável por fazenda"; a tela não tem fazenda (um perfil só).
   Recomendação: escolher a fazenda no topo da tela (a fazenda ativa do cabeçalho) e gravar por fazenda.~~ Decidida em
   02/12/2026: **um perfil por contratante**, para todas as fazendas dele.
2. **Faixas de cotação por tipo de operação ou por fazenda?** Hoje valem para tudo. Recomendação: manter globais na
   primeira versão.
3. ~~**Ordem dos aprovadores e recusa.** Hoje qualquer ordem e uma recusa encerra a rodada. Alternativa: aprovação em
   sequência (nível a nível). Recomendação: manter qualquer ordem e recusa única.~~ Decidida em 02/12: a ordem segue a
   hierarquia e a dupla aprovação é o aprovador + o encarregado dele; recusa única mantida.
4. ~~**Condição por tipo de chamado do Autorizador** (`is_conditional`/`rules`): substituir pelo tipo de operação da
   alçada? Recomendação: sim, depois de conferir se algum cliente usa a condição hoje.~~ Decidida em 02/12: substituída.
5. ~~**Valor da Cotação para a faixa** (P6-5): o melhor de cada item ou o menor total de quem cotou tudo.
   Recomendação: o melhor de cada item (é o que o "Finalizar" sugere).~~ Decidida em 02/12: o total escolhido ao
   finalizar.
6. ~~**Ordem avulsa e alçada.** A avulsa não passa por aprovação no protótipo. Decidir se a avulsa acima da aprovação
   automática também pede a alçada.~~ Decidida em 02/12/2026: pede, com a mesma regra da Cotação (ver "Regras
   vigentes"); feito no protótipo.
7. **Sobras do SLA na lista de Solicitações (produto; ESP-26 aceite 2, parcial).** A etiqueta "Atrasada" (pela
   previsão de entrega) e a ação de linha "Relatório SLA" continuam na lista (`Solicitacao/index.tsx`). A ação abre o
   relatório de Relatórios, que não foi tocado (regra do dono). Recomendação: manter a etiqueta "Atrasada" (vem da
   previsão de entrega, não do parâmetro de SLA) e decidir junto com o dono de Relatórios se a ação de linha fica.
8. **Produto:** PF10-4 e PF10-12 (premissas da onda F10, acima). ~~PF10-5~~ decidida em 04/12/2026.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 02/12/2026 | (commit da Onda 6) | Doc criado: grupo Parametrizações (Fluxo de compra, Faixas de cotação, Alçadas de aprovação), regras ligadas na Cotação, junção com Autorizadores, premissas P6-1 a P6-10 |
| 02/12/2026 | (commit da fusão) | Fusão com Autorizadores: tela Aprovadores, aprovadores do cadastro (só ativos, só nas fazendas que controlam), Ciência como etapa do Completo (não aprova), dupla aprovação = aprovador + encarregado (validação nas Alçadas), valor pelo total escolhido ao finalizar; P6-4, P6-5 e P6-10 substituídas; pendências 3 a 5 decididas |
| 02/12/2026 | (commit das decisões de 02/12) | Decisões do dono: perfil do fluxo por contratante (pendência 1 decidida; textos da tela de Fluxo nos 3 idiomas); Ordem avulsa acima da aprovação automática passa pela alçada (pendência 6 decidida; textos das Alçadas e do "Quem aprova") |
| 02/12/2026 | (commit dos níveis em tabela) | Pedido do dono: níveis de cada alçada como linha de cadastro (Até · Aprovadores múltiplos · Necessários · Adicionar) acima de uma tabela (`SimpleTable`); o sistema ordena, recalcula as faixas e junta valor repetido; editar carrega nos campos ("Salvar nível"/"Cancelar"); avisos de encarregado (bloqueia), inativo e sem fazenda na linha do nível com "Abrir a ficha"; `approvalTierLevels.ts` com teste; `tierMissingSupervisor` em `purchaseParameters.ts`; textos nos 3 idiomas + tipo. ~~Cartão por nível com campos em linha (`RepeaterList`) e quadro de avisos embaixo~~ |
| 02/12/2026 | (commit do objeto único) | Decisão do dono (Solicitação, Cotação e Ordem são etapas de um mesmo objeto, um código só): roteiros com os códigos do pedido (0013, 0023, 0022, 0030; ~~COT-0002, COT-0004, COT-0005, OC-0030~~); a Operação é o "tipo" da Solicitação (pendência 4). Detalhe em [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) |
| 02/12/2026 | (commit da varredura de textos) | Textos explicativos retirados da tela (alta fidelidade); explicações viraram hint |
| 02/12/2026 | (commit da onda F1 fiscal) | Onda F1 da fila fiscal (`FISCAL_PROTOTYPE`): "O que significa?" nas quatro telas; `ParameterNotice` sobre o `BlockNotice` do kit |
| 03/12/2026 | (commit da onda F10 fiscal) | Onda F10 da fila fiscal: simulador de aprovação (`SummaryPanel`, "ciência" não conta), vigência e histórico de Faixas e Alçadas (C-15, C-04), modelos por porte no estado vazio das Alçadas, modo leitura, SLA redirecionado; premissas PF10-4, PF10-5 e PF10-12; pendências 7 e 8 |
| 04/12/2026 | (commit das presunções) | Decisão do dono (presunção 21): saem os modelos por porte do estado vazio das Alçadas (PF10-5 decidida); a pessoa cria as alçadas como no desenho de 02/12 |
| 07/12/2026 | — | Decisões do dono: faixas contíguas começando no centavo seguinte em todo rótulo de faixa (`bandStart` em `bandLabel` e no histórico do simulador) e campo "De (valor)" nas Faixas de cotação; faixas que se reorganizam pelo valor ao sair do campo e ao salvar, juntando limite repetido (`arrangeBands`, também no simulador), com o aviso "Faixas reorganizadas pelo valor."; testes das regras |
| 07/12/2026 | — | Decisão do dono: o simulador sai do corpo do Fluxo de compra e vira o botão "Simular aprovação" na barra de ações das Alçadas e do Fluxo, abrindo no `SidePanel` do kit (`ApprovalSimulatorButton.tsx`, novo); mesmos campos e mesmo resultado, numa coluna só |
| 08/12/2026 | — | Decisão do dono: o fluxo do Fluxo de compra é clicável (`RadioCardGroup`, novo; "Em uso"/"Selecionado"), sai a seção "Perfil do fluxo"; áreas do fluxo e da Aprovação em caixa cinza (`SettingsPanel`/`SettingsPanelCard`, novos; token `settingsPanelBG`); textos nos 3 idiomas + tipo |
| 08/12/2026 | (branch `simulador-caixa-cinza`) | Decisão do dono: resultado do simulador de aprovação na caixa cinza com cartões brancos (`SettingsPanel` + `SettingsPanelCard`), no lugar do `SummaryPanel` verde-escuro (`ApprovalSimulatorSection.tsx`) |
| 22/12/2026 | (varredura de interface, a commitar) | Fluxo de compra (`PurchaseOrderFlowSettings.tsx`): o bloco "Em qualquer perfil" (recusa, recebimento parcial, cancelamento, reabertura) saiu do corpo da tela e foi para a dica do título do fluxo (alta fidelidade). |
| 29/12/2026 | (a commitar) | Igual ao front oficial: teto no último nível da alçada (acima dele, bloqueia), chave da aprovação automática, confirmação da troca de perfil e da saída sem salvar, tipos de compra sem alçada, simulador com Origem, Quem pede e motivos, restaurar versão no histórico; sai a exceção "Reabrir" |
| 30/12/2026 | (a commitar) | Links antigos com `?tab=`, `?acao=financeiro`, `?visao=` e `?search=` abrem no lugar certo da Ordem de compra; a Cotação 0024 da demonstração aguarda também a pessoa conectada, para "Para eu aprovar" não nascer vazia. |
| 30/12/2026 | (a commitar) | `/administrativo/solicitacao` leva à lista única de Solicitações, como no front oficial; a frase dos itens não cita mais "Dados Gerais"; campo de leitura longo mostra reticências e o texto inteiro na dica (`InputReadOnly`); espaço entre os itens e os impostos da ordem. |
