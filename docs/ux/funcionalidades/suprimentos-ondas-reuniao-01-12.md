# Suprimentos — alinhamento da reunião de 01/12 e plano em ondas

Atualizado em 01/12/2026 · Status: proposta + protótipo (Ondas 0, 1, 2 e 3 feitas no front; não portar)

Relacionados: [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) (regras de
26/11 que esta reunião muda), [cotacao-publica-fornecedor.md](cotacao-publica-fornecedor.md) (link público),
[operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md) (Onda 0, feita)

> Plano para deixar o protótipo de Suprimentos igual ao que foi combinado na reunião de alinhamento de Suprimentos e
> Fiscal (transcrição de 01/12/2026). As regras abaixo são o que a reunião decidiu. Até cada onda ser feita, o
> protótipo ainda mostra o comportamento anterior. Onde a reunião deixou dúvida, a dúvida está em "Pendências de
> decisão", com uma recomendação.

## Regras vigentes

### O processo de compra

- **01/12 — São três coisas separadas, cada uma com a sua tela:** Solicitação de compra, Cotação e Ordem de compra. Dá
  para começar em qualquer uma das três.
- **01/12 — Fluxo 1 (completo):** uma área ou fazenda abre a **Solicitação**. O comprador aceita e já informa os
  fornecedores. Nesse momento a Solicitação termina ("virou cotação") e nasce a **Cotação**. Os fornecedores respondem
  pelo link público. O comprador analisa, escolhe o fornecedor e finaliza a Cotação. Daí nasce a **Ordem de compra**.
  Quando a nota fiscal chega, os itens da nota são ligados aos itens da Ordem, e o ciclo termina.
- **01/12 — Fluxo 2:** abrir a **Cotação direto**, sem Solicitação.
- **01/12 — Fluxo 3:** abrir a **Ordem de compra avulsa**, para fornecedor fixo, compra recorrente ou emergência.
- **01/12 — A Ordem de compra nasce de uma Cotação ou é avulsa; nunca vem direto da Solicitação.** Quem solicita está
  pedindo cotação. Quem já sabe onde vai comprar abre a Ordem avulsa.
  ~~Uma Solicitação gera N Ordens, uma por fornecedor (DEC-003, emenda 1-C, 26/11).~~ Substituída em 01/12: a Cotação
  gera as Ordens, uma por fornecedor escolhido.
- **01/12 — Rastreio da origem:** a Ordem mostra só a Cotação de onde veio, e a Cotação mostra a Solicitação. Cada um
  mostra só o passo anterior, para não confundir.
- **01/12 — Perfil do fluxo continua parametrizável por fazenda:** Simples, Padrão (Solicitação, Cotação, Aprovação,
  Ordem) e Completo (com dupla ciência depois da cotação). Ao trocar o perfil, a tela avisa que o que está pendente
  segue no fluxo novo.

### Campos

- **01/12 — Tipo e Categoria saem e viram um campo só, a Operação**, na Cotação e na Ordem de compra.
  ~~Categoria e marcação aparecem na Solicitação e na Ordem (DEC-003, emenda 1-B, 26/11).~~ Substituída em 01/12.
- **01/12 — Na Solicitação não há Operação:** ela só diz se é **produto ou serviço**.
- **01/12 — Marcação sai de tudo:** urgência, regularização e "emergencial". A marcação emergencial era um atalho para
  pular etapas; quem tem pressa abre a Ordem avulsa.
- **01/12 — Urgência sai da Ordem de compra.**

### Cotação e envio ao fornecedor

- **01/12 — O link público ganha senha:** os 4 primeiros dígitos do CNPJ ou CPF do fornecedor.
- **01/12 — No lugar de "copiar link" entra "enviar por e-mail".** O envio é por contato do fornecedor, por WhatsApp
  ou por e-mail. No e-mail dá para marcar vários contatos do mesmo fornecedor e mandar de uma vez (o link é o mesmo).
  ~~Botão "Copiar link público da cotação" (01/12, commit `694ba87`).~~ Substituído na mesma data pela reunião.
- **01/12 — Histórico de envio (desejável):** quem enviou, quando, por qual canal e para qual número ou e-mail.

### Ordem de compra

- **01/12 — Parcelamento em tabela**, como na cotação, também na Ordem avulsa.
- **01/12 — Aba "Origem" no fim, depois de Notas fiscais**, com a Cotação de origem (link).
- **01/12 — Compra e bonificação no mesmo item:** a Ordem pode ter, por exemplo, 10 unidades de um produto em
  "compra" e 2 do mesmo produto em "bonificação". Cada linha tem a sua Operação e o seu saldo.
