# Cotação de compra (tela própria)

Atualizado em 29/12/2026 (igualada ao front oficial: itens pendentes com escolha da pessoa, condição de pagamento por proposta, operação por item, resposta manual completa, lista com ações na linha) · Status: protótipo (não portar) + proposta para a API

Relacionados: [suprimentos-ondas-reuniao-01-12.md](suprimentos-ondas-reuniao-01-12.md) (plano; esta é a Onda 4),
[ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) (Solicitação e Ordem),
[cotacao-publica-fornecedor.md](cotacao-publica-fornecedor.md) (link público e envio ao fornecedor, Onda 3),
[operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md) (Operação)

> A Cotação é o passo do meio entre a Solicitação de compra e a Ordem de compra: o pedido de preço a vários
> fornecedores. Até 01/12 ela era só a aba Cotações da Solicitação; desde a Onda 4 é entidade e tela própria. Tudo aqui
> só liga com `PURCHASE_ORDER_PROTOTYPE` e os dados de demonstração.

## Regras vigentes

- **29/12/2026 (front oficial) — Item sem fornecedor fica pendente e a pessoa decide.** Ao finalizar, o que nenhuma
  proposta aprovada cobre **não vai mais sozinho para uma nova rodada**: fica no bloco "Itens pendentes" da cotação, com
  três saídas:
  - **Seguir com fornecedor:** aprova, para os itens que faltam, uma proposta já recebida; passa pela mesma faixa,
    aprovação automática e alçada do "Finalizar"; uma decisão por vez;
  - **Nova rodada:** escolhe itens, prazo (obrigatório, de hoje em diante) e fornecedores; nasce a cotação-filha ligada
    a esta. Também vale antes de finalizar, para o item que nenhum fornecedor cotou;
  - **Encerrar pendentes:** exige justificativa; o item sai dos pendentes e fica marcado com o motivo.
- **29/12/2026 (front oficial) — Condição de pagamento escolhida por proposta:** quando a proposta marcada oferece mais
  de uma condição, a pessoa escolhe qual vale; sem a escolha, não finaliza. A Ordem nasce com a escolhida.
- **29/12/2026 (front oficial) — "Aceita fornecimento parcial" é só leitura no Finalizar.** Quem responde é o
  fornecedor, no link público, ou o comprador na resposta manual.
- **29/12/2026 (front oficial) — Operação por item:** cada item pode ter Operação própria enquanto a cotação está
  Aberta ou Em análise. Quando todos os itens ficam com a mesma, ela vira a da cotação. Item que já tem preço não muda de
  produto para serviço (nem o contrário).
- **29/12/2026 (front oficial) — Quem aprova é a pessoa logada.** Dar ciência, devolver, aprovar e recusar aparecem só
  para quem está na vez; os demais veem de quem é a vez. A aprovação mostra a comparação com a proposta mais barata.
- **29/12/2026 (front oficial) — Cotação direta:** sem o campo Fazenda (vale a fazenda ativa); **descrição e prazo de
  resposta são obrigatórios**. No perfil Simples não há convidados: cada item leva fornecedor e preço, com a forma de
  pagamento, e a Ordem nasce ao salvar.
- **29/12/2026 (front oficial) — "Aceitar e cotar":** a Operação é só leitura (vem da Solicitação) e o prazo é
  obrigatório. No perfil Simples, cada item leva **preço** e a compra leva **forma de pagamento**; não se mostra código de
  ordem prevista nem se escolhe Operação por Ordem.
- **29/12/2026 (front oficial) — Resposta manual do comprador:** ganhou Frete, Prazo de entrega em dias (até 365) e
  Aceita fornecimento parcial (padrão da ficha do fornecedor).
- **29/12/2026 — Diferenças assumidas em relação ao oficial:** a alçada continua pelo **total das propostas marcadas** (no
  oficial é por proposta); as decisões ficam no painel de aprovação, sem aba "Histórico" própria; na cotação direta do
  perfil Simples, o item sem fornecedor fica pendente na Ordem (no oficial, a cotação continua aberta).
- **08/12/2026 (dono) — Filtros rápidos na linha da busca.** Nas listas de Cotações e de Ordens de compra, os
  seletores de visão e de origem ficam na mesma linha da busca, logo depois dela (prop `quickFilters` do
  `ListToolbar`), e não mais numa linha própria acima.
