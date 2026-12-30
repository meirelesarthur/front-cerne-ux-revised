# Operações e Tipos de operação (cadastros fiscais)

Atualizado em 30/12/2026 · Status: protótipo (não portar)

Relacionados: [mensagens-da-nota.md](mensagens-da-nota.md) (as linhas de mensagem da Operação),
[regras-fiscais.md](regras-fiscais.md) (as Exceções fiscais saíram), [suprimentos-ondas-reuniao-01-12.md](suprimentos-ondas-reuniao-01-12.md) (plano em ondas da reunião de
Suprimentos), [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) (Ordem de compra),
[parametrizacoes-de-compra.md](parametrizacoes-de-compra.md) (Alçadas por tipo de operação),
[tipos-de-servico-e-servicos.md](tipos-de-servico-e-servicos.md) (Serviço com categoria financeira padrão, D-21),
[fiscal-fila-de-producao.md](fiscal-fila-de-producao.md) (ondas fiscais F1 a F10), [kit-fiscal.md](kit-fiscal.md) (peças
fiscais do kit, glossário, catálogos, registro de alterações e usuários por perfil),
[implantacao-fiscal.md](implantacao-fiscal.md) (onda F9: o pacote sugerido pelas atividades da fazenda)

> Tela de apresentação, só com dados de demonstração. Tudo fica na memória do navegador: recarregar a página volta ao
> início. Nada vai para a API e nada disso deve ser portado enquanto o backend não existir.

## Regras vigentes

- **29/12/2026 — ficha da Operação igual à do front oficial (decisão do dono: cadastros fiscais iguais em função, nomes
  e posição; a apresentação é a do kit).** Vale com `FISCAL_PROTOTYPE` e substitui o que está riscado abaixo:
  - **Identificação** sempre à vista (Descrição, Entrada/Saída, Tipo de operação, situação) e oito abas:
    **Configurações · Financeiro/Impostos · CFOP · PIS/COFINS · Mensagens · Tributações · Onde é usada · Histórico**.
    Na criação aparecem só as seis de preenchimento. Leitura e edição têm os mesmos campos, no mesmo lugar.
  - **Nomes:** "Nova Operação", "Descrição" (era Nome), "Entrada/Saída" (era Direção), "Exige OC?" (era Exige ordem de
    compra na entrada).
  - **"Nova Operação" abre a ficha em branco**; criar pede motivo e entra no Histórico. Criar a partir de modelo é só por
    **"Usar modelos"**, na lista.
  - **Os efeitos são gravados na Operação** (financeiro, estoque, contábil, vínculos exigidos na nota, SPED e REINF); o
    Tipo só sugere valores ao criar.
  - **CFOP:** contribuinte × não contribuinte, dentro e fora do estado. O de não contribuinte vazio repete o de
    contribuinte ("Vale 6107") e o primeiro código preenche os vazios. CFOPs especiais por tipo, um de cada.
  - **PIS/COFINS:** "Calcula PIS/COFINS" e os CST's; CST tributado com "Não" só avisa, a nota sai com valor zero.
  - **Tributações:** padrão por regime e regras por UF. Situação com substituição tributária fica marcada
    "Indisponível", mas **não impede mais gravar**.
  - **Mensagens:** uma linha por UF do emissor, fazenda, tipo, mensagem e mensagem ST
    ([mensagens-da-nota.md](mensagens-da-nota.md)).
  - **Ordem da tributação do item:** regra da Operação para a UF do emissor → produto → grupo do produto. Não há mais
    exceção fiscal.
  - **Onde é usada:** documentos dos últimos 90 dias por tipo, notas em digitação (contagem, com link), mensagens
    ligadas, uso nos Parâmetros IBS/CBS e Operações parecidas.
  - Campo que o Cerne guarda mas ainda não usa diz isso na dica, não na tela.
- **22/12/2026 — frete de saída (refino R3, para o dono validar):** "Frete de grãos para terceiros" (`demo-op-903`,
  modelo 40, Tipo 29 novo "Prestação de serviço de transporte" — nome do CFOP oficial —, saída, característica Frete,
  CFOP 5356/6356 "Prestação de serviço de transporte a estabelecimento de produtor rural"). É a Operação do CT-e que a
  fazenda emite quando transporta para terceiros; antes o CT-e só tinha o "8 - Frete de insumos", de entrada. Aparece em
  Operações (grupo Vender, sem uso). Tributação de demonstração = a de venda (transporte paga ICMS; conferir com o
  especialista).
- **22/12/2026 — refino de UX e coerência dos dados (pacote R1, para o dono validar):**
  - **Operações de saída do orçamento no cadastro:** "Venda de mercadoria para revenda" (`demo-op-901`, modelo 37,
    Tipo 25 "Venda de mercadoria", CFOP 5102/6102) e "Prestação de serviço de pulverização" (`demo-op-902`, modelo 39
    novo, Tipo 28 novo "Prestação de serviço", saída, característica Serviço, CFOP 5933/6933 "Prestação de serviço
    tributado pelo ISSQN"). Antes existiam só no lookup do orçamento; agora aparecem em Operações (grupo Vender, sem
    uso em notas) e o orçamento passa a lê-las do cadastro. Tributação de demonstração do modelo 39 = a de remessa sem
    ICMS (conferir com o especialista, como o resto do pacote).
  - ~~**Lista de Tipos:** larguras revistas (Nome 210, Origem 140, Uso da compra 120, Características 150, Última
    alteração 120): cabe em 1440px; em 1280px com o submenu aberto ainda sobra uma rolagem curta (~120px) — o dono
    decide se alguma coluna sai (Operações ou Última alteração).~~ Substituída em 22/12/2026 (refino R3): com o
    `Table` compacto e o Nome em até 2 linhas, as 6 colunas cabem em 1280px com o menu secundário aberto; nenhuma saiu.
  - **Aba Relacionados:** larguras mínimas menores; a coluna Ações (botão Excluir) cabe em 1280px.
  - **Lista de Operações:** o nome da Operação fica fixo ao rolar na horizontal. ~~7 colunas não cabem em 1280px.~~
    Substituída em 22/12/2026 (refino R3): com a tabela compacta e larguras menores, as 7 colunas cabem em 1280px.
- **22/12/2026 — ajustes fiscais de 18 a 21/12/2026 (documento do Pietro; front oficial como fonte; decisões 22, 2-B,
  "A" e 19 = A do dono, 19 a 21/12/2026).** Valem com `FISCAL_PROTOTYPE` e substituem o que está riscado abaixo:
  - **Tipo de operação sem direção, sem "Produto ou serviço", sem "Tipos de produto aceitos" e sem "Gera financeiro".**
    A direção (Entrada/Saída) e o "Gera financeiro" são da Operação. O Tipo guarda nome, descrição, uso da compra, as
    14 características e, só para o aviso da Operação, a natureza (direção normal; o tipo criado pela empresa não tem).
  - **Lista de Tipos:** colunas Nome, Origem, Uso da compra e **Características** (etiquetas neutras na ordem do ERP:
    as três primeiras e "+N", com todas na dica). Saíram Direção, Produto ou serviço, Gera e Tipos de produto aceitos.
    Ficam também Operações e Última alteração (refinos do dono de 02/12 e 07/12/2026).
  - **Ficha do Tipo (Dados):** leitura com Modelo de origem, "O que o tipo faz" (Uso da compra e "Estoque: Informado em
    cada Operação"), **Características** (as 14 com Sim/Não, grade de 4 colunas, dica por característica e os avisos de
    combinação gravados), Vínculos e Operações. Na edição: Identificação; **"O que o tipo faz" só no tipo criado do zero,
    e só com "Estoque sugerido às Operações novas"**; Características em grade de interruptores (`ToggleRow`, 3 colunas)
    com a 14ª, **Frete**; seção **Compra** em todo Tipo, com "Uso da compra" (Insumo, Revenda, Frete, **Serviço** ou "Não é
    compra"). Bonificação, Imobilizado e Consumo preenchem e travam o uso; Devolução e Transferência deixam vazio e
    travado; a nota embaixo do campo diz o motivo. **Uso "Serviço" liga Serviço e uso "Frete" liga Frete: a
    característica fica ligada e travada, com a dica "Ligado porque o uso da compra é '{uso}'. Para desligar, troque o
    uso da compra."** Avisos de combinação em amarelo (avisam e deixam salvar).
  - **Histórico do Tipo:** uma linha por característica alterada; saíram Direção, Produto ou serviço, Gera financeiro e
    Tipos de produto aceitos. Inclusão e exclusão de relacionado entram como **"Tipo relacionado incluído: {número} –
    {nome}"** / **"Tipo relacionado excluído: {número} – {nome}"**, com o motivo (peça `ChangeHistory` com
    `eventFields`: a linha não tem "antes" riscado).
  - **Aba Relacionados (nova, 3ª aba):** dica "Relação informativa entre tipos da empresa: não muda cálculo nem
    documento."; tabela Tipo de operação ("número – nome"), Situação, Motivo, Incluído em, Incluído por e Ações;
    "Incluir relacionado" e "Excluir" (por linha) com diálogo e Motivo de no mínimo 3 caracteres. Estados: carregando,
    erro com "Tentar de novo", "Nenhum tipo relacionado." e "Não há outro tipo ativo para relacionar.". **Só leitura**
    sem `natop_edit`: a mesma lista, sem botões e sem a coluna Ações. O caso "modelo do Padrão Cerne já personalizado"
    do oficial não tem tela no protótipo (o modelo não é um registro da lista; a empresa edita o próprio tipo).
  - **Operação (ficha e criação):** **Entrada/Saída sempre editável e obrigatória** (vem sugerida pelo modelo); o Tipo
    se troca na edição, **com todos os tipos (sem filtro por direção)**. Quando a direção contraria a natureza do Tipo,
    **aviso amarelo logo abaixo de Entrada/Saída**: "O Tipo {tipo} é normalmente de {entrada/saída}; confira a direção
    desta Operação." (também na leitura) e, **ao salvar, o mesmo aviso no diálogo, sem impedir**. Decisão de UX (P2,
    22/12/2026; o documento perguntava se ficam os dois): **ficam os dois** — o do campo enquanto a pessoa escolhe e o
    do diálogo como última conferência (ela pode ter rolado a ficha), na faixa de aviso que o diálogo já tem, sem janela
    a mais. Textos de ajuda novos do oficial em Tipo de operação e Entrada/Saída. "Tipos de produto aceitos" saiu de
    "Produtos permitidos e compra". (O oficial tem também a ajuda da "Origem da tributação"; a Operação do protótipo
    não tem esse campo, então a ajuda não entra.)
  - **Prévia de tributação:** no regime normal, **Alíquota do PIS** e **Alíquota da COFINS** com a origem **"Do
    emissor"**; emissor sem elas mostra, em Pendências, **"Cadastre a alíquota padrão de PIS/COFINS no emissor."** (o
    Simples zera PIS/COFINS na linha dele: sem as linhas).
  - **Alçadas de aprovação:** o seletor de Tipo lista **todo Tipo de compra** (com uso da compra), não só os que geravam
    financeiro (o Tipo não tem mais esse campo); a bonificação passa a aparecer. **Nota de entrada:** o campo Operação
    lista as Operações de entrada **sem Serviço nem Frete** (características do Tipo).
- **07/12/2026 — melhorias da análise do protótipo fiscal (decisão do dono: "aplicar todas as melhorias avaliadas"):**
  - **Ficha da Operação com cabeçalho e abas** (`RecordHeader` + `RecordTabList`, o padrão do Produto; o cabeçalho
    rola com a página): no cabeçalho o modelo de origem, o nome, a situação, a origem (Padrão do pacote, Alterada…),
    o tipo de operação, a direção, o CFOP principal, a completude e a última alteração; ~~com as ações (Voltar,
    Comparar com o modelo, Desativar ou Ativar, Excluir, Editar; na edição, Cancelar e Salvar)~~ (substituída em
    08/12/2026: as ações ficam no rodapé, Excluir em perigo; ver
    [rodape-e-botoes-de-acao.md](rodape-e-botoes-de-acao.md)). ~~Abas Dados · CFOP do cenário · Tributação · Mensagens
    da nota · Onde é usada · Histórico; a aba "Mensagens da nota" some na leitura quando não há mensagem ligada e a
    pessoa não pode criar.~~ Substituída em 29/12/2026 (front oficial): as oito abas do topo. Continuam o contador de
    erros por aba e salvar com erro abrir a primeira aba com erro.
  - **Completude em dois estados:** na Operação a completude é indicativa e aparece como ~~"Recomendado · N"~~
    **"1 item recomendado" / "N itens recomendados"** (frase desde 08/12/2026; na lista, no cabeçalho da ficha e em
    cada regra por UF); ~~"Falta para emitir · N"~~ **"Falta 1 informação" / "Faltam N informações"** fica para o que
    barra a nota (ex.: produto). A mesma peça, `CompletenessIndicator` com `level`.
  - ~~**A exceção fiscal vale na nota:** a ordem da tributação passa a ser exceção fiscal → regra da Operação para a UF
    do emissor → produto → grupo do produto. A prévia do item mostra "Da exceção" com o nome na dica. A seção da
    Operação se chama "Exceções fiscais desta Operação".~~ Substituída em 29/12/2026 (front oficial): sem exceção fiscal
    ([regras-fiscais.md](regras-fiscais.md)).
  - **Tipo atualizado pelo Padrão Cerne:** o tipo "Padrão Cerne" continua seguindo a versão nova sozinho (PT-1
    aceita) e a lista de Tipos de operação avisa, na coluna Origem, "Atualizado pelo Padrão Cerne em dd/mm/aaaa"
    (a data da publicação da versão em vigor, a partir da versão 2).
  - **Gravação sem "Vale a partir de":** na Operação e no Tipo de operação a mudança vale na hora; o diálogo mostra o
    impacto (frase padrão "Afeta X notas em digitação e Y cadastros; notas emitidas não mudam") e o motivo.
- **07/12/2026 — "Última alteração" nas listas (pedido do dono):** as tabelas principais de **Tipos de operação** e de
  **Operações** ganham a coluna "Última alteração", com a data (dd/mm/aaaa) e, embaixo, quem alterou. A data é a da
  gravação mais nova do histórico de alterações; registro criado e ainda não alterado mostra a criação; sem nenhum
  dos dois, a data em que o registro entrou (sem autor). Proposta para a API: `updated_at` e `updated_by` nas duas
  listas.

**Decisões do dono de 04/12/2026 sobre as presunções do protótipo.** Fecham presunções que o protótipo tinha adotado
sem base.

- **Sem o tipo de produto "Mercadoria para revenda"** (decisão do dono, 04/12/2026, presunção 5): os tipos de produto
  fiscal são insumo, produção própria, uso e consumo, imobilizado e serviço. Quem diz que é revenda é a **Operação**:
  "Compra para revenda" (tipo 8, uso da compra Revenda) e "Venda de mercadoria" (tipo 25) continuam e aceitam insumo e
  uso e consumo. O uso da compra "Revenda" continua. As listas de tipos aceitos que tinham revenda ficam sem ela; a
  "Devolução de venda" (tipo 9) e a "Bonificação, amostra ou brinde enviado" (tipo 24) passam a aceitar insumo e uso e
  consumo no lugar (premissa PT-8). Vale com e sem a flag fiscal (a lista de tipos de produto é uma só).
- **Armazém geral e parceria rural são estoque com terceiro** (decisão do dono, 04/12/2026, presunção 3, seguindo o
  ERP, que separa estoque normal, de terceiro, com terceiro e simples remessa — ERP-02 e ERP-03 do Doc. 1): a remessa
  (tipos 17 e 19) passa a produção para o estoque com terceiro sem tirá-la do patrimônio da fazenda; o retorno (tipos
  18 e 20) a devolve ao estoque da fazenda. Esses tipos movimentam estoque e mostram "Estoque com terceiro" na coluna
  Gera, "Sim, com terceiro" em "Movimenta estoque" e, na Operação e no resumo da NF-e, a frase de que não sai do
  patrimônio. O que o protótipo não calcula fica na premissa PT-9. Só com `FISCAL_PROTOTYPE` (os tipos 17 a 25 só
  existem com a flag).
