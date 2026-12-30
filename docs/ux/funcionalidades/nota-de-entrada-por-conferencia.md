# Nota de entrada por conferência (Doc. Fiscal / Entrada)

Atualizado em 29/12/2026 · Status: protótipo (não portar; atrás de `FISCAL_PROTOTYPE`) + peças C-12 e C-17 do kit e
regras puras (portáveis)

Relacionados: [documentos-recebidos.md](documentos-recebidos.md) (de onde a nota é lançada),
[kit-fiscal.md](kit-fiscal.md) (C-12, C-17, C-01, C-05, C-14, C-16, C-18),
[ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) ("Vincular nota", saldo,
PR-1 a PR-10), [rateio-unico.md](rateio-unico.md) (C-18), [produtos.md](produtos.md) (etapa Fiscal no painel lateral),
[operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md) ("Exige ordem de compra na entrada"),
[custo-no-consumo.md](custo-no-consumo.md) (a saída do item de estoque), [entrega-futura.md](entrega-futura.md) e
[devolucao-a-partir-do-documento.md](devolucao-a-partir-do-documento.md) (onda F8),
[fiscal-fila-de-producao.md](fiscal-fila-de-producao.md) (ondas F7a, F7b e F8)

> Fontes (fora deste repositório): Doc. 2 v1.6, T-13; ESP-19 (regras 1 a 12, aceites 1 a 8); ESP-34 (regras 1 a 4,
> aceite 6); ESP-08 (aceite 12); ESP-23 (regra 9, aceite 4); ESP-25 (regras 5 e 6, aceite 4); ESP-30 (regra 6, aceites
> 1 e 2 na parte da nota e do título); ESP-32 (aceite 7); ESP-20 (regras 1 a 5 e 9, aceites 1 a 5, na parte da nota);
> ESP-16 (o "Devolver" da nota lançada); decisões D-25 e D-26; premissas Q-06, Q-27 e PR-1 a PR-10; fluxos F-05, F-06,
> F-12 e F-13. O texto deles não é repetido aqui.

## Regras vigentes

**Como no front oficial (29/12/2026)**

- **Impostos do item** (em cada item, em leitura): imposto, CST, base, alíquota e valor, com "Do documento" (vem do XML)
  ou "Calculado" (pela Operação do item) e o total. Inclui IBS (UF e município) e CBS.
- **Previsto na Ordem × nota:** por imposto, o previsto na linha da Ordem para a quantidade desta nota, o da nota e a
  diferença. É só informativo e não impede lançar. O que a Ordem não estima diz "Não estimado"; item sem linha na Ordem
  diz o porquê.
- **Total a pagar com e sem IBS/CBS/IS:** quando o documento soma esses tributos no total, a aba Pagamento mostra os dois
  valores, com "Usar o total com IBS/CBS/IS". As parcelas podem fechar com qualquer um dos dois; fora deles, a recusa
  cita os dois.
- **Totais e impostos** na aba "Dados da nota": itens, frete, seguro, IPI, ICMS-ST, FCP-ST, outras despesas e desconto,
  com "Total do XML" e "Total conferido". A seção se chama "Valores do documento" (~~"Impostos do documento"~~,
  substituída em 29/12/2026).
- **Item de patrimônio:** pede a **família do bem** (a última usada no produto vem sugerida) e aceita a descrição do
  bem; diz quantos bens serão criados, um por unidade. Sem a família, a entrada não confirma.
- **Itens da nota digitada:** até confirmar, dá para editar, incluir e remover itens; o último não sai. Itens de XML
  continuam em leitura.
- **Nota sem XML:** tipo Produto (vira NF-e) ou Serviço (vira NFS-e) e cinco motivos: nota de talão, nota avulsa de
  produtor, animais com GTA, fornecedor que não emite NF-e e outro. O botão final é "Gravar e conferir".
- **"Devolver"** fica no rodapé da nota lançada com saldo a devolver, para quem emite NF-e, e também no menu da linha
  em Recebidos.
- **"Recusar o item"** não existe na conferência (já havia saído em 04/12/2026).

**Protótipo, onda F7a (03/12/2026; ESP-19).** Sem a flag, `/administrativo/doc-fiscal/novo` é a nota de produção e o
"Vincular nota" da Ordem abre o diálogo da leva 2. Com a flag, a nota que chega pelo fluxo de DF-e de produção (com o
XML já lido) continua na nota de produção (PF7-8).

**Ficha em abas (decisão do dono, 07/12/2026)**

- A nota segue o padrão de ficha do Produto: cabeçalho e abas. ~~Página única, com as abas "Conferência" e
  "Histórico" e tudo numa rolagem só~~ (Substituída em 07/12/2026).
- **Cabeçalho:** número e série, fornecedor (título), situação do lançamento, emissor e fazenda de destino,
  Operação (uma, ou "Várias Operações"), origem do documento (XML ou Digitada, com o motivo na dica), emissão, total,
  pendências (o que falta para confirmar, ou "Pronta para lançar"; na nota lançada, "Conferida") e a última alteração.
  ~~As ações ficam no cabeçalho: Voltar, Devolver, Salvar rascunho e Confirmar entrada~~ (substituída em 08/12/2026:
  as ações ficam no rodapé — Devolver · Salvar rascunho · Confirmar entrada — e "Voltar" é o X; ver
  [rodape-e-botoes-de-acao.md](rodape-e-botoes-de-acao.md)).
- **Abas:** Conferência por item (abre primeiro: ordem, entrega futura e itens) · Pagamento (resumo e parcelas) ·
  Rateio · Dados da nota (documento e impostos, em leitura) · Histórico.
- **Aba sem conteúdo não aparece:** nota sem valor a pagar (ex.: só simples remessa ou bonificação) não tem Pagamento;
  sem item que entra no custo agora não tem Rateio; sem registro não tem Histórico.
- **Contador de erros por aba:** depois de tentar confirmar, cada aba mostra quantos impedimentos tem (parcelas em
  Pagamento; rateio em Rateio; os demais na Conferência; impedimento com contagem, como "3 itens sem produto", conta 3).
  Confirmar com impedimento abre a primeira aba com erro. O aviso com o motivo e o próximo passo fica acima do
  conteúdo de qualquer aba.

**Nota sem XML (decisão do dono, 07/12/2026)**

- O XML continua o caminho principal. "Nota sem XML" é o caminho secundário (botão discreto ao lado de "Enviar XML",
  na lista de documentos a lançar e em DFe Recebidas): a pessoa digita fornecedor, emissor que recebeu, número, série,
  emissão e os itens (descrição, unidade, quantidade e preço) e diz o **motivo, obrigatório**: ~~nota de talão ou avulsa
  de produtor (um motivo só)~~ (substituída em 29/12/2026, front oficial: são dois motivos), nota de animais com GTA,
  fornecedor não emite NF-e, ou outro (com texto de 10 a 255 caracteres).
- O documento criado entra na fila a lançar com a origem "Digitada" e abre na mesma ficha, pela mesma conferência. Não
  tem XML para baixar nem manifestação; a mesma nota do mesmo fornecedor não entra duas vezes. O motivo fica no
  cabeçalho (dica da origem) e no histórico.

**Abrir**