- **08/12/2026 (dono) — Aprova-se a PROPOSTA, não o item.** A unidade de aprovação é a proposta do fornecedor (a
  cotação respondida). O "Finalizar e gerar ordens" mostra as propostas lado a lado (fornecedor, itens cotados "15 de
  30", total dos itens, frete, desconto, total, prazo de entrega, condição de pagamento, validade e "Aceita
  fornecimento parcial") e a pessoa marca as que aprova. Aprovar leva **todos os itens da proposta para a mesma
  Ordem**, com o preço, o frete e a condição cotados. "Ver itens" abre os itens da proposta, com busca, sem editar
  linha a linha. ~~Vencedor por item: o comprador escolhia o fornecedor de cada item.~~ Substituída em 08/12/2026.
- **08/12/2026 (dono) — Barra de cobertura sempre visível:** "N de M itens cobertos · K ordem(ns) de compra · total R$
  X". O total é a soma das propostas aprovadas (itens + frete − desconto).
- **08/12/2026 (dono) — Conflito:** item cotado por mais de uma proposta aprovada aparece em "Itens em mais de uma
  proposta aprovada". A pessoa escolhe com qual proposta o item fica; ele **só sai de uma proposta que aceita
  fornecimento parcial**. Se duas propostas cotaram o mesmo item e nenhuma aceita, **não dá para aprovar as duas
  juntas**: ao marcar a segunda, a tela diz por quê e não marca.
- **08/12/2026 (dono) — "Aceita fornecimento parcial" é campo da proposta:** o fornecedor responde no link público ou o
  comprador marca ~~na própria tela de finalizar~~ na resposta manual (Substituída em 29/12/2026 (front oficial)).
  Padrão: **não**, ou o da ficha do fornecedor.
- ~~**08/12/2026 (dono) — Item sem cobertura vai para uma nova rodada:** o que nenhuma proposta aprovada cobre fica
  pendente e vira uma nova rodada de cotação só com o que sobrou.~~ **Substituída em 29/12/2026 (front oficial):** a
  pessoa escolhe entre seguir com fornecedor, nova rodada ou encerrar (topo desta lista). Continua valendo: a nova
  rodada é um pedido-filho na etapa Cotação, com vínculo com o pai, e as Ordens **não esperam** por ela.
- **08/12/2026 (dono) — Sugestão do sistema:** "Usar a sugestão de menor custo" marca a combinação de propostas inteiras
  de menor custo total (itens + frete − desconto) que cobre o maior número de itens. É ponto de partida: a pessoa
  pode trocar.
- **08/12/2026 (dono) — Uma Ordem por proposta aprovada.** A numeração segue a premissa de 02/12 (a de maior valor
  mantém o código; as outras viram filhas "-2", "-3"…). Mínimo de cotações, ciência e alçada continuam como estão,
  agora sobre o total das propostas aprovadas.
- **08/12/2026 (dono) — Perfil Simples, "Aceitar e cotar" por fornecedor:** o sistema agrupa os itens pelo **fornecedor
  padrão de cada produto** e mostra só os grupos (~~ordem prevista,~~ fornecedor, nº de itens, total) e o grupo "Sem
  fornecedor definido". Cada grupo abre com busca, seleção múltipla e "Mover para outro fornecedor"; o grupo sem
  fornecedor tem "Atribuir todos a um fornecedor"; há o atalho "Mesmo fornecedor para todos". "Aceitar e gerar N
  ordens" só libera sem item pendente. A Operação é **uma** para a Solicitação; ~~se ela não aceita algum item, a tela
  pede a Operação de cada Ordem~~ (Substituída em 29/12/2026 (front oficial): só leitura no aceite). Com um fornecedor e poucos itens continua o diálogo pequeno; a partir de 8 itens ou
  de 2 grupos abre o painel lateral largo. Depois de aceitar, abre a Ordem principal com o aviso "Esta solicitação
  gerou N ordens de compra" e o link de cada uma.
- **08/12/2026 (dono) — "Aceitar e cotar" com duplo check e pergunta antes de aceitar:** o ícone do botão passa a ser
  o duplo check (~~aperto de mão~~). No diálogo e no painel por fornecedor, o botão final valida e pergunta "Tem
  certeza que deseja aceitar a solicitação <código> e enviar para cotação com N fornecedor(es)?" (no Simples, "…e
  gerar a ordem de compra com <fornecedor>?"; no painel, "…e gerar N ordem(ns) de compra?"), com "Cancelar" e "Sim,
  aceitar". Só o "Sim, aceitar" muda a etapa. Confirmação simples do kit (`ProportionalConfirmDialog`).
- **08/12/2026 (dono) — bloco "Faixa de cotação e alçada" sem atalhos e em campos:** saem os botões "Faixas de
  cotação" e "Alçadas de aprovação" do registro (muitos botões; os cadastros ficam no menu Parametrizações). As
  frases longas viram campos em duas colunas: **Cotações** (valor da cotação com o hint, faixa, cotações exigidas,
  respondidas "3 de 3"; no Simples, "sem mínimo") e **Aprovação** (alçada/tipo de operação, faixa de valor da alçada,
  aprovações necessárias, aprovadores nesta fazenda, ciência; aprovação automática, Simples e "sem alçada" continuam
  numa frase). ~~"Não aprovam nesta fazenda (não a controlam ou estão inativos): …"~~ saiu do registro, da rodada de
  aprovação e da Ordem avulsa (informação extra).
- **08/12/2026 (dono) — itens em tabela e valor na aprovação:**
  - O quadro de itens sem produto (aba "Fornecedores e respostas", também na Solicitação) virou uma **tabela com
    edição na linha** (# · Produto · Quantidade · Descrição), com o botão de cadastrar/editar o produto ao lado; o
    aviso diz quantos itens faltam e a linha sem produto mostra "Sem produto". ~~Linhas de formulário com rótulo em
    cada campo~~. A regra (salvar, validar, a grade só volta com todos os produtos) não muda.
  - Na **ciência e na aprovação**, a Cotação mostra **"O que está sendo aprovado"**: uma tabela por fornecedor com
    item, quantidade, valor unitário e total, frete, desconto e total da proposta (pagamento, prazo e "aceita
    parcial" na linha do fornecedor) e, no fim, o **total a aprovar**. É o que vai virar Ordem. Nessa fase o quadro de
    itens não trava mais a aba (não há o que editar).
  - **Cotando (Aberta ou Em análise)**, a Cotação mostra **"Propostas recebidas"**, só leitura: as propostas lado a
    lado como no "Finalizar e gerar ordens" (itens cotados "7 de 30", total dos itens, frete, desconto, total, prazo,
    pagamento, validade, aceita parcial) e o **preço por item** em cada proposta, com o **menor preço** do item
    marcado e "não cotou" onde faltou. Sem "menor total": as propostas cobrem itens diferentes e o total engana. Mesma
    fonte e cálculo do modal, para os números baterem com o que se escolhe ao finalizar.
- **08/12/2026 (dono, confirmadas) — as premissas PP-1 a PP-5 e PP-8 viraram regra:**
  - **Valor que vale (era PP-1):** a faixa de cotação, a alçada e a aprovação automática usam o **valor total da
    proposta** — itens + frete − desconto — somado nas propostas aprovadas (antes, só os itens).
  - **Sugestão (era PP-2):** cobre o **máximo de itens possível** e, no empate, o **menor custo**; depois, menos
    Ordens. Quando não dá para cobrir tudo, ela não deixa de sugerir.
  - **Conflito com uma única saída (era PP-3):** quando só uma proposta pode ficar com o item (a outra aceita parcial e
    ela não), a tela já mostra a escolha feita, sem pedir nada.
  - **Nova rodada (era PP-4):** ~~nasce **junto com as Ordens**, com os **mesmos fornecedores convidados**~~
    (Substituída em 29/12/2026 (front oficial): nasce quando a pessoa pede, com itens, prazo e fornecedores
    escolhidos), com a mesma Operação, comprador e perfil, e recebe o número seguinte ao das filhas. A rodada pode
    gerar outra rodada.
  - **Desconto (era PP-5):** a Ordem leva da proposta a previsão de entrega (prazo cotado), a condição de pagamento
    com as parcelas (ex.: "30/60/90 dias") e o frete; o desconto da proposta entra **negativo em "Outras despesas"**.
  - **Perfil Simples (era PP-8):** as Ordens saem ~~**ao preço da Solicitação**~~ **ao preço informado por item no
    aceite**, que já vem com o da Solicitação (Substituída em 29/12/2026 (front oficial)), e nascem direto, **sem
    alçada**.
- **08/12/2026 (dono) — O fornecedor padrão vem do cadastro de verdade:** o agrupamento do perfil Simples, o diálogo
  pequeno e qualquer sugestão de fornecedor leem o **vínculo produto ↔ fornecedor da ficha do produto** (D-50:
  fornecedor padrão, código do produto no fornecedor, embalagem e fator), na hora. Editar o fornecedor padrão na ficha
  do produto muda o agrupamento da próxima Solicitação. Produto sem fornecedor padrão, fornecedor padrão inativo ou
  item sem produto do cadastro caem em "Sem fornecedor definido". ~~PP-7: espelho do vínculo guardado nos produtos de
  demonstração da compra.~~ Substituída em 08/12/2026. Detalhe em [produtos.md](produtos.md) e
  [fornecedores.md](fornecedores.md).
- **08/12/2026 (dono) — Um cadastro só de fornecedores e um catálogo só de produtos** para Produtos, Solicitação,
  Cotação, Ordem de compra, Nota de entrada e NF-e. Os fornecedores convidados, o "Adicionar fornecedor" e a Ordem
  avulsa oferecem só os **ativos** do cadastro. O "Aceita fornecimento parcial" de um fornecedor convidado nasce do
  padrão das Condições comerciais da ficha dele (o fornecedor ou o comprador ainda trocam na proposta).
- **Premissas revisáveis de 08/12/2026** (ainda assumidas):
  - **PP-6** — Proposta que perde todos os itens num conflito não gera Ordem. O frete e o desconto da proposta não
    mudam quando um item sai dela.
  - ~~**PP-9** — O comprador pode marcar "Aceita fornecimento parcial" enquanto a Cotação está Aberta ou Em
    análise.~~ Substituída em 29/12/2026 (front oficial): só leitura no Finalizar.
- **02/12/2026 — Onda F1 da fila fiscal (só com `FISCAL_PROTOTYPE`):** na Nova cotação, o item é buscado no catálogo e
  só traz os produtos cujo tipo o Tipo da Operação da cotação aceita (ESP-08, aceite 11), com a mensagem de bloqueio
  (C-16) e o atalho para a ficha do tipo; produto recusado não grava, e o simulador recusa com a mesma frase. Detalhe em
  [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) ("Onda F1 da fila
  fiscal").
- **02/12/2026 — A Cotação é uma ETAPA do objeto único de compra** (decisão do dono): Solicitação, Cotação e Ordem são
  etapas de um mesmo registro, com **um código só** (a 0022 é Solicitação, depois Cotação, depois Ordem). A tela de
  Cotações lista só os pedidos na etapa Cotação. Detalhe, mapa etapa × situação e premissas em
  [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) ("Objeto único de compra").
  ~~Código próprio COT-xxxx~~.
- **01/12 — Três telas separadas:** Solicitação, Cotação e Ordem de compra. Dá para começar em qualquer uma. (02/12: as
  três são filtros por etapa do mesmo objeto.)
- **01/12 — A Cotação nasce de dois jeitos:** do "**Aceitar e cotar**" da Solicitação (fluxo 1) ou **direta**, sem
  Solicitação (fluxo 2, "Nova cotação"). 02/12: no 1º, o mesmo pedido muda de etapa; no 2º, o pedido nasce na etapa
  Cotação, com o próximo número da sequência comum.
- ~~**01/12 — "Aceitar e cotar" encerra a Solicitação:** ela fica "**Convertida em cotação**", com link para a
  Cotação.~~ **Substituída em 02/12/2026:** o pedido não termina, muda de etapa (some da lista de Solicitações e aparece
  em Cotações); a situação "Convertida em cotação" sumiu.
- **01/12 — A Cotação gera as Ordens:** "**Finalizar e gerar ordens**" ~~escolhe o fornecedor de cada item a partir do
  mapa de cotações (sugestão: o menor preço)~~ (**Substituída em 08/12/2026:** aprova propostas inteiras; ver o topo
  desta lista), com o **preço cotado**. ~~Nasce uma Ordem por fornecedor e a Cotação fica
  Finalizada~~ — **02/12/2026:** o pedido muda para a etapa Ordem com o fornecedor de **maior valor** (mesmo código) e
  cada outro fornecedor vira um **pedido-filho** já na etapa Ordem ("0022-2", "0022-3"…, premissa PO-1). A etapa
  Cotação fica "Finalizada" para leitura.
- **01/12 — Cada tela mostra o passo vizinho:** a Ordem mostra a Cotação de origem; a Cotação mostra a Solicitação de
  origem e as Ordens que gerou; ~~a Solicitação mostra a Cotação em que virou~~ — 02/12: a Solicitação de um pedido que
  já andou mostra o aviso "Este pedido agora está em <etapa>" com o link; a Cotação de um pedido que já é Ordem também.
- **01/12 — A Operação é obrigatória na Cotação** (a mesma Operação dos documentos fiscais, Onda 2) e vai para as
  Ordens. **02/12/2026:** a Operação é o "tipo" da Solicitação e da Cotação — a Cotação **herda** a da Solicitação e
  pode **trocar enquanto Aberta** (premissa: também Em análise, que por baixo é "aberta"). ~~A troca é da cotação
  inteira.~~ Substituída em 29/12/2026 (front oficial): a troca é por item.
- **01/12 — Situação:** Aberta (aguardando as respostas), Em análise (ao menos um fornecedor respondeu), **Aguardando
  ciência** (02/12, perfil Completo: o encarregado do solicitante dá ciência antes da alçada), **Aguardando
  aprovação** (Onda 6: finalizada acima da aprovação automática, espera a alçada), Finalizada (gerou as Ordens) e
  Cancelada.
- **01/12 (Onda 6, 02/12) — Sem o mínimo de cotações, a compra não avança:** a Cotação não gera as Ordens enquanto o nº
  de cotações **respondidas** não atinge o mínimo da **faixa de cotação** ~~do valor da Cotação~~ **do total escolhido ao
  finalizar** (regra vigente de 02/12; o diálogo "Finalizar e gerar ordens" bloqueia e diz quantas faltam). Perfil
  Simples: sem mínimo (cotação automática).
- **02/12 — O valor que vale é o total escolhido ao finalizar:** o total das escolhas (~~o fornecedor de cada item~~
  desde 08/12/2026, as propostas aprovadas, com frete e desconto — regra confirmada pelo dono) define a faixa de cotação, a alçada e a
  aprovação automática, recalculados a cada marcação no diálogo. ~~O melhor preço de cada item~~ A **sugestão de menor
  custo por propostas** (08/12/2026) fica só como **estimativa** no bloco do detalhe ("estimativa; vale o total
  escolhido ao finalizar").
- **01/12 (Onda 6, 02/12) — Aprovação por alçada:** ao finalizar, dentro da **aprovação automática** (valor + prazo +
  contagem, Fluxo de compra) as Ordens nascem direto; acima dela a Cotação fica **"Aguardando aprovação"** com os
  aprovadores da **alçada** do tipo da Operação e da faixa do valor — **só os que controlam a fazenda da Cotação**
  (02/12) — e as Ordens só nascem quando o **número necessário** aprovar (~~2 = dupla ciência~~). Uma recusa devolve a
  Cotação para "Em análise". Sem alçada para o tipo, ou sem aprovador da faixa que possa começar na fazenda, não
  finaliza. Regras em [parametrizacoes-de-compra.md](parametrizacoes-de-compra.md).
- **02/12 — Ciência do encarregado (perfil Completo), etapa própria:** acima da aprovação automática, a Cotação vai
  primeiro para "Aguardando ciência" com os encarregados do solicitante (na Cotação direta, quem a criou); "Dar
  ciência" segue para a aprovação, "Devolver" (com motivo) volta para Em análise; sem encarregado, pula. **A ciência não
  conta como aprovação.** Detalhe em [aprovadores-e-alcadas-fusao.md](aprovadores-e-alcadas-fusao.md).
- **02/12 — Vez de aprovar:** a 1ª aprovação é de um aprovador liberado da faixa (quem é encarregado de outro aprovador
  da faixa espera por ele); com 2 ou mais, a 2ª é do encarregado de quem aprovou primeiro (mesmo fora da faixa; se ele
  não controla a fazenda, aviso sem bloquear), e assim por diante.
- **02/12/2026 (dono, leva 2 da Ordem) — Rateio do custo na aprovação:** com a Cotação "Aguardando aprovação", aparece o
  **rateio** dos itens escolhidos — só o item **sem armazém** e o **serviço** (o item de armazém vira custo na saída do
  estoque), nascido da categoria padrão da Operação (ou do produto) e do **centro de custo padrão da fazenda**, com a
  classificação e a conta em leitura. Quem está **na vez** e é **ordenador de despesas** ajusta antes de aprovar
  ("Ajustar rateio"); os demais veem em leitura. O ajuste **segue para a Ordem** (e para os filhos). Regras e premissas
  (PR-1 a PR-10) em [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md)
  ("Custo, rateio e saldo da Ordem").
- **Premissa (02/12, Onda 5) — Cancelar cotação:** só enquanto não Finalizada (Aberta ou Em análise), com
  justificativa obrigatória; a Cotação fica Cancelada, não gera Ordens e não volta (sem "reabrir" no protótipo). ~~A
  Solicitação de origem continua "Convertida em cotação".~~ 02/12/2026: o pedido cancelado fica na etapa Cotação
  (situação 10; visão "Canceladas").
- **01/12 — Envio e mapa ficam na Cotação:** "Enviar" por fornecedor (WhatsApp ou e-mail, Onda 3), o link público com
  senha e o mapa de cotações.
- **Premissa (pendência 1) — Perfil Simples:** a Cotação existe e é automática — ~~um fornecedor~~ (**Substituída em
  08/12/2026:** um fornecedor por grupo de itens, pelo fornecedor padrão do produto; ver o topo desta lista), sem link
  e sem mínimo, com o valor da Solicitação — e já gera ~~a Ordem~~ as Ordens no "Aceitar e cotar" (02/12: o pedido
  passa pela Cotação e vai direto para a Ordem, que a tela abre).
- **Premissa — Completo:** dupla ciência **depois** da cotação: Pedido → Cotação → Ciência → Aprovação → Ordem. (02/12:
  confirmada — a Ciência é do encarregado do solicitante e é a etapa de verdade entre Cotação e Aprovação.)

## O que mudou

### Igualada ao front oficial (protótipo, não portar, 29/12/2026)

- **Lista** (`Cotacoes/prototype/QuotationEntityList.tsx`, `FilterSideQuotations.tsx`): visão "Para eu aprovar"; coluna
  Comprador; "Respondidas" em "X de Y" (~~coluna Convidados~~); na "Menor proposta", "cobre X de Y itens"; na Situação,
  o aviso de itens pendentes ou de proposta em aprovação; filtro lateral (fazenda, operação, comprador e período); e
  ações na linha: Visualizar, Finalizar e gerar ordens, Nova rodada, Encerrar pendentes e Cancelar. A cotação que já virou
  Ordem **volta à lista** enquanto tiver item pendente.
- **Itens pendentes** (`PendingItemsBlock.tsx`, `RequoteDialog.tsx`, `ClosePendingItemsDialog.tsx`; "Seguir com
  fornecedor" reaproveita `FinishQuotationDialog.tsx`): bloco no detalhe com o motivo de cada item (nenhum fornecedor
  cotou, proposta não enviada ou recusada) e as três saídas. Rotas simuladas: `/requote`, `/follow` e
  `/close-pending-items` em `/prototype/quotations/{uuid}`.
- **Finalizar** (`FinishQuotationDialog.tsx`): "Aceita fornecimento parcial" em leitura, condição de pagamento por
  proposta e o plano "Ordens que serão geradas" com total, caminho e quem aprova.
- **Operação por item** (`EditItemOperationDialog.tsx`, regra em `src/utils/quotationItemOperation.ts`): "Corrigir
  operação" na aba Itens; ~~seletor de Operação da cotação inteira~~.
- **Aprovação** (`QuotationApprovalPanel.tsx`, `OrdensCompra/parametrizacoes/ApprovalRoundPanel.tsx`,
  `src/utils/quotationBrief.ts`): ação da pessoa logada (~~"Aprovar como <pessoa>"~~) e, por proposta, quanto está acima
  do melhor preço e a comparação com o fornecedor mais barato; "Histórico de decisões".
- **Nova cotação** (`QuotationNewForm.tsx`) e **"Aceitar e cotar"** (`Solicitacao/prototype/AcceptAndQuoteDialog.tsx`,
  `AcceptBySupplierPanel.tsx`, `src/utils/supplierGroups.ts`): ver as regras de 29/12/2026. No painel do perfil Simples,
  o rodapé diz o que falta ("sem fornecedor", "sem preço") e abre o grupo.
- **Resposta manual** (`Solicitacao/RequestQuotationFormDialog.tsx`, esquema `request-quotation-schema.ts`): Frete, Prazo
  de entrega (dias) e Aceita fornecimento parcial.
- **Saíram:** "Enviar para autorização" (aba e fila antiga, `quotationQueueActions.ts`), o modal antigo de WhatsApp
  (`RequestQuotationWhatsAppModal.tsx`, excluído), o código "Ordem prevista" e a Operação por Ordem no aceite.
- **Nomes novos:** "Menor proposta" (~~Menor valor~~), "Mapa de propostas" (~~Propostas recebidas~~), "Melhor preço",
  "Não cotou", "Subtotal dos itens", "Validade da proposta", "Todas as origens", "Economia" (~~Saving~~), "Desconto
  negociado", "Responsável pelo desconto", "Responderam". Textos em `languageQuotationFlow.ts`,
  `languageRequestPurchases.ts` e `languageRequestQuotations.ts` (3 idiomas + tipos).
- **Simulador** (`src/mocks/dev-api/handlers/purchaseOrdersDemo.ts`): as mesmas recusas, com a mesma frase da tela.

### Fornecedor padrão da ficha, cadastros únicos e texto da estimativa (protótipo, não portar, 08/12/2026)

- **Fonte única no simulador** (`src/mocks/dev-api/handlers/purchaseOrdersDemo.ts`): `DEMO_PRODUCTS` virou só a
  **tabela de correspondência** entre o nome usado nos exemplos de compra e o produto do cadastro (campo `ficha`), mais
  o que ainda é próprio da compra (armazém, categoria e centro do rateio); ~~`default_provider` e `product_type` na
  tabela~~ saíram. O tipo de produto e o fornecedor padrão são lidos da ficha na hora (`demoCatalogProduct`, em
  `productFiscalDemo.ts`). `PROVIDERS` virou uma visão do cadastro único (`suppliersDemoStore.ts`), com os mesmos
  uuids e nomes.
- **Solicitação:** o produto de cada item é o do cadastro (uuid, código e descrição da ficha); o lápis "Editar
  produto" abre a ficha dele (antes: "Produto não encontrado no cadastro de produtos."). A busca de produto do item
  (`GET /products/options`) lê o mesmo cadastro. O detalhe traz em `default_provider` também `supplier_code`, `unit` e
  `factor`. Item que não é produto do cadastro (a lona da 0026) fica sem produto, com "Cadastrar produto".
- **Busca de itens da Ordem e da Cotação** (`GET /prototype/purchase-products`, agora servida por
  `purchaseOrdersDemo.ts`): os produtos ativos do cadastro, com o uuid da ficha.
- **Detalhe da Cotação** (`QuotationApprovalPanel.tsx`, texto `quotationEntity.valueHint` nos 3 idiomas): a dica do
  "Valor da cotação (estimativa)" passou a dizer "Pela sugestão de menor custo, com propostas inteiras: itens + frete −
  desconto…" (~~"Pelo melhor preço de cada item…"~~).
- Telas sem mudança de marcação: `AcceptBySupplierPanel.tsx` e `AcceptAndQuoteDialog.tsx` já liam `default_provider`
  do detalhe da Solicitação; a regra pura `src/utils/supplierGroups.ts` não mudou.

### Aprovação por proposta e "Aceitar e cotar" por fornecedor (protótipo, não portar, 08/12/2026)

- **Finalizar e gerar ordens** (`Cotacoes/prototype/FinishQuotationDialog.tsx`, reescrito): barra de cobertura presa no
  topo, com "Usar a sugestão de menor custo"; tabela com uma coluna por proposta (caixa "Aprovar" no cabeçalho) e as
  linhas Itens cotados, Total dos itens, Frete, Desconto, Total, Prazo de entrega, Condição de pagamento, Validade,
  "Aceita fornecimento parcial" (caixa que o comprador marca, com hint) e "Ver itens"; seção "Itens em mais de uma
  proposta aprovada" (o item, "Fica na proposta de" e "Sai da proposta de"); "Itens da proposta de <fornecedor>" com
  busca e a coluna Destino ("Vai na ordem" ou "Sai desta proposta"); linha dos itens sem cobertura que vão para a nova
  rodada; e o aviso da faixa de cotação e do caminho (o de sempre). Abre sem nada marcado. Kit: `CustomDialog`,
  `SimpleTable`, `Checkbox`, `HintIcon`, `ListToolbar`, `Select`, `BlockNotice` (pelo `ParameterNotice`).
- **Regras puras** em `src/utils/quotationProposals.ts` (com teste): total da proposta, cobertura, conflito e
  fornecimento parcial (`proposalConflicts`, `blockingProposal`), plano de Ordens (`buildProposalPlan`,
  `validateProposalPlan`), sugestão de menor custo (`suggestLowestCost`, força bruta), conferência do servidor
  (`validateProposalOrders`) e numeração (`numberProposalOrders`, `nextRoundSeq`). `Cotacoes/prototype/quotationAward.ts`
  ficou só com a ponte mapa → propostas (`proposalsFromMap`); ~~`awardOptions`, `suggestAward`, `buildAwardOrders`,
  `validateAward`~~ saíram.
- **Mapa de cotações** (`Solicitacao/prototype/QuotationMapDialog.tsx`): o cartão ~~"Melhor de cada item"~~ virou
  "Sugestão de menor custo" (total, quantas propostas e quantos itens cobre) e a tabela ganhou as linhas Validade e
  "Aceita fornecimento parcial".
- **Detalhe da Cotação** (`QuotationEntityDetail.tsx`): a aba das Ordens mostra "Nova rodada de cotação 0025-4 — 2
  item(ns) sem cobertura" (link); a rodada mostra em Origem "Nova rodada da cotação 0025" (link).
- **Link público do fornecedor** (`Public/RequestQuotation/RequestQuotationPublicForm.tsx`): interruptor "Aceita
  fornecimento parcial" (`ToggleRow`, com hint), depois da previsão de entrega; vai no envio como `accepts_partial`.
- **Perfil Simples** (`Solicitacao/prototype/AcceptBySupplierPanel.tsx`, novo; a escolha entre painel e diálogo fica em
  `PrototypeOrderActions.tsx`): painel lateral largo (`SidePanel` com o tamanho novo `xl`, 960px) com a Operação, o
  atalho "Mesmo fornecedor para todos", a tabela dos grupos e, no grupo aberto, busca (`ListToolbar`), seleção múltipla
  (`Checkbox`), `BulkActionBar` com "Mover para outro fornecedor" e, no grupo sem fornecedor, "Atribuir todos a um
  fornecedor". Quando a Operação não aceita algum item, `BlockNotice` e um seletor de Operação por Ordem. O diálogo
  pequeno (`AcceptAndQuoteDialog.tsx`) já vem com o fornecedor padrão. Regras puras em `src/utils/supplierGroups.ts`
  (com teste).
- **Ordem de compra** (`OrdensCompra/prototype/PurchaseOrderEntityDetail.tsx`): aviso "Esta solicitação gerou N ordens
  de compra" (ou "Esta cotação gerou…") com o link de cada Ordem, quando o pedido gerou mais de uma.
- **Simulador** (`src/mocks/dev-api/handlers/purchaseOrdersDemo.ts`): a proposta guarda `acceptsPartial` e `validUntil`;
  o `finish` confere as Ordens pela regra pura, leva frete, desconto, condição e prazo para a Ordem e cria a nova
  rodada; `accept-and-quote` aceita `groups`; rota nova `POST /request-purchases/{uuid}/prototype/quotation-partial`
  (`{ quotation_uuid, accepts_partial }`); o detalhe da Solicitação traz `default_provider` e `product_type` por item;
  o da Cotação, `round_of` e `next_rounds`; o da Ordem, `sibling_orders`.
- **Textos** nos 3 idiomas e no tipo: `quotationEntity.proposals`, `quotationEntity.acceptGroups`,
  `quotationEntity.generatedOrders`, `quotationMap.suggestion*`, `validUntil`, `acceptsPartial` e, no link público,
  `publicForm.fields.acceptsPartial`. Saíram `finishDescription`, `finishPrice`, `finishNoOne`, `finishNone`,
  `finishSummary`, `finishWithout`, `finishErrors`, `bestByItem`, `bestByItemDetail` e `someItemMissing`.

### Onda F1 da fila fiscal (protótipo, não portar, 02/12/2026)

- `Cotacoes/prototype/QuotationNewForm.tsx`: com `FISCAL_PROTOTYPE`, o campo do item é o `OperationProductField`
  (`OrdensCompra/prototype/`), sobre o `SelectCombobox`, com `BlockNotice` (C-16, kit); salvar com produto recusado não
  envia. Simulador: o POST `/prototype/quotations` recusa o produto que o tipo da Operação não aceita.

### Menu e rotas (protótipo)

- Menu Suprimentos: Solicitações de compra, **Cotações** (`adm-sup-cota`), Ordens de compra e, desde a Onda 6, o grupo
  Parametrizações (Fluxo de compra, Faixas de cotação, Alçadas de aprovação). ~~Fluxo da ordem de compra~~.
- Rotas: `/administrativo/ordens-de-compra/cotacoes` (lista), `/cotacoes/nova` (direta) e `/cotacoes/:uuid` (detalhe).
- Permissão: `request-quotation_view` **ou** `request-buy_view` (`QUOTATION_ENTITY_PERMISSIONS` em
  `OrdensCompra/purchaseOrderViews.ts`); nenhuma permissão nova. "Aceitar e cotar" pede `request-quotation_create`.

### Lista de Cotações

- `PageHeader` com contador e "Nova cotação"; visões **Em andamento** (Aberta, Em análise, Aguardando ciência ou
  aprovação), ~~**Finalizadas**~~ **Canceladas** (02/12/2026: a finalizada já é Ordem e sai da lista) e **Todas**
  (`ViewSelect` com contagem); origem (qualquer, da Solicitação, diretas); busca (`ListToolbar`) por código,
  descrição, Solicitação, fazenda, Operação ou comprador. 02/12: só os pedidos na etapa Cotação.
- Colunas: situação (`StatusTag`), código (o do pedido), descrição e fazenda, origem (~~código da Solicitação com
  link~~ 02/12: "Da solicitação" ou "Direta", em texto — o código é o mesmo), Operação, convidados, respondidas ("2 de
  3"), menor valor com o fornecedor e prazo de resposta. Clique na linha abre o detalhe (o `SimpleTable` do kit ganhou o
  `onRowClick` opcional; sem ele nada muda).

### Nova cotação (direta)

- Descrição, fazenda, Operação (obrigatória; só as ativas de entrada), prazo de resposta, itens (descrição e
  quantidade inteira; o preço é o fornecedor quem dá) e os fornecedores convidados (caixas). Erros: fazenda, Operação,
  ao menos um fornecedor e um item completo, nessa ordem. Ao criar, abre o detalhe.

### Detalhe da Cotação

- Faixa de **etapas do perfil** (`ProcessStepsBar`) com comprador e respondidas.
- **Dados da cotação:** descrição, fazenda, Operação (02/12: seletor enquanto Aberta ou Em análise; trocar grava e
  avisa "Operação da cotação trocada."), data, prazo de resposta e perfil do fluxo.
- **Origem:** ~~"Veio da solicitação 0022" (link)~~ 02/12: "Veio da etapa Solicitação do mesmo pedido 0022 (link) —
  Pedido de <data>, por <solicitante>" ou "Cotação direta: começou sem solicitação."
- **02/12/2026 — Pedido que já é Ordem:** aviso "Este pedido agora está em Ordem de compra" com "Abrir em Ordem de
  compra"; a Cotação fica para leitura (situação Finalizada), e a aba das Ordens mostra o pedido e os filhos.
- Abas: **Fornecedores e respostas** (a mesma aba de cotações da Solicitação, com o "Enviar" da Onda 3, o mapa de
  cotações e o comparativo; sem "Enviar para autorização"), **Itens** e **Ordens de compra geradas** (código com link,
  fornecedor, itens, total e situação; e "Itens em ordem": cotado, em ordem, sem ordem).
- Rodapé: **Finalizar e gerar ordens** (Aberta ou Em análise com ao menos uma resposta) e, desde a Onda 5 (02/12),
  **Cancelar cotação** (Aberta ou Em análise): diálogo com justificativa obrigatória (`PrototypeJustifyDialog`); a
  Cotação fica Cancelada, os botões somem, o "Adicionar fornecedor" some da aba e o motivo aparece em "Dados da
  cotação". Regra `canCancelQuotation` (com teste); rota simulada `POST /prototype/quotations/{uuid}/cancel`.
- **Adicionar fornecedor (Onda 5, 02/12):** com o protótipo ligado, o botão da aba abre
  `Solicitacao/prototype/AddQuotationProviderDialog.tsx` — só os fornecedores de demonstração que ainda não estão na
  cotação — e **grava nos dados de demonstração** (`POST /request-purchases/{uuid}/prototype/add-provider`; o
  fornecedor entra "Aguardando" e os contadores de convidados atualizam). ~~Chamava a API real e não gravava na
  demonstração.~~ Sem o protótipo, continua o diálogo da API (`RequestQuotationFormDialog`). Vale também na aba
  Cotações da Solicitação.

### Finalizar e gerar ordens

- ~~Diálogo com cada item, a quantidade e um seletor do fornecedor: só quem respondeu e cotou o item, do menor para o
  maior preço ("Sementes Brasil Central — R$ 880,00/un."), mais "Sem ordem". Vem com o menor preço de cada item.~~
  **Substituída em 08/12/2026:** propostas lado a lado, aprovadas inteiras (seção "Aprovação por proposta…" acima).
- ~~Embaixo: "N ordem(ns) de compra — total R$ X" e quantos itens ficam sem ordem.~~ 08/12/2026: a barra de cobertura
  no topo e a linha dos itens que vão para a nova rodada. "Gerar N ordem(ns)" ~~grava as Ordens
  (numeração das avulsas: OC-0032, OC-0033…)~~ — 02/12/2026: o pedido vira a Ordem do fornecedor de maior valor (mesmo
  código) e os outros fornecedores viram filhos ("0022-2"…); a Cotação fica Finalizada e abre a aba das Ordens.

### Faixa de cotação, alçada e aprovação (Onda 6, 02/12)

- **Bloco "Faixa de cotação e alçada"** no detalhe (Aberta ou Em análise), com os botões "Faixas de cotação" e "Alçadas
  de aprovação": **valor da Cotação (estimativa)** (o melhor preço de cada item; 02/12: "vale o total escolhido ao
  finalizar"), a **faixa de cotação** ("Acima de R$ 50.000,00: exige 3 — 2 respondida(s)"), a **ciência** (02/12) e
  **quem aprova** (aprovação automática com o limite e o já usado no prazo; a alçada "Compra de insumos · Acima de R$
  50.000,00: 2 aprovação(ões) — aprovadores da faixa nesta fazenda: João Batista Lima, Carlos Menezes" e "Não aprovam
  nesta fazenda: Beatriz Lemos"; ~~"2 de 2 — Marina Duarte, João Batista Lima"~~; ou "sem alçada"). Faltando cotações,
  um aviso diz quantas faltam **pela estimativa**. ~~E o "Finalizar e gerar ordens" fica desabilitado~~ (02/12: o
  "Finalizar" abre com ao menos uma resposta e o diálogo bloqueia pelo total escolhido).
- **Finalizar e gerar ordens:** embaixo do total, a **faixa de cotação do total escolhido** (02/12) e o caminho pelo
  total escolhido — "gera direto" (Simples ou dentro da aprovação automática), "vai primeiro para Aguardando ciência
  (…) e depois para Aguardando aprovação" (Completo com encarregado, 02/12) ou "fica Aguardando aprovação (N
  aprovação(ões) da alçada)" (~~N de M aprovadores~~), com o botão **"Enviar para aprovação"**; faltando cotações, sem
  alçada ou sem aprovador na fazenda, o botão fica desabilitado. Recalcula a cada troca de fornecedor. Mesma regra no
  servidor simulado (`finishPlan`).
- **Aguardando ciência (02/12):** faixa de etapas na Ciência; bloco **"Ciência do encarregado"** com os encarregados do
  solicitante, **"Dar ciência como <pessoa>"** e **"Devolver"** (motivo; volta para Em análise).
- **Aguardando aprovação:** faixa de etapas na Aprovação (~~no Completo, na Ciência até a 1ª aprovação~~; 02/12: a Ciência
  já foi feita ou, sem encarregado, some da faixa); bloco **"Aprovação da alçada"** com a alçada, o valor e a tabela dos
  aprovadores (decisão e quando) e, **para quem está na vez** (02/12; ~~para quem ainda não decidiu~~), **"Aprovar como
  <pessoa>"** e **"Recusar"** (com motivo); quem espera mostra "Aguardando <nome>"; na dupla aprovação, "Agora: 2ª
  aprovação, de <encarregado> (encarregado de <quem aprovou>)". Com o número necessário, as Ordens nascem e a Cotação
  fica Finalizada; a recusa devolve a "Em análise". **"Histórico de ciência e aprovações"** (~~"Histórico de
  aprovações"~~): quem deu ciência, devolveu, aprovou ou recusou, quando e o parecer (todas as rodadas). "Cancelar
  cotação" continua disponível enquanto aguarda.
- **02/12/2026 — painel comum com a Ordem avulsa:** a rodada e o histórico passaram para
  `OrdensCompra/parametrizacoes/ApprovalRoundPanel.tsx` (a Ordem avulsa acima da aprovação automática usa o mesmo
  painel, decisão do dono de 02/12); a Cotação passa só o resumo, a recusa e o que acontece ao decidir. Os textos comuns
  foram para `prototype.approvalRound` (3 idiomas + tipo). O aviso em destaque (faltam cotações, sem alçada,
  encarregado fora da fazenda e o caminho do "Finalizar") é o `ParameterNotice` do mesmo arquivo.
- **02/12/2026 — menos etiquetas (pedido do dono):** na tabela da rodada e no histórico, a decisão é **texto**
  ("Aprovou", "Recusou", "Deu ciência", "Devolveu") e quem ainda não decidiu aparece **"Aguardando" em texto simples**
  (~~etiqueta laranja "Aguardando"~~ e ~~etiquetas coloridas das decisões~~). No diálogo "Enviar", "Fornecedor" /
  "Vendedor" (abaixo do nome) e o canal do histórico também viraram texto. A situação da Cotação e das Ordens geradas
  continua etiqueta.
- Rotas simuladas: `POST /prototype/quotations/{uuid}/approve` e `/reject` (`{ approver_uuid, note }`; 02/12: fora da
  vez, 422); 02/12: `/acknowledge` e `/return` (`{ supervisor_uuid, note }`); o detalhe traz `parameters` (+ `science`
  e `approval.excluded`), `approval`, `science`, `science_skipped` e `approval_log`.
- **02/12/2026 (leva 2 da Ordem) — rateio na aprovação:** embaixo do painel da rodada, a seção **"Rateio do custo"**
  (leitura) com os itens escolhidos que viram custo na compra; na linha de quem está na vez e é ordenador de despesas,
  **"Ajustar rateio"** abre o editor (`OrdensCompra/prototype/CostApportionmentPanel.tsx`, o mesmo da Ordem), e o painel
  diz quem pode ajustar. O ajuste fica nos itens do pedido e vai para as linhas da Ordem ao finalizar. Rota simulada
  `POST /prototype/quotations/{uuid}/apportionment` (`{ approver_uuid, lines }`; só o ordenador na vez, 100% por linha);
  o detalhe traz `cost_lines`. Arquivo: `QuotationApprovalPanel.tsx` (`QuotationApprovalRound`).

### Na Solicitação

- Rodapé: "**Aceitar e cotar**" (situação Solicitação, Cotação em andamento ou Analisar processo; 02/12: só na etapa
  Solicitação) no lugar de ~~"Gerar ordens de compra"~~. Diálogo: Operação (02/12: vem a da Solicitação), prazo e
  fornecedores (vêm marcados os que já estavam na aba Cotações). No perfil Simples: Operação e **um** fornecedor.
- ~~Convertida: situação "Convertida em cotação"; a faixa do topo mostra as etapas da Cotação e o código dela (link); a
  aba **Cotações** vira um resumo com "Abrir a cotação COT-xxxx"; a aba **Vínculos** mostra a Cotação.~~ **02/12/2026
  (objeto único):** depois do "Aceitar e cotar", a tela abre a Cotação do mesmo pedido; a Solicitação dele, aberta pelo
  endereço, mostra no topo e na aba Cotações o aviso "Este pedido agora está em Cotação" (ou Ordem de compra) com o link,
  e a faixa de etapas e o campo "Etapa" seguem a etapa atual. Os itens perderam ~~"Em ordem / Sem ordem"~~.

### Na Ordem de compra

- Origem ~~"Gerada a partir da cotação COT-xxxx"~~ (02/12: "Veio da etapa Cotação do mesmo pedido", ou "Pedido-filho de
  0022" no filho) (link) ou "Ordem avulsa"; coluna ~~**Cotação**~~ **Origem** na lista (02/12) e origem "Da cotação"
  (inclui os filhos) / "Avulsas". Etapas do perfil no topo (a avulsa não tem a faixa). **Onda 5 (02/12):** a origem saiu do topo
  e virou a aba **"Origem"**, a última (depois de Notas fiscais), com o código (link), a data e o comprador da
  Cotação. Detalhe em [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md).

### Coluna Tipo das listas antigas (Onda 5, sobra da Onda 4)

- Com o protótipo ligado, a coluna **Tipo** de Meus processos, Cotações (a lista antiga), Compras, Rejeitados e
  Recebimentos e o campo Tipo do bloco de informações da Autorização mostram ~~**Produto** ou **Serviço** (mesma regra da
  Solicitação, `requestItemKind.ts` → `requestTypeLabel`, com teste)~~ — **02/12/2026 (decisão do dono):** a coluna
  vira **Operação** e mostra o nome dela, em texto; o filtro de Tipo vira filtro de Operação. ~~Reembolso, Adiantamento
  e Despesa fixa seguem com o próprio nome~~ — decisão do dono de 02/12/2026: saem de vez da Solicitação (sem leitura
  própria; a etiqueta não aparece e nenhuma Solicitação de demonstração usa esses tipos). Fonte única:
  `components/Suprimentos/RequestTypeBadge.tsx` (também usado pela lista de Solicitações). Sem o protótipo, o rótulo da
  API, como antes.

### Arquivos

| Peça | Onde |
|---|---|
| Regras puras (situação, filtros, contagem, Cotação direta; Onda 6: "Aguardando aprovação" e o mínimo no `canFinishQuotation`) | `src/pages/Administrativo/Cotacoes/prototype/quotationEntityRules.ts` (com teste) |
| Faixa de cotação, alçada e aprovação (Onda 6; 02/12: ciência, vez de aprovar, total escolhido) | `Cotacoes/prototype/QuotationApprovalPanel.tsx` (`QuotationParametersBlock`, `QuotationScienceStage`, `QuotationApprovalRound`); painel comum da rodada e aviso (02/12, também da Ordem avulsa) `OrdensCompra/parametrizacoes/ApprovalRoundPanel.tsx` (`ApprovalRoundPanel`, `ParameterNotice`, `ExcludedApprovers`); regras `OrdensCompra/parametrizacoes/purchaseParameters.ts` e `approvers.ts` (com teste) |
| ~~Escolha do vencedor por item e Ordens com o preço cotado~~ (08/12/2026) Aprovação por proposta: cobertura, conflito, sugestão e divisão em Ordens | `src/utils/quotationProposals.ts` (com teste); ponte com o mapa em `Cotacoes/prototype/quotationAward.ts` (com teste) |
| Agrupamento pelo fornecedor padrão (perfil Simples, 08/12/2026) | `src/utils/supplierGroups.ts` (com teste); tela `Solicitacao/prototype/AcceptBySupplierPanel.tsx` |
| Tipos, caminhos e chamadas | `Cotacoes/prototype/quotationEntity.ts` |
| Telas | `Cotacoes/prototype/QuotationEntityList.tsx`, `QuotationNewForm.tsx`, `QuotationEntityDetail.tsx` (+ "Cancelar cotação", Onda 5), `FinishQuotationDialog.tsx` |
| Adicionar fornecedor no protótipo (Onda 5) | `Solicitacao/prototype/AddQuotationProviderDialog.tsx`, `prototypeActions.ts` (`addPrototypeQuotationProvider`), `RequestQuotationTab.tsx` |
| Coluna Tipo (Onda 5; 02/12: Operação) | `components/Suprimentos/RequestTypeBadge.tsx` (`requestTypeColumnLabel`, `operationOfRow`); filtro `Solicitacao/prototype/useOperationFilterOptions.ts` |
| Solicitação | `Solicitacao/prototype/AcceptAndQuoteDialog.tsx`, ~~`ConvertedQuotationCard.tsx`~~ `StageNotice.tsx` (02/12), `PrototypeOrderActions.tsx`, `PurchaseOrderProcessBar.tsx` (`ProcessStepsBar`, `ProcessParty`, `CodeLink`) |
| Etapas por perfil | `Solicitacao/prototype/purchaseOrderSteps.ts` (`quotationSteps`, `orderSteps`, com teste) |
| Etapas do objeto único (02/12) | `OrdensCompra/prototype/purchaseStage.ts` (`nextStage`, `splitOrdersBySupplier`, `childCode`, `stagePath`, mapa etapa × situação; com teste) |
| Ordem | `OrdensCompra/prototype/purchaseOrderEntity.ts` (`quotation`, `parent`, `purchaseOrderOriginOf`), `PurchaseOrderEntityList.tsx`, `PurchaseOrderEntityDetail.tsx` |
| Dados de demonstração | `src/mocks/dev-api/handlers/purchaseOrdersDemo.ts` (~~`QUOTATIONS`~~ 02/12: a coleção única `PURCHASES`; rotas `/prototype/quotations*` e `accept-and-quote`) |
| Kit | `PageHeader`, `ViewSelect`, `ListToolbar`, `SimpleTable` (+ `onRowClick`), `StatusTag`, `FormContainer`, `InputReadOnly`, `CustomDialog`, `RepeaterList`, `StepTrack` |

### Dados de demonstração

02/12/2026 (objeto único; o código é o do pedido — ~~COT-0001…COT-0004, OC-0012-1~~):

- **0013** — veio da Solicitação (semente de soja), Em análise, 2 de 2 respostas com preço por item.
- **0014** — veio da Solicitação (diesel), Em análise, 1 de 3.
- **0023** — direta (lubrificantes e graxa da Boa Vista), Em análise, 2 de 3 (um item sem estoque no Posto).
- **0024** (02/12/2026, leva 2) — direta, serviço tomado na Boa Vista (revisão do trator e da plantadeira, R$
  17.400,00), **Aguardando aprovação** da Ana (alçada Serviço tomado; ordenadora de despesas): roteiro do rateio
  ajustado na aprovação; aprovada, vira a Ordem 0024 (TratorMaq).
- **0012** — já passou pela Cotação (Finalizada, aprovada por João e Marina) e é a Ordem 0012 (AgroNutri), com o filho
  0012-2 (Campo Forte); a Cotação dela abre para leitura com o aviso da etapa atual.
- A **0022** continua na Solicitação (com as respostas que o comprador já pediu) para o roteiro; a **0015** (perfil
  Simples) mostra a Cotação automática com um fornecedor só (TratorMaq, o fornecedor padrão dos dois itens).
- **0025** (08/12/2026) — veio da Solicitação, Em análise, 3 de 3: 30 itens de insumos da safra de soja da Santa Rita
  e 3 propostas. **AgroNutri** cota os itens 1 a 15 (não aceita parcial; R$ 825.940,00 com frete e desconto);
  **Cerrado Agro** cota os itens 16 a 26 (aceita parcial; R$ 257.080,00); **AgroVale** cota os itens 22 a 28 (não
  aceita; R$ 76.460,00). Os itens 22 a 26 ficam em conflito entre Cerrado e AgroVale; os itens 29 (grafite para
  sementes) e 30 (regulador de crescimento) ninguém cotou.
- **0026** (08/12/2026) — Solicitação do perfil Simples na Boa Vista, 9 itens: 5 com fornecedor padrão TratorMaq (R$
  6.820,00), 3 com Posto Estrada Real (R$ 23.364,00) e 1 sem fornecedor padrão (lona de cobertura, R$ 780,00).
- 08/12/2026: na 0022, Cerrado e AgroNutri aceitam fornecimento parcial; na 0023, a TratorMaq aceita.
- ~~Por baixo, itens e respostas ficam num registro de apoio com uuid de Solicitação (a própria Solicitação, ou um
  registro oculto na Cotação direta)~~ — 02/12: itens e respostas são do próprio pedido; a aba de cotações, o mapa, o
  envio e o link público trabalham pelo uuid dele. Recarregar a página volta tudo ao inicial.

## Como validar

0. (02/12, onda F1, com `FISCAL_PROTOTYPE`) Nova cotação com a Operação "Aplicação por terceiros": a busca do item
   traz só os 4 serviços (Diária de colheita manual, Frete de insumos, Pulverização aérea, Revisão de máquinas). Sem
   Operação, o item fica desabilitado com "Escolha a Operação para buscar o produto". Conferido no navegador em
   02/12/2026.
1. Menu Suprimentos: Solicitações de compra, **Cotações**, Ordens de compra e Parametrizações (Onda 6).
2. **Cotações** (02/12: só a etapa Cotação, códigos do pedido): em "Em andamento" aparecem ~~0023, 0014 e 0013~~
   ~~0024, 0023, 0014 e 0013 (leva 2, 02/12)~~ 0025, 0024, 0023, 0014 e 0013 (08/12/2026);
   "Canceladas" vazia (~~"Finalizadas" mostra a COT-0001~~ — a finalizada já é Ordem); origem "Diretas" só a 0023; a
   busca "lubrificantes" acha a 0023.
3. **Fluxo 1:** Solicitação **0022** → "Aceitar e cotar" (5 fornecedores já marcados; a Operação "Compra de sementes"
   vem da Solicitação) → abre a **Cotação 0022** (o mesmo pedido) "Em análise", 4 de 5, com a origem "Veio da etapa
   Solicitação do mesmo pedido" → a 0022 sai da lista de Solicitações e aparece em Cotações → "Finalizar e gerar
   ordens": ~~a sugestão dá 3 ordens (total R$ 82.270,50); trocar o milho para a AgroNutri dá 2~~ (08/12/2026, por
   proposta) "Usar a sugestão de menor custo" marca Sementes Brasil Central e Campo Forte: "5 de 5 itens cobertos · 2
   ordem(ns) de compra · total R$ 82.767,50" (valor calculado pela regra; não conferido no navegador) → enviar
   (Completo: ciência e aprovação, passo 14) → a Cotação fica Finalizada com o aviso "Este pedido agora está em Ordem
   de compra" e a aba das Ordens com **0022** (Sementes Brasil Central) e **0022-2** (Campo Forte) e os itens em
   ordem. ~~0022 (AgroNutri) e 0022-2 (Campo Forte)~~ ~~3 Ordens OC-xxxx~~. Variante do conflito com escolha: marcar
   Cerrado e AgroNutri (as duas aceitam parcial) mostra os 5 itens em "Itens em mais de uma proposta aprovada" e pede
   com qual proposta cada um fica.
4. Abrir uma das Ordens: a aba Origem ("Veio da etapa Cotação do mesmo pedido"; no filho, "Pedido-filho de 0022") e o
   **preço cotado** (ex.: inoculante a R$ 16,90, não os R$ 18,00 da Solicitação).
5. Abrir a Solicitação 0022 sem recarregar: o aviso "Este pedido agora está em Ordem de compra" no topo e na aba
   Cotações, com "Abrir em Ordem de compra"; não há "Aceitar e cotar" nem "Gerar ordens de compra". ~~"Convertida em
   cotação", aba Cotações com o resumo e o link, Vínculos com a Cotação~~.
6. **Fluxo 2:** Cotações → "Nova cotação": criar vazio acusa a fazenda; preencher fazenda, Operação, um item e dois
   fornecedores → abre a Cotação "Aberta" com o **próximo número da sequência comum** (ex.: 0032), origem "Cotação
   direta", 0 de 2; a Operação troca no detalhe ("Operação da cotação trocada.").
7. **Perfil Simples:** Solicitação **0015** → "Aceitar e cotar" pede Operação e um fornecedor (08/12/2026: já vem a
   TratorMaq, o fornecedor padrão dos produtos) → abre direto a **Ordem 0015** ao preço da Solicitação (a Cotação
   automática fica Finalizada, para leitura). Conferido no navegador em 08/12/2026.
8. Tela única de Solicitações: o seletor de visões não tem "Em compra" nem "Recebimento".
9. **Adicionar fornecedor (Onda 5):** Cotação **0014** (~~COT-0003~~) → "Adicionar Fornecedor": a lista não traz
   Posto, Cerrado nem AgroNutri (já estão); escolher Campo Forte → a aba passa a "(4)", "1 de 4" e Campo Forte
   "Aguardando" (conferido no navegador em 02/12, antes do objeto único).
10. **Cancelar cotação (Onda 5):** Cotação **0014** → "Cancelar cotação" → justificativa → a situação vira
    "Cancelada", o motivo aparece nos dados, somem "Cancelar cotação", "Finalizar e gerar ordens" e "Adicionar
    Fornecedor". Pela regra de filtro, a 0014 sai de "Em andamento" e fica em "Canceladas" e "Todas". A Cotação 0012
    (Finalizada, já é Ordem) não tem o botão.
11. **Coluna Tipo (Onda 5; 02/12: Operação):** tela única → Rejeitadas: a 0018 aparece com a Operação "Compra de
    defensivos" (~~"Produto"~~).
12. **Mínimo de cotações (Onda 6):** Cotação **0013** (~~COT-0002~~; ~~R$ 108.800,00~~ 08/12/2026: R$ 105.536,00, a proposta da Sementes Brasil Central com o desconto; 2 de 2): "Acima de R$ 50.000,00: exige 3", aviso "Pela
    estimativa, faltam 1" ~~e "Finalizar e gerar ordens" desabilitado~~; 02/12: "Finalizar e gerar ordens" abre e o
    diálogo diz "Faltam 1 cotação(ões) respondida(s) para a faixa do total escolhido…", com o envio desabilitado.
13. **Gera direto (Onda 6):** Cotação **0023** (~~COT-0004~~; ~~R$ 11.112,00~~ 08/12/2026: R$ 11.138,00, Posto com os
    dois óleos e TratorMaq, que aceita parcial, só com a graxa; faixa "De R$ 10.000 a R$ 50.000: exige 2", 2
    respondidas) → "Finalizar" → "Usar a sugestão de menor custo" → "Dentro da aprovação automática" (até R$ 15.000 no
    mês) → "Gerar 2 ordem(ns)" →
    Finalizada; o pedido vira a Ordem **0023** (Posto, o maior valor) e nasce o filho **0023-2** (TratorMaq) — conferido
    no navegador em 02/12/2026.
14. **Aprovação por alçada (Onda 6; 02/12 com a fusão):** 0022 (perfil Completo desde 02/12) → "Aceitar e cotar" com
    "Compra de sementes" → a Cotação 0022 (~~COT-0005~~; ~~R$ 82.270,50~~ 08/12/2026: estimativa de R$ 82.767,50, calculada pela regra; exige 3, 4 respondidas; ciência do João; aprovadores João e Carlos;
    Beatriz fora da fazenda) → "Finalizar": ~~trocar o adubo para "Sem ordem" recalcula (R$ 46.030,50, outra faixa, 1
    aprovação); voltar~~ (08/12/2026, por proposta: marcar só a Sementes Brasil Central recalcula o total e a faixa;
    "Usar a sugestão de menor custo" volta às duas propostas) → "Enviar para aprovação" → **"Aguardando ciência"** (etapa Ciência) → "Dar ciência como João
    Batista Lima" → "Aguardando aprovação" 0 de 2 → "Aprovar como João Batista Lima" → "Agora: 2ª aprovação, de Marina
    Duarte (encarregado de João Batista Lima)" → "Aprovar como Marina Duarte" → Finalizada; o pedido vira a Ordem 0022
    com os filhos 0022-2 e 0022-3 (~~3 Ordens~~); o histórico mostra a ciência e as duas aprovações. (02/12/2026,
    conferido no navegador com o milho na AgroNutri: Ordem 0022 + filho 0022-2.) Variante: aprovando primeiro como Carlos, a 2ª é da Ana, com o aviso de que ela não
    controla a Fazenda Santa Rita. "Devolver" na ciência e "Recusar" na aprovação (com motivo) devolvem a "Em análise",
    com o motivo no histórico. ~~"Aprovar como Marina Duarte" (1 de 2) → "Aprovar como João Batista Lima"~~ (Padrão, 2 de
    2). Conferido no navegador em 02/12 (roteiro, recálculo, devolver e a variante do Carlos).
15. Testes: `npx vitest run src/pages/Administrativo/Cotacoes src/pages/Administrativo/Solicitacao/prototype src/pages/Administrativo/OrdensCompra`.
16. **Rateio na aprovação (02/12/2026, leva 2):** Cotação **0024** → "Rateio do custo" com os dois serviços (Manutenção de
    máquinas · Custeio · Geral — Boa Vista · origem Operação) e "Rateio do custo: Ana Paula Ribeiro (ordenador de
    despesas, na vez) pode ajustar…" → "Ajustar rateio" → o motor para "Máquinas e oficina — Boa Vista" → "Salvar
    rateio" (só essa linha fica "Ajustado por Ana Paula Ribeiro…") → "Aprovar como Ana Paula Ribeiro" → Finalizada →
    "Abrir em Ordem de compra" → a Ordem 0024 com o rateio ajustado. Na 0022 (insumos, só itens de armazém), o painel não
    oferece o ajuste e a seção diz que nenhum item vira custo na compra. Conferido no navegador em 02/12/2026 (0024).
17. **Aprovação por proposta (08/12/2026):** Cotação **0025** → "Finalizar e gerar ordens": abre com "0 de 30 itens
    cobertos · 0 ordem(ns) de compra · total R$ 0,00" e as três propostas lado a lado (AgroVale "7 de 30", Cerrado "11
    de 30", AgroNutri "15 de 30"; só a Cerrado com "Aceita fornecimento parcial: Sim") → "Usar a sugestão de menor
    custo" marca as três: "28 de 30 itens cobertos · 3 ordem(ns) de compra · total R$ 1.104.580,00".
18. **Conflito (08/12/2026):** ainda na 0025, "Itens em mais de uma proposta aprovada (5)": inseticida para percevejo,
    inseticida para lagarta, adjuvante, óleo mineral e espalhante ficam na AgroVale e saem da Cerrado (a única que
    aceita parcial; a escolha já vem feita). "Ver itens" da Cerrado → os 5 aparecem como "Sai desta proposta" e os
    outros 6 como "Vai na ordem"; a busca filtra pelo nome.
19. **Não dá para aprovar juntas (08/12/2026):** Cotação **0013** → "Finalizar" → marcar Sementes Brasil Central e
    depois Cerrado Agro: a segunda não marca e aparece "Não é possível aprovar Cerrado Agro Comércio e Sementes Brasil
    Central juntas: as duas cotaram 1 item(ns) em comum e nenhuma aceita fornecimento parcial."
20. **Nova rodada (08/12/2026):** na 0025, com a sugestão aplicada, a linha "2 item(ns) sem cobertura vão para uma nova
    rodada de cotação: Grafite para sementes, Regulador de crescimento." → "Enviar para aprovação" → "Aprovar como João
    Batista Lima" → "Aprovar como Marina Duarte" → Finalizada; a aba das Ordens mostra **0025** (AgroNutri, 15 itens),
    **0025-2** (Cerrado, 6 itens) e **0025-3** (AgroVale, 7 itens) e "Nova rodada de cotação **0025-4** — 2 item(ns) sem
    cobertura". Abrir a 0025-4: Aberta, 0 de 3, origem "Nova rodada da cotação 0025". Abrir a Ordem 0025: aviso "Esta
    solicitação gerou 3 ordens de compra" com os links e, na aba Pagamento, "30/60/90 dias", frete R$ 6.400,00, outras
    despesas −R$ 8.200,00 (o desconto) e 3 parcelas que conferem com o total.
21. **Perfil Simples por fornecedor (08/12/2026):** Solicitação **0026** → "Aceitar e cotar" abre o painel "Aceitar e
    gerar ordens": 0026 · Posto Estrada Real · 3 itens · R$ 23.364,00; 0026-2 · TratorMaq · 5 itens · R$ 6.820,00; "Sem
    fornecedor definido" · 1 item · R$ 780,00; embaixo "1 item(ns) sem fornecedor definido." e o botão desabilitado →
    "Ver itens" do grupo sem fornecedor → marcar a lona → "Mover para outro fornecedor": TratorMaq → "Mover" (ou
    "Atribuir todos a um fornecedor") → TratorMaq passa a 6 itens, R$ 7.600,00 → "Aceitar e gerar 2 ordem(ns)" → abre a
    **Ordem 0026** (Posto) com "Esta solicitação gerou 2 ordens de compra" e o link da **0026-2** (TratorMaq).
    Variante: trocar a Operação para "Compra de fertilizantes" mostra "A operação Compra de fertilizantes não aceita 8
    item(ns) desta solicitação. Escolha a operação de cada ordem." e um seletor de Operação por Ordem (só com
    `FISCAL_PROTOTYPE`).
22. **Link público (08/12/2026):** `/orcamento/demo-22-4` (senha de demonstração) mostra "Aceita fornecimento parcial"
    depois da previsão de entrega, desligado.
23. **Mapa de cotações (08/12/2026):** Cotação **0023** → "Mapa de Cotações": "Sugestão de menor custo R$ 11.138,00 — 2
    proposta(s) · cobre 3 de 3 itens" e as linhas Validade e "Aceita fornecimento parcial".
    Passos 17 a 23 conferidos no navegador em 08/12/2026 (recarregar a página volta os dados ao inicial).
24. Testes novos: `npx vitest run src/utils/quotationProposals.test.ts src/utils/supplierGroups.test.ts
    src/pages/Administrativo/Cotacoes`.
25. **Fornecedor padrão da ficha (08/12/2026):** Solicitação **0026** → "Aceitar e cotar": 0026 · Posto Estrada Real ·
    3 itens · R$ 23.364,00; 0026-2 · TratorMaq · 5 itens · R$ 6.820,00; "Sem fornecedor definido" · 1 item · R$ 780,00
    (os mesmos números, agora lidos da ficha do produto). Fechar; Produtos → **000701 Filtro de óleo do motor** →
    Editar → aba Fornecedores → adicionar o Posto Estrada Real com um código e marcar como padrão → Salvar → voltar à
    0026 → "Aceitar e cotar": Posto 4 itens (R$ 23.880,00) e TratorMaq 4 itens (R$ 6.304,00).
26. **Editar produto pela Solicitação (08/12/2026):** Solicitação 0026 em edição
    (`/administrativo/solicitacao/0000d3e0-0000-4000-8000-000000000026`) → lápis do 1º item: abre a ficha "Código
    000701 · Filtro de óleo do motor" com as abas, sem "Produto não encontrado". O 9º item (lona) mostra "Cadastrar
    produto".
27. **Texto da estimativa (08/12/2026):** Cotação **0013** → bloco "Faixa de cotação e alçada" → dica do "Valor da
    cotação (estimativa)": "Pela sugestão de menor custo, com propostas inteiras…".
    Passos 25 (primeira parte) e 26 conferidos no navegador em 08/12/2026; a troca do fornecedor padrão e o passo 27
    estão cobertos por teste (`suppliersDemo.test.ts`) e pela leitura do texto, não conferidos no navegador.
28. Testes: `npx vitest run src/mocks/dev-api/handlers/suppliersDemo.test.ts`.

**29/12/2026 (front oficial).** Os passos 29 a 35 valem sobre os anteriores: onde um roteiro acima fala em "Aprovar
como", campo Fazenda na Nova cotação, seletor de Operação da cotação, Operação por Ordem, código de ordem prevista ou nova
rodada automática, vale o que está aqui. Cobertos por teste automático; **não conferidos no navegador**.

29. **Itens pendentes:** Cotação **0025** → "Finalizar e gerar ordens" → "Usar a sugestão de menor custo" → a tela avisa
    dos 2 itens sem cobertura. Depois de aprovada, eles ficam em "Itens pendentes" e a 0025 continua na lista com "2 itens
    pendentes"; nenhuma rodada nasce sozinha.
30. **Nova rodada:** nesse bloco (ou na linha da lista), escolher itens, prazo e fornecedores → "Criar nova rodada". Sem
    prazo, com prazo passado, sem item ou sem fornecedor, a tela recusa.
31. **Encerrar pendentes:** sem justificativa, recusa; com ela, o item mostra o motivo e a Ordem não muda.
32. **Operação por item:** Cotação **0023** → aba Itens → "Corrigir operação". Item já cotado não troca de produto para
    serviço.
33. **Nova cotação:** vazia, acusa descrição, Operação e prazo; não há campo Fazenda. Com o perfil Simples (Fluxo de
    compra), pede forma de pagamento e, por item, fornecedor e preço; ao salvar, abre a Ordem.
34. **Perfil Simples:** Solicitação **0026** → "Aceitar e cotar": preço por item, forma de pagamento e "Falta: 1 sem
    fornecedor" no rodapé; o botão só libera sem falta.
35. **Resposta manual:** aba de cotações → adicionar ou editar uma resposta: Frete, Prazo de entrega (até 365 dias) e
    Aceita fornecimento parcial.
36. Testes: `npx vitest run src/mocks/dev-api/handlers/quotationsDemo.test.ts src/pages/Administrativo/Cotacoes
    src/utils/quotation src/utils/supplierGroups.test.ts src/validations/schemas/RequestQuotations`.

## A fazer

- [x] **Front (protótipo, 08/12/2026):** aprovação por proposta (cobertura, conflito e fornecimento parcial, sugestão de
      menor custo, nova rodada) e "Aceitar e cotar" por fornecedor no perfil Simples.
- [ ] **Backend:** campo "Aceita fornecimento parcial" e validade na resposta do fornecedor (link público e edição pelo
      comprador), devolvidos no mapa de cotações.
- [ ] **Backend:** "finalizar" por proposta — uma Ordem por proposta aprovada, com frete, desconto, condição de
      pagamento e prazo cotados; recusar item em duas Ordens e proposta que não aceita parcial sem todos os itens.
- [ ] **Backend:** nova rodada de cotação (filho na etapa Cotação com vínculo com o pai e os itens sem cobertura).
- [ ] **Backend:** "aceitar e cotar" do perfil Simples por grupos (fornecedor, itens e Operação por Ordem) e o
      fornecedor padrão do produto no detalhe da Solicitação.
- [ ] **Backend:** campo de desconto na Ordem (hoje o desconto da proposta entra negativo em "Outras despesas").
- [x] **Front (protótipo, 08/12/2026):** ler o fornecedor padrão da ficha do produto (D-50) — feito, com o catálogo
      único de produtos e o cadastro único de fornecedores. ~~No protótipo é um espelho nos produtos de demonstração
      da compra.~~
- [ ] **Backend:** o detalhe da Solicitação devolver, por item, o produto do cadastro e o vínculo padrão (fornecedor,
      código no fornecedor, embalagem e fator), lidos do cadastro de produtos na hora.
- [ ] **Front (protótipo):** os exemplos de compra ainda chamam 12 produtos por um nome curto próprio (ex.: "Diesel
      S10" para "Óleo diesel S10"), pela tabela de correspondência; armazém, categoria e centro do rateio desses
      produtos também seguem na tabela da compra. Passar a usar a descrição e os padrões da ficha.
- [x] **Front (protótipo, 29/12/2026):** escolher itens, prazo e fornecedores da nova rodada.
- [x] **Front (protótipo, 29/12/2026):** igualar a Cotação ao front oficial (seção "Igualada ao front oficial").
- [ ] **Front:** conferir no navegador os passos 29 a 35.
- [ ] **Front:** `Solicitacao/RequestQuotationAuthorizerDialog.tsx` ("Enviar para autorização") só é usado pelo formulário
      da Solicitação; excluir quando ele deixar de usar.

- [ ] **Backend:** ~~entidade Cotação~~ — 02/12/2026 (objeto único): a etapa Cotação do mesmo registro (situação,
      origem, fazenda, comprador, Operação herdada e trocável, prazo, itens, fornecedores convidados e respostas por
      item), "aceitar e cotar" (muda a etapa; ~~cria a Cotação e põe a Solicitação em "Convertida em cotação"~~),
      "finalizar e gerar ordens" (muda a etapa com o fornecedor de maior valor e cria os filhos por fornecedor, com o
      preço cotado). ~~`quotation_uuid` na Ordem~~ (o objeto é o mesmo). Ver "O que falta na API" no doc da Ordem.
- [ ] **Backend:** histórico de envio e senha do link públicos validados no servidor (ver Onda 3).
- [x] **Front:** cancelar a Cotação (Onda 5, 02/12): ação no detalhe, com justificativa, só enquanto não Finalizada.
- [ ] **Backend:** cancelar a Cotação (situação, justificativa, quem e quando) e devolver o motivo no detalhe.
- [x] **Front (Onda 6, 02/12):** a Cotação pede o mínimo de cotações da faixa de valor e, acima da aprovação
      automática, a aprovação por alçada (dupla ciência no Completo) antes de gerar as Ordens.
- [ ] **Backend:** situação "Aguardando aprovação" na Cotação, rodada de aprovação (alçada, aprovadores, quantos), decisões
      com quem e quando, e o aprovador sendo o usuário logado (no protótipo, "Aprovar como").
- [x] **Front (protótipo, 02/12):** "Aguardando ciência" (encarregado do solicitante, Completo), aprovadores só da fazenda
      da Cotação, vez de aprovar pela hierarquia e dupla aprovação pelo encarregado, valor pelo total escolhido.
- [ ] **Backend:** situação "Aguardando ciência", ciência e devolução com quem e quando, vez de aprovar pela cadeia de
      encarregados, valor da faixa e da alçada pelo total das Ordens escolhidas.
- [x] **Front (Onda 5, 02/12):** aba "Origem" na Ordem, Operação por item (ver o doc da Ordem).
- [x] **Front (Onda 5, 02/12):** "Adicionar fornecedor" grava nos dados de demonstração com o protótipo ligado.
- [ ] **Front:** editar o prazo de resposta e remover fornecedor depois de criada a Cotação.
- [x] **Front (protótipo, 02/12/2026, leva 2):** rateio dos itens escolhidos na aprovação, ajustado pelo ordenador de
      despesas na vez e herdado pela Ordem.
- [ ] **Backend:** rateio por item na etapa Cotação (com quem ajustou e quando), herdado pelas linhas da Ordem e pelos
      filhos ao finalizar; só o ordenador de despesas na vez ajusta (ESP-30, regras 6 e 7).

### Pendências de decisão

- 29/12/2026: alçada pelo total das propostas marcadas (hoje, decisão do dono de 08/12) ou por proposta, como no front
  oficial.
- 29/12/2026: na cotação direta do perfil Simples, o item sem fornecedor fica pendente na Ordem (hoje) ou mantém a
  cotação aberta, como no front oficial.
- ~~Se "Convertida em cotação" é uma situação nova da Solicitação na API (no protótipo é a 9 com rótulo próprio).~~
  Sem objeto desde 02/12/2026 (objeto único): o pedido muda de etapa; a API precisa da etapa explícita.
- ~~A leitura de "dupla ciência depois da cotação" (Ciência do gestor + Aprovação) e se ela pede dois aprovadores
  distintos.~~ Decidida em 02/12: ciência do encarregado do solicitante (não aprova) + aprovação da alçada; a dupla
  aprovação é o aprovador da faixa + o encarregado dele.
- Se, no Simples, a Cotação automática deve gerar a Ordem na hora (como no protótipo) ou esperar o comprador confirmar.
- Se a Solicitação convertida pode ser reaberta (no protótipo, não: o processo segue na Cotação). 02/12: "Reabrir" só
  existe na etapa Solicitação; voltar de etapa (Cotação → Solicitação) não existe no protótipo.
- 02/12/2026 (objeto único): confirmar a premissa PO-1 (o pai fica com o fornecedor de maior valor; filhos do maior para
  o menor) e PO-5 (Operação trocável também "Em análise"). Ver o doc da Ordem.
- ~~08/12/2026: confirmar as premissas PP-1 a PP-9.~~ Decidida em 08/12/2026: PP-1 a PP-5 e PP-8 confirmadas pelo
  dono; PP-7 substituída (fornecedor padrão lido da ficha do produto). Seguem abertas a PP-6 (proposta que perde todos
  os itens não gera Ordem; frete e desconto não mudam) e a PP-9 (até quando o comprador marca "Aceita fornecimento
  parcial").

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 02/12/2026 | (commit da Onda 4) | Doc criado com a Onda 4: Cotação como entidade e tela própria (lista, nova direta, detalhe, finalizar e gerar ordens), "Aceitar e cotar" na Solicitação, origem da Ordem, etapas por perfil e dados de demonstração |
| 02/12/2026 | (commit da Onda 6) | Onda 6: mínimo de cotações respondidas pela faixa de valor; "Aguardando aprovação" com os aprovadores da alçada (tipo da Operação + faixa), "Aprovar como"/"Recusar" e histórico; bloco "Faixa de cotação e alçada"; o "Finalizar" diz o caminho (direto ou aprovação) |
| 02/12/2026 | (commit da Onda 5) | Onda 5 (sobras da Onda 4): "Cancelar cotação" com justificativa; "Adicionar fornecedor" gravando nos dados de demonstração; coluna Tipo das listas antigas e da Autorização com Produto/Serviço (`RequestTypeBadge`); a Ordem mostra a Cotação na aba "Origem" |
| 02/12/2026 | (commit da fusão) | Fusão com Autorizadores: "Aguardando ciência" (encarregado do solicitante, Completo; não aprova), Ciência como etapa de verdade, aprovadores só da fazenda da Cotação, vez de aprovar (hierarquia e dupla aprovação pelo encarregado), valor pelo total escolhido ao finalizar (estimativa no detalhe), "Finalizar" decidido no diálogo; 0022 no perfil Completo |
| 02/12/2026 | (commit das decisões de 02/12) | Rodada de aprovação extraída para o painel comum `ApprovalRoundPanel` (também da Ordem avulsa), textos comuns em `prototype.approvalRound`; decisão e "Aguardando" em texto, não etiqueta; "Fornecedor"/"Vendedor" e canal do envio em texto; R, A e B sem leitura própria na coluna Tipo; chave `quotationMap.cheapest` (sem uso) removida |
| 02/12/2026 | (commit do objeto único) | Decisão do dono: a Cotação é a etapa Cotação do objeto único (um código só; ~~COT-xxxx~~, ~~"Convertida em cotação"~~, ~~registro de apoio~~); lista só da etapa, visões Em andamento/Canceladas/Todas; Operação herdada da Solicitação e trocável enquanto aberta; origem = etapa Solicitação do mesmo pedido; finalizar leva o pedido à Ordem (maior valor) com filhos por fornecedor; aviso "agora está em <etapa>"; roteiros e dados de demonstração com os códigos novos |
| 02/12/2026 | (commit da leva 2 da Ordem) | Decisões do dono: rateio do custo dos itens escolhidos (só sem armazém e serviço) na Cotação que aguarda a alçada, ajustado pelo ordenador de despesas na vez ("Ajustar rateio" no painel comum) e herdado pela Ordem; Cotação 0024 de demonstração (serviço tomado, aguardando a Ana); roteiro 16 |
| 02/12/2026 | (commit da varredura de textos) | Textos explicativos retirados da tela (alta fidelidade); explicações viraram hint |
| 02/12/2026 | (commit da onda F1 fiscal) | Onda F1 da fila fiscal (`FISCAL_PROTOTYPE`): busca do item da Nova cotação pelo tipo de produto aceito pela Operação, com mensagem de bloqueio e recusa igual no simulador |
| 08/12/2026 | (branch `cotacao-por-proposta`) | Decisões do dono: aprovação por proposta (~~vencedor por item~~), barra de cobertura, conflito e "Aceita fornecimento parcial" (campo da proposta, também no link público), sugestão de menor custo por propostas inteiras, nova rodada de cotação para os itens sem cobertura, uma Ordem por proposta com frete, condição e prazo cotados; perfil Simples com "Aceitar e cotar" agrupado pelo fornecedor padrão (painel largo, mover e atribuir, Operação por Ordem) e aviso das Ordens geradas; regras puras em `src/utils/quotationProposals.ts` e `supplierGroups.ts`; exemplos 0025 e 0026; premissas PP-1 a PP-9 |
| 08/12/2026 | (branch `cotacao-por-proposta`, 2ª leva) | Decisões do dono: PP-1 a PP-5 e PP-8 confirmadas (valor total da proposta na faixa e na alçada, sugestão, conflito com uma saída, nova rodada com as Ordens, desconto em "Outras despesas", Simples ao preço da Solicitação e sem alçada); fornecedor padrão lido da ficha do produto (~~PP-7~~), catálogo único de produtos e cadastro único de fornecedores no simulador (tabela de correspondência), produto do item da Solicitação = produto do cadastro; texto "Pelo melhor preço de cada item…" trocado nos 3 idiomas; roteiros 25 a 28 |
| 08/12/2026 | (branch `filtros-na-linha-da-busca`) | Decisão do dono: filtros rápidos (visão e origem) na mesma linha da busca, logo depois dela, nas listas de Cotações e de Ordens de compra; `ListToolbar` ganhou a prop `quickFilters` |
| 08/12/2026 | (branch `checkout`) | Decisão do dono: "Aceitar e cotar" com ícone de duplo check (`TickDouble01Icon` em `design/icons.ts`) e a pergunta "Tem certeza que deseja…?" antes de aceitar, no diálogo (`AcceptAndQuoteDialog`) e no painel por fornecedor (`AcceptBySupplierPanel`); textos `acceptAsk*` nos 3 idiomas |
| 08/12/2026 | (branch `checkout`) | Decisão do dono: "Faixa de cotação e alçada" sem os atalhos de parametrização e com os dados em campos (grupos Cotações e Aprovação, `QuotationApprovalPanel.tsx`); sai o aviso "Não aprovam nesta fazenda" (`ExcludedApprovers` removido; rodada de aprovação e Ordem avulsa); textos novos `quoteGroup`, `approvalGroup` e rótulos nos 3 idiomas |
| 08/12/2026 | (branch `checkout`) | Decisão do dono: quadro de itens em tabela com edição na linha (`RequestQuotationItemsPanel.tsx`, textos `missingProduct` e `missingCount`); "O que está sendo aprovado" na ciência e na aprovação (`QuotationAwardedSection`, campo `awarded` da Cotação no simulador, não portar o simulador); a aba não trava pelos itens depois de finalizada (`RequestQuotationTab` com `itemsLocked`) |
| 08/12/2026 | (branch `checkout`) | Decisão do dono: "Propostas recebidas" enquanto se cota (`QuotationProposalsOverview.tsx`, só leitura, mesmo cálculo do modal; preço por item com o menor marcado; sem "menor total"); textos `proposals.overview*` nos 3 idiomas |
| 22/12/2026 | (revisão visual das capturas, a commitar) | Aviso de solicitações negadas (`components/Suprimentos/DeniedRequestsModal.tsx`): cada linha é o próprio link da solicitação, sem repetir "Clique aqui para ver", e a lista rola dentro do diálogo. Abrir ou não o diálogo nas listas avulsas segue como estava (decisão de produto). |
| 29/12/2026 | (migração do front oficial, a commitar) | Cotação igualada ao front oficial: itens pendentes com três saídas (~~nova rodada automática~~), condição de pagamento por proposta, "Aceita parcial" em leitura no Finalizar, operação por item, aprovação da pessoa logada com comparação, lista com ações e filtro lateral, cotação direta sem Fazenda, perfil Simples com preço e forma de pagamento, resposta manual com frete e prazo; saem "Enviar para autorização" e o modal antigo de WhatsApp; nomes novos |