- ~~**Na Operação, o campo é "Nome"** (decisão do dono, 04/12/2026, presunção 7), até a D-01 ser decidida.~~ Substituída
  em 29/12/2026 (front oficial): o campo é "Descrição".
- **A lista de Tipos de operação não tem "Exportar"** (decisão do dono, 04/12/2026, presunção 22): o botão (CSV para o
  contador, onda F1) saiu, e com ele a premissa PF1-1.
- **Mantidos como estão** (decisão do dono, 04/12/2026, presunções 1, 2 e 4): o tipo 24 "Bonificação, amostra ou brinde
  enviado", a lista de 25 tipos e os tipos de conserto 22 e 23. O código não mudou.

**Tipos de operação com modelos do Padrão Cerne (decisão do dono de 04/12/2026; só com `FISCAL_PROTOTYPE`).** O dono
pediu que a empresa possa editar os tipos que o Cerne envia e cadastrar os dela, com um fluxo de cópia a partir de
modelos parecido com o das Operações, e que receba os modelos atualizados que o Cerne publicar (ex.: numa reforma
fiscal). As regras abaixo são a proposta do Atlas a pedido dele ("decida aí o que é mais interessante"); as escolhas
de detalhe estão nas premissas PT-1 a PT-7. Sem a flag, vale a lista fixa de 02/12 (abaixo).

- **Três origens**, na etiqueta do cabeçalho da ficha e na coluna Origem da lista (cada uma com hint):
  **Padrão Cerne** (igual ao modelo; segue as versões novas do modelo sozinho, com registro no histórico),
  **Personalizado** (editado ou copiado de um modelo; guarda o modelo e a versão de origem) e **Próprio** (criado em
  branco, sem modelo).
- **Editar** (`natop_edit`): todos os campos do tipo — nome, descrição, ~~direção, produto ou serviço,~~ uso da compra,
  ~~tipos de produto aceitos, "Gera financeiro" e "Movimenta estoque"~~ (substituída em 22/12/2026: nome, descrição, as
  14 características e o uso da compra; ver o bloco de 22/12 acima). A primeira mudança num Padrão Cerne o torna
  Personalizado; o diálogo de gravação avisa antes. A gravação usa o `ChangeSaveDialog`: impacto (quantas Operações
  usam o tipo), vigência e motivo obrigatório; fica no histórico do tipo e no histórico geral, área "Tipo de operação".
- **Novo tipo** (`natop_create`): "A partir de um modelo" (fluxo de cópia: a ficha abre com os valores do modelo e o
  nome com " (cópia)"; o tipo fica Personalizado, ligado ao modelo) ou "Em branco" (Próprio). A criação grava direto,
  sem motivo (PT-5), e abre a ficha do tipo criado.
- **Conferência:** nome obrigatório, até 80 caracteres e sem repetir outro tipo (sem acento e sem caixa); descrição até
  300; ~~ao menos um tipo de produto aceito; tipo de saída não tem "Uso da compra" (a tela limpa o campo)~~ (substituída
  em 22/12/2026: o Tipo não tem tipos de produto nem direção; o uso da compra segue as características). As recusas do
  servidor usam a mesma frase da tela.
- **Modelo atualizado:** quando o Cerne publica uma versão nova de um modelo, o Padrão Cerne passa a valer a versão
  nova sozinho (PT-1). O Personalizado não muda: ganha a etiqueta "Modelo atualizado", o aviso na ficha (versão, data e
  nota da versão, com "Ver o que mudou") e entra no aviso da lista. "Comparar com o modelo" mostra campo a campo (neste
  tipo × no modelo, com a nota da versão); **"Usar o modelo"** traz a regra do modelo na versão atual e mantém o nome e
  a descrição da empresa (PT-2), com impacto, vigência e motivo. Se tudo ficar igual ao modelo, o tipo volta a ser
  Padrão Cerne.
- **Excluir** (`natop_delete`): só o tipo que a empresa criou (cópia ou em branco) e que nenhuma Operação usa (PT-3).
  Os tipos que vieram do Padrão Cerne não se excluem, mesmo editados.
- **Lista:** coluna Origem, filtro rápido (Todos, Padrão Cerne, Personalizados, Próprios), o aviso dos tipos com
  modelo atualizado (um item por tipo, com a versão e a data) e o botão "Novo tipo".

Premissas revisáveis (Atlas, 04/12/2026, a pedido do dono; nenhuma tem base no Doc. 1 ou no Doc. 2):

- **PT-1:** o tipo Padrão Cerne segue a versão nova do modelo sem perguntar (o histórico registra "Padrão Cerne" como
  autor, com o motivo "Versão N do modelo publicada pelo Padrão Cerne"). Alternativa: avisar também o Padrão Cerne.
- **PT-2:** "Usar o modelo" troca só a regra (~~direção, produto ou serviço, uso da compra, tipos de produto e efeitos~~;
  desde 22/12/2026: uso da compra, estoque sugerido e as 14 características); o nome e a descrição continuam os da
  empresa.
- **PT-3:** excluir só o que a empresa criou e sem uso; o tipo do Padrão Cerne nunca sai (as Operações e as Alçadas
  dependem dele).
- **PT-4:** a segunda checagem da F10 não vale para os tipos (a gravação é direta, com motivo).
- **PT-5:** criar um tipo não pede motivo nem vigência (não há documento afetado).
- **PT-6:** os tipos não são separados por contratante de demonstração (as Operações são, desde a F9).
- **PT-7:** o nome "Personalizado" para o tipo editado ou copiado e "Próprio" para o criado em branco (o dono sugeriu
  "personalizado ou algo proprietário").
- **PT-8 (presunção 5, 04/12/2026):** sem o tipo "Mercadoria para revenda", a "Devolução de venda" (tipo 9) e a
  "Bonificação, amostra ou brinde enviado" (tipo 24) aceitam insumo e uso e consumo no lugar de revenda, para continuar
  cobrindo a mercadoria vendida ou dada. Alternativa: aceitar só produção própria. Pede decisão: especialista fiscal.
- **PT-9 (presunção 3, 04/12/2026):** o "estoque com terceiro" é uma marca do tipo (`stock_with_third_party`), só nos
  tipos 17 a 20, que a ficha mostra mas não deixa editar (a cópia de um modelo leva a marca). O protótipo não tem
  saldo de estoque do patrimônio nem separa estoque normal, de terceiro, com terceiro e simples remessa: a decisão
  aparece só nos rótulos e nas frases (lista, ficha, Operação e resumo da NF-e de remessa). Falta decidir se a marca
  vira campo editável do tipo, como o saldo por tipo de estoque aparece e se a simples remessa e o conserto (tipos 22
  e 23) entram na mesma separação. Pede decisão: estoque e especialista fiscal.

**Onda F10 da fila fiscal (03/12/2026; só com `FISCAL_PROTOTYPE`; ESP-04, regra 7).** Com "Exigir segunda checagem"
ligada no [Histórico de alterações](historico-de-alteracoes.md), salvar, ativar e desativar a Operação vão para
"Aguardando aprovação": o diálogo avisa, o retorno diz que espera outro responsável e a Operação só muda quando outra
pessoa que pode alterá-la aprova (quem alterou não aprova). "Restaurar o padrão" e "Desativar cópias parecidas" gravam
direto (premissa PF10-2). Desligada (o padrão), tudo como na F5.

**Onda F5 da fila fiscal (03/12/2026; só com `FISCAL_PROTOTYPE`). Fontes: Doc. 2 v1.6, T-05, T-06, ESP-08 (aceites 1
a 10 e 13), ESP-13 (aceites 1, 3, 4 e 5), ESP-04 (aceites 2 a 4), ESP-02 (aceites 2 e 3), ESP-03 (aceite 2). Sem a
flag, valem as regras de 02/12 abaixo.**

- **Lista por intenção** (T-05; ESP-08, aceites 3 e 8): as Operações ficam agrupadas nos 9 grupos de intenção, nesta
  ordem: Vender; Comprar e receber; Remessas e retornos; Parceria rural; Armazém geral; Ativo imobilizado; Devoluções;
  Bonificações e brindes; Outras. Cada linha mostra o nome, a origem (Modelo, Cópia renomeada ou Própria, com o modelo
  de origem), a direção, o CFOP do cenário com a descrição, o uso em 90 dias, a situação e a completude (C-10). Filtro
  rápido: Todas, Incompletas e Sem uso; filtros de direção, grupo e situação; busca no nome, no modelo, na descrição e
  no CFOP.
- **Operações parecidas** (ESP-08, regra 10 e aceite 7): ativas com o mesmo tipo, a mesma direção e o mesmo CFOP
  principal (dentro do estado; na falta, para outro estado). A lista mostra um aviso só (C-16), com uma linha por
  grupo e "Desativar cópias" em cada uma; o diálogo pede a que continua ativa, as outras são desativadas (nunca
  excluídas) com impacto, vigência e motivo. Na criação e ao salvar, o aviso sugere reutilizar e **não bloqueia**
  (PF5-19). ~~Aviso de duplicidade por nome parecido~~ vale só sem a flag.
- **"Usar modelos"** (ESP-13, aceites 1, 3 e 4): o pacote padrão (Padrão Cerne) por intenção, com a descrição de uso,
  o exemplo, a prontidão por regime ("Pronto" ou "Incompleto", com o motivo na dica) e quem validou; o que já existe
  aparece "Já criada" e não é criado de novo; cenário que o Cerne não emite aparece "Indisponível" e não pode ser
  marcado (ESP-08, regra 12).
- **O mesmo pacote no assistente de implantação** (onda F9, 03/12/2026; ESP-14, regra 5; ESP-13, aceite 2): o passo 4
  sugere os modelos ligados às atividades da fazenda, com as mesmas marcas ("Já criada", "Indisponível", prontidão no
  regime do emissor); aceitar cria só as Operações marcadas que ainda não existem e as mensagens-modelo já ligadas a
  elas. Detalhe em [implantacao-fiscal.md](implantacao-fiscal.md).
- ~~**Nova operação pelo seletor por intenção** (C-11; ESP-08, aceite 9): o modelo é escolhido pelo que a pessoa quer
  fazer; o modelo define tipo, direção, CFOP, finalidade e tributação de partida; `?modelo=` já abre com o modelo.~~
  Substituída em 29/12/2026 (front oficial): "Nova Operação" abre a ficha em branco; o modelo fica em "Usar modelos".
  Descrição repetida continua recusada (PF5-11).
- **Detalhe em leitura com "Editar"** (T-06; ESP-08, aceites 1, 2, 4 e 5). ~~Seções na ordem da T-06: Identificação, CFOP
  do cenário, O que esta Operação faz, Produtos permitidos e compra, Tributação, Mensagens da nota, Onde é usada.~~
  Substituída em 29/12/2026 (front oficial): Identificação e as oito abas do topo. O preenchimento automático continua
  sem gravar código de entrada em saída.
- **Tributação** (C-14; ESP-08, regras 3 a 5): aba própria (Tributações desde 29/12/2026), com o selo "Com valores
  alterados" quando algum valor difere do pacote. ~~Frase da ordem com a exceção fiscal em primeiro (07/12/2026).~~
  Substituída em 29/12/2026: vale a ordem do topo. Duas abas:
  "Padrão por regime" (a tributação do modelo para regime normal e Simples Nacional) e "Regras por UF" (uma regra por
  UF dos emissores, só as UFs de emissão; D-16, Q-04), cada valor com a origem (C-01). Uma só Operação serve a todas
  as UFs, sem cópia por estado.
- ~~**Exceções que valem para esta Operação:** a lista das exceções de Regras Fiscais cujo escopo inclui a Operação, com a
  situação e o link (ESP-10); a exceção ativa vale na nota antes da regra desta Operação (07/12/2026).~~ Substituída em
  29/12/2026 (front oficial): o cadastro de exceções e esta seção saíram.
- **Prévia de um item** (ESP-08, aceite 6): escolhidos o emissor, o produto e a UF do destinatário (ou Exterior),
  mostra o CFOP que o sistema escolhe pelo destino, a tributação do item com a origem de cada valor (~~"Da exceção" com
  o nome da exceção,~~ substituída em 04/12/2026, decisão do dono (presunção 6); "Da Operação · UF", "Do produto" ou "Do grupo") e as mensagens montadas, com o que está gravado (PF5-17). ~~Desde
  07/12/2026, a origem volta a incluir "Da exceção".~~ Substituída em 29/12/2026: sem exceção fiscal.
- **Mensagens da nota:** as ligadas aparecem na leitura; na edição, a lista para ligar e desligar; "Nova mensagem" abre
  a criação com a Operação já ligada (ESP-09, aceite 6; [mensagens-da-nota.md](mensagens-da-nota.md)).
- **Cenário não suportado** (ESP-08, regra 12; ESP-02, aceite 3): código que o Cerne não emite aparece com o selo
  "Indisponível"~~, o campo acusa e o aviso (C-16) explica e dá o caminho; Salvar fica bloqueado (PF5-15)~~. Substituída em
  29/12/2026 (front oficial): o selo continua e gravar é permitido; quem decide é a nota.
- **Comparar com o modelo e restaurar o padrão** (ESP-08, aceite 10): diálogo campo a campo (atual × modelo);
  "Restaurar padrão" volta CFOP, finalidade e tributação por UF; nome, mensagens e situação ficam (PF5-18).
- **Gravação** (ESP-04, aceites 2 a 4): Salvar, Desativar, Desativar cópias e Restaurar abrem o `ChangeSaveDialog`:
  aviso das parecidas (quando houver), impacto (notas em digitação com "Ver lista", ~~exceções desta Operação,~~ mensagens
  ligadas; "Notas já emitidas não mudam.")~~, "Vale a partir de"~~ (saiu em 07/12/2026) e motivo obrigatório, também ao
  criar (29/12/2026). A aba "Histórico" mostra antes,
  depois, autor, data, vigência e motivo. Excluir só vale para Operação sem uso e sem nota em digitação; em uso, o
  aviso (C-16) diz o motivo e o caminho (PF5-8).
- **Completude** (C-10; ESP-08, aceite 13): "Pronto para nota" ou "Falta N informações", com o que falta na dica (CFOP
  do cenário, finalidade, regra de cada UF de emissão). É indicativa e não bloqueia a gravação (PF5-3).
- **Quem só consulta** (Contador e Faturista) abre a lista e o detalhe em leitura: sem "Usar modelos", "Nova
  operação", "Editar", "Desativar", "Excluir" e "Desativar cópias" (permissões `natop_*` por enquanto).
- **Fica de fora nesta onda:** reforma tributária na Operação (até a Q-07; PF5-14); ~~os quatro CFOP com contribuinte
  (Q-03)~~ (feitos em 29/12/2026); conteúdo fiscal validado (D-11, Q-02: o pacote é de demonstração); permissões próprias (backend); segunda
  checagem (F10); a Operação escolhida na nota (C-11 na F6); o efeito de "Exige ordem de compra na entrada" (F7).

### Premissas revisáveis (decisões abertas assumidas na F5)

**Pedem decisão do dono**