- **01/12 — A Ordem só fecha quando todos os saldos chegam a zero.** Ela é conferida item a item com a nota buscada na
  SEFAZ (10 compradas e 8 recebidas deixam saldo de 2). Ordens pendentes são vistas por relatório; não há alerta
  configurável.

### Parametrizações

- **01/12 — Parâmetros SLA saem** (menu, rota e regra). O prazo médio de entrega por fornecedor (lead time) fica
  para um painel futuro.
- **01/12 — Três parametrizações separadas, para não misturar:**
  1. **Fluxo de compra:** perfil (Simples, Padrão, Completo) e aprovação automática (valor + prazo + contagem; decisão
     de 26/11, mantida).
  2. **Faixas de cotação:** quantas cotações cada faixa de valor exige (exemplo: até R$ 500, 1; de R$ 500 a R$ 2.000,
     3). Sem o mínimo de cotações, a compra não avança.
  3. **Alçadas de aprovação:** por tipo de operação (consumo, imobilizado, compra), as faixas de valor, quem aprova
     cada faixa e quantos aprovadores são necessários (2 = dupla ciência). Junta com o cadastro de autorizadores.
- **01/12 — Categorias e marcações saem da tela de Fluxo.**
- **01/12 — O texto "Quem aprova" deixa de ser fixo:** mostra as alçadas cadastradas, nível por nível.

### Operações

- **01/12 — Operação e Tipo de operação:** ver [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md).
  A Ordem de compra depende da Operação, então a Operação vem antes do resto.
  ~~A Operação é um cadastro novo só de compra, que classifica o custo (DEC-003, item 5).~~ Revista em 01/12: é a
  mesma Operação dos documentos fiscais (a antiga natureza de operação).

### Fora de escopo agora

- Sugestão de compra por estoque mínimo e máximo (produtos de revenda): futuro.
- Painel de prazo médio de entrega por fornecedor: futuro.

## O que mudou

- Este documento (plano). A Onda 0 (Operações e Tipos de operação) tem doc próprio.
- **Onda 1 (01/12, protótipo):** com `PURCHASE_ORDER_PROTOTYPE`, Parâmetros SLA saem do menu e da rota e o "Relatório
  SLA" sai das listas; a Marcação sai da Solicitação, da Ordem avulsa, do detalhe da Ordem e do mock; a tela Fluxo
  perde as seções Categorias e Marcações. Detalhe em "A fazer › Onda 1".
- **Onda 2 (01/12, protótipo):** a Ordem de compra (avulsa, detalhe e lista) usa a **Operação** no lugar da
  Categoria; a Solicitação pede **"Produto ou serviço"** no lugar dos 11 tipos (grava P ou S por baixo) e perde
  Categoria e Prioridade (formulário, lista e filtro). Detalhe em "A fazer › Onda 2".
- **Onda 3 (01/12, protótipo):** botão "Enviar" por fornecedor na aba Cotações (WhatsApp ou e-mail por contato, com
  histórico de envios); senha no link público (4 primeiros dígitos do CNPJ/CPF, 5 tentativas); aviso da senha nas
  mensagens; fornecedores de demonstração com CNPJ/CPF e vendedores. "Copiar link" saiu. Detalhe em
  [cotacao-publica-fornecedor.md](cotacao-publica-fornecedor.md).

## Como validar

- Cada onda abaixo traz a sua conferência. No fim, a apresentação percorre os três fluxos com os dados de
  demonstração: Solicitação → Cotação → Ordem; Cotação direta → Ordem; Ordem avulsa.

## A fazer

Ondas em ordem de dependência. Cada onda é um commit (ou poucos) que deixa o protótipo apresentável. As ondas 1 e 3 não
dependem uma da outra e podem andar juntas.

### Onda 0 — Operações e Tipos de operação (feita em 01/12)

- [x] **Front:** cadastros simples em Cadastros › Fiscais, com dados de demonstração.

### Onda 1 — Remover o que a reunião matou (pequena, risco baixo; feita em 01/12)

