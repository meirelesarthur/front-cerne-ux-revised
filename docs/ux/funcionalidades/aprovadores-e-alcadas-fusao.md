# Aprovadores e alçadas — fusão do cadastro de Autorizadores com as Parametrizações de compra

Atualizado em 29/12/2026 · Status: decidido (02/12) · aplicado no protótipo (02/12; não portar) + a fazer na API

Relacionados: [parametrizacoes-de-compra.md](parametrizacoes-de-compra.md) (Alçadas da Onda 6, já no protótipo),
[suprimentos-ondas-reuniao-01-12.md](suprimentos-ondas-reuniao-01-12.md) (plano),
[operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md) (Tipo de operação, base das alçadas)

> Levantamento feito em 02/12/2026 na API oficial (`GB.Cerne.Api`, develop `91bd3bcd7`: migrations, models e o motor
> de autorização), no front oficial (`GB.Cerne.FrontEnd`, develop) e neste front. O banco foi lido pelo **esquema das
> migrations**, sem o dump (regra do dono para esta frente). Nada foi alterado na API nem no front oficial.

## Regras vigentes

### Igual ao front oficial (29/12/2026)

- **Lista de Aprovadores:** Pessoa, Fazendas, Ordenador de despesas e Situação, com **Abrir** e **Excluir** na linha
  (excluir pede confirmação; quem está em alguma alçada não sai). ~~Colunas "Encarregado de" e "Onde aprova" na lista~~:
  Substituída em 29/12/2026 (front oficial); as duas informações ficam na ficha.
- **O último nível da alçada pode ter teto;** acima dele a compra é bloqueada. Detalhe em
  [parametrizacoes-de-compra.md](parametrizacoes-de-compra.md).
- **"Para eu aprovar" é função, não perfil:** aparece para qualquer pessoa e só lista o que está na vez dela (ciência ou
  aprovação), uma linha por proposta. A tela antiga de Autorização redireciona para lá. Detalhe em
  [suprimentos-ondas-reuniao-01-12.md](suprimentos-ondas-reuniao-01-12.md).

### Decisões do dono (02/12/2026)

- **02/12 — O menu Cadastros Base › Pessoas › Autorizadores morre.** O lugar novo é Compras › Parametrizações ›
  Aprovadores (sem atalho no menu antigo).
- **02/12 — Ficha do Aprovador enxuta:** pessoa, ativo, fazendas que controla, ordenador de despesas e **"É encarregado
  de"** (o vínculo de encarregado é editado na ficha do Aprovador).
- **02/12 — Alçada só por tipo de operação**, com faixas de valor, aprovadores e quantos precisam aprovar. O aprovador
  só vale nas **fazendas que ele controla**. Não há faixa diferente por fazenda.
- **02/12 — A Ciência é uma etapa do fluxo** (perfil Completo, depois da cotação), dada pelo **encarregado do
  solicitante, como hoje**.
- **02/12 — Autorizador condicional é substituído** pelas alçadas por tipo de operação. Não é preciso contar quem usa:
  os dados de hoje são do legado que o Cerne está recriando, sem usuários ativos.
- **02/12 — Mínimo de cotações só nas Faixas de cotação**, valendo em todos os caminhos.
- **02/12 — Dados atuais: apagados, sem conversão** (decisão delegada pelo dono ao Atlas). Motivo: não há usuário ativo,
  o significado muda (alçada da pessoa → alçada da faixa) e uma conversão automática criaria faixas sem sentido de
  negócio. Cliente novo nasce com uma alçada padrão (todas as operações, uma faixa aberta, o titular como aprovador) e
  uma faixa de cotação padrão (mínimo 1).
- ~~**Em confirmação:** a ciência do encarregado que também é aprovador da faixa contar como uma aprovação (veio
  aprovada na proposta 4, com pedido de explicação na decisão 4). O protótipo aplica assim, como o Cerne faz hoje.~~
  **Substituída em 02/12/2026: a ciência não conta como aprovação; o aprovador clica Aprovar** (menos atrito: a pessoa
  sente que aprovou). Mesmo que o encarregado do solicitante seja aprovador da faixa, depois de "Dar ciência" ele
  aprova na etapa de Aprovação.
- **02/12 — Dupla aprovação = o aprovador da faixa + o encarregado DELE.** A 1ª aprovação é de um aprovador da faixa
  liberado pela hierarquia; a 2ª, do encarregado de quem aprovou primeiro (mesmo fora da faixa); com N aprovações,
  sobe a cadeia. Ver "Regras vigentes de 02/12" abaixo.