| Id | Premissa | Onde | Quem decide |
|---|---|---|---|
| PF5-3 | A completude é indicativa: não bloqueia a gravação; UF de emissão sem regra conta como "falta" e, na nota, usa a tributação do produto. Desde 07/12/2026 aparece como "Recomendado · N" (não "Falta para emitir") | `operationFiscalRules.ts` (`operationMissing`), `operationFiscalForm.ts` | dono |
| PF5-5 | ~~Criar uma Operação e "Usar modelos" não gravam histórico~~ Substituída em 29/12/2026 (front oficial): criar grava, com motivo; "Usar modelos" continua sem gravar | `operationFiscalDemo.ts` (POST da raiz e `/package/apply`) | dono |
| PF5-6 | Restaurar volta a finalidade, os códigos de CFOP e as regras por UF; mantém nome, mensagens, categoria e o interruptor de exportação | `operationFiscalDemo.ts` (`POST /:uuid/restore`) | dono |
| PF5-7 | No simulador, nome repetido é comparado sem acento nem maiúscula, contra todas as Operações (também as inativas); no pacote, o nome repetido ganha " (2)", " (3)" | `operationFiscalDemo.ts` (`nameTaken`, `freeName`) | dono |
| PF5-8 | Excluir só vale para Operação sem uso e sem nota em digitação; a prévia usa valores de exemplo (quantidade 30.000, destinatário fictício) e não aplica mensagem por fazenda | `operationFiscalDemo.ts` (`DELETE /:uuid/fiscal`, `previewOf`) | dono (exclusão) e especialista fiscal (valores de exemplo) |
| PF5-9 | A lista faz uma consulta só, sem filtro, e filtra na tela; a mesma consulta alimenta as parecidas e a conferência do nome | `OperationListRules.ts`, `OperacoesIntentList.tsx` | dono |
| PF5-10 | "Desativar cópias" já abre com a mais usada em 90 dias como a que fica (empate: ordem do nome) | `OperationCopiesDialog.tsx` | dono |
| PF5-11 | Na tela, nome repetido é comparado sem acento, sem maiúscula e sem espaço sobrando, contra todas as Operações, inclusive as inativas | `OperationListRules.ts` (`isOperationNameTaken`), criação | dono |
| PF5-12 | ~~Modelo "Já criada" pode ser escolhido de novo na criação, como cópia com outro nome~~ (29/12/2026: a criação não parte de modelo); "Usar modelos" abre com todos os livres marcados | `OperationPackageDialog.tsx` | dono |
| PF5-14 | A reforma tributária da Operação fica de fora até a Q-07 | Tributação | dono |
| PF5-15 | Código de cenário que o Cerne não emite aparece com o selo "Indisponível"; ~~Salvar fica bloqueado~~ (substituída em 29/12/2026: grava) | aba Tributações, `OperationRecordTabs.tsx` | front oficial |
| PF5-17 | A prévia usa o que está gravado e só aparece em leitura | `OperationPreviewPanel.tsx` | dono |
| PF5-18 | "Restaurar padrão" volta CFOP, finalidade e tributação por UF; nome, mensagens e situação ficam | `OperationCompareDialog.tsx` | dono |
| PF5-19 | O aviso de Operações parecidas ao criar e ao salvar não bloqueia | criação, `OperacaoDetail.tsx` | dono |
| PF5-40 | A chave das parecidas (tipo + direção + CFOP principal) agrupa Operações reais que só diferem pela categoria financeira ou pelo uso. No simulador, caem no aviso: compras de insumos (1101), serviços tomados (1933: aplicação, manutenção e mão de obra de terceiros) e material de escritório com peças (1556), além das vendas de grãos (5101). Decidir se a chave passa a considerar a categoria financeira padrão (ou o modelo de origem) ou se o aviso fica como está | `similarOperations.ts` (`similarityKey`) | dono |
| PF5-41 | A busca do seletor por intenção (C-11) casa palavra por palavra, em qualquer ordem, no nome, na descrição, no exemplo e no nome do grupo ("vender soja" acha "Venda de soja" em "Vender") | `IntentSelect.tsx` (`intentItemMatches`) | dono |

**Pedem o especialista fiscal**

| Id | Premissa | Onde | Quem decide |
|---|---|---|---|
| PF5-1 | ~~A tributação do item segue uma ordem única, campo a campo: exceção fiscal ativa que vale para o item → regra da Operação para a UF do emissor → tributação do produto.~~ Substituída em 04/12/2026, decisão do dono (presunção 6): ~~regra da Operação para a UF do emissor → tributação do produto no emissor; a exceção não entra até o especialista fiscal dizer onde.~~ ~~Substituída em 07/12/2026: exceção fiscal em vigor → regra da Operação para a UF do emissor → produto → grupo do produto.~~ Substituída em 29/12/2026 (front oficial): regra da Operação para a UF do emissor → produto → grupo do produto. O CFOP vem sempre da Operação, pelo destino e pelo contribuinte (D-02, Q-01) | `utils/taxPrecedence.ts`, prévia, [regras-fiscais.md](regras-fiscais.md) | Decidida em 29/12/2026 |
| PF5-2 | Ligar a regra de uma UF sem valores faz a regra nascer do padrão do regime do modelo (só os campos do regime) | `utils/taxPrecedence.ts` (`ruleFromPackage`), `OperacaoDetail.tsx` | especialista fiscal |
| PF5-4 | No simulador, a regra de cada UF nasce do padrão do regime do modelo; regime sem padrão deixa a UF sem regra, e vale a tributação do produto | `operationFiscalDemo.ts` (`packageRule`) | especialista fiscal |
| PF5-13 | A prontidão por regime só aparece em modelo que o Cerne emite; "Incompleto" é explicado na dica; modelo sem validação mostra "Sem validação registrada" | `OperationPackageDialog.tsx` | especialista fiscal |
| PF5-16 | A alíquota do ICMS só aparece e só é gravada quando o CST tributa (00 e 20) | Regras por UF, `OperationRecordTabs.tsx` | especialista fiscal |

Premissas das outras telas da F5: PF5-20 a PF5-29 em [mensagens-da-nota.md](mensagens-da-nota.md); ~~PF5-30 a PF5-39 em
regras-fiscais.md~~ (saíram com as Exceções fiscais, 29/12/2026).

**Onda F1 da fila fiscal (02/12/2026; só com `FISCAL_PROTOTYPE`)**

- ~~**Tipos de operação → "Exportar"** (T-26; ESP-03, aceite 5): baixa a lista inteira para o contador, num arquivo CSV
  gerado no navegador (`;` e acentos que o Excel abre direto): tipo, descrição, direção, produto ou serviço, uso da
  compra, o que gera, tipos de produto aceitos, vínculos e as Operações do cliente (com "(inativa)").~~ Substituída em
  04/12/2026 (decisão do dono, presunção 22): o botão saiu (regra no topo).
- **"O que significa?"** (ESP-07, aceite 4) nas listas de Operações e de Tipos de operação: abre o glossário canônico
  (os 12 termos da seção 7.9 do Doc. 2, uma frase cada, com busca). Sem rota.
- ~~**A ficha do Tipo mostra a etiqueta "Padrão Cerne"** (o "Vale para" da seção 7.3 do Doc. 2), com a regra no hint
  ("você consulta e usa, mas não cria, não altera nem exclui").~~ Substituída em 04/12/2026: a etiqueta mostra a origem
  (Padrão Cerne, Personalizado ou Próprio), com um hint por origem (modelos do Padrão Cerne, acima). ~~Subtítulo "Tipo
  fixo da plataforma: não se cria, não se edita e não se exclui."~~ Substituído em 02/12/2026 (alta fidelidade: regra
  não vira texto na tela).
- **Quem só consulta abre a Operação em modo leitura** (critério geral 5; ESP-05, regra 4): clicar na linha abre com
  `natop_view` (antes pedia `natop_edit`); o título é o nome da Operação, os campos ficam desabilitados e não há
  "Salvar". A lista não mostra menu de ações vazio. Para conferir: usuário de demonstração Contador (`kit-fiscal.md`).
- **O tipo de produto aceito vale na compra** (ESP-03, regra 4; ESP-08, aceite 11): a busca de itens da Ordem avulsa
  e da Cotação direta só traz os produtos aceitos pelo Tipo da Operação da linha (detalhe em
  [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md)); regra
  `acceptsProductType`. A opção de Operação (`/options`) traz `accepted_product_types`.
- **Hint de "Vínculos"** reescrito sem "só informativo": diz qual tipo desfaz, entrega ou é contrapartida de qual e que
  a devolução e a remessa só são oferecidas a partir de um documento cujo tipo permite (ESP-03, regra 5; o efeito chega
  na F8).

> 02/12/2026 (leva 2 da Ordem): a "Categoria financeira padrão" da Operação passou a alimentar o rateio da Ordem de
> compra — ver a regra logo abaixo de "Campos novos da Operação".

**Decisões do dono de 02/12/2026 (convergência Suprimentos × fiscal; `convergencia-suprimentos-fiscal.md`, seções 3,
4 e 5.1; Doc. 2: ESP-03, T-26, ESP-08. Na versão 1.6 dos documentos fiscais, a ESP-22, a UT-22 e a T-16 deixaram de
existir: o conteúdo foi para a ESP-08, regras 15 a 18 e aceites 11 a 13, e para a ESP-03)**

- **02/12 — Tipos de operação = lista fixa da plataforma, só consulta** (ESP-03, regra 1; T-26), **só sem a flag
  fiscal**: com ela, substituída em 04/12/2026 pelos modelos do Padrão Cerne (acima). O cliente não cria,
  não edita e não exclui tipos: saem Novo, Editar e Excluir; a lista e a ficha (`/:uuid`) são só leitura;
  `/cadastros-base/tipos-de-operacao/novo` redireciona para a lista. A lista é montada pela equipe Cerne e validada
  com o especialista. Os uuids `demo-ot-001…007` continuam os mesmos (as Alçadas os usam).
- **02/12 — A lista completa (16 tipos).** Entrada de compra: Compra para consumo, Compra de insumos, Compra para
  revenda, Compra de imobilizado, Serviço tomado, Frete sobre compra, Bonificação recebida, Compra para entrega futura.
  Outras entradas: Devolução de venda, Transferência recebida, Simples remessa recebida. Saída: Venda de produção,
  Devolução de compra, Transferência enviada, Venda para entrega futura, Simples remessa enviada.
- **02/12 — Cada tipo mostra:** ~~direção, produto ou serviço, uso da compra (só nos de entrada de compra), efeitos,
  tipos de produto aceitos~~ (substituída em 22/12/2026 com `FISCAL_PROTOTYPE`: uso da compra em todo Tipo e as 14
  características; ver o bloco de 22/12 no topo) (vocabulário fiscal da ESP-03: insumo, produção própria, ~~mercadoria para revenda~~ —
  saiu em 04/12/2026, presunção 5, regra no topo —, uso e consumo, imobilizado, serviço — sem "Outros") e, quando
  houver, **vínculos**, só como texto informativo (Devolução
  de venda desfaz Venda de produção; Devolução de compra desfaz as compras de produto; Simples remessa recebida entrega
  a Compra para entrega futura; Simples remessa enviada entrega a Venda para entrega futura; Transferência enviada é
  contrapartida da recebida). A ficha também lista as Operações do cliente ligadas ao tipo (ESP-03, aceite 5).
- **02/12 — Efeitos: só "Gera financeiro" e "Movimenta estoque".** ~~"Gera fiscal" e "Gera contábil"~~ saíram (campos
  sem efeito; Q-21 e D-04: nada gera lançamento contábil e não há escrituração). Entrega futura gera financeiro e não
  movimenta estoque; simples remessa movimenta estoque e não gera financeiro (ESP-03, regra 6). Desde 04/12/2026
  (presunção 3), armazém geral e parceria rural movimentam o estoque **com terceiro** (regra no topo).
- **02/12 — ~~"Finalidade"~~ vira "Uso da compra"** (colidia com a finalidade da NF-e): consumo, insumo, revenda,
  imobilizado, serviço, frete, bonificação; **sem "Outros"**, e só nos tipos de entrada de compra. "Tipo de compra" =
  entrada com uso da compra (`isPurchaseType`): é o que a Solicitação, a Cotação e a Ordem de compra oferecem
  (`/options?direction=entrada`) e o que as Alçadas listam (com financeiro).
- **02/12 — Operação = a natureza de operação evoluída** (mesmo conceito; na API, **a mesma tabela**, D-15 — só o Tipo
  é novo).
- **02/12 — Nova operação nasce de um modelo**, **só sem a flag fiscal** (com ela, substituída em 29/12/2026: ficha em
  branco) (ESP-08, regras 9 e 15 a 18, versão 1.6): o formulário começa pela escolha
  do modelo (lista de modelos por tipo, ex.: "Compra de defensivos — Compra de insumos"), que define o tipo e
  preenche o nome (ajustável) e os padrões da compra. O tipo não muda depois; na edição, o **modelo de origem** aparece
  só leitura (ou "Sem modelo (cadastro anterior)").
- **02/12 — Aviso de duplicidade** (ESP-08, regra 10), **só sem a flag fiscal**: se já existe operação **ativa** do
  mesmo tipo com nome parecido (sem acento, sem caixa, palavras de ligação e plural simples ignorados —
  `findSimilarOperation`), a tela mostra um aviso com link para ela. **Não bloqueia.** Com a flag, vale o aviso pelo
  cenário (tipo, direção e CFOP; F5, acima).
- **02/12 — Campos novos da Operação:** **"Categoria financeira padrão"** (opcional; só nos tipos de compra que geram
  financeiro; a classificação Custeio/Investimento vem da categoria, D-21; ~~pré-preenche o rateio da Ordem na próxima
  leva~~ — feito na leva 2 da Ordem, abaixo) e **"Exige ordem de compra na entrada"** (interruptor; só nos tipos de
  entrada de compra; ESP-08, regras 15 a 18, versão 1.6).
- **02/12/2026 (dono, leva 2 da Ordem) — A categoria padrão é a 1ª origem do rateio da Ordem** (ESP-30, regra 5:
  Operação → produto → fornecedor → categoria na fazenda), só nas linhas que viram custo na compra (item sem armazém e
  serviço; Q-22/ESP-34). A Operação **não tem centro de custo**: o centro vem da fazenda da Ordem. Sem produto
  cadastrado na linha, o **"Movimenta estoque"** do Tipo decide se ela conta como item de armazém (premissa PR-2).
  Detalhe em [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) ("Custo,
  rateio e saldo da Ordem").
- ~~**02/12 — Seção "Dados fiscais" só leitura,** com uma frase: "Chegam com a reestruturação fiscal: CFOP do cenário,
  finalidade da NF-e, regras por UF e mensagens." Sem campos falsos.~~ Substituída em 02/12/2026 (alta fidelidade,
  decisão do dono): a seção **não aparece** até os campos fiscais existirem (onda F5 da fila fiscal). Desde a F5
  (03/12/2026), com a flag fiscal, os campos fiscais aparecem no detalhe da Operação (seções CFOP do cenário e
  Tributação, acima).
- **02/12 — A lista de Operações mostra** Nome, Tipo de operação, Direção, Uso da compra, Categoria padrão e Status
  (~~Produto ou serviço~~ saiu da lista; continua no quadro "O que esta operação faz"). Só sem a flag fiscal; com ela,
  vale a lista por intenção (F5, acima).
- **02/12 — Sem etiquetas:** os efeitos aparecem em texto ("Financeiro, Estoque"; "Sim"/"Não" na ficha);
  ~~`EffectBadges`~~ saiu.

**Regras anteriores que continuam**

- **01/12 — Operação é o nome; a regra mora no Tipo de operação** (reunião de Suprimentos). A Operação é o que a
  pessoa lê na ordem de compra e nas notas (é a antiga natureza de operação, com outro nome). O Tipo de operação guarda
  a configuração: direção, produto ou serviço, ~~finalidade~~ uso da compra, o que gera e os tipos de produto aceitos.
- **01/12 — Uma Operação serve a todos os documentos:** ordem de compra, nota de entrada, nota de saída, nota de
  serviço, frete e RPA.
- **01/12 — Cada Operação tem um único Tipo de operação, obrigatório.** O nome da Operação é livre (desde 02/12, o tipo
  vem do modelo).