- [x] **Front:** tirar Parâmetros SLA do menu (`adm-sup-sla`) e esconder a rota; tirar a ação "Relatório SLA" das
      listas. Feito **só com `PURCHASE_ORDER_PROTOTYPE` ligado** (premissa: o código de produção não é apagado; sem o
      protótipo, menu, rota e ação continuam como antes). Menu em `config/v2/navigationTree.ts`, rota em
      `router/index.tsx` (sem ela, `/administrativo/sla` cai no catch-all de `/administrativo/*`) e a ação em
      `components/Suprimentos/slaReport.ts` (`canSlaReport` devolve `false` com o protótipo; vale para as 6 listas
      de uma vez: Solicitações, Meus processos, Cotações, Compras, Recebimentos e Rejeitados).
- [x] **Front:** tirar a Marcação (urgência, regularização) da Solicitação, da Ordem avulsa, do detalhe da Ordem e do
      mock. `markOfType`, `PURCHASE_ORDER_MARKS` e as chaves i18n `marks`, `markNone`, `categoryMark` e
      `settings.markEffects`/`marks*` saíram (3 idiomas + tipo).
- [x] **Front:** tirar as seções Categorias e Marcações da tela Fluxo da ordem de compra (e as chaves i18n delas).
- [x] **Front:** botão "Copiar link" da Cotação (commit `694ba87`) **fica** até a Onda 3 (premissa revisável, como a
      recomendação); a troca por envio por e-mail é da Onda 3.
- [x] **Front:** atualizar `ordem-de-compra-unica-e-tipos-de-servico.md` e `cotacao-publica-fornecedor.md`, riscando
      as regras substituídas.
- Conferência: com o protótipo ligado, o menu Suprimentos não tem SLA, nenhuma lista tem "Relatório SLA" e nenhuma
  tela mostra "Marcação"; a tela Fluxo vai de Perfil direto para Cotação por faixa de valor.

### Onda 2 — Operação no lugar de Tipo e Categoria (depende da Onda 0; feita em 01/12)

- [x] **Front:** na Ordem avulsa e no detalhe da Ordem, trocar Categoria pelo seletor de Operação (as que estiverem
      ativas e forem de entrada). Seletor obrigatório na Ordem avulsa (erro "Escolha a operação."), campo "Operação"
      no detalhe e coluna "Operação" na lista das Ordens (a busca também acha pela operação). Opções em
      `GET /prototype/fiscal-operations/options?direction=entrada` (novo no mock: só operação ativa de tipo ativo;
      serviço `listOperationOptions` em `CadastrosBase/OperacoesFiscais/operationService.ts`).
- [x] **Front:** na Solicitação, trocar o seletor de 11 tipos por "Produto ou serviço" (premissa: recomendação da
      pendência 2). Só com o protótipo ligado. Por baixo grava o tipo legado (**Produto → P, Serviço → S**), para não
      quebrar a API nem o fluxo; `?tipo=` continua aceitando qualquer tipo legado (P, U e F aparecem como Produto;
      S, D, C, E e M como Serviço; R, A e B aparecem com o próprio nome, só leitura). A coluna Tipo da lista mostra
      Produto ou Serviço. O campo Categoria saiu. Regra `Solicitacao/prototype/requestItemKind.ts` (com teste);
      `purchaseOrderCategories.ts` e o teste dele foram removidos, com as chaves i18n `categories`.
- [x] **Front:** tirar a Urgência da Ordem de compra. Conferido: além da marcação (removida na Onda 1), a Ordem não
      tinha urgência nem prioridade (nem no tipo, nem nas telas, nem no mock).
- [x] **Front:** Prioridade (Alta, Média, Baixa) sai do formulário, da lista e do filtro da Solicitação com o
      protótipo ligado (premissa: recomendação da pendência 3, a confirmar com o dono). O valor continua no envio
      (nasce Média ou o que já estava gravado), sem mudar o contrato da API.
- [x] **Front:** no mock, as Ordens passam a ter `operation_uuid` e devolvem `operation` (`{ uuid, name }`) na lista e
      no detalhe. Operações coerentes: OC-0012-1 adubação → "Compra de fertilizantes"; 0013 e 0022 → "Compra de
      sementes"; 0014 e OC-0031 diesel → "Compra de combustíveis e lubrificantes"; 0015 e OC-0029 → "Compra de peças
      de reposição"; 0016 → "Aplicação por terceiros"; 0017 → "Frete de insumos"; 0018 → "Compra de defensivos";
      0019 → "Compra de energia elétrica"; 0021 → "Manutenção de máquinas por terceiros" (4 operações novas no
      cadastro de demonstração). **Cotações ficam para a Onda 4**: ainda não são entidade própria no protótipo.
