# Aprovadores e alçadas — fusão do cadastro de Autorizadores com as Parametrizações de compra

Atualizado em 02/12/2026 · Status: decidido (02/12) · protótipo em aplicação

Relacionados: [parametrizacoes-de-compra.md](parametrizacoes-de-compra.md) (Alçadas da Onda 6, já no protótipo),
[suprimentos-ondas-reuniao-01-12.md](suprimentos-ondas-reuniao-01-12.md) (plano),
[operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md) (Tipo de operação, base das alçadas)

> Levantamento feito em 02/12/2026 na API oficial (`GB.Cerne.Api`, develop `91bd3bcd7`: migrations, models e o motor
> de autorização), no front oficial (`GB.Cerne.FrontEnd`, develop) e neste front. O banco foi lido pelo **esquema das
> migrations**, sem o dump (regra do dono para esta frente). Nada foi alterado na API nem no front oficial.

## Regras vigentes

### Decisões do dono (02/12/2026)

- **02/12 — O menu Cadastros Base › Pessoas › Autorizadores morre.** O lugar novo é Suprimentos › Parametrizações ›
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
- **Em confirmação:** a ciência do encarregado que também é aprovador da faixa contar como uma aprovação (veio aprovada
  na proposta 4, com pedido de explicação na decisão 4). O protótipo aplica assim, como o Cerne faz hoje.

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

1. **Um lugar só: Suprimentos › Parametrizações › Aprovadores** (ficha) e **Alçadas de aprovação** (regra).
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
   solicitante depois da cotação". Quem dá a ciência sai do vínculo do item 2. Se o encarregado também é aprovador da
   faixa, a ciência dele conta como uma aprovação (o `auto_promote` de hoje). "Dupla ciência" passa a significar só
   isto: ciência do encarregado + aprovação da alçada; "2 aprovadores" é outra regra, a quantidade da faixa.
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

- Este documento (proposta). Nenhuma tela mudou.

## Como validar

- Conferir as citações nos arquivos da API indicados acima (migrations em `database/migrations`, motor em
  `app/Actions/RequestPurchase/`).
- Depois das decisões, a versão no protótipo é conferida em Suprimentos › Parametrizações › Aprovadores e alçadas.

## A fazer

- [ ] **Front (protótipo):** aplicar a fusão na branch `suprimentos` depois das decisões (aba Aprovadores com "É
      encarregado de" e "Onde aprova"; Ciência do encarregado no Fluxo de compra; atalho do menu antigo).
- [ ] **Backend:** tabelas de alçada e faixa, conversão por cliente, motor lendo as faixas, correções listadas.
- [x] ~~**Dados:** contar quem usa autorizador condicional.~~ Dispensado em 02/12 (dados do legado, sem usuário ativo).

**Pendências de decisão**

1. **Ciência que conta como aprovação:** quando o encarregado também é aprovador da faixa, a ciência dele vale como
   uma das aprovações necessárias? O protótipo aplica "sim" (como o Cerne faz hoje), em confirmação.

Decididas em 02/12 (ver "Decisões do dono"): quem dá a ciência, onde se edita o encarregado, alçada só por tipo de
operação, condicional substituído, mínimo de cotações só nas faixas, menu antigo removido, dados apagados.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 02/12/2026 | `d635e23` | Levantamento de Autorizadores, encarregado e Ciência (API, banco pelo esquema, fronts) e proposta de fusão com as Alçadas |
| 02/12/2026 | (este commit) | Decisões do dono: menu antigo removido, encarregado na ficha do Aprovador, alçada só por tipo de operação nas fazendas do aprovador, condicional substituído, mínimo só nas faixas, dados apagados sem conversão |