- **02/12 — "Natureza de Operação" passa a se chamar "Operações"** (decisão do dono): é o mesmo conceito — a Operação é a
  antiga natureza de operação. Com o protótipo ligado, o item **Natureza de Operação (`cad-fis-nat`) sai do menu** e
  `/cadastros-base/natureza-operacao` (lista, `/novo` e `/:id`) **redireciona para as Operações**. O código de produção
  da natureza fica (vale sem o protótipo).
- **02/12 — Caminho:** as Operações ficam em **`/cadastros-base/operacoes`** (a "Operações" agrícola saiu do menu; quem
  cuida disso é a frente de Tipos de serviço e Serviços). `/cadastros-base/operacoes-fiscais` virou só
  redirecionamento (mantém o resto do caminho: `/novo` e `/:uuid`).
- **02/12 — Os campos fiscais da natureza (CFOP, tributação, finalidade da nota e afins) migram para a Operação ~~e o
  Tipo de operação~~ na frente fiscal** (o Tipo é fixo desde a decisão da leva fiscal). ~~O protótipo ainda não tem
  esses campos; eles entram na onda F5 da fila fiscal.~~ Feito na F5 (03/12/2026), com a flag fiscal.
- **02/12 — A Operação é o "tipo" da Solicitação e da Cotação** (decisão do dono): ela pauta as mecânicas por trás —
  produto ou serviço vem do Tipo de operação dela, a alçada usa o tipo de operação e, no futuro, as restrições de
  produto. Na Solicitação, o campo ~~"Produto ou serviço"~~ virou **Operação** (as ativas de entrada); por baixo, para a
  API de hoje, grava o tipo legado derivado do "produto ou serviço" do Tipo: **produto → P, serviço → S, ambos → P**.
  A Cotação herda a Operação da Solicitação (pode trocar enquanto aberta); a Ordem já tinha (cabeçalho e linha).
  Detalhe em [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md).

**Regras substituídas**

- ~~**01/12 — O que o Tipo de operação gera:** financeiro, estoque, fiscal (escrituração) e contábil (lançamento). Num
  tipo novo, a finalidade sugere os efeitos (`suggestedEffects`): bonificação não gera financeiro; consumo, imobilizado e
  frete não movimentam estoque. A pessoa pode mudar depois.~~ Substituída em 02/12/2026: só financeiro e estoque, e o
  tipo é fixo (os efeitos vêm da base da plataforma).
- ~~**01/12 — Tipo em uso não se exclui:** a lista avisa que é preciso trocar o tipo das operações antes.~~ Substituída
  em 02/12/2026: nenhum tipo se exclui (lista fixa).
- ~~**01/12 — Cadastro editável de Tipos de operação** (Nome, Descrição, Status, Direção, Produto ou serviço,
  Finalidade e 4 interruptores).~~ Substituída em 02/12/2026 (lista fixa, só consulta).
- ~~**01/12 — Operação: Nome, Tipo de operação (seletor), Descrição e Status.**~~ Substituída em 02/12/2026 (nasce de
  modelo; categoria padrão e "exige ordem"; tipo fixo).
- ~~**Provisório:** as telas ficam em Cadastros › Fiscais, ao lado de Natureza de Operação, e usam as permissões dela
  (`natop_*`). O caminho de Operações é `/cadastros-base/operacoes-fiscais`, porque `/cadastros-base/operacoes` é a
  operação agrícola.~~ Substituída em 02/12/2026 pelas regras de nome e caminho acima. As telas continuam em Cadastros
  › Fiscais e com as permissões da natureza (`natop_*`).

## O que mudou

**Igual ao front oficial (29/12/2026; não portar as telas, as regras puras são portáveis):**

- **Ficha:** `prototype/OperacaoDetail.tsx` (Identificação, abas e gravação, também em `/novo`),
  `OperationRecordTabs.tsx` (as seis abas de preenchimento), `OperationRecordFields.tsx` (cada campo descrito uma vez e
  desenhado em leitura e edição com `DetailGrid`, `ToggleRow`, `Select`, `FiscalCodeSelect`, `PercentInput`) e
  `OperationUsageTab.tsx`. Saíram `OperationCfopFields.tsx` e `OperationTaxationSection.tsx`.
- **Regras puras:** `OperacoesFiscais/operationRecordRules.ts`, `prototype/operationFiscalForm.ts` e
  `src/utils/noteMessageLinks.ts`, com testes.
- **Simulador:** `operationFiscalDemo.ts` guarda a ficha inteira, cria pela ficha com motivo e não lê exceções.
- **Textos:** `languageOperationFiscal*.ts` nos 3 idiomas e tipo.

**Ajustes fiscais de 18–21/12/2026 (22/12/2026, pacote P2):**

- Modelo do Tipo (regra pura, portável): `src/pages/CadastrosBase/OperacoesFiscais/operationRules.ts` separa
  `OperationTypeRule` (o Tipo: uso da compra, estoque sugerido, características, natureza) de `OperationRule` (a regra
  resolvida da Operação, com direção e "Gera financeiro" dela; "Produto ou serviço" e tipos de produto ficam só por
  compatibilidade com Compras). Novos: `itemKindOfCharacteristics`, `isPurchaseOperationType`, `directionAgainstNature`.
  `src/utils/operationTypeModels.ts` ganha as 14 características, a regra do "Uso da compra" (`purchaseUseRule`,
  `reconcileTypeValues`), a característica imposta pelo uso, os avisos de combinação e as regras dos relacionados
  (motivo de 3 a 500, "número – nome", opções sem o próprio e sem os já relacionados); comparação, cópia, "Usar o modelo"
  e "seguir o modelo" passam a usar uso da compra, estoque e as 14 características.
- Lista: `TiposOperacaoList.tsx` (colunas novas; etiquetas `Badge` e `HintIcon` do kit).
- Ficha: `TipoOperacaoFicha.tsx` (leitura com `OperationTypeRuleFacts` e `OperationTypeCharacteristicsFacts` de
  `OperationTypeFacts.tsx`; 3ª aba), `prototype/OperationTypeFormFields.tsx` (reescrito: `FormSection`, `ToggleRow`,
  `Select`, `FieldNote`, `BlockNotice`), `prototype/OperationTypeCompareDialog.tsx` e `OperationTypeCreateDialog.tsx`.
- Aba Relacionados: `prototype/OperationTypeRelated.tsx` (novo; porte do `OperationTypeRelated.tsx` do oficial com
  `SimpleTable`, `StatusTag`, `CustomDialog`, `Select`, `Textarea` e `Button` com ícone do registro); serviço em
  `operationService.ts` (`listOperationTypeRelated`, `addOperationTypeRelated`, `removeOperationTypeRelated`, mesmo
  contrato do oficial).
- Histórico: `components/ui/ChangeHistory.tsx` ganha `eventFields` (linha de acontecimento, sem "antes") e
  `pages/Fiscal/prototype/RecordHistory.tsx` repassa.
- Operação: `prototype/OperacaoDetail.tsx` (Tipo e Entrada/Saída na edição, aviso de natureza no campo, na leitura e no
  diálogo de salvar), `CreateOrUpdateOperacao.tsx` (Entrada/Saída obrigatória na criação por intenção),
  `OperacoesList.tsx` (direção da Operação), `prototype/OperationPreviewPanel.tsx` (PIS/COFINS "Do emissor" e
  Pendências).
- Alçadas: `Administrativo/OrdensCompra/parametrizacoes/ApprovalTiersSettings.tsx` e `ApprovalSimulatorSection.tsx`.
- Simulador (não portar): `fiscalOperationsDemo.ts` (Tipo no modelo novo com a semente de 02/12 convertida;
  características por tipo; versão 2 das transferências marca "Transferência de mercadoria"; Operação com direção e
  financeiro próprios; rotas `/prototype/operation-types/{uuid}/related-types`; dois relacionados de "Compra de
  insumos"), `operationFiscalDemo.ts` (direção e Tipo editáveis, histórico, prévia com PIS/COFINS do emissor),
  `operationPackageData.ts`, `noteMessagesDemo.ts`, `taxExceptionsDemo.ts`, `receivedDocumentsDemo.ts` (entrada sem
  Serviço nem Frete).
- Textos: `languageFiscalOperations.ts`, `languageOperationFiscal.ts` e `languageOperationFiscalDetail.ts` (3 idiomas e
  tipos), copiados do oficial (`languageOperationTypes.ts`, `languageOperations.ts`, `languageTaxation.ts`).

**Última alteração (07/12/2026):** coluna "Última alteração" no fim de `TiposOperacaoList.tsx` e de
`OperacoesIntentList.tsx`, com a peça nova do kit `components/ui/LastChange.tsx` (data e autor; sem data, "—";
portável). Os itens das duas listas têm `updated_at` e `updated_by` opcionais (`operationService.ts`,
`operationFiscalService.ts`). Simulador (não portar): `demoLastChange` e `markDemoCreated` em `changeLogDemo.ts`, usados
em `typeView` (`fiscalOperationsDemo.ts`) e em `intentRows` (`operationFiscalDemo.ts`); a criação de tipo e de
Operação fica guardada para a coluna. Textos: `fiscalOperations.operationType.list.table.updated` e
`operationFiscalList.table.updated` (3 idiomas e tipos). Testes: `LastChange.test.tsx` e
`changeLogDemo.lastChange.test.ts`.

**Decisões de 04/12/2026 sobre as presunções (protótipo, não portar; as regras puras são portáveis):**

- **Sem "Mercadoria para revenda" (presunção 5):** saiu de `FiscalProductType` e `FISCAL_PRODUCT_TYPES`
  (`OperacoesFiscais/operationRules.ts`), de `PRODUCT_FISCAL_TYPES` (`utils/productFiscalCompleteness.ts`), de
  `fiscalOperations.options.productType` (3 idiomas e tipo) e do termo "Tipo de produto (fiscal)" do glossário
  (`languageFiscalKit`, 3 idiomas: "Quem diz que é revenda é a Operação."). Simulador: "Compra para revenda" e "Venda
  de mercadoria" aceitam insumo e uso e consumo; `GOODS`, `ALL_STOCKED` (também na versão 2 publicada das
  transferências), devoluções, transferências e o tipo 24 sem revenda (`fiscalOperationsDemo.ts`,
  `operationPackageData.ts`); o grupo "Revenda" era insumo (`productGroupsDemoStore.ts`; desde 07/12/2026 não existe
  mais: grupos-padrão da D-52, ver [produtos.md](produtos.md)) e a "Ração para cães 15 kg" é
  insumo (`purchaseOrdersDemo.ts`). O uso da compra "Revenda" (`PurchaseUse`) ficou.
- **Estoque com terceiro (presunção 3):** `OperationTypeRule` ganhou `stock_with_third_party` (opcional) e a regra
  `movesStockWithThirdParty` (`operationRules.ts`); os tipos 17 a 20 trazem a marca (`operationPackageData.ts`), que o
  simulador leva na opção de Operação, na cópia do modelo e na Operação da NF-e (`fiscalOperationsDemo.ts`,
  `operationFiscalDemo.ts`, `nfeDemo.ts`). Na lista de tipos, a coluna Gera mostra "Estoque com terceiro" e a ficha,
  "Movimenta estoque: Sim, com terceiro" (`OperationTypeFacts.tsx`; textos `options.effects.stockWithThirdParty` e
  `options.yesWithThirdParty`). No detalhe da Operação, "O que esta Operação faz" diz "Ao emitir, passa para o estoque
  com terceiro, sem sair do patrimônio da fazenda." ou "Ao lançar a nota, volta do estoque com terceiro para o estoque
  da fazenda." (`effectSentences` em `operationFiscalRules.ts`; `operationFiscal.effects`, 3 idiomas e tipo). No resumo
  da NF-e de remessa, "Passa para o estoque com terceiro ao autorizar, sem sair do patrimônio." no lugar de "Baixa o
  estoque ao autorizar." (`NfeFinancialSection.tsx`, `nfeService.ts`, `nfeEmission.financial.stockWithThirdParty`).
- **"Nome" na Operação (presunção 7):** `operationFiscalDetail.fields.name` passou a "Nome" / "Name" / "Nombre".
- **Sem "Exportar" (presunção 22):** saiu o botão da lista (`TiposOperacaoList.tsx`) e os textos
  `operationType.list.export` (3 idiomas e tipo). `operationTypesExport.ts` ficou só com o gerador de CSV (`buildCsv`,
  `csvCell`), que a importação do Plano de contas usa; `operationTypesCsv`, `operationTypeExportRows` e os tipos de
  formato saíram, com os testes deles.