- Conferência: Nova ordem avulsa pede Operação e não pede Categoria nem Marcação; o seletor não mostra "Venda de soja"
  (saída e inativa); a Solicitação nova pede "Produto ou serviço" e não mostra Prioridade nem Categoria.

### Onda 3 — Envio ao fornecedor e link público com senha (independente; front feito em 01/12)

- [x] **Front:** botão por fornecedor "Enviar" com a escolha do canal, WhatsApp ou e-mail, listando os contatos (o
      fornecedor e os vendedores). No e-mail, caixas para marcar vários contatos e mandar de uma vez. Feito **só com
      `PURCHASE_ORDER_PROTOTYPE`** (`prototype/QuotationSendDialog.tsx`, regra em `quotationSendContacts.ts` com
      teste); sem o protótipo, o WhatsApp de antes continua. Contato sem e-mail não é marcado; sem telefone, sem
      WhatsApp. Histórico de envios no próprio modal (quem, quando, canal, destino); o WhatsApp registra ao abrir.
- [x] **Front:** "Copiar link público" removido (botão e chaves `copyLink*`). O **e-mail em lote do cabeçalho fica**:
      cobre outro caso (várias cotações de uma vez); registrado em `cotacao-publica-fornecedor.md`.
- [x] **Front:** página pública pede a senha (4 primeiros dígitos do CNPJ/CPF) antes de mostrar a cotação; a mensagem do
      WhatsApp e do e-mail explica a regra da senha. Conferência no simulador (`POST .../unlock`), 5 erros = tela de
      429, desbloqueio guardado só na sessão da aba. Regra em `utils/requestQuotationPassword.ts` (com teste).
- [x] **Front (mock):** fornecedores de demonstração com CNPJ/CPF fictícios e 1 a 3 vendedores (`.test`). Senhas de
      demonstração em `cotacao-publica-fornecedor.md` ("Como validar"); AgroVale (`demo-22-4`): **7143**.
- [ ] **Backend:** validar a senha no servidor. Ver o risco em "Pendências de decisão".
- [ ] **Backend:** registrar o histórico de envio (quem, quando, canal, destino) e devolvê-lo na Cotação.
- [ ] **Backend:** e-mail por fornecedor (vários contatos, o mesmo link) e o texto do e-mail com a regra da senha.
- Conferência: abrir `/orcamento/demo-22-4` pede a senha; com a senha certa (7143), a cotação abre.

### Onda 4 — Cotação como etapa e tela própria (a maior; depende da Onda 2)

- [ ] **Front:** menu Suprimentos com três itens: Solicitações de compra, Cotações e Ordens de compra (mais as
      parametrizações).
- [ ] **Front:** lista de Cotações (situação, fornecedores convidados, respondidas, menor valor, prazo) e "Nova cotação"
      sem Solicitação.
- [ ] **Front:** na Solicitação, a ação do comprador passa a ser "Aceitar e cotar": escolhe os fornecedores, cria a
      Cotação e encerra a Solicitação ("Convertida em cotação", com link para a Cotação).
- [ ] **Front:** mover "Gerar ordens de compra" da Solicitação para a Cotação: finalizar a Cotação, escolher o fornecedor
      de cada item (a partir do mapa de cotações) e gerar uma Ordem por fornecedor, com o preço cotado.
- [ ] **Front:** a aba Cotações da Solicitação vira um resumo com link para a Cotação. O mapa de cotações e o envio
      ficam na tela da Cotação.
- [ ] **Front:** ajustar as visões e situações da tela única de Solicitações (sem "Em compra" e "Recebimento", que
      passam a ser da Ordem).
- [ ] **Front:** etapas por perfil (Simples, Padrão, Completo com dupla ciência) mostradas na Solicitação, na Cotação e
      na Ordem.
- Conferência: Solicitação 0022 → Aceitar e cotar → Cotação com 5 fornecedores → finalizar → 2 Ordens; a Ordem mostra a
  Cotação na aba Origem, e a Cotação mostra a Solicitação.

### Onda 5 — Ordem de compra (depende da Onda 4)

- [ ] **Front:** aba "Origem" no fim, depois de Notas fiscais, com a Cotação de origem (ou "Avulsa").
- [ ] **Front:** parcelamento em tabela na Ordem avulsa (mesmo componente da cotação), com parcelas editáveis e
      conferência com o total.
- [ ] **Front:** itens com Operação por linha e a possibilidade de repetir o produto em compra e em bonificação; saldo
      por linha.