- **02/12 — O valor que define a faixa (mínimo de cotações e alçada) e a aprovação automática é sempre o total das
  escolhas feitas ao finalizar** (~~o fornecedor de cada item~~ — substituída em 08/12/2026: as propostas aprovadas,
  com frete e desconto; é o que vira Ordem), não a soma dos menores preços. Detalhe
  em [parametrizacoes-de-compra.md](parametrizacoes-de-compra.md) e [cotacao-de-compra.md](cotacao-de-compra.md).
- **08/12 — Fazendas que controla e "É encarregado de" ficam em dois painéis lado a lado** na ficha do Aprovador
  (caixa cinza de parametrização, cada um com busca, "Marcar todos" / "Limpar" e o contador "N de M selecionadas");
  ~~listas de marcar em coluna única, uma abaixo da outra~~ (substituída em 08/12/2026). Em tela estreita, um painel
  fica abaixo do outro.

### Regras vigentes de 02/12 (aplicadas no protótipo)

Interpretação escrita, como o protótipo aplica (regras puras com teste em
`OrdensCompra/parametrizacoes/purchaseParameters.ts` e `approvers.ts`):

1. **Aprovador vale só nas fazendas que controla.** Na Cotação, os aprovadores da faixa são os ativos que controlam a
   fazenda dela; os outros aparecem como "Não aprovam nesta fazenda". Sem nenhum que possa começar, a Cotação não
   finaliza (aviso, como "sem alçada").
2. **Ciência (perfil Completo), etapa própria depois da cotação:** ao finalizar acima da aprovação automática, a Cotação
   vai para **Aguardando ciência** com os encarregados do solicitante (vínculo "É encarregado de"; na Cotação direta, o
   solicitante é quem criou a Cotação). Basta um encarregado: "Dar ciência" segue para **Aguardando aprovação**;
   "Devolver" (com motivo) volta para Em análise. Sem encarregado, pula a ciência. Simples e Padrão não têm ciência. A
   ciência não aprova (decisão acima).
3. **Ordem pela hierarquia (1ª aprovação):** começa pelos aprovadores da faixa que não são encarregados de nenhum outro
   aprovador da faixa (os "internos"); quem é encarregado de outro aprovador da faixa espera ele aprovar. Sem vínculo
   entre si, qualquer um começa. Só o vínculo direto entre aprovadores da faixa conta.
4. **Faixa com 1 necessário:** termina na 1ª aprovação (não sobe). Ex.: "de R$ 10.000 a R$ 50.000, João ou Marina" com a
   Marina encarregada do João: quem está liberado é o João; a Marina nunca chega a aprovar nessa faixa (confirmado pelo
   dono em 02/12/2026).
5. **Faixa com 2 ou mais (dupla aprovação):** a 2ª aprovação é do **encarregado de quem aprovou primeiro** — aprovador
   ativo, mesmo que não esteja na faixa; com N aprovações, a 3ª é do encarregado do 2º, e assim por diante. Com mais de
   um encarregado, qualquer um deles. O painel mostra "Agora: 2ª aprovação, de Marina Duarte (encarregado de João
   Batista Lima)" e só ele tem o botão.