- A nota abre a partir do documento recebido ("Lançar" em DFe Recebidas) ou do "Vincular nota" da Ordem. Sem
  documento, a tela lista os documentos a lançar (só os do fornecedor da ordem, quando vem da Ordem), com "Conferir",
  "Enviar XML" e "Nota sem XML". ~~A nota não é digitada à mão (PF7-7)~~ (Substituída em 07/12/2026: ver "Nota sem
  XML" acima).
- Fornecedor, número, série, chave, emissão, fazenda, valor, itens e impostos vêm do documento e ficam em leitura;
  nada do XML é redigitado (regra 1; aceite 1). Os campos que a pessoa preenche são só os do item (produto, Operação e
  armazém; desde 29/12/2026, também a família do bem no patrimônio e os itens da nota digitada), as parcelas e o rateio.

**Ordem e conferência (C-12 e C-17)**

- A ordem em aberto do fornecedor com mais itens casando (pela memória ou pela descrição) vem escolhida, com "Sugerida"
  e a explicação na dica; a pessoa troca por outra ordem em aberto do fornecedor ou "Sem ordem de compra". "Abrir a
  ordem" abre a ordem em outra aba. Vindo da Ordem, a ordem escolhida vem marcada (regra 3; PF7-12).
- Embaixo da ordem, o saldo por linha (C-17): pedido, recebido e saldo, com "Sem saldo" na linha zerada.
- Cada item da nota casa com a linha da ordem pelo produto + Operação (compra e bonificação são linhas separadas, PR-7)
  e mostra nota × ordem (quantidade × preço), recebido e saldo, com o estado: "Confere", "Preço abaixo da ordem" (só
  destaque, PR-5), "Sem ordem" ou "Escolha o produto" (C-12). ~~"Recusado"~~ Substituída em 04/12/2026: não há mais
  item recusado (ver abaixo).
- Divergência ("Acima do saldo", "Preço X% acima", "Sem linha na ordem", "Linha sem saldo") fica destacada e pede
  decisão no item: "Aceitar" ou "Pedir ajuste". Não se confirma com divergência sem decisão (regra 5; aceite 4).
  - **A nota de entrada nunca vai à alçada** (decisão do dono, 04/12/2026, presunções 9 e 11): nem pela quantidade
    nem pelo preço.
  - Aceitar quantidade acima do saldo: a linha da ordem fecha e o excedente entra (PF7-1; decisão do dono, 04/12/2026
    (presunção 11): fica como está).
  - ~~Aceitar preço acima da tolerância (2%, PR-5): a nota vai para a aprovação da alçada da ordem e o saldo só baixa
    quando aprovada (PR-6); a dica do "Aceitar" diz isso.~~ Substituída em 04/12/2026 pela regra seguinte.
  - Preço acima da ordem, em qualquer percentual (sem tolerância de 2%), é divergência; "Aceitar" lança o item com o
    preço da nota e a diferença fica registrada (na conferência gravada e na movimentação da ordem); a dica do
    "Aceitar" diz isso (decisão do dono, 04/12/2026 (presunção 9)).
  - ~~Recusar o item: ele não entra no destino, no valor nem no saldo (PF7-2).~~ Substituída em 04/12/2026: "Recusar o
    item" sai da tela, botão e efeito, até o especialista fiscal decidir; devolução só depois de lançada a nota, pelo
    "Devolver" (decisão do dono, 04/12/2026 (presunção 10)).
  - Pedir ajuste: a nota não é confirmada; o rascunho guarda a conferência e o documento fica "Com divergência".
  - Item sem linha na ordem ou com linha sem saldo não pode ser aceito: só pedir ajuste ou trocar a ordem (PF7-4;
    ~~"só recusar ou pedir ajuste"~~ substituída em 04/12/2026 com a saída do "Recusar o item").
- Bloqueios (C-16, com motivo, próximo passo e o caminho): documento já lançado; fornecedor diferente do da ordem;
  ordem cancelada; nota já vinculada à ordem; Operação que exige ordem sem ordem vinculada ("Criar ordem de compra" e
  "Abrir a Operação"); produto de tipo que a Operação não aceita (a mesma frase da Ordem). Esses aparecem ao abrir; os
  demais (produto, Operação, divergência sem decisão, ajuste pedido, nada entra, armazém, parcelas e rateio) aparecem
  ao tentar confirmar, e a tela rola até o aviso (regras 4 e 10; aceites 3 e 8; ESP-08, aceite 12).
- A mesma conferência roda no simulador: ele recusa o mesmo, com a mesma frase (critério geral 11).

**Produto e Operação de cada item**

- O par fornecedor + código do item já conhecido traz o produto e a Operação, com a etiqueta "Do fornecedor" (C-01). O
  primeiro lançamento ensina; trocar o produto mostra "Alterado por você" e, ao confirmar, a correção fica no histórico
  e vale para as próximas notas (regra 2; aceite 2; PF7-6).
- ~~Sem memória, a semelhança da descrição só sugere: "Parece <produto>" com "Usar"; nunca preenche sozinha
  (PF7-5).~~ Substituída em 04/12/2026 pela regra seguinte.
- Sem memória, a descrição com 90% ou mais de semelhança preenche o produto, com a etiqueta "Do documento" (C-01);
  abaixo de 90%, a pessoa escolhe (sem "Parece / Usar"). A memória do fornecedor vem sempre antes (decisão do dono,
  04/12/2026 (presunção 23): seguir o Cerne, API-13).
- ~~"Cadastrar produto" (com `products_create`) abre o cadastro a partir do XML (`CreateProductFromXmlModal`); o
  produto novo entra no item.~~ Substituída em 07/12/2026 (pedido do dono: cadastro sem etapas, ver `produtos.md`):
  "Cadastrar produto" (com `products_create`) abre a ficha do produto com cabeçalho e abas num modal
  (`ProductRecordModal`), com a etapa Fiscal dentro, sugerindo do item a descrição, a unidade, o NCM e o vínculo com
  o fornecedor e o código dele; salvo, o produto novo entra no item, sem abrir o painel de completar depois.
  "Completar produto" (com `products_edit`), no produto que já existe sem tipo fiscal, abre a etapa Fiscal no painel
  lateral (F4) (PF7-15).
- A Operação vem da linha da ordem casada ("Do documento"), senão do CFOP da entrega futura ou da remessa ("Do
  documento", desde a F8, PF8-5), senão da memória ("Do fornecedor"), e pode ser trocada. O CFOP de bonificação (final
  910) escolhe a linha de bonificação quando o mesmo produto tem as duas (PF7-9; Q-06).

**Destino e custo (ESP-34)**

- O destino vem do tipo do produto: estoque, patrimônio ou despesa; a tela não pergunta "gera estoque?" (regra 6;
  aceite 5). Cada item diz quando entra no custo: "Fica em estoque e entra no custo quando sair", "Entra no custo
  agora" ou "Entra no patrimônio" (ESP-34, regra 2; aceite 6). Desde a F8, o item de entrega futura diz "A receber
  pelas remessas" (ver abaixo).
- ~~O armazém só aparece no item de estoque, com o padrão do produto na fazenda da nota (PF7-16)~~ Substituída em
  04/12/2026: o armazém só aparece no item de estoque e começa vazio; a pessoa escolhe (decisão do dono, 04/12/2026
  (presunção 20)). O item de entrega futura não pede armazém (F8).
- No item, Produto, Operação e Armazém ficam na mesma linha; o texto do destino ("Estoque · Fica em estoque e entra no
  custo quando sair") fica embaixo do campo, como as etiquetas de origem, com a explicação na dica, e não empurra o
  campo para baixo (presunção 20).

**Impostos, parcelas e rateio**

- ~~Impostos por item (ICMS, IPI, PIS, COFINS) e o total, em leitura, numa seção recolhida (C-14) (regra 7).~~
  Substituída em 29/12/2026 (front oficial): impostos em cada item e totais na aba "Dados da nota".
- "Parcelas e rateio": a parte dos itens de estoque (fora do rateio, com a explicação na dica) e a parte no rateio
  (ESP-34, regra 3; PF7-3). As parcelas vêm da ordem, na mesma proporção, ajustadas ao valor da nota; sem ordem, das
  duplicatas do documento; ~~sem elas, uma parcela 30 dias depois da emissão~~ (substituída em 04/12/2026) sem elas,
  uma parcela com vencimento e valor em branco: só o que está no XML vem preenchido (decisão do dono, 04/12/2026
  (presunção 18)). Revisáveis; somam o valor da nota e a gravação recusa parcela sem vencimento ou valor (regra 8;
  PF7-11).
- O rateio usa a peça única (C-18): vem das linhas da ordem ("Do documento") ou, sem ordem, dos padrões (ESP-30); fecha
  100% e o valor dos itens que entram no custo agora. Quem ajusta fica registrado (ESP-30, regra 6; aceite 2 na parte
  da nota). Nota sem valor a pagar diz "Esta nota não gera valor a pagar." A bonificação fica fora das parcelas e do
  rateio (PR-8; PF7-10).

**Confirmar**

- "Confirmar entrada" abre a confirmação simples (C-05) com o que vai acontecer: quantos itens entram no estoque, no
  custo agora e no patrimônio (com os valores) e o saldo da ordem que baixa (~~ou a ida para a alçada~~, substituída
  em 04/12/2026: a nota nunca vai à alçada, presunção 9).
- Confirmada, a nota grava a entrada, o vínculo nota × ordem × item e o título a pagar com as parcelas e o rateio
  (ver "Contas a pagar", abaixo). Só a nota casada baixa o saldo: a Ordem mostra a nota na aba Notas fiscais e o saldo
  novo ("Parcialmente recebida") (regra 9; aceite 7; ESP-23, aceite 4; D-26).
- O documento lançado abre em leitura com a conferência como foi feita (o saldo do momento), a ordem vinculada e as
  parcelas (PF7-14). ~~Com a alçada recusando o preço, o documento volta "Com divergência", sem decisões nos
  itens.~~ Substituída em 04/12/2026 (presunção 9): sem alçada, a nota confirmada fica vinculada na hora.
- "Salvar rascunho" guarda a conferência em andamento (regra 12).
- Aba "Histórico": recebido ou enviado, manifestação, ~~ignorado e de volta~~ (saiu em 04/12/2026, presunção 13: sem "Ignorar", ver [documentos-recebidos.md](documentos-recebidos.md)), rascunho, entrada confirmada, vinculada,
  produto aprendido e associação corrigida, com autor e data (~~enviada à alçada, aprovada, recusada~~: substituída em
  04/12/2026, presunção 9).
- Quem faz o quê: abrir pede `invoices_create`, `invoices_edit` ou `invoices_view`; conferir e confirmar,
  `invoices_create` ou `invoices_edit`; "Devolver" (F8), `nfe_create` (PF8-1). O Contador vê a nota em leitura (sem
  decisões, sem "Confirmar entrada", sem "Devolver").

**Entrega futura, simples remessa e devolução (onda F8, 03/12/2026; ESP-20 e ESP-16)** — detalhe e premissas em
[entrega-futura.md](entrega-futura.md) e [devolucao-a-partir-do-documento.md](devolucao-a-partir-do-documento.md).

- Sem linha de ordem, o CFOP do documento sugere a Operação: final 922 entrega futura; 116 e 117 simples remessa
  (PF8-5).
- Entrega futura: gera o título, não mexe no estoque e abre o saldo a receber; a nota lançada mostra a seção "Entrega
  futura" (C-17) com "Ver saldo de entrega futura".
- Simples remessa: pede a entrega futura (a do mesmo fornecedor e produto com saldo vem "Proposta"); a seção "Entrega
  futura" mostra a C-17 com "Esta remessa"; confirmar entra no estoque, baixa o saldo e não gera título. Acima do saldo
  ou sem entrega futura com saldo, bloqueia (C-16). O saldo nunca fica negativo.
- A confirmação diz o efeito de cada caso; o histórico registra a abertura e a baixa do saldo.
- A nota lançada com saldo para devolver e Operação que tem devolução mostra "Devolver" no rodapé.

**Contas a pagar (onda F7b, 03/12/2026; ESP-19, aceite 6; ESP-25; ESP-32, aceite 7)**

- **O título nasce da nota confirmada:** lançada ou vinculada na hora (PF7-24; ~~com o preço na alçada, só quando a
  alçada aprova; recusada, não nasce~~ substituída em 04/12/2026: a nota nunca vai à alçada, decisão do dono,
  04/12/2026 (presunção 9)). A nota lançada mostra "Título CP-xxxx em contas a pagar." com **"Ver título a
  pagar"**. Sem redigitação: as parcelas e o rateio são os da nota (ESP-19, aceite 6; ESP-30, aceite 2).
- **Um título só por documento** (ESP-25, aceite 4): a nota que já tem título não gera outro, e a ordem com nota
  vinculada não gera título pelo "Gerar financeiro" ("A ordem 0012 tem nota vinculada: o título nasce da nota."). A
  regra pura `payableFromPurchase` é a mesma da tela e do simulador, com a mesma frase (critério geral 11).
- **Valor e rateio:** o título cobre o valor inteiro da nota; a parte dos itens de estoque fica fora do rateio e aparece
  à parte ("Itens de estoque: R$ …", com a explicação na dica); o rateio aparece em leitura (C-18) com a conta contábil
  da categoria de cada linha, sem a pessoa escolher (ESP-34, regra 4; ESP-32, aceite 7; PF7-25). Nota só de itens de
  estoque mostra "Todo o valor é de itens de estoque: o custo entra na saída do armazém."
- **Fornecedor fora do cadastro:** o título leva o nome e o CNPJ/CPF do documento (PF7-30).
- **Lista de Contas a Pagar** (`/financeiro/pagar`, com a flag): por título — "Em aberto" (padrão), "Pagos" e "Todos";
  busca por título, fornecedor, nota ou ordem; colunas Título (com a situação), Fornecedor (com a fazenda), Origem (a
  nota ou a ordem, ligadas, e o tipo), Vencimento (a próxima parcela e quantas são) e Valor (com "Em aberto: R$ …"
  quando parte já foi paga). A linha abre o título em leitura: dados, origem com "Abrir a nota" ou "Abrir a ordem",
  parcelas, rateio e histórico (PF7-28).
- **Pagar, editar e "Novo título"** continuam no formulário de produção (`/financeiro/pagar/novo`); "Novo" só aparece com
  `expenses_create`. O Contador vê a lista e o título, sem "Novo" (PF7-28).

### Premissas revisáveis (decisões abertas assumidas nas ondas F7a e F7b)

Decisão do **dono** (em destaque), do **especialista fiscal** e do **financeiro** separadas; as demais são revisáveis
sem decisão nova. As premissas PF7-18 a PF7-23 estão em [documentos-recebidos.md](documentos-recebidos.md); PF7-26,
PF7-27 e PF7-29 (Ordem de compra) em
[ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md); PF7-31 (Requisição /
Saída) em [custo-no-consumo.md](custo-no-consumo.md).

| Código | Quem decide | Premissa | Onde mexe se mudar |
|---|---|---|---|
| PF7-1 | **Dono** | Decidida em 04/12/2026 (presunção 11): aceitar quantidade acima do saldo não passa pela alçada ~~(só o preço passa, PR-6)~~ (desde a presunção 9, nada passa): a linha da ordem fecha e o excedente entra no destino sem baixar mais saldo | `purchaseOrderReceiving.ts` (`conferEntryInvoice`), `purchaseOrdersDemo.ts` (`demoLinkEntryInvoice`) |
| ~~PF7-7~~ | **Dono** | ~~`/administrativo/doc-fiscal/novo` sem documento mostra os documentos a lançar e "Enviar XML"; a digitação da nota à mão sai desta tela~~ Substituída em 07/12/2026 (decisão do dono): a nota sem XML existe como caminho secundário, com motivo obrigatório | `EntryInvoicePage.tsx` (`EntryDocumentPicker`), `ReceivedDocumentsDialogs.tsx` (`ManualEntryDialog`), `manualEntryRules.ts` |
| PF7-33 | **Dono** | Nota sem XML (07/12/2026): entra ~~como NF-e~~ como NF-e (Produto) ou NFS-e (Serviço), desde 29/12/2026, sem chave, com número só de dígitos e série opcional; o motivo "Outro" pede texto de 10 a 255 caracteres; a fazenda é a do emissor que recebeu; os itens nascem sem NCM, CFOP e impostos (a pessoa escolhe o produto e a Operação na conferência) | `manualEntryRules.ts`, `receivedDocumentsDemo.ts` (`POST /manual`) |
| PF7-34 | **Dono** | Ficha em abas (07/12/2026): os impostos do documento saem do bloco recolhível e ficam na aba "Dados da nota"; o rótulo das pendências usa a peça de completude do kit com o texto da tela, "Falta para lançar · N" (`missingLabel`, feito em 07/12/2026) | `EntryInvoicePage.tsx` |
| PF7-8 | **Dono** | A nota que chega pelo fluxo de DF-e de produção, com o XML já lido (`dfeXmlDraft`), segue na nota de produção | `EntryInvoicePage.tsx` (`hasHandoff`) |
| PF7-3 | **Dono e financeiro** | O rateio da nota cobre os itens de despesa e os de patrimônio; os de estoque ficam à parte, com o valor, e as duas partes somam o valor a pagar | `invoiceItemDestination.ts` (`destinationInApportionment`), `EntryPaymentSection.tsx` |
| PF7-2 | **Especialista fiscal** | ~~Item recusado não entra no destino, no valor nem no saldo, e a nota é lançada com os aceitos.~~ Substituída em 04/12/2026 (decisão do dono, presunção 10): "Recusar o item" sai da conferência até o especialista decidir; a devolução acontece depois de lançada a nota. Continua aberto, com o especialista, o tratamento fiscal da recusa parcial (devolução ou recusa no recebimento) | `conferEntryInvoice` (`EntryDecision`), `entryInvoiceCheck.ts` |
| PF7-9 | **Especialista fiscal (Q-06)** | Operação de entrada sugerida pela linha da ordem casada, depois (desde a F8) pelo CFOP da entrega futura e da remessa (PF8-5, em [entrega-futura.md](entrega-futura.md)), depois pela memória do fornecedor, sempre editável; o CFOP final 910 escolhe a linha de bonificação | `entryInvoiceCheck.ts` (`suggestItemOperation`, `isBonusCfop`) |
| PF7-10 | **Especialista fiscal e financeiro (Q-27)** | A bonificação casa com a linha de bonificação da ordem (produto + Operação), entra no estoque pelo valor da nota (a confirmação mostra esse valor) e fica fora das parcelas, do rateio e do valor a pagar (PR-8) | `conferEntryInvoice`, `EntryInvoicePage.tsx` (`askConfirm`), `entryInvoiceFinance.ts` |
| PF7-4 | Revisável | Item sem linha na ordem ou com linha sem saldo não pode ser aceito: só ~~recusar ou~~ pedir ajuste ou trocar a ordem (segue a PR-7; "recusar" saiu em 04/12/2026, presunção 10) | `conferEntryInvoice` |
| PF7-5 | **Dono** | ~~A descrição sugere o produto a partir de 60% de semelhança; só sugere, nunca preenche~~ Substituída em 04/12/2026 (presunção 23): a descrição com 90% ou mais preenche o produto ("Do documento"); abaixo, a pessoa escolhe; a memória vem antes (API-13) | `supplierProductMemory.ts` (`DESCRIPTION_MATCH_MIN`), `entryInvoiceCheck.ts` (`knownProduct`) |
| PF7-6 | Revisável | A memória do fornecedor guarda o produto e a Operação de cada código de item; a correção fica no histórico do documento | `supplierProductMemory.ts`, `receivedDocumentsDemo.ts` |
| PF7-11 | **Dono** | Parcelas: as em aberto da ordem, na mesma proporção, ajustadas ao valor da nota; sem ordem, as duplicatas; sem elas, ~~uma parcela 30 dias depois da emissão~~ (substituída em 04/12/2026, presunção 18) uma parcela em branco | `entryInvoiceFinance.ts` (`inheritInstallments`, `blankInstallment`), `entryInvoiceCheck.ts`, `EntryPaymentSection.tsx` |
| PF7-12 | Revisável | Só a ordem em aberto (aprovada e com saldo) é sugerida; empate fica com a mais antiga. A ordem em aprovação (a 0024, enquanto a Cotação não é aprovada) e a que espera a alçada por outra nota não aparecem | `entryInvoiceCheck.ts` (`suggestOrder`), `purchaseOrdersDemo.ts` (`demoEntryOpenOrders`) |
| PF7-13 | Revisável | Fornecedor de XML enviado que não está no cadastro: a nota abre sem memória e sem ordem sugerida | `receivedDocumentsDemo.ts` (`/upload`) |
| PF7-14 | Revisável | O documento lançado mostra a conferência como foi feita (saldo do momento) e a ordem vinculada, lidos do registro do lançamento | `receivedDocumentsDemo.ts` (`launch_record`, `seedLaunchSnapshot`) |
| PF7-15 | Revisável | Produto cadastrado pelo XML sem tipo fiscal não impede a entrada; o tipo é completado pelo painel lateral | `EntryItemDetail.tsx`, `entryInvoiceCheck.ts` |
| PF7-16 | **Dono** | ~~Armazém padrão pelo tipo de armazém do produto na fazenda da nota~~ Substituída em 04/12/2026 (presunção 20): o armazém começa vazio e a pessoa escolhe; só as notas da semente que já nascem lançadas guardam o armazém do tipo do produto na fazenda (lubrificantes no almoxarifado da oficina, insumos no depósito); o diesel não tem armazém no catálogo (entra no custo na compra) | `entryInvoiceCheck.ts` (`itemDraftFor`), `receivedDocumentsDemo.ts` (`seedWarehouse`) |
| PF7-17 | Revisável | ~~Antes da F7b, confirmar grava as parcelas e o rateio no lançamento (a base do título); a tela da nota não mostra título a pagar~~ Substituída em 03/12/2026 pela PF7-24 | `receivedDocumentsDemo.ts` (`/confirm`, `payable`) |
| PF7-24 | **Dono** | O título nasce na confirmação da nota (lançada ou vinculada na hora); ~~na alçada do preço, só depois de aprovada; recusada, não nasce~~ (substituída em 04/12/2026, presunção 9: a nota nunca vai à alçada) | `receivedDocumentsDemo.ts` (`createDocumentPayable`), `payablesDemo.ts` |
| PF7-28 | **Dono** | Contas a Pagar, com a flag, lista por título e abre o título em leitura; pagar, editar e "Novo título" ficam no formulário de produção | `PayablesPrototypeList.tsx`, `PayablePrototypeDetail.tsx`, `src/router/index.tsx` |
| PF7-25 | **Financeiro** | O título cobre o valor inteiro do documento; a parte dos itens de estoque fica fora do rateio e aparece à parte, e o rateio cobre só o que entra no custo agora | `payableFromPurchase.ts`, `PayablePrototypeDetail.tsx` |
| PF7-30 | **Especialista fiscal e financeiro** | Fornecedor do documento fora do cadastro: o título leva o nome e o CNPJ/CPF do documento | `receivedDocumentsDemo.ts` (`payableDraftOf`) |

## O que mudou

**Front oficial, 29/12/2026 (não portar: o oficial já tem).** Em `src/pages/Invoices/prototype/`:

- `EntryItemTaxes.tsx` (novo): impostos do item e "Previsto na Ordem × nota"; regra em
  `src/pages/Fiscal/prototype/entryInvoiceTaxes.ts` (nova, com teste).
- `EntryItemAsset.tsx` (novo): descrição e família do bem. `EntryManualItems.tsx` (novo): editar, incluir e remover
  itens da nota digitada.
- `EntryPaymentSection.tsx`: os dois totais a pagar. `EntryItemDetail.tsx` e `EntryInvoicePage.tsx`: juntam as partes;
  "Devolver" pela condição do oficial.
- `entryInvoiceCheck.ts`: família do bem obrigatória e parcelas que fecham com ou sem IBS/CBS/IS. `manualEntryRules.ts`:
  tipo, cinco motivos e a regra dos itens.
- **Simulador:** `receivedDocumentsDemo.ts` (incluir e remover item, total com IBS/CBS na 009, item de patrimônio na 020)
  e `purchaseOrdersDemo.ts` (o imposto previsto de cada linha da Ordem). A nota confirmada também grava o código do
  fornecedor na ficha do produto ([produtos.md](produtos.md)).
- **Kit:** nenhuma peça nova. **Textos:** `receivedDocuments.entry` (`taxes`, `itemTaxes`, `orderTaxes`, `asset`,
  `manualItems`, `payment`), nos 3 idiomas e no tipo.

**Ficha em abas e nota sem XML (07/12/2026):** a conferência (`src/pages/Invoices/prototype/EntryInvoicePage.tsx`)
passou a compor `RecordHeader` + `RecordTabList` do kit (os mesmos do Produto), com `StatusTag`,
`CompletenessIndicator` e `LastChange` no cabeçalho; `EntryPaymentSection.tsx` ganhou `part` para servir às abas
Pagamento e Rateio. A nota sem XML é o `ManualEntryDialog`
(`src/pages/Fiscal/Dfe/prototype/ReceivedDocumentsDialogs.tsx`: `CustomDialog`, `Select`, `Input`, `NumberInput`,
`MoneyInput` e `RepeaterList`), com a regra pura `src/pages/Fiscal/prototype/manualEntryRules.ts` (a mesma do
simulador, `POST /prototype/received-documents/manual` em `receivedDocumentsDemo.ts`; lá também mora a aba de cada
impedimento, `entryProblemTab`). Textos em `receivedDocuments.manual`, `entry.tabs` e `entry.header` (3 idiomas e
tipo); os rótulos comuns do cabeçalho vêm de `fiscalKit.record`.

**Onde fica:** Administrativo › Estoque › Doc. Fiscal / Entrada — `/administrativo/doc-fiscal/novo` (sem documento: os
documentos a lançar), `?documento=<uuid>` (a conferência) e `?ordem=<uuid>` (vindo da Ordem). A lista
`/administrativo/doc-fiscal` e a edição `/administrativo/doc-fiscal/:invoiceId` continuam as de produção. Nenhum item
novo no menu.

| Tela | O que a pessoa vê |
|---|---|
| Documentos a lançar | `PageHeader` "Nota de entrada" com "Enviar XML"; tabela com documento, fornecedor, valor e "Conferir"; vindo da Ordem, só os do fornecedor dela |
| Conferência | Título com o documento, fornecedor e emissão e a situação do lançamento; C-16 no topo quando algo impede; abas "Conferência" e "Histórico". Seções: Documento (em leitura, chave em grupos de 4); Ordem de compra (seleção, "Sugerida", "Abrir a ordem", C-17); Itens (C-12, com produto, Operação, destino e armazém embaixo de cada item); Impostos do documento (C-14 recolhida); Parcelas e rateio (partes, parcelas, C-18); rodapé com Voltar, Salvar rascunho e Confirmar entrada |
| Confirmar | C-05 simples com o que entra no estoque, no custo e no patrimônio e o efeito na ordem |
| Lançada | Tudo em leitura, com a linha "Lançada em … por …. Vinculada à ordem …." (~~ou aguardando a alçada~~, substituída em 04/12/2026, presunção 9) |
| Ordem de compra | "Vincular nota" abre a nota de entrada com a ordem; depois da confirmação, a aba Notas fiscais mostra a nota e o saldo baixa |

- **Telas novas (não portar):** `src/pages/Invoices/prototype/` — `EntryInvoicePage.tsx` (documentos a lançar,
  conferência, confirmação, histórico), `EntryItemDetail.tsx` (produto, Operação, destino e armazém do item) e
  `EntryPaymentSection.tsx` (partes, parcelas e rateio).
- **Ordem (não portar):** `OrdensCompra/prototype/PurchaseOrderEntityDetail.tsx` — com a flag, "Vincular nota" abre
  esta tela com `?ordem=`; sem ela, o diálogo de antes. A Operação por linha já aparece também nas Ordens geradas
  pela Cotação.
- **Rotas (só com a flag):** `src/router/index.tsx` — `/administrativo/doc-fiscal/novo` abre esta tela; sem a flag, a de
  produção.
- **Kit:** `ItemConference` (C-12, nova) e `ItemBalance` (C-17, nova); usados também `ValueOrigin` (C-01),
  `ProportionalConfirmDialog` (C-05), `AdvancedSection` (C-14), `BlockNotice` (C-16), `CostApportionment` (C-18),
  `SidePanel` (pelo `NfeProductPanel` da F6), `EventTimeline`, `DetailGrid`, `FormSection`, `FormContainer`,
  `PageHeader`, `SimpleTable`, `Select`, `MoneyInput`, `HintIcon`, `Badge`. Detalhe das peças novas em
  [kit-fiscal.md](kit-fiscal.md).
- **Regras puras (portáveis, com testes):** `src/utils/invoiceItemDestination.ts` (destino pelo tipo do produto;
  quando entra no custo; o que entra no rateio; armazém faltando), `src/utils/supplierProductMemory.ts` (memória do
  produto por fornecedor; semelhança só sugere) e `src/utils/entryInvoiceFinance.ts` (parcelas herdadas que fecham o
  valor; rateio dos itens que entram no custo agora); `OrdensCompra/prototype/purchaseOrderReceiving.ts` ganhou
  `conferEntryInvoice` (o motor da C-12: casamento por produto + Operação, decisão por item, bloqueios), sem mudar o
  `matchInvoice` do "Vincular nota" sem a flag.
- **Regra da conferência do protótipo (não portar):** `src/pages/Fiscal/prototype/entryInvoiceCheck.ts` (junta as
  regras puras numa conferência só, a mesma da tela e do simulador) com `entryInvoiceCheck.test.ts`.
- **Simulador (não portar):** `receivedDocumentsDemo.ts` (`/prototype/received-documents/options`, `/:uuid`,
  `/:uuid/shares`, `/:uuid/draft`, `/:uuid/confirm`); `purchaseOrdersDemo.ts` (a Ordem é a fonte única do saldo: ordens
  em aberto do fornecedor, vínculo pelo mesmo caminho do "Vincular nota" (~~ou da alçada~~, substituída em 04/12/2026, presunção 9), nota 77310 da 0012 ligada ao
  documento lançado); `productFiscalDemo.ts` (`demoCreatedProducts`: o produto cadastrado pelo XML entra na nota).
  Documentos: 5612 (diesel e óleo, casa com a 0031, memória), 5640 (diesel 3,51% acima da 0031), 30118 (ureia sem
  memória, sugere pela descrição; 0012-2), 30131 (a segunda nota da ureia), 77452 (NPK 24 t para saldo de 20 t na
  0012), 9921 (Operação que exige ordem, sem ordem), 77310 (lançada na 0012), NFS-e 1185 (frete municipal, despesa direta; era CT-e até 04/12/2026), NFS-e
  418 (serviços da 0024) e 77501 (adjuvante com 2 de bonificação, 0030).
- **Textos:** módulo `receivedDocuments` (o mesmo de [documentos-recebidos.md](documentos-recebidos.md)), parte
  `entry`, com singular e plural ("1 item entra no estoque", "N itens entram…"; "Falta decidir a divergência de 1
  item", "… de N itens"; "Falta o armazém de 1 item", "… de N itens"); textos da C-12 e da C-17 em `fiscalKit`.

**Decisões do dono sobre as presunções (04/12/2026; não portar, exceto o kit e as regras puras):**

| Tela ou ação | O que a pessoa vê |
|---|---|
| Item com divergência | Só "Aceitar" e "Pedir ajuste"; "Recusar o item" saiu (presunção 10). Preço acima da ordem em qualquer percentual é divergência; a dica do "Aceitar" diz que o item entra com o preço da nota e a diferença fica registrada (presunção 9) |
| Item sem memória | Descrição com 90% ou mais: o produto vem preenchido com "Do documento"; abaixo, o campo fica vazio; "Parece … / Usar" saiu (presunção 23) |
| Item de estoque | Produto, Operação e Armazém na mesma linha; Armazém vazio; o destino embaixo do campo, com a dica (presunção 20) |
| Parcelas | Sem ordem e sem duplicata: uma parcela com vencimento e valor vazios; "Adicionar parcela" sugere 30 dias depois da última só quando ela tem vencimento (presunção 18) |
| Confirmar e lançada | Sem a linha da alçada; a nota com preço aceito fica vinculada na hora e o título nasce na confirmação (presunção 9) |

- **Kit (portável):** `src/components/ui/FieldNote.tsx` (nova): texto curto embaixo do campo, com `HintIcon`; com
  `label`, ocupa o lugar de um campo (mesmo rótulo do `Field` e a altura de 38px), para alinhar na linha.
- **Regras puras (portáveis):** `purchaseOrderReceiving.ts` (`ENTRY_PRICE_TOLERANCE_PERCENT = 0`, decisões só
  `accept` e `adjust`, sem `needs_approval` na conferência da nota; `PRICE_TOLERANCE_PERCENT` e `matchInvoice` do
  "Vincular nota" sem a flag não mudam); `supplierProductMemory.ts` (`DESCRIPTION_MATCH_MIN = 0.9`);
  `entryInvoiceFinance.ts` (`blankInstallment`; `inheritInstallments` sem vencimento padrão devolve a parcela em
  branco).
- **Conferência e telas (não portar):** `entryInvoiceCheck.ts` (`knownProduct`: memória, depois descrição;
  `productByDescription` no lugar de `productSuggestion`; armazém vazio; parcelas só do XML ou da ordem; sem
  `needs_approval`); `EntryItemDetail.tsx` (sem "Parece / Usar"; destino pela `FieldNote`); `EntryPaymentSection.tsx`
  (parcela em branco; sem `issuedAt`); `EntryInvoicePage.tsx` (confirmação sem a alçada).
- **Simulador (não portar):** `purchaseOrdersDemo.ts` (`demoLinkEntryInvoice` sempre vincula e registra na movimentação
  da ordem "Preço acima da ordem aceito na conferência: <item> <x,xx%>"); `receivedDocumentsDemo.ts` (confirmar cria o
  título sempre; `seedWarehouse` nas notas da semente que nascem lançadas); `receivedDocumentsService.ts` (origem
  `description` do produto; armazém só `changed`).
- **Textos:** saíram `entry.suggestion`, `entry.useSuggestion` e `confirmDialog.approval`; mudaram
  `blocks.undecided.nextStep` (módulo `receivedDocuments`) e `acceptPriceHint` (módulo `fiscalKit`), nos 3 idiomas e
  no tipo.

**Contas a pagar (onda F7b, 03/12/2026; não portar):**

| Tela | O que a pessoa vê |
|---|---|
| Nota lançada | A linha "Lançada em … Título CP-xxxx em contas a pagar." com "Ver título a pagar" |
| Contas a Pagar (`/financeiro/pagar`) | `PageHeader` com "Novo" (só com `expenses_create`); `ListToolbar` com a busca e "Em aberto / Pagos / Todos" (`SegmentedControl`); tabela com Título e situação (`StatusTag`), Fornecedor e fazenda, Origem ligada e tipo, Vencimento e parcelas, Valor e o que falta pagar |
| Título (`/financeiro/pagar/titulo/:uuid`) | `FormContainer` com o código, o fornecedor e o valor e a situação; abas Dados e Histórico; Dados do título (`DetailGrid`, origem com "Abrir a nota" ou "Abrir a ordem"); Parcelas (`SimpleTable` com o total); Rateio (parte de estoque com `HintIcon`, C-18 em leitura com a conta da categoria); Histórico (`EventTimeline`) |

- **Telas (não portar):** `src/pages/Financeiro/ContasAPagar/prototype/` — `PayablesPrototypeList.tsx` (lista),
  `PayablePrototypeDetail.tsx` (título em leitura), `payablesView.tsx` (situação e origem ligada, comuns às duas) e
  `payablesService.ts` (lista, título e o "Gerar financeiro" da Ordem). `src/router/index.tsx`: com a flag,
  `/financeiro/pagar` abre a lista nova e entra `/financeiro/pagar/titulo/:uuid` (`expenses_view`); sem a flag, a lista
  de produção. `EntryInvoicePage.tsx`: a linha do título e "Ver título a pagar" na nota lançada.
- **Regra pura (portável, com teste):** `src/utils/payableFromPurchase.ts` (`payableFromPurchase`: um título só por
  documento, ordem sem nota e recebida, fornecedor, valor, parcelas que fecham e rateio pela conferência única;
  `orderPayableBase` e `orderFinancialAction` para a Ordem) e `payableFromPurchase.test.ts`.
- **Simulador (não portar):** `payablesDemo.ts` (títulos CP-0001 a CP-0005 de demonstração, lista por situação e busca,
  título com a conta da categoria, histórico; recusa com a mesma frase da regra) e `payablesDemo.test.ts`;
  `receivedDocumentsDemo.ts` cria o título ao confirmar a nota (~~ou ao aprovar a alçada~~, substituída em 04/12/2026,
  presunção 9).
- **Kit:** nenhuma peça nova; usados `PageHeader`, `ListToolbar`, `SegmentedControl`, `StatusTag`, `FormContainer`,
  `FormSection`, `DetailGrid`, `SimpleTable`, `CostApportionment` (C-18, leitura), `HintIcon`, `EventTimeline`.
- **Textos:** módulo novo `payables` (lista, título, histórico, recusas, "Gerar financeiro" e os atalhos), nos 3 idiomas
  e no tipo (`src/@types/language/module-payables`).

**Entrega futura, simples remessa e "Devolver" (onda F8, 03/12/2026; não portar):**

| Tela | O que a pessoa vê |
|---|---|
| Item de entrega futura | Destino "A receber pelas remessas", sem armazém, com a explicação na dica |
| Item de remessa | Campo "Entrega futura" (`Select`) com "Proposta" (`Badge` e `HintIcon`); em leitura, a entrega futura no `DetailGrid` |
| Seção "Entrega futura" (depois da Ordem) | C-17 da entrega futura (prévia antes de lançar; para a remessa, com a coluna "Esta remessa") e "Ver saldo de entrega futura" |
| Confirmar | Linhas novas na C-05: "N itens ficam a receber pela entrega futura … O título a pagar nasce agora; o estoque não muda." e "Baixa … do saldo da NF-e …. Nenhum título novo." |
| Lançada | "Abriu o saldo de entrega futura." ou "Baixou o saldo da entrega futura NF-e …."; "Devolver" no rodapé quando há saldo para devolver |

- **Telas (não portar):** `EntryInvoicePage.tsx` (seção, confirmação, linhas do lançamento, histórico, recusas e
  "Devolver") e `EntryItemDetail.tsx` (destino e campo da entrega futura).
- **Conferência (não portar):** `entryInvoiceCheck.ts` (Operação pelo CFOP, item a receber, remessa com a entrega
  proposta, recusas pela regra pura `utils/futureDeliveryBalance.ts`) com 5 testes novos em `entryInvoiceCheck.test.ts`.
- **Simulador (não portar):** `receivedDocumentsDemo.ts` (documentos 012 a 019; detalhe em
  [entrega-futura.md](entrega-futura.md) e [devolucao-a-partir-do-documento.md](devolucao-a-partir-do-documento.md)).
- **Kit:** C-17 com a coluna de entrada (`entry`, aditivo; usada na devolução).
- **Textos:** `receivedDocuments.entry.delivery`, as linhas da confirmação e do histórico e o "Devolver", nos 3 idiomas
  e no tipo.

## Como validar

`yarn dev` com `VITE_DEV_MOCKS=true`; login `faturista@cerne-demo.test`, `responsavel.fiscal@cerne-demo.test` ou
`contador@cerne-demo.test` (qualquer senha). O simulador volta ao começo quando a página é recarregada: navegue pelo
menu, sem recarregar, para ver o efeito na Ordem.

**Front oficial (29/12/2026):**

- 5612 › Lançar: cada item mostra "Impostos do item" e "Previsto na Ordem × nota"; "Dados da nota" tem "Totais e
  impostos".
- NFS-e 418 (TratorMaq): a aba Pagamento mostra o total com e sem IBS/CBS/IS; as parcelas fecham com qualquer um dos dois.
- NF-e 2231 (TratorMaq): o pulverizador pede a "Família do bem"; sem ela, a entrada não confirma; "2 bens serão criados,
  um por unidade".
- "Nota sem XML" com um item: na conferência, "Incluir item", editar e "Remover item"; com um item só, remover fica
  desabilitado.
- NF-e 30144 (lançada): "Devolver" no rodapé.
- Testes: `npx vitest run src/pages/Fiscal/prototype src/mocks/dev-api/handlers/receivedDocumentsDemo.test.ts`.

**Ficha em abas e nota sem XML (07/12/2026):** (nas frases abaixo, "Escolha o motivo da nota sem XML." hoje é "Escolha o
motivo." e "Criar e conferir" é "Gravar e conferir")

- DFe Recebidas › 5612 › Lançar: o cabeçalho traz o resumo (NF-e 5612 · Série 1, Posto Estrada Real, "A lançar",
  emissor e fazenda, Operação, origem "XML", emissão, total, pendências e última alteração) e a ficha abre em
  "Conferência por item"; as abas Pagamento, Rateio, Dados da nota e Histórico têm conteúdo.
- Na 30118 (ureia), mude uma parcela para não fechar o valor e clique em "Confirmar entrada": a aba Pagamento mostra
  o contador de erros e a ficha vai para a primeira aba com erro.
- Numa remessa (8875), a nota não gera valor a pagar: as abas Pagamento e Rateio não aparecem.
- Doc. Fiscal / Entrada › "Nota sem XML": sem motivo, "Escolha o motivo da nota sem XML."; com motivo "Nota de animais
  com GTA", fornecedor, emissor, número 418 e um item, "Criar e conferir" abre a ficha com a origem "Digitada" (o
  motivo na dica) e o histórico "Nota digitada, sem XML: …". Na lista, o documento tem a etiqueta "Digitada", sem
  "Baixar XML" nem "Manifestar".
- Testes: `npx vitest run src/pages/Fiscal/prototype/manualEntryRules.test.ts
  src/mocks/dev-api/handlers/receivedDocumentsDemo.test.ts`.

1. DFe Recebidas › 5612 › Lançar: a 0031 vem "Sugerida"; diesel e óleo com o produto e a Operação "Do fornecedor"; o
   óleo com Produto, Operação e Armazém na mesma linha, o Armazém vazio e o destino embaixo do campo; confirmar sem
   armazém rola até "Falta o armazém"; escolher o almoxarifado da oficina; o diesel "Entra no custo agora". Confirmar
   entrada: a confirmação diz o que entra no estoque e no custo e que o saldo da 0031 baixa; a 0031 fica
   "Parcialmente recebida", com a nota na aba Notas fiscais.
2. Ordem 0031 › "Vincular nota": só os documentos da Posto Estrada Real; "Conferir" na 5640: diesel "Preço 3,51%
   acima", só com "Aceitar" e "Pedir ajuste"; confirmar sem decidir rola até o aviso; "Aceitar" (a dica diz que a
   diferença fica registrada) › Confirmar: a nota fica vinculada à 0031 na hora, sem alçada, e o título nasce.
3. 9921: aviso "A Operação … exige ordem de compra na entrada", com "Criar ordem de compra" e "Abrir a Operação".
4. 30118: sem memória, a ureia já vem preenchida pela descrição ("Do documento"), sem "Parece / Usar": casa com a
   0012-2; escolher o armazém; confirmar. A 30131 já vem com o produto "Do fornecedor" (aceite 2).
5. 77452: NPK "Acima do saldo" (24 t para 20 t); "Aceitar" fecha a linha, sem alçada; as parcelas herdadas da 0012
   fecham o valor da nota.
6. NFS-e 1185: frete como despesa, rateio nascido do rateio padrão da categoria; "Sem ordem de compra".
7. Com `responsavel.fiscal`, na 30118: "Cadastrar produto" › a ficha com abas abre num modal com a descrição e a
   unidade do item › escolher o grupo (as abas mudam conforme o tipo) › Salvar › o item fica com o produto novo
   ("Alterado por você"), sem painel de completar.
8. 77501: o adjuvante casa com a linha de compra e a bonificação (CFOP 5910) com a linha de bonificação da 0030
   ("Bonificação de fornecedor", "Do documento"); "Itens de estoque: R$ 890,00" (sem a bonificação); confirmar:
   vinculada à 0030.
9. Com `contador@cerne-demo.test`: a 77310 em leitura, com a ordem e o histórico; a 77452 sem decisões e sem
   "Confirmar entrada".
10. Com `VITE_FISCAL_PROTOTYPE=false`: a nota de produção e o diálogo "Vincular nota" da Ordem.

**Contas a pagar (F7b)**

11. NFS-e 1185 › Confirmar entrada: a nota lançada mostra "Título CP-xxxx em contas a pagar." e "Ver título a pagar",
    que abre o título: origem "Nota de entrada · NFS-e 1185", uma parcela, rateio "Fretes" 60/40 com a conta
    "4.1.1.02.004 · Fretes da produção". Pelo menu, Financeiro › Contas a Pagar: o título novo está na lista, com a
    origem ligada.
12. Contas a Pagar › CP-0003 (NF-e 77310, só itens de estoque): "Itens de estoque: R$ 69.600,00" e "Todo o valor é de
    itens de estoque…", sem rateio. CP-0004 (lançamento direto): rateio em leitura com "4.2.2.01.001 · Honorários
    contábeis". "Todos" mostra também os pagos (CP-0001 e CP-0005).
13. Com `contador@cerne-demo.test`: a lista e o título abrem, sem "Novo" e sem campos.

**Entrega futura, remessa e devolução (F8)** — roteiros completos em [entrega-futura.md](entrega-futura.md) e
[devolucao-a-partir-do-documento.md](devolucao-a-partir-do-documento.md).

14. NF-e 8875 (remessa de 60): a 8801 vem "Proposta", a C-17 mostra "Esta remessa" 60; confirmar baixa o saldo sem
    título; a 8862 (remessa de 70 para saldo de 60) é bloqueada.
15. NF-e 8890 (entrega futura): "A receber pelas remessas"; confirmar gera o título e não mexe no estoque.
16. NF-e 30144 (lançada): "Devolver" no rodapé; com `contador@cerne-demo.test`, sem "Devolver".

Testes: `npx vitest run src/pages/Fiscal/prototype/entryInvoiceCheck.test.ts
src/mocks/dev-api/handlers/receivedDocumentsDemo.test.ts src/components/ui/fiscalKitPieces.test.tsx
src/utils/entryInvoiceFinance.test.ts src/utils/invoiceItemDestination.test.ts src/utils/supplierProductMemory.test.ts
src/pages/Administrativo/OrdensCompra src/pages/Administrativo/Cotacoes src/pages/Administrativo/Solicitacao` e
`npx tsc --noEmit -p .`, verificados em 03/12/2026. F7b: `npx vitest run src/utils/payableFromPurchase.test.ts
src/mocks/dev-api/handlers/payablesDemo.test.ts` (um título só por nota e por ordem; ordem com nota recusada; ~~a nota
que vai para a alçada não gera título na confirmação~~ desde 04/12/2026, a nota com preço aceito fica vinculada e gera
o título na confirmação).

Decisões de 04/12/2026 (presunções 9, 10, 11, 18, 20 e 23): os testes acima mais
`src/utils/futureDeliveryBalance.test.ts src/mocks/dev-api/handlers/futureDeliveryDemo.test.ts
src/mocks/dev-api/handlers/returnsDemo.test.ts` (452 testes em 43 arquivos) e `npx tsc --noEmit -p .`, verificados em
04/12/2026. Não conferido no navegador.

Conferido no navegador em 03/12/2026 (flag ligada, 1366 px): passos 1 a 9 (F7a) e 11 a 13 (F7b; a lista cabe na
largura, sem rolagem lateral). Não conferidos: a NFS-e 418 com a 0024 depois da Cotação aprovada (o teste do simulador
cobre só o rascunho dela); o passo 10 (flag desligada, só pelo código); a recusa de um segundo título para a mesma nota
na tela (a nota lançada não confirma de novo; a recusa está no teste do simulador) e a linha "Em aberto: R$ …" da lista
(nenhum título de demonstração está pago em parte).

Conferido no navegador em 03/12/2026 (F8, flag ligada, 1366 px): passos 14 a 16. Testes da F8:
`npx vitest run src/pages/Fiscal/prototype/entryInvoiceCheck.test.ts src/utils/futureDeliveryBalance.test.ts
src/mocks/dev-api/handlers/futureDeliveryDemo.test.ts src/mocks/dev-api/handlers/returnsDemo.test.ts`.

## A fazer

- [x] **Front (F7b, 03/12/2026):** o título em Contas a Pagar nascido da nota, com as parcelas e o rateio (ESP-19,
  aceite 6; ESP-25, aceite 4; ESP-32, aceite 7); "Gerar financeiro" do serviço sem nota (em
  [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md)); Requisição / Saída com
  centro de custo obrigatório (ESP-34, aceite 3, em [custo-no-consumo.md](custo-no-consumo.md)).
- [ ] **Front:** um título de demonstração pago em parte, para ver a linha "Em aberto: R$ …" da lista; pagar e editar o
  título nascido da compra no formulário de produção quando a API existir (PF7-28).
- [ ] **Backend:** título a pagar nascido da nota confirmada (~~e da alçada aprovada~~, substituída em 04/12/2026,
  presunção 9), com as parcelas e o rateio da
  nota, a parte de estoque fora do rateio e a conta pela categoria; um título só por documento, recusado também ao
  gravar; fornecedor fora do cadastro (PF7-30); a lista por título com origem.
- [x] **Front (F8, 03/12/2026):** entrega futura e simples remessa nesta tela; "Devolver" a partir da nota de entrada
  (detalhe em [entrega-futura.md](entrega-futura.md) e
  [devolucao-a-partir-do-documento.md](devolucao-a-partir-do-documento.md)).
- [ ] **Front:** dados de equipamento só no item de equipamento (regra 11); o produto aprendendo a categoria e o centro
  padrão pela nota (regra 2, fim).
- [ ] **Backend:** leitura do XML no lugar dos itens de demonstração; memória fornecedor + código (com a correção);
  conferência com a mesma regra da tela (casamento por produto + Operação, decisão por item, bloqueios, nota repetida
  recusada também ao gravar); vínculo nota × ordem × item gravado e baixa do saldo só pela nota casada; ~~alçada do
  preço~~ (substituída em 04/12/2026: a nota nunca vai à alçada; a diferença de preço aceita fica registrada);
  destino pelo tipo do produto e custo na saída para o item de estoque; parcelas e rateio herdados (sem parcela
  inventada: só o XML ou a ordem); produto pela descrição a partir de 90% (API-13); rascunho; histórico.
- [x] **Front (29/12/2026):** como no oficial: impostos do item, previsto na Ordem × nota, dois totais a pagar, dados do
  bem e itens da nota digitada.
- [ ] **Front (navegador):** conferir os passos de 29/12/2026.
- [x] **Front (limpeza, 29/12/2026):** saiu o que sobrava da alçada na nota (textos, histórico e a situação
  "Aguardando aprovação").
- [ ] **Front (kit):** tirar o "Recusado" da C-12 (`ItemConference` e `fiscalKit`), que nenhuma tela usa, se o
  especialista fiscal não trouxer a recusa de volta.
- [ ] **Especialista fiscal:** PF7-2 (se "Recusar o item" volta e com que efeito), PF7-9 e PF7-10 (Q-06, Q-27).
- [x] **Front (07/12/2026):** ficha em abas com cabeçalho e contador de erros; nota sem XML com motivo.
- [x] **Front (kit, 07/12/2026):** rótulo "Falta para lançar · N" na peça de completude (`missingLabel`; PF7-34).
- [x] **Front (07/12/2026):** entrega futura de insumo pede a safra ao confirmar a entrada (campo "Safra" obrigatório,
  erro no campo e aviso; o simulador recusa com a mesma frase; ver [entrega-futura.md](entrega-futura.md)).
- [ ] **Front:** teste de tela da ficha em abas (abas escondidas, contador de erros, primeira aba com erro).
- [ ] **Backend:** nota sem XML (documento digitado com motivo, sem chave; recusa da nota repetida; origem e motivo
  no histórico); modelo do documento em papel (talão, avulsa) a definir com o especialista fiscal.

**Pendências de decisão:**

- **Produto (29/12/2026):** o oficial tem na conferência o "Tipo de título" e o proprietário e o estado do documento,
  que não estavam no levantamento e não foram trazidos: trazer?
- **Especialista fiscal [ESP]** (não viram regra sem a resposta): prazos de manifestação e de cancelamento mostrados
  na lista (PF7-21); nota de entrada própria, emitida pela fazenda, na compra de pessoa física sem nota (gado, grão);
  GTA no grupo agropecuário da NF-e e na nota de animais (Q-34 ampliada); energia elétrica com CFOP próprio de produtor
  rural (1.256/2.256) no lugar do 1949; PF7-2/Q-31 ("Recusar o item"); PF7-9/Q-06 (Operação de entrada editável);
  PF7-10/Q-27 (bonificação fora do valor).

- **Produto:** tabela de apelidos (alias) de produto, para a descrição do XML achar o produto além da semelhança de
  90%: alias por fornecedor (como a memória do fornecedor) ou geral? (proposta, 04/12/2026, junto da presunção 23).
- **Produto:** item sem linha na ordem ou com linha sem saldo, sem "Recusar o item", só tem "Pedir ajuste" (PF7-4):
  passa a poder ser aceito?
- PF7-8, PF7-24, PF7-28, PF7-33 e PF7-34 (dono; PF7-7 decidida em 07/12/2026); PF7-3 (dono e financeiro); PF7-25 (financeiro); PF7-2 e PF7-9 (especialista
  fiscal); PF7-10 e PF7-30 (especialista fiscal e financeiro); as demais (PF7-4, PF7-6 e PF7-12 a PF7-15) são
  revisáveis. Decididas em 04/12/2026: PF7-1 (presunção 11), PF7-5 (presunção 23), PF7-11 (presunção 18) e PF7-16
  (presunção 20).

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 03/12/2026 | (commit da onda F7a fiscal) | Doc novo: nota de entrada por conferência no protótipo (documentos a lançar, ordem sugerida e casada por linha com C-12 e C-17, decisão por item, bloqueios C-16, memória do produto por fornecedor, cadastro e complemento do produto, Operação sugerida, destino e custo por item, impostos em leitura, parcelas e rateio herdados, confirmação proporcional, leitura do lançado, histórico, Contador em leitura, "Vincular nota" da Ordem pelo mesmo motor), simulador e premissas PF7-1 a PF7-17 |
| 03/12/2026 | (commit da onda F7b fiscal) | Contas a pagar: o título nasce da nota confirmada (ou da alçada aprovada), um só por documento, com a parte de estoque à parte e o rateio em leitura com a conta da categoria; lista por título e título em leitura atrás da flag; "Ver título a pagar" na nota lançada; PF7-17 riscada (substituída pela PF7-24); premissas PF7-24, PF7-25, PF7-28 e PF7-30 |
| 03/12/2026 | (commit da onda F8 fiscal) | Entrega futura (título sem estoque, saldo aberto) e simples remessa (estoque sem título, entrega proposta, recusas acima do saldo e sem entrega futura) na conferência; Operação pelo CFOP (PF8-5, PF7-9 ajustada); seção "Entrega futura" com a C-17; "Devolver" na nota lançada; caixa da F8 marcada em "A fazer" |
| 03/12/2026 | (commit da rodada final fiscal) | Conferidos no navegador: a NFS-e 418 vinculada à ordem 0024 e a linha de pagamento parcial do título; sem mudança de tela |
| 04/12/2026 | (commit da DFe sem CT-e e com emissor) | A semente 1185 da Transportes Rio Grande passa de CT-e a NFS-e de frete municipal (decisão do dono: o CT-e recebido sai da DFe Recebidas; ver `documentos-recebidos.md`); passos 6 e 11 com o novo rótulo |
| 04/12/2026 | (commit das presunções) | Decisões do dono sobre as presunções 9, 10, 11, 18, 20 e 23: a nota de entrada nunca vai à alçada (sem tolerância de 2%; "Aceitar" registra a diferença de preço); "Recusar o item" sai até o especialista fiscal decidir; quantidade acima do saldo fica como está; parcela sem ordem e sem duplicata em branco; armazém vazio e Produto, Operação e Armazém na mesma linha com o destino embaixo (`FieldNote`, nova no kit); descrição com 90% ou mais preenche o produto, sem "Parece / Usar"; PF7-1, PF7-2, PF7-5, PF7-11, PF7-16 e PF7-24 atualizadas; proposta da tabela de apelidos nas pendências |
| 04/12/2026 | (commit das presunções) | Frente fiscal, presunções 13 e 16 (edição mínima): o histórico não tem mais "ignorado e de volta" (sem "Ignorar", ver `documentos-recebidos.md`); a nota de entrega futura ganhou o campo "Safra" na seção "Entrega futura" (ver `entrega-futura.md`) |
| 07/12/2026 | (branch `produto-abas`) | "Cadastrar produto" abre a ficha do produto com abas num modal (`ProductRecordModal`, ver `produtos.md`), com a etapa Fiscal dentro e sugestões do item (descrição, unidade, NCM, fornecedor e código); sai o `CreateProductFromXmlModal` + painel de completar no produto novo; passo 7 de "Como validar" ajustado |
| 07/12/2026 | (a commitar) | Decisões do dono ("aplicar todas as melhorias avaliadas"): ficha em abas com cabeçalho (`RecordHeader` + `RecordTabList`; Conferência por item primeiro, Pagamento, Rateio, Dados da nota, Histórico; aba sem conteúdo escondida; contador de erros por aba) e nota sem XML como caminho secundário com motivo obrigatório (PF7-7 substituída; PF7-33 e PF7-34 novas); pendências do especialista fiscal listadas |
| 08/12/2026 | (branch `produto-ajustes-visuais`, a commitar) | Correção do dono: ações da ficha no rodapé fixo (`ActionFooter`), não no cabeçalho: Devolver · Salvar rascunho · Confirmar entrada; "Voltar" pelo X. Regra em [rodape-e-botoes-de-acao.md](rodape-e-botoes-de-acao.md) |
| 29/12/2026 | (a commitar) | Como no front oficial: impostos de cada item (documento × calculado, com IBS/CBS), previsto na Ordem × nota, total a pagar com e sem IBS/CBS/IS, família do bem no patrimônio, itens da nota digitada editáveis, tipo e cinco motivos da nota sem XML; "Devolver" fica na nota lançada; sobras da alçada retiradas |