- [ ] **Front:** recebimento por item da nota: a Ordem fica "Parcialmente recebida" enquanto houver saldo.
- [ ] **Backend/fiscal:** conciliar os itens da nota da SEFAZ com os itens da Ordem; relatório de Ordens com saldo.
- Conferência: Ordem com 10 em compra e 2 em bonificação; recebendo 8 e 1, os saldos ficam em 2 e 1 e a Ordem continua
  aberta.

### Onda 6 — Parametrizações (independente das Ondas 4 e 5)

- [ ] **Front:** grupo "Parametrizações" em Suprimentos com Fluxo de compra, Faixas de cotação e Alçadas de aprovação.
- [ ] **Front:** Fluxo de compra só com o perfil (os 3 cartões e o aviso ao trocar) e a aprovação automática.
- [ ] **Front:** Faixas de cotação em tela própria (faixas livres de valor e o mínimo de cotações em cada uma).
- [ ] **Front:** Alçadas de aprovação: por tipo de operação, faixas de valor, aprovadores por faixa e quantidade
      necessária. Juntar com "Autorizadores" (`cad-pes-aut`).
- [ ] **Front:** a tela de Fluxo mostra as alçadas cadastradas no lugar do texto fixo.
- Conferência: cadastrar 3 faixas de cotação e 3 alçadas; a Cotação de R$ 60.000 exige 3 cotações e pede 2
  aprovadores.

**Pendências de decisão**

1. **Perfil Simples × "a Ordem nunca nasce da Solicitação".** A reunião manteve o perfil Simples ("pedido e ordem") e
   disse que a Ordem nunca nasce direto da Solicitação. Recomendação: no Simples, a Cotação existe mas é automática
   (um fornecedor, sem link e sem mínimo); assim a Ordem sempre tem uma Cotação de origem.
2. **Solicitação: "Produto ou serviço" ou Operação.** A reunião começou dizendo que tudo vira Operação e depois disse
   que a Solicitação não precisa de Operação. Recomendação: a Solicitação só diz produto ou serviço; a Operação entra
   na Cotação. **Aplicada como premissa na Onda 2 (01/12), a confirmar.** Em aberto: o que fazer com Reembolso,
   Adiantamento e Despesa fixa (hoje só por `?tipo=` ou em pedidos antigos) e com a linha rosada do Emergencial.
3. **Prioridade da Solicitação** (Alta, Média, Baixa). A reunião tirou a urgência da Ordem e disse "acho que em
   nenhuma". Recomendação: tirar também da Solicitação e da lista, e confirmar com o dono. **Aplicada como premissa
   na Onda 2 (01/12)** no formulário, na lista e no filtro da Solicitação; as outras visões da tela única (Meus
   processos, Cotações, Compras, Rejeitados) e a Autorização ainda mostram a Prioridade.
4. **Senha do link só no front é fraca.** O link já é público e os 4 dígitos do CNPJ são fáceis de descobrir.
   Recomendação: aceitar para o protótipo e para a primeira versão, com a validação no servidor e limite de tentativas
   (a página já trata o 429). Avaliar uma senha gerada por envio numa fase seguinte.
5. **Coluna "Duração" na lista de Solicitações.** Ela vem da API e não depende da tela de SLA. Recomendação: manter.
6. **Duas "Operações" no menu** (Agrícolas e Fiscais) e o destino da "Natureza de Operação": ver
   [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md).
7. **Registro no Atlas:** as regras desta reunião mudam a DEC-003 (itens 5, 1-B e 1-C). Elas devem entrar como
   emendas pelo curador, depois de o dono confirmar as pendências acima.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 01/12/2026 | `36d29f1` | Plano em ondas a partir da reunião de alinhamento de Suprimentos e Fiscal |
| 01/12/2026 | `56bef00` | Onda 1 feita (SLA escondido com o protótipo, marcação fora de tudo, tela Fluxo sem Categorias e Marcações; botão de copiar link mantido) |
| 01/12/2026 | (este commit) | Onda 2 feita (Operação na Ordem avulsa, no detalhe e na lista; "Produto ou serviço" na Solicitação; Categoria e Prioridade fora da Solicitação; `operation_uuid` no mock das Ordens) |
| 01/12/2026 | (este commit) | Onda 3 feita no front (Enviar por fornecedor com WhatsApp, e-mail e histórico; senha no link público; aviso da senha nas mensagens; CNPJ/CPF e vendedores no mock; "Copiar link" removido) |