- **Testes:** `operationRules.test.ts` (lista sem revenda, estoque com terceiro), `operationFiscalRules.test.ts`
  (frases do estoque com terceiro), `productGroupsDemo.test.ts` (grupo Insumos troca para uso e consumo; "Uso e consumo
  (do grupo)"; revenda recusada; grupo "Revenda" é insumo), `productFilterText.test.ts`, `operationTypeModels.test.ts`,
  `productFiscalCompleteness.test.ts`, `invoiceItemDestination.test.ts` e `operationTypesExport.test.ts` ajustados.

**Onda F10 (03/12/2026; protótipo, não portar):** `prototype/OperacaoDetail.tsx` lê a opção da segunda checagem
(`getChangeLogSettings`, `secondCheckApplies`) e junta o aviso dela ao aviso de parecidas no `ChangeSaveDialog`; o
retorno pendente vem em `pending_change` (`operationFiscalService.ts`) e o aviso de sucesso troca para "Aguardando
aprovação". Simulador: `operationFiscalDemo.ts` guarda a alteração na fila do `changeLogDemo.ts` em vez de aplicar, e
restaura pelo histórico. Textos em `governance.operationSave` (3 idiomas e tipo).

**Menu Cadastros › Fiscais:** dois itens novos depois de "Natureza de Operação": "Operações" (`cad-fis-ope`) e "Tipos
de operação" (`cad-fis-tpo`). Os dois só aparecem com o protótipo ligado (`PURCHASE_ORDER_PROTOTYPE`).
Arquivos: `src/config/v2/navigationTree.ts`, `src/config/v2/navigationPermissions.ts`, `languageSidebar.ts` e
`languageSidebarDescriptions.ts` nos 3 idiomas. **02/12/2026:** com o protótipo, "Natureza de Operação" (`cad-fis-nat`)
sai do menu e "Operações" fica no lugar dela; a descrição da central diz "A antiga natureza de operação: …" (3 idiomas).

**Rotas (02/12/2026, protótipo):** Operações em `/cadastros-base/operacoes`, `/novo` e `/:uuid` (`natop_view`),
declaradas **antes** da rota agrícola de mesmo caminho (`/cadastros-base/operacoes`, `cad-agr-ope`): com o mesmo peso, o
React Router fica com a primeira. `/cadastros-base/operacoes-fiscais/*` redireciona para `/cadastros-base/operacoes/*`
(`RedirectLegacyFiscalOperations`, mesmo resto do caminho); `/cadastros-base/natureza-operacao`, `/novo`, `/:id` e `/*`
redirecionam para `/cadastros-base/operacoes` (os ids da natureza não são de Operação). Arquivos:
`src/router/index.tsx`, `OperacoesFiscais/operationService.ts` (`OPERATIONS_ROUTE`, `LEGACY_OPERATIONS_ROUTE`,
`NATURE_OPERATION_ROUTE`). **Ponto de merge:** nesta branch a rota agrícola e o item `cad-agr-ope` ainda existem (a
outra frente os tira); depois do merge sobra só a rota fiscal. Até lá, o item agrícola do menu também abre as
Operações fiscais.

**Tipos de operação com modelos do Padrão Cerne (04/12/2026, só com `FISCAL_PROTOTYPE`; não portar as telas e o
simulador; a regra pura é portável):**

| Tela | O que a pessoa vê |
|---|---|
| Lista (`/cadastros-base/tipos-de-operacao`) | Coluna Origem (`Badge` com hint), `SegmentedControl` Todos, Padrão Cerne, Personalizados e Próprios, `BlockNotice` dos tipos com modelo atualizado (um item por tipo, "Ver o que mudou"), botão "Novo tipo" (~~ao lado de "Exportar"~~, que saiu em 04/12/2026, presunção 22) |
| Novo tipo (diálogo) | `CustomDialog` com `ChoiceCardGroup` ("A partir de um modelo" ou "Em branco") e `Select` do modelo (nome e direção); "Continuar" abre `/novo` ou `/novo?modelo=<uuid>` |
| Ficha (`/:uuid`) | Cabeçalho com a etiqueta da origem (`Badge` + `HintIcon`) e, quando houver, "Modelo atualizado"; abas Dados e Histórico (`RecordHistory`); aviso da versão nova (`BlockNotice` com a nota da versão); seção "Modelo de origem" (modelo e versão); "O que o tipo faz", "Vínculos" e "Operações deste tipo"; rodapé Voltar, Excluir (só o criado pela empresa, sem uso), Comparar com o modelo e Editar |
| Edição e criação | `FormContainer` com `FormSection` Identificação (nome, descrição) e "O que o tipo faz" (direção, produto ou serviço, uso da compra só na entrada, tipos de produto com `Select` múltiplo, `ToggleRow` de financeiro e estoque); salvar abre o `ChangeSaveDialog` (aviso de que o Padrão Cerne vira Personalizado, impacto, vigência, motivo); criar grava direto |
| Comparar com o modelo | `CustomDialog` com a nota da versão e a `SimpleTable` Campo · Neste tipo · No modelo (diferenças em destaque); "Usar o modelo" só quando a regra difere e com permissão, pelo `ChangeSaveDialog` |
| Excluir | `ProportionalConfirmDialog`; o servidor recusa o tipo em uso ou do Padrão Cerne com a frase da tela |

- **Regra pura (portável):** `src/utils/operationTypeModels.ts` — origem (`operationTypeOrigin`), aviso
  (`modelUpdatePending`), comparação (`compareWithModel`, `sameRuleAsModel`), vínculo depois de editar ou copiar
  (`linkAfterEdit`, `linkForCopy`, `linkOf`), "Usar o modelo" (`adoptModel`), o Padrão Cerne seguindo a versão nova
  (`followModel`), conferência (`operationTypeProblems`, `sanitizeTypeValues`) e exclusão (`canDeleteOperationType`);
  teste em `operationTypeModels.test.ts`.
- **Telas:** `TiposOperacaoList.tsx`, `TipoOperacaoFicha.tsx` (leitura, edição e criação na mesma ficha) e, em
  `prototype/`, `OperationTypeFormFields.tsx`, `OperationTypeCompareDialog.tsx` e `OperationTypeCreateDialog.tsx`
  (novos). Rota `/cadastros-base/tipos-de-operacao/novo` com `natop_create` (`router/index.tsx`); sem a flag continua
  redirecionando para a lista.
- **Serviço:** `operationService.ts` ganhou `listOperationTypesFiltered` (origem e modelos atualizados),
  `listOperationTypeModels`, `createOperationType`, `updateOperationType`, `adoptOperationTypeModel` e
  `deleteOperationType`; `OperationTypeItem` ganhou `origin`, `template`, `template_version`, `model_update_pending` e
  `can_delete`.
- **Histórico:** área nova `operation_type` em `utils/changeLogRules.ts` (parâmetro fiscal, edição com `natop_edit`),
  rótulo "Tipo de operação" (`languageGovernance`, 3 idiomas), campos em `changeFieldLabels.ts` e caminho da ficha em
  `Fiscal/prototype/changeLogService.ts`.
- **Textos:** `fiscalOperations.list` (origem, filtros, "Novo tipo", aviso dos modelos atualizados) e
  `fiscalOperations.operationType` (origem e hints, criação, gravação, comparação, "Usar o modelo", exclusão, erros,
  campos do histórico, seções e ações da ficha), nos 3 idiomas e no tipo; saíram ~~`detail.platformDefault`~~ e
  ~~`platformDefaultHint`~~. A descrição do menu (`cad-fis-tpo`) e o hint do tipo no detalhe da Operação
  (`languageOperationFiscalDetail`, `hints.operationType`) deixaram de dizer "lista fixa".
- **Simulador (não portar):** `fiscalOperationsDemo.ts` — os 16 tipos base viram modelos na versão 1 (`MODELS`,
  `demo-otm-NNN`); a versão 2 de "Transferência recebida" e "Transferência enviada" (01/12/2026, acrescenta
  imobilizado; `MODEL_RELEASES`); história de demonstração em `initialTypes()`: "Transferência recebida" personalizada
  pela Helena Prado em 20/11 (fica com o aviso), "Transferência enviada" seguiu a versão 2, "Bonificação de sementes"
  (cópia de "Bonificação recebida", só insumo) e "Amostra grátis recebida" (Próprio). Rotas novas: `GET /models`,
  filtros `origin` e `updates=1`, `POST` (criar), `PUT` (editar, com histórico), `POST /:uuid/use-model` e `DELETE`
  (409 para o tipo em uso ou do Padrão Cerne). Teste em `operationTypesDemo.test.ts`.

**Tipos de operação** (`/cadastros-base/tipos-de-operacao`) — **só consulta desde 02/12/2026** (sem a flag fiscal
desde 04/12/2026):

- Lista com Nome (e descrição), Direção, Produto ou serviço, Uso da compra, Gera (texto: "Financeiro, Estoque",
  "Estoque", "Nenhum"), Tipos de produto aceitos e Operações (quantas usam). Sem "Novo", sem ações de editar/excluir;
  ~~Finalidade~~, ~~Gera (etiquetas)~~ e ~~Status~~ saíram. 20 por página (os 16 tipos cabem numa página); entradas
  primeiro, depois saídas. A busca procura no nome e na descrição.
- Clicar na linha abre a **ficha só leitura** (`TipoOperacaoFicha.tsx`): descrição, ~~aviso "Tipo fixo da plataforma"~~
  etiqueta "Padrão Cerne" com hint no canto do cabeçalho (F1, `Badge` + `HintIcon` no `headerActions` do
  `FormContainer`), "O que o tipo faz" (`DetailGrid` do kit: Direção, Produto ou serviço, Uso da compra — só entrada —, Gera financeiro,
  Movimenta estoque, Tipos de produto aceitos), "Vínculos" (uma linha por tipo de vínculo: "Desfaz: …", "Desfeito por:
  …", "Entrega de: …", "Entregue por: …", "Contrapartida de: …") e "Operações deste tipo" (links para as Operações).
- `/cadastros-base/tipos-de-operacao/novo` redireciona para a lista (`router/index.tsx`).
- **Onda F1 (02/12/2026, `FISCAL_PROTOTYPE`):** no cabeçalho da lista, "O que significa?" (`GlossaryLink`, kit) ~~e o
  botão "Exportar" (com dica): lê a lista inteira (`listOperationTypes`, 100 por página) e baixa
  `tipos-de-operacao.csv` (`downloadBlob`), montado por `operationTypesExport.ts` (`operationTypesCsv`, puro, com
  teste)~~ (o botão saiu em 04/12/2026, presunção 22). O subtítulo da página passou a dizer só o que a tela mostra.
- Arquivos: `TiposOperacaoList.tsx`, `TipoOperacaoFicha.tsx` (novo); ~~`CreateOrUpdateTipoOperacao.tsx`~~ (removido);
  `operationTypesExport.ts` (F1; desde 04/12/2026 só o gerador de CSV).

**Operações** (`/cadastros-base/operacoes`; ~~`/cadastros-base/operacoes-fiscais`~~ até 02/12):

- Lista com Nome (e descrição), Tipo de operação, Direção, Uso da compra, Categoria padrão e Status (02/12;
  ~~Produto ou serviço~~ saiu da lista).
- Formulário (02/12): **Modelo** (obrigatório na criação; na edição, "Modelo" só leitura com o modelo de origem), Nome,
  Descrição e Status; aviso de duplicidade (o `ParameterNotice` das parametrizações, com link "Abrir operação");
  seção "Padrões da compra" (Categoria financeira padrão e o interruptor "Exige ordem de compra na entrada", cada um só
  quando o tipo aceita); "O que esta operação faz" (a regra do tipo, só leitura, com o nome do tipo); ~~"Dados fiscais"
  (a frase)~~ (saiu em 02/12/2026, alta fidelidade). ~~Seletor de Tipo de operação~~ saiu (o tipo vem do modelo).
- **Onda F1 (02/12/2026, `FISCAL_PROTOTYPE`):** "O que significa?" no cabeçalho da lista; a linha abre com `natop_view`
  (`HeaderTable.tsx`); sem permissão de salvar, o título do formulário é o nome da Operação (modo leitura); a coluna de
  ações não mostra menu vazio para quem só consulta.
- Arquivos: `OperacoesList.tsx`, `CreateOrUpdateOperacao.tsx`, `HeaderTable.tsx`.

**Onda F5 (03/12/2026, só com `FISCAL_PROTOTYPE`; não portar as telas e o simulador, as regras puras são portáveis):**

| Tela | O que a pessoa vê |
|---|---|
| Lista (`/cadastros-base/operacoes`) | `PageHeader` com "O que significa?", "Usar modelos" e "Nova operação" (com permissão); `ListToolbar` com busca, `SegmentedControl` (Todas, Incompletas, Sem uso) e painel de filtros (direção, grupo, situação); tabela agrupada pela intenção ("Vender · 4"), com origem e modelo, direção, CFOP com descrição, uso em 90 dias (com dica), situação e completude (C-10); aviso único das parecidas (C-16 com `items`); `GuidedEmptyState` (C-08) sem nenhuma Operação |
| Usar modelos | Diálogo do pacote padrão por intenção: marcar e desmarcar todos, uso e exemplo, prontidão por regime, "Padrão Cerne", "Já criada" e "Indisponível"; cria só os novos ("N Operações criadas") |
| Desativar cópias | Escolha da que continua ativa (com o uso em 90 dias) e, em "Continuar", o `ChangeSaveDialog` com "N Operações desativadas", notas em digitação, vigência e motivo |
| Nova operação (`/novo`) | (até 28/12/2026; hoje, a ficha em branco) Modelo pela C-11, nome sugerido (repetido recusado no campo), descrição, situação, aviso das parecidas pelo cenário com "Abrir …", cenário indisponível pela C-16, padrões da compra e "O que esta operação faz" |
| Detalhe (`/:uuid`) | (até 28/12/2026; hoje, as oito abas do topo) Cabeçalho com situação e completude, "Comparar com o modelo", "Desativar" (ou "Ativar"), "Excluir" e "Editar"; abas Dados e Histórico; seções da T-06 (acima); Tributação em `AdvancedSection` com as abas "Padrão por regime" e "Regras por UF", `FiscalCodeSelect` e `PercentInput` na edição, `ValueOrigin` em cada valor; exceções que valem; prévia de um item; mensagens ligadas; onde é usada; Salvar com o `ChangeSaveDialog` (aviso, impacto, vigência, motivo) |
| Comparar com o modelo | Diálogo campo a campo (atual × modelo) e "Restaurar padrão" pelo `ChangeSaveDialog` |

- **Telas novas (não portar):** `src/pages/CadastrosBase/OperacoesFiscais/prototype/` — `OperacoesIntentList.tsx`,
  `OperationPackageDialog.tsx`, `OperationCopiesDialog.tsx`, `OperacaoDetail.tsx`, `OperationDetailView.tsx`,
  `OperationCfopFields.tsx`, `OperationTaxationSection.tsx`, `OperationPreviewPanel.tsx`, `OperationCompareDialog.tsx`,
  `OperationListRules.ts` (filtros da lista, grupos de parecidas, nome repetido, recusas por campo) e
  `operationFiscalForm.ts` (conferência ao salvar, a mesma do simulador), com os testes `OperacoesIntentList.test.tsx`,
  `OperationListCreate.test.tsx`, `OperationListRules.test.ts`, `OperationDetailPage.test.tsx` e
  `operationFiscalForm.test.ts`. `CreateOrUpdateOperacao.tsx`: com a flag, `/novo` vira `OperacaoCreateByIntent` (C-11,
  `?modelo=`, nome repetido, parecidas pelo cenário, abre o detalhe depois de criar); sem a flag, o formulário de
  antes (`OperacaoForm`), sem mudança.
- **Rotas (só com a flag):** `src/router/index.tsx` — `/cadastros-base/operacoes` abre a lista por intenção e `/:uuid`
  o detalhe; `/novo` continua no `CreateOrUpdateOperacao`. Menu sem mudança nesta tela.
- **Regras puras (portáveis):** `src/utils/taxPrecedence.ts` (ordem da tributação campo a campo, etiqueta de origem,
  regra por UF que nasce do padrão do regime), `src/utils/cfopScenario.ts` (campos do cenário, CFOP pelo destino,
  preenchimento que respeita a direção), `OperacoesFiscais/similarOperations.ts` (parecidas) e
  `OperacoesFiscais/operationFiscalRules.ts` (grupos de intenção, origem, completude, efeitos em frases, prontidão do
  modelo, cenário não suportado), com os testes.
- **Kit:** `IntentSelect` (C-11, novo); `ValueOrigin` (`name`), `FiscalCodeSelect` (`unavailableCodes`) e
  `BlockNotice` (`items`), aditivos; usados também `ChangeSaveDialog`, `ChangeHistory` (pelo `RecordHistory`),
  `CompletenessIndicator`, `AdvancedSection`, `GuidedEmptyState`, `GlossaryLink`, `DetailGrid`, `SimpleTable`,
  `SegmentedControl`, `ToggleRow`, `PercentInput`, `Badge`, `StatusTag`. Detalhe em [kit-fiscal.md](kit-fiscal.md).
- **Serviço do protótipo (não portar):** `src/pages/Fiscal/prototype/operationFiscalService.ts` (lista por intenção,
  opções fiscais, pacote, desativar cópias, detalhe, gravar, excluir, impacto, comparar, restaurar, prévia).
- **Simulador (não portar):** `src/mocks/dev-api/handlers/operationFiscalDemo.ts` (a parte fiscal de cada Operação num
  `Map` criado na primeira leitura; caminhos `/prototype/fiscal-operations/by-intent`, `/fiscal-options`,
  `/package`, `/package/apply`, `/deactivate-copies`, `/:uuid/fiscal`, `/:uuid/impact`, `/:uuid/compare`,
  `/:uuid/restore`, `/:uuid/preview` e a criação com as recusas; registrado antes de `fiscalOperationsDemoRoutes`),
  `operationPackageData.ts` (tipos e modelos novos do pacote padrão — armazém, parceria, ativo, conserto, brinde, venda
  de mercadoria, devolução de máquina e o cenário de importação, que o Cerne não emite — e o conteúdo fiscal de cada
  modelo: grupo, uso, exemplo, finalidade, CFOP, tributação por regime e "validado por" fictício), com o teste
  `operationFiscalDemo.test.ts`. `fiscalOperationsDemo.ts` inclui os tipos e modelos do pacote com a flag e ganhou
  `resetFiscalOperationsDemo`; `issuersDemo.ts` (`demoFiscalIssuers`, `demoIssuerUfs`), `productFiscalDemo.ts`
  (`demoFiscalProducts`) e `fiscalCatalogsDemo.ts` (CFOP do pacote) são fontes únicas para a Operação, as mensagens e
  as exceções. Destaques: `demo-op-013` (Compra de energia elétrica) sem regra para GO ("Falta 1 informação");
  `demo-op-017` (Venda de soja — Tocantins) com a alíquota de TO alterada (12% → 7%, com histórico) e exportação ligada.
- **Textos:** módulos `operationFiscal` (comuns: grupos, direções, origem, situação, regimes, campos, efeitos, frase
  da ordem, cenário não suportado, prontidão, uso, recusas, rótulos do histórico), `operationFiscalList` e
  `operationFiscalDetail` (`languageOperationFiscal*.ts` nos 3 idiomas, tipos `module-operation-fiscal*`), com singular
  e plural ("1 Operação criada", "N Operações criadas"; "Já existe Operação ativa…" e "Já existem N Operações
  ativas…").

**Onda F9 (03/12/2026, só com `FISCAL_PROTOTYPE`; simulador, não portar):** nenhuma tela de Operações mudou.
`operationPackageData.ts` ganhou o mapa atividades → pacote (`ACTIVITY_PACKAGE`, conteúdo de demonstração, premissa
PF9-2), os vínculos das mensagens-modelo com as Operações-modelo (`MESSAGE_TEMPLATE_LINKS`) e os modelos da nota de
teste (`TEST_INVOICE_TEMPLATES`); `operationFiscalDemo.ts` passou a criação pelo pacote para
`demoApplyPackageTemplates` (a mesma regra do "Usar modelos") e ganhou `demoPackageItems` (prontidão no regime do
emissor em implantação) e `demoIncompleteOperationsCount` (checklist); `fiscalOperationsDemo.ts` separa as Operações
por contratante de demonstração (`demoTenant.ts`): a Fazenda Nova Esperança começa sem nenhuma. Detalhe em
[implantacao-fiscal.md](implantacao-fiscal.md).

**Peças comuns** (mesma pasta): `operationRules.ts` (listas fixas — direção, produto ou serviço, uso da compra, tipos
de produto —, efeitos, `isPurchaseType`, `acceptsDefaultCategory`, vínculos `typeLinksOf`/`linkLines` e o aviso de
duplicidade `normalizeOperationName`/`areSimilarOperationNames`/`findSimilarOperation`; teste em
`operationRules.test.ts`; ~~`suggestedEffects`~~ saiu), `operationService.ts` (chamadas e rotas; sem criar, editar ou
excluir tipo; `listOperationTemplates`), `financialCategories.ts` (novo: categorias financeiras de demonstração com a
classificação Custeio/Investimento, D-21; usado pela Operação e pelo Serviço), `OperationTypeFacts.tsx` (novo: a regra
do tipo em texto, fonte única da ficha e do quadro da Operação; `OperationLink`), `HeaderTable.tsx` (botão Novo e
clique na linha; com `readOnly`, sem Novo e a linha abre a ficha). ~~`EffectBadges.tsx`~~ (removido: sem etiquetas).

**Alçadas (`ApprovalTiersSettings.tsx`):** os tipos oferecidos passam a ser os de **compra** que geram financeiro
(`isPurchaseType && generates_financial`), no lugar de "entrada que gera financeiro" — senão Devolução de venda
entraria. O `operation_type_uuid` das alçadas não mudou.

**Kit usado:** `PageHeader`, `ListToolbar`, `Table`, `StatusTag`, `FormContainer`, `FormSection`, `DetailGrid`
(`ViewField`), `InputReadOnly`, `ToggleRow`, `Select`, `Input`, `QueryErrorState` e o `ParameterNotice` das
parametrizações. ~~`Badge`~~ saiu.

**Menu:** a descrição de "Tipos de operação" (`cad-fis-tpo`) diz "O que cada tipo de operação faz e que produtos
aceita." (3 idiomas, `languageSidebarDescriptions.ts`; ~~"Lista fixa da plataforma, só consulta: …"~~ até 04/12/2026).

**Textos:** módulo `fiscalOperations` nos 3 idiomas (`languageFiscalOperations.ts`) e tipo em
`src/@types/language/module-fiscal-operations/index.ts` (02/12: `options.purchaseUse`, `productType`, `linkKind`,
`classification`; `facts`; `operationType.detail`; `operation.form` com modelo, duplicidade, padrões e dados fiscais;
~~`options.purpose`~~, ~~`operationType.form`~~ e ~~`inUseError`~~ saíram). Onda F1 (02/12/2026):
~~`operationType.list.export`~~ (saiu em 04/12/2026, presunção 22), ~~`operationType.detail.platformDefault`/`platformDefaultHint`~~ (saíram em 04/12/2026:
a etiqueta é a origem do tipo; ~~`readOnlyNote`~~ saiu) e
`productFilter` (busca de itens pelo tipo de produto), nos 3 idiomas e no tipo.

**Dados de demonstração (não portar):** `src/mocks/dev-api/handlers/fiscalOperationsDemo.ts`, caminhos
`/prototype/operation-types` (sem a flag fiscal, só leitura: lista, `/options`, detalhe; com ela, desde 04/12/2026,
também `/models`, criar, editar, `/:uuid/use-model` e excluir — ver "Tipos de operação com modelos", acima),
`/prototype/fiscal-operations` (lista, `/options?direction=`, `/templates`, detalhe, criar, editar, excluir) e
`/prototype/financial-categories/options`. São **16 tipos** (~~7~~; os 7 de 01/12 com os mesmos uuids), **27 modelos**
(`demo-om-001…027`, por tipo), **10 categorias financeiras** (Custeio: Insumos agrícolas, Combustíveis e lubrificantes,
Manutenção de máquinas, Serviços de terceiros, Mão de obra, Fretes, Material de consumo; Investimento: Máquinas e
implementos, Benfeitorias, Formação de lavoura) e 14 operações, agora com modelo de origem, categoria padrão coerente
(ex.: defensivos → Insumos agrícolas; frete → Fretes; energia elétrica sem categoria) e "exige ordem" nas compras de
insumos e de imobilizado. O mock exporta, para os outros mocks (a próxima leva usa no rateio da Ordem):
**`DEMO_FINANCIAL_CATEGORIES`** (a lista), **`DEMO_FINANCIAL_CATEGORY`** (uuids por chave), **`demoFinancialCategory(uuid)`**
e **`demoOperationDefaultCategory(operationUuid)`** (categoria padrão de uma operação).

**Seletor de Operação da Ordem de compra (Onda 2, 01/12):** `GET /prototype/fiscal-operations/options?direction=entrada`
devolve só as operações ativas, de tipo ativo, com a direção pedida (`{ uuid, name, operation_type }`). Serviço
`listOperationOptions` em `operationService.ts`. O mock também exporta `DEMO_OPERATION` e `demoOperationRef`, que
`purchaseOrdersDemo.ts` usa para pôr a operação nas Ordens. **02/12 (Onda 5):** a opção traz também
`generates_financial` (do Tipo): a Ordem de compra usa para saber se a linha é **bonificação** (fora do total financeiro
e das parcelas). O mock ganhou `DEMO_OPERATION.bonificacao` ("Bonificação de fornecedor") e
`demoOperationGeneratesFinancial`. **02/12 (objeto único de compra):** a opção traz também `item_kind` (o "produto ou
serviço" do Tipo), de onde a Solicitação tira o tipo legado (`legacyTypeOfOperationKind` em
`Solicitacao/prototype/requestItemKind.ts`, com teste; o atalho `?tipo=` restringe as opções com `operationMatchesType`);
o mock exporta `demoOperationItemKind` e ganhou a 14ª operação, "Mão de obra de terceiros (diárias)" (Serviço tomado),
para a 0020 (colheita por equipe temporária), que virou Ordem de compra. As mesmas opções alimentam o **filtro de
Operação** das listas de Suprimentos (`useOperationFilterOptions`). **02/12 (lista fixa):** com `direction=entrada`,
as opções trazem só operações de **tipo de compra** (`isPurchaseType`; Devolução de venda, Transferência recebida e
Simples remessa recebida ficam de fora da Solicitação, Cotação e Ordem); cada opção traz também `operation_type_uuid`
(aviso de duplicidade), `purchase_use` e `financial_category_uuid` (rateio da Ordem, próxima leva). Sem `direction`,
vêm todas as ativas (o formulário da Operação usa para o aviso de duplicidade).

**Refino R1 (22/12/2026):** `src/mocks/dev-api/handlers/operationPackageData.ts` (Tipo 28, modelo 39 e Operações 901 e
902), `fiscalOperationsDemo.ts` (característica Serviço do Tipo 28; motivo de demonstração do relacionado sem "como no
ERP"), `fiscalCatalogsDemo.ts` (CFOP 5933/6933); `TiposOperacaoList.tsx` (larguras), `prototype/OperationTypeRelated.tsx`
(larguras mínimas), `prototype/OperacoesIntentList.tsx` (coluna Operação fixa, `sticky` do `SimpleTable`); teste
`operationFiscalDemo.test.ts` (39 modelos; 901 e 902 sem uso e no grupo Vender).

**Refino R3 (22/12/2026):** `operationPackageData.ts` (Tipo 29, modelo 40 e Operação 903), `fiscalOperationsDemo.ts`
(característica Frete do Tipo 29), `fiscalCatalogsDemo.ts` (CFOP 5356/6356); `TiposOperacaoList.tsx` (`Table`
compacto, Nome 158px em até 2 linhas e `fixed-start`, Origem 134, Uso da compra 104, Características 130, Última
alteração 104: cabe em 1280px com o menu secundário aberto), `prototype/OperacoesIntentList.tsx` (`density="compact"`,
Operação 144px, CFOP 88px, Uso em 90 dias 80px, Última alteração 90px: cabe em 1280px); testes
`operationFiscalDemo.test.ts` (40 modelos) e `budgetsDemo.test.ts` (lookup do CT-e com 8 e 903). O seletor do diálogo
"Incluir relacionado" mostra a lista inteira (`Select` em diálogo, [kit-fiscal.md](kit-fiscal.md)).

## Como validar

- (29/12) **Operações** › abrir "Venda de soja — Tocantins" (`/cadastros-base/operacoes/demo-op-017`): Identificação e as
  oito abas na ordem do topo; nenhuma seção de exceções. Editar › aba CFOP: apagar o CFOP de não contribuinte mostra
  "Vale …" com o de contribuinte. Aba PIS/COFINS: CST tributado com "Calcula PIS/COFINS" em Não avisa e deixa salvar.
- (29/12) "Nova Operação": ficha em branco com seis abas; criar sem Descrição, Entrada/Saída ou Tipo acusa em cada campo;
  criar pede o motivo e o Histórico da Operação mostra a criação. "Usar modelos" continua na lista.
- (29/12) Testes: `npx vitest run src/pages/CadastrosBase/OperacoesFiscais
  src/mocks/dev-api/handlers/operationFiscalDemo.test.ts`.
- (22/12) **Tipos de operação** (`/cadastros-base/tipos-de-operacao`): colunas Nome, Origem, Uso da compra,
  Características (ex.: "Compra de imobilizado" mostra Imobilizado e Criar patrimônio), Operações e Última alteração.
  Abrir "Compra de insumos": Características com Sim/Não; aba **Relacionados** com "6 – Frete sobre compra" e "11 –
  Compra para entrega futura"; "Incluir relacionado" com motivo de 2 letras recusa; com 3 inclui e aparece no
  **Histórico** como "Tipo relacionado incluído: … – …" com o motivo; "Excluir" pede motivo e também entra no histórico.
  Entrar como Contador (sem `natop_edit`): a mesma lista, sem botões e sem a coluna Ações.
- (22/12) Editar "Compra de insumos": não há "O que o tipo faz"; escolher Uso da compra "Frete" liga e trava a
  característica Frete (dica "Ligado porque o uso da compra é 'Frete'…"); ligar Bonificação trava o uso em Bonificação;
  ligar Devolução esvazia e trava. "Novo tipo" › "Em branco": aparece "Estoque sugerido às Operações novas".
- (22/12) **Operações**: abrir "Compra de defensivos" › Editar: Tipo de operação lista todos os tipos; trocar
  Entrada/Saída para Saída mostra o aviso amarelo "O Tipo Compra de insumos é normalmente de entrada…" abaixo do campo;
  Salvar mostra o mesmo aviso no diálogo e grava. Prévia de tributação (aba Tributação, leitura): emissor "Fazenda
  Santa Rita" mostra Alíquota do PIS 1,65% e da COFINS 7,60% com "Do emissor"; limpar as alíquotas no emissor faz
  aparecer a pendência "Cadastre a alíquota padrão de PIS/COFINS no emissor.".
- (22/12) **Alçadas**: o seletor de Tipo inclui "Bonificação recebida". **Nota de entrada** › item: o campo Operação não
  traz "Frete de insumos" nem as de serviço tomado.
- (22/12) Testes: `npx vitest run src/utils/operationTypeModels.test.ts src/pages/CadastrosBase/OperacoesFiscais`.
- (07/12) Tipos de operação e Operações: a última coluna é "Última alteração"; "Venda de soja" (Operação com
  histórico) mostra 01/12/2026 e "Helena Prado"; quem nunca foi alterado mostra 20/11/2026 sem autor. Editar e salvar
  uma Operação (ou criar um tipo novo) passa a mostrar a data de hoje e quem salvou.
0. (03/12, onda F10) Administrativo › Sistema › Histórico de alterações: ligar "Exigir segunda checagem". Como
   `responsavel.fiscal@cerne-demo.test`, editar uma Operação e salvar: o diálogo avisa que vai esperar a aprovação e a
   Operação não muda; no histórico, a alteração está em "Aguardando aprovação" e "Aprovar" é recusado para ela. Roteiro
   completo em [historico-de-alteracoes.md](historico-de-alteracoes.md).
1. (02/12) Cadastros › Fiscais › Tipos de operação: 16 tipos numa página, entradas primeiro; sem botão "Novo" e sem
   ações de editar ou excluir. "Bonificação recebida": Uso da compra Bonificação, Gera "Estoque"; "Venda de produção":
   Uso da compra "—", Gera "Financeiro, Estoque", aceita Produção própria. ~~7 tipos; Fiscal e Contábil.~~
2. (02/12) Clicar em "Devolução de venda": ficha só leitura com "Desfaz: Venda de produção" e "Nenhuma operação usa
   este tipo". Clicar em "Compra de insumos": "Desfeito por: Devolução de compra" e os links para Compra de defensivos,
   de fertilizantes e de sementes. Abrir `/cadastros-base/tipos-de-operacao/novo` volta para a lista.
   ~~Novo tipo: trocar a Finalidade sugere os efeitos. Excluir "Compra de insumos" mostra o aviso de tipo em uso.~~
3. (02/12) Operações: colunas Tipo de operação, Direção, Uso da compra e Categoria padrão ("Compra de defensivos":
   Compra de insumos · Entrada · Insumo · Insumos agrícolas; "Venda de soja": Saída, "—", "—").
4. (02/12) Operações › Novo: o primeiro campo é **Modelo**. Escolher "Compra de defensivos — Compra de insumos" preenche
   o Nome, a Categoria (Insumos agrícolas) e liga "Exige ordem de compra na entrada"; o quadro mostra Compra de insumos ·
   Entrada · Produto · Insumo · Gera financeiro Sim · Movimenta estoque Sim · Insumo. Aparece o **aviso** "Já existe a
   operação ativa "Compra de defensivos" deste tipo…" com "Abrir operação". Trocar o nome para "Compra de defensivos
   biológicos" mantém o aviso (nome parecido); "Compra de corretivos" (outro modelo) não avisa. Salvar funciona mesmo
   com o aviso. Escolher "Venda de milho": sem "Padrões da compra" (saída). "Bonificação de fornecedor": só o
   interruptor (não gera financeiro). ~~A seção "Dados fiscais" mostra só a frase.~~ Não há seção "Dados fiscais".
   Salvar sem modelo: "Escolha o modelo."
5. (02/12) Editar "Compra de defensivos": "Modelo" só leitura com "Compra de defensivos"; sem seletor de tipo; o aviso
   não aparece (a própria operação não conta).
6. Ordens de compra › Nova ordem avulsa: o seletor Operação lista só as operações ativas de entrada (não aparece
   "Venda de soja"); desde 02/12, só as de **tipo de compra** (uma operação nova de "Devolução de venda" ou
   "Transferência recebida" não aparece).
6a. (02/12, objeto único) Solicitações de compra › Novo: o campo é **Operação** (as mesmas opções); escolher "Compra de
   fertilizantes" grava o tipo P por baixo. Com `?tipo=S`, só aparecem as operações de serviço. Conferido no navegador
   em 02/12/2026 (nova solicitação 0032 com "Compra de fertilizantes"; coluna e filtro Operação na lista).
6b. (02/12) Compras › Alçadas de aprovação: o seletor de tipo oferece só os de compra que geram financeiro
   (Compra para consumo, de insumos, para revenda, de imobilizado, para entrega futura, Serviço tomado, Frete sobre
   compra); Devolução de venda não aparece. As alçadas de demonstração abrem como antes.
6c. (02/12, leva 2 da Ordem) Ordem **0031**, aba Itens → "Rateio do custo": o diesel nasce com a categoria padrão da
   Operação "Compra de combustíveis e lubrificantes" (Combustíveis e lubrificantes · Custeio · origem Operação) e o
   centro "Geral — Santa Rita" (da fazenda, não da Operação). Conferido no navegador em 02/12/2026.
7. (02/12) Cadastros › Fiscais não tem "Natureza de Operação"; "Operações" abre `/cadastros-base/operacoes`. Abrir
   `/cadastros-base/natureza-operacao` (ou `/natureza-operacao/novo`) leva às Operações; abrir
   `/cadastros-base/operacoes-fiscais/novo` leva a `/cadastros-base/operacoes/novo`. Conferido no navegador em
   02/12/2026 (menu Fiscais: Emissores NFe, Sincronização DFe, NFSe Recebidas, Regras Fiscais, Contador, Operações,
   Tipos de operação, Informações Complementares, Plano de Contas; trilha "Cadastros Base / Operações").
7a. (02/12, onda F1, com `FISCAL_PROTOTYPE`) Tipos de operação: "O que significa?" abre o glossário (buscar "centro"
   deixa Centro de custo e Custo de Produção); ~~"Exportar" baixa `tipos-de-operacao.csv` com 17 linhas (cabeçalho e 16
   tipos), ex.: "Compra de insumos;…;Desfeito por: Devolução de compra;Compra de defensivos, Compra de fertilizantes,
   Compra de sementes"~~ (saiu em 04/12/2026, passo 27). A ficha de "Compra de insumos" mostra "Padrão Cerne" com hint, sem subtítulo. Entrar como
   `contador@cerne-demo.test` (qualquer senha): Operações sem "Novo" e sem menu de ações; a linha abre "Compra de
   defensivos" com o nome no título, campos desabilitados e só "Cancelar". Conferido no navegador em 02/12/2026.
   Com `VITE_FISCAL_PROTOTYPE=false`: sem "O que significa?"; a linha de Operação volta a pedir
   `natop_edit`.
8. Testes: `npx vitest run src/pages/CadastrosBase/OperacoesFiscais` (inclui `operationTypesExport.test.ts` e
   `productFilterText.test.ts`, F1) e `npx tsc --noEmit -p .`.

Onda F5 (03/12/2026, com `FISCAL_PROTOTYPE`; usuário de dev, sem perfil de demonstração):

9. Cadastros › Fiscais › Operações: grupos na ordem da regra ("Vender" primeiro); "Venda de soja — Tocantins", "Venda
   de soja — Goiás" e "Venda de milho" no aviso único das parecidas (CFOP 5101), com "Desativar cópias"; "Compra de
   energia elétrica" com "Falta 1 informação". O filtro "Incompletas" deixa só as incompletas; buscar "5101" acha as
   vendas. "Desativar cópias": a mais usada já vem marcada; "Continuar" abre o diálogo de gravação com o impacto e o
   motivo. Conferido no navegador em 03/12/2026, até o diálogo (cancelado; a gravação não foi conferida).
10. "Usar modelos": modelos por intenção, os já existentes com "Já criada", a importação com "Indisponível" e sem
    caixa; "Pronto"/"Incompleto" por regime. Conferido no navegador em 03/12/2026 (a criação pelo pacote não foi
    conferida; está nos testes).
11. ~~"Nova operação": escolher o modelo pelo seletor por intenção (buscar "vender soja"); o nome vem sugerido.~~
    Substituído em 29/12/2026 (ficha em branco; passo no topo). Descrição igual à de outra Operação é recusada no campo.
12. Abrir "Venda de soja — Tocantins" (`/cadastros-base/operacoes/demo-op-017`): aba Tributações com "Com valores
    alterados"; em "Regras por UF", TO com a alíquota 7% "Alterado por você"; ~~exceções que valem;~~
    prévia com emissor de TO e depois de GO (CFOP e origem de cada valor mudam); mensagens ligadas. "Editar", mudar um
    valor e "Salvar": o diálogo mostra o aviso das parecidas, o impacto, a vigência e o motivo; depois de salvar, o
    aviso de sucesso e a linha nova na aba "Histórico". Conferido no navegador em 03/12/2026. "Compra de energia
    elétrica" (`demo-op-013`): "Falta 1 informação" (regra de GO). Conferido no navegador em 03/12/2026.
13. "Comparar com o modelo", "Restaurar padrão", "Desativar" e "Excluir" (só na Operação sem uso, ex.: a de armazém):
    cobertos pelos testes. Na rodada final fiscal (03/12/2026), conferidos no navegador "Desativar cópias" na lista,
    "Comparar com o modelo" e restaurar; "Desativar" e "Excluir" seguem só nos testes.
14. Entrar como Contador ou Faturista (`kit-fiscal.md`): lista sem "Usar modelos", "Nova operação" e "Desativar
    cópias"; o detalhe abre em leitura, sem "Editar", "Desativar" e "Excluir". Conferido no navegador em 03/12/2026.
15. Com `VITE_FISCAL_PROTOTYPE=false`, a lista, o `/novo` (formulário de 02/12, `OperacaoForm`) e o detalhe voltam ao
    que eram; o simulador fiscal não é registrado. Conferido no código (rotas, `CreateOrUpdateOperacao.tsx` e
    `mocks/dev-api/index.ts`), não no navegador.
16. Testes da F5: `npx vitest run src/pages/CadastrosBase/OperacoesFiscais src/utils/taxPrecedence.test.ts
    src/utils/cfopScenario.test.ts src/components/ui/IntentSelect.test.tsx
    src/mocks/dev-api/handlers/operationFiscalDemo.test.ts`, e as pastas de Suprimentos que usam Operações
    (`src/pages/Administrativo/OrdensCompra`, `Cotacoes`, `Solicitacao`).

Tipos de operação com modelos (04/12/2026, com `FISCAL_PROTOTYPE`; perfil de demonstração Responsável fiscal):

17. Cadastros › Fiscais › Tipos de operação: coluna Origem ("Amostra grátis recebida" Próprio, "Bonificação de
    sementes" Personalizado, os demais Padrão Cerne, exceto "Transferência recebida"); aviso "1 tipo personalizado tem
    modelo atualizado no Padrão Cerne." com "Transferência recebida, versão 2 do modelo, de 01/12/2026" e "Ver o que
    mudou"; filtro Próprios deixa só "Amostra grátis recebida". Conferido no navegador em 04/12/2026.
18. "Ver o que mudou" abre a ficha de "Transferência recebida": Personalizado + "Modelo atualizado", o aviso com a nota
    da versão 2 e "Modelo de origem" na versão 1. "Comparar com o modelo": só "Descrição" e "Tipos de produto aceitos"
    diferem; "Usar o modelo" pede o motivo; depois de gravar, a etiqueta "Modelo atualizado" e o aviso somem, a
    descrição da empresa continua e a aba Histórico mostra "Imobilizado" acrescentado e "Versão 1 → Versão 2".
    Conferido no navegador em 04/12/2026.
19. "Novo tipo" › "A partir de um modelo" › "Bonificação recebida" › "Continuar": a ficha de criação vem com
    "Bonificação recebida (cópia)" e os valores do modelo; o nome "bonificacao recebida" é recusado no campo ("Já existe
    um tipo com este nome."); com "Bonificação de defensivos", "Criar tipo" abre a ficha nova em leitura, Personalizado,
    com o modelo de origem. Conferido no navegador em 04/12/2026. "Em branco" cria um Próprio (nos testes).
20. Abrir "Compra de insumos" (Padrão Cerne) › Editar › mudar a descrição › Salvar: o diálogo avisa que o tipo passa a
    ser Personalizado, mostra "4 Operações usam este tipo" e pede o motivo; depois de salvar, a etiqueta é
    Personalizado. Conferido no navegador em 04/12/2026.
21. Excluir: só aparece no tipo criado pela empresa e sem uso ("Amostra grátis recebida"); o servidor recusa o tipo do
    Padrão Cerne (409). Nos testes; não conferido no navegador.
22. Com `VITE_FISCAL_PROTOTYPE=false`: lista sem Origem, sem filtro e sem "Novo tipo"; ficha só leitura; `/novo`
    redireciona para a lista. Conferido no código (`router/index.tsx`, `TipoOperacaoFicha.tsx`, `typeView` do
    simulador), não no navegador.
23. Testes: `npx vitest run src/utils/operationTypeModels.test.ts src/mocks/dev-api/handlers/operationTypesDemo.test.ts
    src/pages/CadastrosBase/OperacoesFiscais` e `npx tsc --noEmit -p .`.

Decisões de 04/12/2026 sobre as presunções (com `FISCAL_PROTOTYPE`, exceto o passo 24):

24. Tipos de operação: nenhum tipo aceita "Mercadoria para revenda"; "Compra para revenda" (uso da compra Revenda) e
    "Venda de mercadoria" aceitam "Insumo, Uso e consumo". Na ficha de um tipo em edição, o seletor de tipos de produto
    não oferece revenda; Cadastros › Grupos de produto: o seletor também não oferece revenda (desde 07/12/2026 não há
    grupo "Revenda": grupos-padrão da D-52, ver [produtos.md](produtos.md)). "O que significa?" › "Tipo de produto (fiscal)" não cita revenda. Não conferido no navegador.
25. "Remessa para armazém geral" e "Remessa para parceria rural": Gera "Estoque com terceiro"; a ficha mostra
    "Movimenta estoque: Sim, com terceiro". A Operação de demonstração "Remessa de grãos para armazém geral"
    (`demo-op-019`) diz, em "O que esta Operação faz", "Ao emitir, passa para o estoque com terceiro, sem sair do
    patrimônio da fazenda."; uma NF-e com essa Operação mostra "Passa para o estoque com terceiro ao autorizar, sem sair
    do patrimônio." Não conferido no navegador.
26. Detalhe de uma Operação: o primeiro campo de Identificação é "Nome". Não conferido no navegador.
27. Tipos de operação: sem o botão "Exportar"; ficam "O que significa?" e "Novo tipo". Não conferido no navegador.
28. Testes: `npx vitest run src/pages/CadastrosBase/OperacoesFiscais src/utils/operationTypeModels.test.ts
    src/utils/productFiscalCompleteness.test.ts src/utils/invoiceItemDestination.test.ts
    src/mocks/dev-api/handlers/productGroupsDemo.test.ts src/mocks/dev-api/handlers/productFiscalDemo.test.ts
    src/mocks/dev-api/handlers/operationTypesDemo.test.ts src/mocks/dev-api/handlers/operationFiscalDemo.test.ts
    src/mocks/dev-api/handlers/nfeDemo.test.ts` e `npx tsc --noEmit -p .`.

## A fazer

- [ ] **Front (29/12/2026):** IBS/CBS por CFOP na Operação e a marca de efeitos diferentes dos do Tipo, que o oficial
  tem, não foram trazidos; nem a tela de conflito quando outra pessoa grava antes (o simulador é de uma pessoa só).
- [ ] **Front (NF-e):** a nota só usa os CFOP's de contribuinte; os de não contribuinte e os especiais já estão na
  Operação.
- [ ] **Front (navegador):** conferir os passos de 29/12 (claro, escuro, 1280 e 768 px).
- [ ] **Front (Compras):** Solicitação, Cotação e Ordem de compra ainda leem "Produto ou serviço" e "Tipos de produto
  aceitos" da Operação por compatibilidade (`OperationRule`); seguir o oficial (Serviço/Frete pelas características,
  sem filtro por tipo de produto) quando Compras for revisto.
- [ ] **Front (Operação):** a troca de Tipo na ficha não reconfere CFOP nem efeitos (o oficial reconfere os CFOP quando a
  direção muda); a API recusa a troca de direção de Operação em uso — o simulador não recusa.
- [ ] **Produto:** "modelo do Padrão Cerne já personalizado" como só leitura nos Relacionados depende de o modelo virar
  registro próprio no protótipo (hoje a empresa edita o próprio tipo).
- [x] ~~**Produto:** decidir se "Operações" substitui a "Natureza de Operação" no menu (um cadastro só) ou se as duas
  convivem até a frente fiscal terminar.~~ Decidido em 02/12/2026: substitui ("Natureza de Operação" passa a se chamar
  "Operações"); feito no protótipo (menu, rotas e redirecionamentos).
- [x] ~~**Produto:** o menu passa a ter duas "Operações" (Agrícolas, que é a operação de campo, e Fiscais). Decidir o nome
  definitivo de uma delas.~~ Decidido em 02/12/2026: a "Operações" agrícola sai do menu (frente de Tipos de serviço) e
  "Operações" é a fiscal, em `/cadastros-base/operacoes`.
- [ ] **Merge (Atlas):** juntar com a branch da frente de serviços — lá sai a rota agrícola de `/cadastros-base/operacoes`
  e o item `cad-agr-ope`; aqui entra a rota fiscal no mesmo caminho (declarada antes da agrícola, com o protótipo).
- [x] **Frente fiscal (onda F5):** levar os campos da natureza de operação (CFOP do cenário, finalidade da NF-e, grupo
  de intenção, regras por UF, mensagens — ESP-08) para a Operação; ~~hoje só a frase em "Dados fiscais"~~ (a seção saiu
  em 02/12/2026). Feito na F5 (03/12/2026), com a flag fiscal.
- [ ] **Backend:** permissões próprias das Operações no lugar de `natop_*` (a F5 segue com `natop_*`).
- [ ] **Produto (PF5-40):** decidir se a chave das parecidas passa a considerar a categoria financeira padrão (ou o
  modelo de origem).
- [ ] **Front:** Comparar e restaurar, a gravação de "Desativar cópias" e do pacote, a criação e o Excluir conferidos
  só nos testes; conferir no navegador.
- [x] ~~**Produto:** tipos de operação fixos × editáveis.~~ Decidido em 02/12/2026: lista fixa da plataforma, só
  consulta; feito no protótipo. Revisto em 04/12/2026 (dono): editáveis a partir dos modelos do Padrão Cerne, com
  versão e aviso de modelo atualizado; feito no protótipo com `FISCAL_PROTOTYPE`.
- [ ] **Backend (proposta, 04/12/2026):** tabela de **modelos** de Tipo de operação da plataforma, com versão, data e
  nota da versão; o tipo do contratante guarda `template_uuid`, `template_version`, `customized` e `created_by_tenant`;
  publicar uma versão nova atualiza os tipos Padrão Cerne (com registro no histórico) e marca o aviso nos
  Personalizados; rotas de criar, editar, usar o modelo e excluir, com as mesmas recusas da tela; histórico na área
  `operation_type`. Hoje só no simulador.
- [ ] **Produto:** decidir as premissas PT-2 a PT-7 ("Usar o modelo" mantém nome e descrição; o que se exclui; sem
  segunda checagem; criar sem motivo; nomes das origens). ~~PT-1 (Padrão Cerne segue sozinho)~~ aceita em 07/12/2026,
  com o aviso na lista.
- [x] **Front (07/12/2026):** ficha da Operação com cabeçalho e abas; completude "Recomendado"; exceção na prévia;
  aviso "Atualizado pelo Padrão Cerne em …" na lista de Tipos.
- [ ] **Front (navegador):** conferir a ficha da Operação em abas (cada aba com conteúdo, contador de erros ao salvar
  sem nome) e o aviso do tipo atualizado ("Bonificação recebida", que está na versão 2 do modelo).
- [ ] **Produto:** decidir se o aviso de modelo atualizado vale também para as Operações (hoje elas têm modelo,
  "Comparar com o modelo" e restaurar, mas não sabem que o modelo mudou) e para os outros catálogos do Padrão Cerne.
- [x] ~~**Front:** "Exportar" dos Tipos sem a origem e o modelo; acrescentar as colunas quando a regra for confirmada.~~
  Decidido em 04/12/2026 (presunção 22): o "Exportar" saiu.
- [ ] **Validar com o especialista (PT-8):** a "Devolução de venda" e a "Bonificação, amostra ou brinde enviado"
  aceitando insumo e uso e consumo no lugar de revenda.
- [ ] **Estoque e especialista fiscal (PT-9):** como o saldo separa estoque normal, de terceiro, com terceiro e simples
  remessa (ERP-02, ERP-03); se "estoque com terceiro" vira campo editável do tipo; se o conserto entra na separação.
- [ ] **Backend (proposta, 04/12/2026):** o tipo de operação guarda se movimenta o estoque com terceiro; a remessa de
  armazém geral e de parceria rural não baixa o patrimônio e o retorno devolve ao estoque da fazenda.
- [ ] **Front:** conferir no navegador os passos 24 a 27.
- [ ] **Front:** a exclusão do tipo conferida só nos testes; conferir no navegador.
- [ ] **Backend (proposta, D-15):** a Operação é a **mesma tabela** da natureza de operação; entram `operation_type`
  (~~lista fixa~~ o tipo do contratante, desde 04/12/2026), `template` (modelo de origem; os modelos já são linhas globais da mesma tabela), `financial_category_uuid`
  e `requires_purchase_order`. O Tipo de operação é tabela nova da plataforma, com tipos de produto aceitos e regras de
  vínculo (ESP-03). Hoje só no simulador.
- [x] **Front (leva 2 da Ordem, 02/12/2026):** rateio da Ordem de compra partindo da categoria padrão da Operação
  (`demoOperationDefaultCategory`, `DEMO_FINANCIAL_CATEGORIES`), com a classificação Custeio/Investimento em leitura;
  `demoOperationMovesStock` para a linha sem produto (doc da Ordem).
- [ ] **Front:** "Exige ordem de compra na entrada" ainda não tem efeito na nota de entrada (ESP-19); hoje só é
  gravado.
- [ ] **Validar com o especialista:** a tabela de tipos de produto aceitos e de vínculos (montada pela equipe Cerne a
  partir do Doc. 2; a de efeitos segue a ESP-03, regra 6); se "Compra para entrega futura" fica com uso "Insumo".
- [x] ~~**Exportar para o contador** a lista de tipos (T-26, ação "exportar"): feito na onda F1 (02/12/2026), arquivo
  gerado no navegador.~~ Retirado em 04/12/2026 (decisão do dono, presunção 22).
- [x] ~~**Backend:** exportação dos Tipos de operação pela API (hoje o arquivo nasce no navegador, da mesma lista).~~
  Não se aplica desde 04/12/2026 (presunção 22).
- [x] **Front:** usar a Operação na Ordem de compra, no lugar de Tipo e Categoria (Onda 2 do plano, 01/12).
- [x] **Front:** usar a Operação na Cotação, quando ela virar tela própria (Onda 4 do plano). 02/12: também na
      Solicitação, no lugar de "Produto ou serviço" (decisão do dono), e como coluna e filtro das listas.
- [ ] **Backend:** `operation_uuid` no POST/PUT de `/request-purchases` e no filtro das listas; tipo legado derivado do
      Tipo de operação (ou o `type` deixa de ser pedido).
- [x] **Front:** restringir os tipos de operação pelo tipo de produto do item (Onda 4 do plano). Feito na onda F1
  (02/12/2026) no sentido da ESP-08, aceite 11: a busca de itens da Ordem e da Cotação só traz os produtos aceitos
  pelo Tipo da Operação. A nota de entrada e a NF-e seguem nas F6 e F7.
- [x] **Frente fiscal:** detalhe por tipo de operação (CFOP por cenário, tributação por UF, operação vinculada,
  finalidade da nota), conforme o levantamento fiscal. Feito na F5 (03/12/2026), no detalhe da Operação.
- [ ] **Backend:** tabelas, permissões próprias e API dos dois cadastros.

**Pendências de decisão:** ~~as duas primeiras caixas acima~~ decididas em 02/12/2026. PT-8 (especialista fiscal) e
PT-9 (estoque e especialista fiscal), de 04/12/2026; ~~D-01 (o nome da Operação, que fica "Nome" até lá)~~ (29/12/2026:
"Descrição", como no oficial).

Registradas em 07/12/2026 (análise do protótipo fiscal), **sem implementar**:

- **Especialista fiscal (não vira regra sem ele):** ICMS por destino — a regra por UF precisa de dois blocos, dentro ×
  fora do estado, como o CFOP já tem, com percentual do diferimento (CST 51) e redução de base (CST 20); PIS e COFINS
  do produtor pessoa física × jurídica; Funrural e Senar na Operação de venda; reforma tributária (IBS e CBS na
  Operação, selo "Ainda não obrigatório", Q-07, PF5-14); o pacote de Operações (5915 e 5910 com CST 41, energia com
  CFOP 1949, fim específico de exportação 5501/6501, grão em armazém geral com retorno simbólico, nota complementar).
- **Dono, itens que ficaram só registrados:** tipos 11 e 25 (compra e venda de mercadoria) só entram no pacote se a
  atividade "revende" for marcada (item 13, PT-8); consumo da própria produção sem NF-e e barter na fase 2 (item 7,
  D-17, Q-13); "Natureza de Operação" nos repasses, a renomear numa UT só de vocabulário junto com o porte (item 17);
  D-08 opcional, D-01 cortada nesta fase e Q-29 (mapa tarefa → permissão) antes do porte (item 20); Central de
  configurações (D-14, item 2).

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 01/12/2026 | `36d29f1` | Cadastros simples de Operações e Tipos de operação em Cadastros › Fiscais, com dados de demonstração |
| 01/12/2026 | (commit da Onda 2) | Onda 2: opções de Operação por direção para a Ordem de compra (`/options?direction=`), 4 operações novas de demonstração |
| 02/12/2026 | (este commit) | Onda 5: `generates_financial` na opção de Operação (linha de bonificação da Ordem de compra) |
| 02/12/2026 | (commit das decisões de 02/12) | Decisão do dono: "Natureza de Operação" passa a se chamar "Operações" — `cad-fis-nat` sai do menu com o protótipo e a rota da natureza redireciona; Operações em `/cadastros-base/operacoes` (antes da rota agrícola, ponto de merge), `/operacoes-fiscais` só redireciona; campos fiscais da natureza migram para Operação/Tipo na frente fiscal; pendências de produto decididas |
| 02/12/2026 | (commit do objeto único) | Decisão do dono: a Operação é o "tipo" da Solicitação e da Cotação (tipo legado derivado do Tipo: produto → P, serviço → S, ambos → P); `item_kind` na opção, `demoOperationItemKind`, 14ª operação de demonstração; filtro de Operação nas listas |
| 02/12/2026 | (commit da leva fiscal) | Decisões do dono (convergência com a fiscal): Tipos de operação viram lista fixa só de consulta (16 tipos, ficha só leitura com tipos de produto aceitos e vínculos; sem Novo/Editar/Excluir); efeitos só financeiro e estoque; "Finalidade" vira "Uso da compra" (sem "Outros", só compra); Operação = natureza evoluída (D-15), nasce de modelo, aviso de duplicidade, "Categoria financeira padrão" e "Exige ordem de compra na entrada", seção "Dados fiscais"; categorias financeiras de demonstração (D-21) e rota `/prototype/financial-categories/options`; opções de entrada só com tipos de compra; Alçadas só com tipos de compra; sem etiquetas (`EffectBadges` removido) |
| 02/12/2026 | (commit da leva 2 da Ordem) | A categoria padrão da Operação vira a 1ª origem do rateio da Ordem (só item sem armazém e serviço; centro de custo da fazenda, nunca da Operação); `demoOperationMovesStock` (linha sem produto); "A fazer (próxima leva)" do rateio marcado como feito |
| 02/12/2026 | (commit da varredura de textos) | Textos explicativos retirados da tela (alta fidelidade); explicações viraram hint |
| 02/12/2026 | (commit da onda F1 fiscal) | Onda F1 da fila fiscal (`FISCAL_PROTOTYPE`): "Exportar" dos Tipos de operação (CSV no navegador), "O que significa?" nas duas listas, ficha com "Padrão Cerne" + hint no lugar do subtítulo, hint de "Vínculos" reescrito, Operação aberta em modo leitura por quem só consulta, `accepted_product_types` na opção de Operação e `acceptsProductType`; regra e validação de "Dados fiscais" riscadas (a seção já tinha saído da tela); caixas de exportação e de restrição por tipo de produto marcadas |
| 03/12/2026 | (commit da onda F5 fiscal) | Onda F5 da fila fiscal (`FISCAL_PROTOTYPE`): lista por intenção (T-05) com completude, parecidas e "Desativar cópias"; "Usar modelos" (pacote padrão); "Nova operação" pelo seletor por intenção (C-11, novo no kit); detalhe em leitura com "Editar" (T-06): CFOP do cenário, tributação em "Avançado" (padrão por regime e regras por UF, com origem), exceções que valem, prévia de um item, mensagens ligadas, onde é usada, comparar e restaurar, gravação com impacto, vigência e motivo, histórico; premissas PF5-1 a PF5-19, PF5-40 e PF5-41; regras de 02/12 marcadas como "só sem a flag fiscal" |
| 03/12/2026 | (commit da onda F9 fiscal) | Onda F9: o pacote também é sugerido pelo assistente de implantação, a partir das atividades da fazenda (regra nova e nota no simulador: `ACTIVITY_PACKAGE`, vínculos das mensagens-modelo, `demoApplyPackageTemplates`, Operações por contratante de demonstração) |
| 03/12/2026 | (commit da onda F10 fiscal) | Onda F10: segunda checagem na Operação (salvar, ativar e desativar esperam a aprovação de outra pessoa quando a opção está ligada; "Restaurar o padrão" grava direto, PF10-2); restaurar uma versão pelo histórico geral; passo 0 |
| 03/12/2026 | (commit da rodada final fiscal) | Passo 13 conferido no navegador ("Desativar cópias", comparar e restaurar); a gravação com a segunda checagem ligada (espera a aprovação, a Operação não muda) e a recusa também; sem mudança de tela |
| 04/12/2026 | (commit dos modelos dos tipos) | Decisão do dono: Tipos de operação com modelos do Padrão Cerne (`FISCAL_PROTOTYPE`) — origens Padrão Cerne, Personalizado e Próprio; editar, novo tipo por cópia de modelo ou em branco, excluir o criado pela empresa sem uso; versão nova do modelo com aviso, comparação e "Usar o modelo"; histórico na área `operation_type`; regra pura `operationTypeModels.ts`; premissas PT-1 a PT-7; a lista fixa de 02/12 passa a valer só sem a flag; descrição do menu e hint do tipo na Operação sem "lista fixa" |
| 04/12/2026 | (commit das presunções) | Decisões do dono sobre as presunções: sem o tipo de produto "Mercadoria para revenda" (presunção 5; a Operação diz que é revenda, os tipos 8 e 25 aceitam insumo e uso e consumo; premissa PT-8); armazém geral e parceria rural como estoque com terceiro (presunção 3; `stock_with_third_party`, rótulos, frases da Operação e da NF-e de remessa; premissa PT-9); "Nome" na Operação (presunção 7); sem "Exportar" nos Tipos (presunção 22); tipo 24, 25 tipos e conserto mantidos (presunções 1, 2 e 4) |
| 04/12/2026 | (commit das presunções) | Presunção 6 (frente fiscal): PF5-1 decidida — a tributação do item é a da Operação para a UF do emissor ou a do produto; a prévia perde "Da exceção" e a seção das exceções diz que elas não mudam a nota |
| 07/12/2026 | — | Pedido do dono: coluna "Última alteração" (data e quem alterou) nas tabelas de Tipos de operação e de Operações, com a peça `LastChange` do kit e a última alteração vinda do histórico do simulador (`demoLastChange`, `markDemoCreated`) |
| 07/12/2026 | (a commitar) | Decisões do dono sobre a análise do protótipo: ficha da Operação com cabeçalho e abas (Dados, CFOP do cenário, Tributação, Mensagens da nota, Onde é usada, Histórico) e contador de erros; completude "Recomendado" na Operação; a exceção fiscal volta à ordem da tributação e à prévia (PF5-1 e presunção 6 riscadas); seção "Exceções fiscais desta Operação"; aviso "Atualizado pelo Padrão Cerne em …" na lista de Tipos (PT-1 aceita; `standardUpdateDate`); gravação sem "Vale a partir de"; pendências do especialista e itens só registrados (13, 7, 17, 20, 2) |
| 08/12/2026 | (branch `produto-ajustes-visuais`, a commitar) | Correção do dono: ações da ficha da Operação no rodapé fixo (`ActionFooter`), não no cabeçalho: Excluir (perigo) · Comparar com o modelo · Desativar/Ativar · Editar; edição Cancelar · Salvar; "Voltar" pelo X. Regra em [rodape-e-botoes-de-acao.md](rodape-e-botoes-de-acao.md) |
| 22/12/2026 | (pacote P2, branch `feat/ajustes-fiscais-1812`) | Ajustes fiscais de 18–21/12/2026: Tipo sem direção, produto/serviço, tipos de produto e gera financeiro; 14 características (Frete), uso da compra em todo Tipo com característica imposta e travada; lista com Características; aba Relacionados; histórico "Tipo relacionado incluído/excluído"; Operação com Entrada/Saída obrigatória e editável, Tipo sem filtro e aviso de natureza (campo e salvar); prévia com PIS/COFINS "Do emissor" e pendência; Alçadas com todo Tipo de compra; nota de entrada sem Serviço nem Frete |
| 22/12/2026 | (refino R1, a commitar) | Operações 901 (venda de mercadoria) e 902 (prestação de serviço, Tipo 28 e modelo 39 novos) no cadastro, para o orçamento ler do cadastro; larguras da lista de Tipos e da aba Relacionados; coluna Operação fixa na lista de Operações |
| 22/12/2026 | (refino R3, a commitar) | Operação 903 "Frete de grãos para terceiros" (saída, CFOP 5356/6356; Tipo 29 "Prestação de serviço de transporte" com a característica Frete; modelo 40), para o CT-e emitido pela fazenda; CFOP 5356/6356 no catálogo. Listas de Tipos (`Table` compacto, Nome em até 2 linhas e fixo à esquerda) e de Operações (`SimpleTable` compacta, larguras menores) cabem em 1280px com o menu secundário aberto; seletor do diálogo "Incluir relacionado" com a lista inteira (`Select` em diálogo) |
| 30/12/2026 | (a commitar) | Ficha da Operação igual à do front oficial (decisão de 29/12/2026): oito abas, "Nova Operação" em branco com motivo, quatro CFOP's e especiais, PIS/COFINS, linhas de mensagem, efeitos na Operação, ST sem bloqueio, sem exceção fiscal; regras antigas riscadas |
