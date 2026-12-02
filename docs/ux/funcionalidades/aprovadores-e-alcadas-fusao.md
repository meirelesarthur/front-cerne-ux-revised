# Aprovadores e alçadas — fusão do cadastro de Autorizadores com as Parametrizações de compra

Atualizado em 02/12/2026 · Status: proposta

Relacionados: [parametrizacoes-de-compra.md](parametrizacoes-de-compra.md) (Alçadas da Onda 6, já no protótipo),
[suprimentos-ondas-reuniao-01-12.md](suprimentos-ondas-reuniao-01-12.md) (plano),
[operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md) (Tipo de operação, base das alçadas)

> Levantamento feito em 02/12/2026 na API oficial (`GB.Cerne.Api`, develop `91bd3bcd7`: migrations, models e o motor
> de autorização), no front oficial (`GB.Cerne.FrontEnd`, develop) e neste front. O banco foi lido pelo **esquema das
> migrations**, sem o dump (regra do dono para esta frente). Nada foi alterado na API nem no front oficial.

## Regras vigentes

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

### Proposta de fusão (recomendação; depende das decisões abaixo)

1. **Um lugar só: Suprimentos › Parametrizações › Aprovadores e alçadas.** O item Cadastros Base › Pessoas ›
   Autorizadores passa a abrir esta tela (o menu antigo vira atalho durante a transição).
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
- **Conversão por cliente:** como hoje não existe tipo de operação na compra, cria-se uma alçada "Todas as operações";
  os `max_value` distintos viram as faixas, em ordem, e cada autorizador entra como aprovador da faixa que a alçada
  dele cobre, com 1 necessário. Os `number_quotes` viram as faixas de cotação pelo mesmo corte. Autorizadores
  condicionais vão para uma lista de revisão manual.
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
- [ ] **Dados:** contar quantos clientes usam autorizador condicional, nível acima de 1 e mais de um cadastro por
      pessoa (consulta agregada ao banco, só números).

**Pendências de decisão**

1. **Quem dá a Ciência no perfil Completo:** o encarregado do solicitante, como hoje (recomendado), ou um responsável
   fixo por fazenda.
2. **Onde se edita o vínculo de encarregado:** na ficha do Aprovador ("É encarregado de"), mantendo a leitura no
   Usuário (recomendado), ou continuar só no Usuário.
3. **Alçada por fazenda:** hoje o nível é por fazenda. Recomendado: alçada por tipo de operação, e o aprovador só vale
   nas fazendas dele; sem faixa diferente por fazenda.
4. **Ciência do encarregado que também aprova a faixa** conta como aprovação (como o `auto_promote`)? Recomendado: sim.
5. **Autorizador condicional:** substituir pelas alçadas por tipo de operação. Antes, contar quem usa (pendência de
   dados acima), o que pede liberar uma consulta agregada ao banco.
6. **Mínimo de cotações:** passa a valer só nas Faixas de cotação, em todos os caminhos. Recomendado: sim.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 02/12/2026 | (este commit) | Levantamento de Autorizadores, encarregado e Ciência (API, banco pelo esquema, fronts) e proposta de fusão com as Alçadas |