6. **Validação:** numa faixa que exige 2 ou mais, todo aprovador ativo da faixa precisa ter encarregado ativo vinculado
   (com N, uma cadeia de N − 1). A tela de Alçadas não salva e diz por pessoa ("João Batista Lima precisa de um
   encarregado vinculado: esta faixa (alçada 1, nível 3) exige dupla aprovação."), com o botão para a ficha dele. A
   ficha do Aprovador avisa quando ele está numa faixa assim sem encarregado, ou quando a mudança deixa outro sem.
7. **Premissa (02/12):** se o encarregado que dá a 2ª aprovação não controla a fazenda da Cotação, a Cotação **avisa e não
   bloqueia** ("Ana Paula Ribeiro não controla a Fazenda Santa Rita; a aprovação vale assim mesmo.").
8. **Recusa:** só quem está na vez recusa; a recusa encerra a rodada e volta para Em análise (como antes).
9. ~~**Ordem pela hierarquia, 1ª versão (02/12):** degraus da faixa até a quantidade necessária — o encarregado de outro
   aprovador da faixa aprova depois dele, qualquer aprovador da faixa no seu degrau.~~ Substituída no mesmo dia pelo
   refino do dono (itens 3 a 6).

Como funciona hoje (fonte: API oficial; caminhos relativos a `GB.Cerne.Api/`).

### O cadastro de Autorizadores (Cadastros Base › Pessoas › Autorizadores)

| Campo | Onde fica | O que faz hoje |
|---|---|---|
| Usuário | `request_authorizers.user_id` | A pessoa que age. Um usuário pode ter mais de um cadastro (não é único) |
| Até (alçada máxima) | `request_authorizers.max_value` | Cobre a solicitação se `max_value ≥ valor` (maior cotação ou soma dos itens). **Um valor só, para todo tipo de compra e toda fazenda** |
| Nível | `authorizer_farms.level` (1 a 4, por fazenda) | Ordem da escalada: sem encarregado escolhido, entra o de menor nível; se a alçada de quem está na Ciência não cobre, sobe para o nível + 1 |
| Fazendas | `authorizer_farms` | Onde a pessoa pode autorizar |
| Mínimo de cotações | `request_authorizers.number_quotes` | Só é conferido num caminho (Ciência enviando para aprovação, tipos P/S/U/M). Não vale no envio da cotação nem na aprovação |
| Ordenador de despesas | `request_authorizers.expense_organizer` | Libera o Rateio na aprovação |
| Condicional + regras | `is_conditional`, `request_authorizer_rules` (`tipo_chamado` × `A` antes / `D` depois da cotação) | Convoca a pessoa a mais, pelo tipo da solicitação e pela fase. Não filtra valor, categoria nem centro de custo |
| Sem efeito | `description`, `min_value`, `is_manager`, `authorizer_farms.type` | Colunas mortas |

### O encarregado e a Ciência

- **Encarregado é o "chefe" do solicitante:** tabela `boss_user` (usuário → chefes), editada no cadastro de Usuário
  (campo "Encarregados"). Só pode ser encarregado quem tem cadastro de Autorizador numa fazenda do cliente.
- **Na criação da Solicitação** o solicitante escolhe o encarregado (obrigatório quando ele tem chefes). A Solicitação
  nasce em **Aguardando Ciência (4)**, com o encarregado como responsável (`second_request_authorizer_id`).
  Sem escolha, entra sozinho o autorizador ativo de **menor nível** da fazenda.
- **Ciência:** o encarregado decide para onde vai. Se a alçada dele cobre o valor, pode promover para si e aprovar
  (`auto_promote`). Se não cobre, escolhe um autorizador do **nível seguinte**.
- **Depois da cotação** o envio para autorização volta para **Ciência (4)** se alguém já deu ciência antes. É a "dupla
  ciência" de hoje: o encarregado vê a compra antes e depois da cotação, e só então ela vai para **Aprovação (3)**.
- **Condicionais** entram em sequência (antes ou depois da cotação, pelo tipo) e também passam pela Ciência.
- **Aprovação (3):** só o autorizador designado aprova; a compra segue para Aguardando a Compra (6).
- Não há tabela de aprovações: o histórico é `request_movements`, que grava o status **de onde** a pessoa agiu.

### O que as Parametrizações da Onda 6 já mostram (protótipo)

- Alçadas **por tipo de operação**, com faixas de valor; cada faixa tem aprovadores e **quantos precisam aprovar**
  (2 = dupla ciência, como a reunião de 01/12 descreveu). Faixas de cotação com o mínimo por valor.
- Os aprovadores do protótipo são 5 pessoas fixas; o cadastro de Autorizadores de produção não foi tocado.

### Onde os dois modelos não batem

| Hoje (Autorizador) | Parametrizações | Conflito |
|---|---|---|
| Alçada é **da pessoa** (um valor só) | Alçada é **da faixa** (tipo de operação × valor) | Mesma regra guardada em dois lugares |
| Escalada por **nível por fazenda** | Faixas por **tipo de operação** | Nível some ou vira a ordem da faixa |
| Mínimo de cotações **da pessoa** | Mínimo **da faixa de valor** | Duas fontes para o mesmo bloqueio |
| Ciência do **encarregado do solicitante** | "Dupla ciência" = **2 aprovadores na faixa** | São coisas diferentes com o mesmo nome |
| Condicional por **tipo de solicitação** (11 tipos) | **Tipo de operação** | O tipo de solicitação está saindo (Onda 2) |

### Fusão (decidida em 02/12; ver "Decisões do dono" acima)

1. **Um lugar só: Compras › Parametrizações › Aprovadores** (ficha) e **Alçadas de aprovação** (regra).
   ~~O item Cadastros Base › Pessoas › Autorizadores passa a abrir esta tela (o menu antigo vira atalho durante a
   transição).~~ Substituída em 02/12: o menu antigo morre.
2. **Aprovador = o Autorizador de hoje, mais enxuto.** Fica: pessoa, ativo, fazendas onde atua, ordenador de despesas.
   Ganha: **"É encarregado de"** (as pessoas cuja solicitação ele recebe para dar Ciência), que é a mesma tabela
   `boss_user` vista pelo outro lado. O cadastro de Usuário continua mostrando "Encarregados", lendo o mesmo vínculo.
3. **Alçadas por tipo de operação e faixa de valor** (como na Onda 6), com aprovadores e quantos precisam aprovar.
   Na ficha do Aprovador aparece o resumo "Onde aprova": tipo de operação e faixa, lido das alçadas. Assim dá para
   olhar **por faixa** ("quem aprova até R$ 50 mil em insumos") e **por pessoa** ("até quanto a Marina aprova") sem
   guardar a regra duas vezes.
4. **A Ciência fica no fluxo, não na pessoa.** Em Fluxo de compra, o perfil Completo diz: "Ciência do encarregado do
   solicitante depois da cotação". Quem dá a ciência sai do vínculo do item 2. ~~Se o encarregado também é aprovador da
   faixa, a ciência dele conta como uma aprovação (o `auto_promote` de hoje).~~ (Substituída em 02/12: a ciência não
   conta como aprovação.) "Dupla ciência" passa a significar só isto: ciência do encarregado + aprovação da alçada;
   ~~"2 aprovadores" é outra regra, a quantidade da faixa~~ a dupla aprovação é o aprovador da faixa + o encarregado
   dele (regra vigente de 02/12).
5. **Mínimo de cotações sai do Aprovador e vai para Faixas de cotação**, valendo em todos os caminhos (hoje só vale
   em um).
6. **Nível, alçada máxima e regras condicionais deixam de ser editados.** Os dados atuais são convertidos (abaixo).

### Como converter o que existe (API e banco)

- **Tabelas novas:** alçada (`tenant`, `operation_type_id`), faixa (`alçada`, `até`, `necessários`), aprovadores da
  faixa (`faixa`, `request_authorizer_id`) e faixa de cotação (`tenant`, `até`, `mínimo`).
- **`request_authorizers` fica** como a tabela de Aprovadores (pessoa, ativo, ordenador, fazendas). `max_value`,
  `number_quotes`, `is_conditional` e as regras ficam só para leitura até a conversão; as colunas mortas
  (`description`, `min_value`, `is_manager`, `authorizer_farms.type`) saem.
- ~~**Conversão por cliente:** os `max_value` distintos viram as faixas; os `number_quotes` viram as faixas de cotação;
  condicionais vão para revisão manual.~~ Substituída em 02/12: **sem conversão**. A migration apaga `max_value`,
  `number_quotes`, `is_conditional`, `authorizer_farms.level` e `request_authorizer_rules`; o cliente novo nasce com a
  alçada e a faixa de cotação padrão (no lugar de `CreateDefaultRequestAuthorizersAction`, que hoje cria o titular
  sem fazenda).
- **Motor:** `ResolveFarmAuthorizers`, `Acknowledge`, `Approve` e `ListEligible` passam a ler as faixas. A escalada
  por nível vira "próxima faixa que cobre o valor".
- **Corrigir junto** (achados do levantamento): `auth_id` lido pela GIA como "autorizador", mas é quem criou o cadastro
  (`SuprimentosGiaToolsRepository.php:48-52`); lista de autorizadores cortada em 1.000 por cliente
  (`per_page 1000`); regra condicional duplicada e diferente em `ListEligible` e `ResolveFarmAuthorizers`; qualquer
  comentário na Ciência conta como "já deu ciência"; autorizador padrão de cliente novo nasce sem fazenda (nunca é
  elegível); validação de encarregado existe em Usuário e não em Pessoas.

## O que mudou

Protótipo (02/12/2026; só com `PURCHASE_ORDER_PROTOTYPE` e os dados de demonstração; não portar). ~~Este documento
(proposta). Nenhuma tela mudou.~~

### Menu e rotas

- **Cadastros Base › Pessoas › Autorizadores (`cad-pes-aut`) sai do menu** com o protótipo ligado, e qualquer rota
  `/cadastros-base/autorizadores*` redireciona para a tela nova. O código de produção do cadastro antigo ficou (só
  escondido pela flag, como nas outras ondas).
- Item novo **Compras › Parametrizações › Aprovadores** (`adm-sup-apr`, antes de Alçadas de aprovação),
  `/administrativo/ordens-de-compra/parametros/aprovadores` (lista), `/novo` e `/:userUuid` (ficha). Permissões do
  cadastro antigo: ver `request-authorizers_view`; criar `_create`; salvar `_edit`; excluir `_delete`. Nenhuma
  permissão nova. Textos do menu e da central nos 3 idiomas.

### Aprovadores (lista e ficha)

- **Lista** (`PageHeader`, `ListToolbar`, `SimpleTable`, `StatusTag`; `parametrizacoes/ApproversList.tsx`): pessoa,
  fazendas, ~~encarregado de (quantas pessoas e os nomes), onde aprova ("4 faixa(s) · Compra de insumos, Compra para
  consumo")~~ (saíram em 29/12/2026), ordenador de despesas e situação; Abrir e Excluir na linha (29/12/2026). Busca por pessoa ou fazenda; clique na linha abre a ficha; "Novo aprovador".
- **Ficha** (`FormContainer`, `ToggleRow`, `Select`, `SettingsPanel` e `SelectionList` — novo no kit em 08/12/2026,
  `src/components/ui/SelectionList.tsx`; ~~`CheckboxListField`~~): pessoa (não muda depois de
  criada; um aprovador por pessoa), ativo, ordenador de despesas, **fazendas que controla** (ao menos uma) e **"É
  encarregado de"** (várias pessoas; pode apontar para outros aprovadores). Mostra quem é encarregado desta pessoa e
  avisa: quem fica sem encarregado ao salvar (a ciência dessas pessoas é pulada); quando a pessoa está numa faixa de
  dupla aprovação sem encarregado; quando a mudança deixa outro aprovador sem encarregado numa faixa assim.
  Desde 08/12, fazendas e "É encarregado de" ficam em dois painéis lado a lado (a partir da largura `lg`): busca de
  34px, "Marcar todos" (só o que a busca mostra) e "Limpar", linhas com o ícone de local (fazenda) ou as iniciais
  (pessoa), linha marcada em verde claro, área de altura fixa com rolagem e o contador "N de M selecionadas" no pé.
  Os avisos de encarregado ficam abaixo dos dois painéis.
- Quadro só leitura **"Onde aprova"** ("Compra de insumos · De R$ 10.000,00 a R$ 50.000,00 · 1 aprovação(ões)"), com
  o botão para as Alçadas. ~~"1 de 2"~~: com a dupla aprovação pelo encarregado, a quantidade da faixa não é "X dos N
  da faixa".
- Frase de ajuda **"O que saiu desta ficha"**: alçada máxima e nível → Alçadas de aprovação; mínimo de cotações →
  Faixas de cotação; condicional e regras → tipo de operação da alçada.
- Excluir: com confirmação; quem está em alguma alçada não sai (tire das alçadas ou desative).

### Alçadas de aprovação

- Os aprovadores vêm do cadastro de Aprovadores: só os ativos entram para escolha (um inativo que já estava na faixa
  aparece "(inativo)" para poder ser tirado). ~~Lista fixa "Nome — papel"~~.
- "Aprovadores necessários" aceita qualquer inteiro de 1 ou mais (a 2ª em diante é do encarregado, mesmo fora da
  faixa). ~~De 1 ao nº de aprovadores da faixa~~; ~~"2 = dupla ciência"~~.
- Salvar é bloqueado quando uma faixa de dupla aprovação tem aprovador sem encarregado vinculado. 02/12 (níveis em
  tabela, ver [parametrizacoes-de-compra.md](parametrizacoes-de-compra.md)): o aviso fica na linha do nível, embaixo do
  nome da pessoa, com o link "Abrir a ficha"; o rodapé repete a mensagem ao salvar. ~~Mensagem por pessoa num quadro
  embaixo da tela, botão "Abrir a ficha de <pessoa>"~~. O bloco "De onde vêm os aprovadores" abre a tela Aprovadores.

### Na Cotação

- Bloco "Faixa de cotação e alçada" (antes de finalizar, **estimativa** pelo menor preço de cada item): ganha a linha
  **Ciência** ("João Batista Lima (encarregado de Rodrigo Albuquerque) dá ciência antes da aprovação", "Pulada: …não tem
  encarregado" ou "Sem ciência no perfil Padrão") e "Não aprovam nesta fazenda: …".
- "Finalizar e gerar ordens": tudo pelo **total escolhido** (faixa de cotação, alçada, aprovação automática), recalculado
  a cada troca; caminho: direto, "Aguardando ciência", "Aguardando aprovação" ou bloqueado (faltam cotações, sem alçada,
  sem aprovador na fazenda).
- Situação nova **Aguardando ciência** (perfil Completo): bloco "Ciência do encarregado" com "Dar ciência como <pessoa>"
  e "Devolver" (motivo; volta para Em análise). A faixa de etapas fica na **Ciência** de verdade (entre Cotação e
  Aprovação); sem encarregado, a Ciência some da faixa. ~~No Completo, a Ciência era "até a 1ª aprovação"~~.
- "Aprovação da alçada": a vez de cada um (1ª pela faixa, "Aguardando <nome>" para o encarregado que espera; na dupla
  aprovação, "Agora: 2ª aprovação, de <encarregado> (encarregado de <quem aprovou>)", com o botão só para ele; aviso se
  ele não controla a fazenda). "Histórico de ciência e aprovações": deu ciência, devolveu, aprovou, recusou.
- **02/12/2026 (decisões do dono):** a rodada é o painel comum `OrdensCompra/parametrizacoes/ApprovalRoundPanel.tsx`,
  usado também pela **Ordem avulsa** acima da aprovação automática (mesma regra: faixa pelo total financeiro, aprovadores
  da fazenda, hierarquia e 2ª aprovação pelo encarregado; sem ciência). Menos etiquetas: a decisão e o "Aguardando" de
  quem ainda não decidiu são texto (~~etiqueta laranja "Aguardando"~~).

### Fluxo de compra

- Perfil Completo: "Cotação, ciência do encarregado do solicitante e aprovação" e, no diagrama, "Ciência do encarregado
  do solicitante depois da cotação. O encarregado vem do cadastro de Aprovadores…". "Quem aprova" continua lido das
  alçadas (coluna Necessários: "2 aprovação(ões)"); botão novo "Abrir os aprovadores".

### Dados de demonstração (`purchaseParametersDemo.ts`)

| Aprovador | Fazendas | É encarregado de | Ordenador | Situação |
|---|---|---|---|---|
| João Batista Lima | Santa Rita, Boa Vista | Rodrigo Albuquerque, Ana Paula Ribeiro | Não | Ativo |
| Ana Paula Ribeiro | Boa Vista | Carlos Menezes, Beatriz Lemos | Sim | Ativo |
| Marina Duarte | Santa Rita, Boa Vista | João Batista Lima | Sim | Ativo |
| Carlos Menezes | Santa Rita, Boa Vista | — | Não | Ativo |
| Beatriz Lemos | Boa Vista | — | Não | Ativo |
| Rafael Nogueira | Boa Vista | — | Não | Inativo |
| Rodrigo Albuquerque | Santa Rita | — | Não | Ativo |

- Paulo Henrique Souza ainda não é aprovador (para o "Novo aprovador"). Marina não tem encarregado (as cotações dela
  no Completo pulam a ciência).
- Alçada de insumos acima de R$ 50.000: **João, Carlos e Beatriz, 2 necessárias** (João → Marina; Carlos → Ana;
  Beatriz fica de fora na Santa Rita). ~~Marina e João, 2 de 2~~.
- A Solicitação **0022** passou ao perfil **Completo** (para o roteiro da ciência); a 0021 (legado, Aguardando
  Ciência) mostra o João como quem dá a ciência. ~~Marina~~.

### Arquivos

| Peça | Onde |
|---|---|
| Regras do cadastro (validação, encarregados, cadeia, elegíveis por fazenda, quem fica sem encarregado) | `OrdensCompra/parametrizacoes/approvers.ts` (com teste) |
| Regras da alçada (onde aprova, faixas sem encarregado, decisão e plano ao finalizar, ciência, vez de aprovar, transições) | `OrdensCompra/parametrizacoes/purchaseParameters.ts` (com teste) |
| Telas | `parametrizacoes/ApproversList.tsx`, `ApproverForm.tsx` (novas); `ApprovalTiersSettings.tsx`, `OrdensCompra/PurchaseOrderFlowSettings.tsx` |
| Cotação | `Cotacoes/prototype/QuotationApprovalPanel.tsx` (+ `QuotationScienceStage`), `QuotationEntityDetail.tsx`, `FinishQuotationDialog.tsx`, `quotationEntity.ts`, `quotationEntityRules.ts`; etapas `Solicitacao/prototype/purchaseOrderSteps.ts` |
| Rodada de aprovação comum (02/12: Cotação e Ordem avulsa) | `OrdensCompra/parametrizacoes/ApprovalRoundPanel.tsx` (`ApprovalRoundPanel`, `ParameterNotice`, `ExcludedApprovers`); textos `prototype.approvalRound` |
| Dados de demonstração | `mocks/dev-api/handlers/purchaseParametersDemo.ts` (Aprovadores com CRUD), `purchaseOrdersDemo.ts` (ciência, vez, total escolhido) |
| Menu, permissão, rotas | `config/v2/navigationTree.ts`, `navigationPermissions.ts`, `router/index.tsx` |
| i18n | `languageRequestPurchases.ts` (3 idiomas) + tipo `module-request-purchases`; `languageSidebar*.ts` (3 idiomas) |

## Como validar

Recarregue a página antes (os dados de demonstração voltam ao inicial).

1. **Menu antigo:** Cadastros Base › Pessoas não tem mais Autorizadores; abrir `/cadastros-base/autorizadores` leva a
   Compras › Parametrizações › Aprovadores (o item fica antes de Alçadas de aprovação).
2. **Lista:** 7 aprovadores; ~~João com "2 pessoa(s) — Rodrigo Albuquerque, Ana Paula Ribeiro" e "4 faixa(s)"~~
   (29/12/2026: só na ficha); Excluir na linha recusa quem está numa alçada; Rafael
   Inativo; busca "boa vista" filtra pela fazenda.
3. **Ficha do João:** fazendas Santa Rita e Boa Vista; "É encarregado de" Rodrigo e Ana; "Encarregado(s) desta pessoa:
   Marina Duarte"; "Onde aprova" com as 4 faixas. Desmarcar a Ana mostra "Ao salvar, Ana Paula Ribeiro fica sem
   encarregado…" (não salvar).
4. **Ficha da Marina:** desmarcar o João em "É encarregado de" avisa que o João fica sem encarregado numa faixa de dupla
   aprovação.
5. **Alçadas:** Compra para consumo, editar o nível 2 (Ana ou Marina) → "Aprovadores necessários" 2 → "Salvar nível": a
   linha mostra, embaixo de Marina Duarte, "Precisa de um encarregado vinculado: este nível exige dupla aprovação." e o
   link "Abrir a ficha"; Salvar → "Marina Duarte precisa de um encarregado vinculado: esta faixa (alçada 2, nível 2)
   exige dupla aprovação." (não salva). ~~Botão "Abrir a ficha de Marina Duarte" embaixo da tela~~ (02/12, níveis em
   tabela).
6. **Roteiro da Cotação (Completo):** Solicitação **0022** → "Aceitar e cotar" (a Operação "Compra de sementes" vem da
   Solicitação) → a **Cotação 0022** (o mesmo pedido, na etapa Cotação; ~~COT-0005~~ até o objeto único de 02/12), bloco
   com "Valor da cotação (estimativa)", Ciência do João, aprovadores João e Carlos e "Não aprovam nesta fazenda: Beatriz
   Lemos" → "Finalizar e gerar ordens": total R$ 82.270,50, faixa "Acima de R$ 50.000,00 — exige 3" e "vai primeiro
   para Aguardando ciência (João Batista Lima…) e depois para Aguardando aprovação (2 aprovação(ões))"; trocar o adubo
   para "Sem ordem" recalcula (R$ 46.030,50, faixa de R$ 10 mil a R$ 50 mil, 1 aprovação); voltar → "Enviar para
   aprovação" → **Aguardando ciência** (etapa Ciência) → "Dar ciência como João Batista Lima" → **Aguardando aprovação**
   0 de 2 (João e Carlos liberados) → "Aprovar como João Batista Lima" → "Agora: 2ª aprovação, de Marina Duarte
   (encarregado de João Batista Lima)", só a Marina com o botão → "Aprovar como Marina Duarte" → Finalizada: o pedido
   segue para Ordem de compra — **0022** (Sementes Brasil, o fornecedor de maior valor) e os filhos **0022-2** (Campo
   Forte) e **0022-3** (AgroNutri) (02/12/2026, objeto único; ~~3 Ordens OC-xxxx~~); histórico com a ciência e as duas
   aprovações.
7. **Variante:** no passo 6, aprovar primeiro como Carlos → a 2ª é da Ana, com o aviso "Ana Paula Ribeiro não controla
   a Fazenda Santa Rita; a aprovação vale assim mesmo."
8. **Devolver:** na "Aguardando ciência", "Devolver" com motivo → volta para Em análise; o histórico mostra "Devolveu".
9. Conferido no navegador em 02/12/2026: passos 1, 2, 3 (sem desmarcar a Ana), 4, 5, 6, 7 e 8. A desmarcação do passo 3
   ficou coberta pelos testes das regras (`requestersLeftWithoutSupervisor`).
10. Testes: `npx vitest run src/pages/Administrativo/OrdensCompra/parametrizacoes src/pages/Administrativo/Cotacoes
    src/pages/Administrativo/Solicitacao/prototype`.

## A fazer

- [x] **Front (protótipo, 02/12):** aplicar a fusão na branch `suprimentos` (tela Aprovadores com "É encarregado de" e
      "Onde aprova"; Ciência do encarregado como etapa no Fluxo de compra e na Cotação; menu antigo removido com
      redirecionamento; aprovadores só nas fazendas que controlam; ordem pela hierarquia e dupla aprovação pelo
      encarregado; valor pelo total escolhido). ~~Atalho do menu antigo~~ (decisão de 02/12: o menu morre).
- [ ] **Backend:** tabelas de alçada e faixa, motor lendo as faixas (fazendas do aprovador, ciência como etapa, vez de
      aprovar pela cadeia de encarregados, total escolhido), correções listadas, validação de encarregado nas faixas de
      dupla aprovação. ~~Conversão por cliente~~ (dados apagados, 02/12).
- [x] ~~**Dados:** contar quem usa autorizador condicional.~~ Dispensado em 02/12 (dados do legado, sem usuário ativo).

**Pendências de decisão**

1. ~~**Ciência que conta como aprovação:** quando o encarregado também é aprovador da faixa, a ciência dele vale como
   uma das aprovações necessárias? O protótipo aplica "sim" (como o Cerne faz hoje), em confirmação.~~ Decidida em
   02/12: não conta; o aprovador clica Aprovar.
2. ~~**Faixa de 1 necessário com hierarquia dentro dela** (ex.: "João ou Marina", Marina encarregada do João): pela
   regra, só o João fica liberado e a Marina nunca aprova nessa faixa. Confirmar.~~ Decidida em 02/12: é isso mesmo.
3. **Mais de um encarregado** de quem aprovou: o protótipo aceita qualquer um deles para a 2ª aprovação.
4. **Hierarquia indireta** (A encarregado de B, B de C, só A e C na faixa): o protótipo considera só o vínculo direto
   entre aprovadores da faixa (A e C sem ordem entre si na 1ª aprovação).
5. **Encarregado inativo ou sem a fazenda depois de enviada a Cotação:** a vez é calculada com o cadastro de agora; se o
   encarregado ficar inativo, o painel avisa que não há quem dê a 2ª aprovação (a Cotação fica parada até vincular
   outro ou cancelar).

Decididas em 02/12 (ver "Decisões do dono"): quem dá a ciência, onde se edita o encarregado, alçada só por tipo de
operação, condicional substituído, mínimo de cotações só nas faixas, menu antigo removido, dados apagados, ciência não
aprova, dupla aprovação pelo encarregado, valor pelo total escolhido.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 02/12/2026 | `d635e23` | Levantamento de Autorizadores, encarregado e Ciência (API, banco pelo esquema, fronts) e proposta de fusão com as Alçadas |
| 02/12/2026 | (commit das decisões) | Decisões do dono: menu antigo removido, encarregado na ficha do Aprovador, alçada só por tipo de operação nas fazendas do aprovador, condicional substituído, mínimo só nas faixas, dados apagados sem conversão |
| 02/12/2026 | (este commit) | Fusão aplicada no protótipo: tela Aprovadores (lista e ficha, CRUD), menu antigo escondido e redirecionado, aprovadores só nas fazendas que controlam, Ciência do encarregado como etapa ("Aguardando ciência"); decisões do dono do mesmo dia: a ciência não aprova, dupla aprovação = aprovador + encarregado dele (com validação nas Alçadas), valor pelo total escolhido ao finalizar |
| 02/12/2026 | (commit das decisões de 02/12) | Rodada de aprovação extraída para o painel comum `ApprovalRoundPanel` (Cotação e Ordem avulsa, decisão do dono de 02/12); decisão e "Aguardando" em texto, não etiqueta |
| 02/12/2026 | (commit do objeto único) | Roteiro da 0022 com o objeto único (a Cotação é a 0022; finalizada, vira a Ordem 0022 e os filhos 0022-2 e 0022-3); ~~COT-0005~~. Detalhe em [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) |
| 02/12/2026 | (commit da varredura de textos) | Textos explicativos retirados da tela (alta fidelidade); explicações viraram hint |
| 08/12/2026 | (este commit) | Ficha do Aprovador: fazendas e "É encarregado de" em dois painéis lado a lado (`SettingsPanel` + `SelectionList`, novo no kit) |
| 29/12/2026 | (a commitar) | Igual ao front oficial: lista de Aprovadores com Pessoa, Fazendas, Ordenador e Situação, e Excluir na linha; teto no último nível da alçada; "Para eu aprovar" sem exigir perfil |
