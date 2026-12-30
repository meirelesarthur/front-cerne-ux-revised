# NF-e: emissão, eventos e inutilização de numeração

Atualizado em 29/12/2026 · Status: protótipo (não portar; atrás de `FISCAL_PROTOTYPE`) + peças C-06 e `SidePanel` do
kit e regras puras (portáveis)

Relacionados: [kit-fiscal.md](kit-fiscal.md) (C-06, `SidePanel`, C-01, C-05, C-09, C-10, C-11, C-16, C-18),
[emissores.md](emissores.md) (inutilização no emissor, nota de teste), [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md)
(CFOP, tributação e financeiro da Operação), [mensagens-da-nota.md](mensagens-da-nota.md) (mensagens por item),
[regras-fiscais.md](regras-fiscais.md) (exceções), [produtos.md](produtos.md) (etapa Fiscal no painel lateral),
[rateio-unico.md](rateio-unico.md) (C-18), [devolucao-a-partir-do-documento.md](devolucao-a-partir-do-documento.md)
("Devolver" e a emissão da devolução), [fiscal-fila-de-producao.md](fiscal-fila-de-producao.md) (ondas F6 e F8)

> Fontes (fora deste repositório): Doc. 2 v1.6, T-10 e T-11; ESP-15 (regras 1 a 13, aceites 1 a 9); ESP-17 (regras 1
> a 9, aceites 1 a 5); ESP-09 aceites 1, 3 e 5; ESP-04 aceite 1; ESP-02 aceites 1 e 4; ESP-12 aceites 5 e 6; ESP-07
> aceite 1; ESP-30 aceite 1; hipóteses H-01, H-02 e H-05; premissa D-02. O texto deles não é repetido aqui.

## Regras vigentes

**Protótipo, onda F6 (03/12/2026; ESP-15 e ESP-17).** Sem a flag, a lista, a nota e a visualização de produção ficam
como estão. ~~Com a flag, a nota aberta por outra tela (Pedidos, Vendas, Venda de animais, baixa de estoque, pesagem) e
a nota que não é do protótipo continuam na nota de produção (ESP-15, "Não entra"; PF6-8).~~ Substituída em 29/12/2026
(front oficial): Vendas, Venda de animais, baixa de estoque e pesagem abrem a nota desta tela, já preenchida; só a nota
que não é do protótipo segue na de produção.

**Alinhamento ao front oficial (29/12/2026)**

- **Nomes:** "Operação" no lugar de "Natureza de Operação"; "Transporte" vira "Pagamento e frete"; "Mensagens da nota"
  vira "Informações complementares"; na inutilização, "Continuar" vira "Conferir".
- **Total a receber:** em 2026, IBS e CBS só informam e o total a receber é o da nota; com data de saída a partir de 01/03/2027, os
  dois somam ao que o cliente paga. As parcelas fecham o total a receber. Quando não fecham, "Redistribuir parcelas"
  divide de novo, sem mudar os vencimentos.
- **Resumo da conferência:** produtos, ICMS, PIS, COFINS, IPI (quando há), IBS, CBS, total da nota e total a receber.
- **Vínculos exigidos pela Operação:** quando ela pede nota de origem, pedido ou veículo, o campo é obrigatório e a
  nota não é emitida sem ele.
- **Nota de débito ou de crédito** (finalidades 5 e 6): pede o tipo, na lista da finalidade.
- **Forma de pagamento** é obrigatória para emitir. Nota gravada antes de o campo existir não vira pendência.
- **Pesos e guia:** peso bruto e líquido, e a guia de trânsito (tipo, UF, série e número; GTA nos animais). Guia com
  tipo pede a UF e o número. "Transporte e guia" aparece na venda de animais e na pesagem, ou quando a nota já tem dado.
- **Nota que vem de outra tela:** traz cliente, itens e valores da origem; a Operação do Pedido só sugere, a pessoa
  pode trocar. Se a origem já gerou financeiro, o da nota fica travado e a autorização não cria outro título.
- **Ajuste do item:** além da alíquota, redução de base, diferimento, desoneração e FCP, com a permissão e o motivo de
  sempre. Origens novas: "Condição do emissor" e "Reforma 2027".
- **A exceção fiscal não entra na nota.** A tributação vem da Operação para a UF do emissor, do produto ou do grupo.

**NF-e complementar (29/12/2026, front oficial; responde à Q-14)**

- Aviso do prazo do reajuste de preço (não impede). Destinatário no Espírito Santo que pode ser cooperativa: só grava
  com "Li e confirmo" marcado. Os dois textos vieram do front oficial; a base legal não foi conferida (especialista
  fiscal).
- Começa em "Emitir complementar", numa NF-e autorizada. Três motivos: preço, quantidade ou imposto; cada um com os seus campos
  por item, sempre pela **diferença**. Diferença negativa é recusada (redução é devolução).
- Nota cancelada, devolução e a própria complementar não são complementadas; a tela diz o motivo.
- É uma NF-e de finalidade 2 que referencia a chave da origem. Usa a conferência, a transmissão e os eventos da NF-e.
- A complementar só de imposto não gera financeiro; as outras seguem a Operação da nota de origem.
- Em digitação ou rejeitada, abre na tela dela; autorizada ou cancelada, na tela da NF-e, sem "Duplicar", "Devolver"
  nem "Emitir complementar".

**Ficha da nota em abas (decisão do dono, 07/12/2026)**

- A nota segue o padrão de ficha do kit, o mesmo do Produto: cabeçalho (`RecordHeader`) com o número e a série
  (ou "Nova NF-e" / "NF-e em digitação"), o destinatário como título, a situação, o emissor, a Operação, o ambiente, o
  total da nota, o ICMS, a última alteração (quem e quando) e as ações. "Conferir e emitir" fica sempre à vista no
  cabeçalho enquanto a nota pode ser emitida; o rodapé de botões deixou de existir.
- Abas (`RecordTabList`): Itens · Destinatário e transporte · Financeiro · Mensagens · Eventos · Histórico.
  ~~Uma aba "Dados" com tudo numa rolagem só, mais "Eventos e comprovantes" e "Histórico".~~ Substituída em 07/12/2026.
- Depois da primeira conferência, cada aba mostra quantas pendências que impedem a emissão ela tem; a conferência que
  falha abre a primeira aba com pendência. Avisos (que não impedem) não contam.
- Aba que não se aplica não aparece, e nenhuma aba à vista fica vazia: Eventos só com evento ou na nota autorizada;
  Histórico só na nota gravada; Financeiro, na nota lida, só quando gera título; Mensagens, na nota lida, só quando há
  mensagem de item ou complemento.
- A conferência (C-06), a rejeição e o aviso de SEFAZ fora do ar ficam acima das abas, à vista em qualquer uma.

**Emissão (ESP-15)**

- A nota começa por "O que você vai fazer?": a Operação é escolhida pela intenção ou pela busca (C-11), entre as de
  saída ativas (a devolução começa pelo "Devolver" da nota de origem, F8). Direção e finalidade vêm dela; o campo de
  direção não existe (regra 1).
- O destino sai da UF do cliente comparada com a do emissor (dentro do estado, outro estado, exportação) e o CFOP vem da
  Operação para esse destino, com a descrição: a pessoa não escolhe CFOP (regra 2; aceite 1; H-01). Cenário que o
  Cerne não emite bloqueia já no rascunho, com o motivo e o caminho (C-16).
- Só entram produtos que saem com nota; os de tipo que a Operação não aceita aparecem desabilitados, com "Não permitido
  nesta Operação" (regra 3; aceite 3; PF6-9).
- ~~Tributação pela ordem única (D-02): a regra da Operação para a UF do emissor, a exceção fiscal que vale e, na falta, o
  produto. Cada item mostra uma linha (CFOP e tributos) com a origem (C-01: "Da Operação · TO", "Da exceção", "Do
  produto", "Alterado por você") e "Ver detalhes fiscais" com cada campo, a classificação do produto e o ICMS
  desonerado do emissor (regras 4 e 5; aceite 2; H-02).~~ Substituída em 04/12/2026 pela regra abaixo.
- ~~Tributação do item: a regra da Operação para a UF do emissor e, na falta, a tributação do produto no emissor (decisão
  do dono, 04/12/2026 (presunção 6)). A exceção fiscal de Regras Fiscais não entra na nota até o especialista fiscal
  dizer onde ela entra. Origens: "Da Operação · TO", "Do produto", "Alterado por você".~~ Substituída em 07/12/2026
  pela regra abaixo.
- Tributação do item, campo a campo (vigente desde 29/12/2026, front oficial): a regra da Operação para a UF do
  emissor vence o produto, que vence o grupo do produto. Cada item mostra uma linha (CFOP e tributos) com a origem
  (C-01) e "Ver detalhes fiscais" com cada campo. O CFOP vem só da Operação.
- ~~Tributação do item, campo a campo, do mais específico ao mais geral (decisão do dono, 07/12/2026): a exceção fiscal
  em vigor que cobre o item (produto, grupo ou tipo de produto, Operação e UF do emissor) vence a regra da Operação
  para a UF do emissor, que vence o produto, que vence o grupo do produto. Cada item mostra uma linha (CFOP e
  tributos) com a origem (C-01: "Da exceção", com o nome dela na dica, "Da Operação · TO", "Do produto", "Do grupo",
  "Alterado por você") e "Ver detalhes fiscais" com cada campo, a classificação do produto e o ICMS desonerado do
  emissor (regras 4 e 5; aceite 2; H-02). Duas exceções podem valer no mesmo item quando mexem em campos diferentes
  ([regras-fiscais.md](regras-fiscais.md)). O CFOP continua vindo só da Operação.~~ Substituída em 29/12/2026 (front
  oficial).
- Trocar a Operação reaplica a regra e diz quais itens mudam; valor alterado à mão só é trocado se a pessoa escolher
  "Usar os da nova Operação" (regra 4).
- Alterar um valor fiscal do item (CFOP ou tributação) exige a permissão própria "Alterar tributação na nota"
  (`nfe_tax_edit`, só no perfil Responsável fiscal; decisão do dono, 07/12/2026) e motivo: o valor ganha "Alterado por
  você" com quem e quando, "Restaurar" volta ao da ordem, e o histórico da nota guarda antes, depois e motivo. Sem a
  permissão não há "Alterar"; o porquê fica na ajuda (regra 6; aceite 9).
- Mensagens montadas por item a partir das ligadas à Operação, à UF do emissor e ao produto, no texto que vale na data
  da nota, com o limite de 500 caracteres por item; mais o texto livre "Informações complementares" (regra 7; ESP-09
  aceites 1 e 3; ESP-04 aceite 1).
- "Gerar financeiro" segue a Operação (o tipo de operação diz se gera); mudar exige a mesma permissão
  (`nfe_tax_edit`) e motivo, com a etiqueta "Alterado". Quando gera: parcelas que fecham ~~o total da nota~~ o total a
  receber (Substituída em 29/12/2026 (front oficial); padrão em PF6-6) e o
  rateio da receita (C-18). ~~O rateio nasce sem categoria, no centro padrão da fazenda do emissor, e a pessoa escolhe
  a categoria; sem ela, a nota não é emitida (presunção 12, 04/12/2026).~~ Substituída em 07/12/2026 (decisão do
  dono): o rateio nasce com a categoria financeira da Operação (ex.: "Venda de soja" → "Venda de grãos"), com a origem
  "Da Operação"; a linha sem categoria é **aviso** na conferência e não impede a emissão (soma, centro de custo e
  linha repetida continuam impedindo). A
  autorização cria o título a receber com elas. A que não gera é autorizada sem título (regra 8; aceite 4;
  ESP-30 aceite 1).
- O emissor é o padrão de quem emite (ou da fazenda); inscrição estadual, série e próximo número vêm dele, em leitura.
  Nenhum passo pede emissor, inscrição ou série; "Trocar emissor" fica à mão para a exceção (regra 9; aceite 5; ESP-12
  aceite 5).
- "Conferir e emitir" roda a pré-validação (C-06): pendências agrupadas (Emissor, Operação, Cliente, Produtos,
  Financeiro), o que impede primeiro, cada uma com o caminho ("Ir para o campo", "Completar produto", "Abrir a
  Operação"). Só bloqueia o que impede a emissão; certificado perto de vencer e cliente sem e-mail são avisos. A
  transmissão confere o mesmo e recusa com a mesma frase (regra 10; aceites 6 e 7; H-05).
- Produto incompleto é completado no painel lateral, com a mesma etapa Fiscal do cadastro (F4), o impacto (C-03; PF6-10)
  e o motivo; a nota usa a classificação nova na hora. Completar exige editar produto (PF4-6) (regra 10; aceite 6).
- A emissão é na própria tela: resumo (produtos, base e valor do ICMS, PIS, COFINS, total e ambiente) e "Transmitir",
  com "Enviando a nota à SEFAZ…" e "Aguardando a resposta da SEFAZ…". "Salvar rascunho" a qualquer momento (regra 11).
- Rejeição: frase simples com o próximo passo, código e texto da SEFAZ em "Detalhes da SEFAZ", "Ir para o campo" e
  "Corrigir na origem" (produto no painel lateral; Operação em outra aba, PF6-7). A correção na origem fica no
  histórico; a nota rejeitada guarda o número e autoriza com ele depois de corrigida. Rejeição sem explicação conhecida
  mostra o texto da SEFAZ e o caminho do suporte (regra 12; aceite 8).
- SEFAZ fora do ar: a nota fica salva, com "Tentar de novo" (regra 13).
- Duplicar copia Operação, cliente, itens, frete, safra e complemento e começa sem valores alterados, sem financeiro
  ajustado e sem data de saída (regra 11; PF6-8).
- Emissor em homologação: a faixa C-09 fica no topo da nota; o DANFE sai com a marca e o XML com `tpAmb` 2; a primeira
  nota autorizada vira a nota de teste do emissor e libera "Ativar produção" (critério geral 9; ESP-12 aceite 5). O valor
  do ICMS desonerado fica com a API (PF6-3: ESP-12 aceite 6 parcial).
- Nota autorizada ou cancelada fica em leitura e congelada: mudar a Operação, a mensagem ou o produto depois não muda a
  nota (ESP-09 aceite 5). Código que deixou de valer continua legível, com a descrição (ESP-02 aceite 4); a lista de
  códigos é a única do kit (C-02; ESP-02 aceite 1).
- Quem faz o quê: Faturista e Responsável fiscal emitem e, na nota autorizada, cancelam e fazem carta de correção
  (decisão do dono, 04/12/2026 (presunção 14)); a inutilização fica com o Responsável fiscal; o Contador só lê (lista sem "Nova nota" e sem "Inutilizar
  numeração"; nota em leitura, só "Voltar"; na autorizada, só DANFE e XML). Com a flag, abrir a nota pede `nfe_view` e
  editar continua pedindo `nfe_edit` dentro da tela.
- Aba "Histórico": criação, duplicação, gravações, Operação trocada, valor alterado com o motivo, financeiro alterado,
  transmissões, respostas da SEFAZ, correção na origem e eventos, com autor e data (ESP-04).

**Eventos e inutilização (ESP-17)**

- ~~Cancelar e carta de correção só na nota autorizada e só para o responsável fiscal (regra 9; PF6-1).~~ Substituída
  em 04/12/2026 pela regra abaixo.
- Cancelar e carta de correção só na nota autorizada, para quem emite notas (`nfe_edit`: Faturista e Responsável
  fiscal), e o histórico guarda quem fez (decisão do dono, 04/12/2026 (presunção 14)). A inutilização segue com
  `issue_edit` (Responsável fiscal). Antes de confirmar, a tela diz o que o evento faz, o que não faz e que é
  irreversível (regra 1).
- Cancelar: confirmação reforçada (C-05) com o resumo (nota, cliente e total; o título a receber que será cancelado, ou
  "não tem título"; não pode ser desfeito), a ciência e o motivo de 15 a 255 caracteres (regras 2 e 3; aceite 3).
- Carta de correção: confirmação simples, texto de 15 a 1.000 caracteres, numerada em sequência (regras 2 e 3).
- Inutilizar faixa: cinco campos (emissor, série, número inicial, número final e justificativa de 15 a 255 caracteres),
  conferidos enquanto a pessoa digita; faixa com número já usado é recusada antes do envio, com os números e a situação
  de cada um (PF6-4); depois, a confirmação reforçada com o resumo (regra 4; aceites 1 e 2). Abre na lista das notas e
  no emissor, com o emissor já escolhido (regra 5).
- Retorno da SEFAZ em linguagem simples; o código fica no comprovante (regra 6). Comprovante de cada evento a um
  clique na aba "Eventos e comprovantes" da nota, e o da inutilização na lista do emissor (regra 7; aceite 4).
- Nenhum prazo nem condição legal na tela: quem recusa fora do prazo é a SEFAZ, e a recusa aparece como veio (regra 8;
  aceite 5).

**Devolução a partir da NF-e (onda F8, 03/12/2026; ESP-16)** — detalhe e premissas em
[devolucao-a-partir-do-documento.md](devolucao-a-partir-do-documento.md).

- A nota autorizada cuja Operação tem devolução e que ainda tem saldo mostra "Devolver" no rodapé, só para quem emite
  (`nfe_create`, PF8-1); a cancelada não mostra (ESP-16, aceite 6).
- A devolução usa a emissão desta tela: o resumo de "Conferir e emitir" traz a nota de origem e, quando há, o IPI; a
  base do ICMS só aparece quando a nota a tem.
- A devolução emitida entra na lista com a Operação de devolução; a linha abre a tela da devolução, sem duplicar, DANFE
  e XML.

**Termos (ESP-07, aceite 1)**

- Com a flag, "Natureza da operação" aparece só no campo legal do DANFE (e no `natOp` do XML), na ajuda do campo da
  Operação ("É a antiga natureza de operação.") e no glossário. ~~Ainda aparece como rótulo do campo na nota de produção
  aberta pelos repasses e na visualização de produção, e no CT-e, fora da fila (PF6-11).~~ Substituída em 29/12/2026
  (front oficial): a nota e a visualização de produção também dizem "Operação"; o CT-e é de outra frente.

### Premissas revisáveis (decisões abertas assumidas na F6)

Decisão do **dono** (em destaque) e do **especialista fiscal** separadas; as demais são revisáveis sem decisão nova.

| Código | Quem decide | Premissa | Onde mexe se mudar |
|---|---|---|---|
| PF6-1 | Decidida em 04/12/2026 | ~~Eventos (cancelar, carta de correção) e inutilização ficam com quem tem `issue_edit`; o Faturista emite e não faz eventos~~. Decisão do dono, 04/12/2026 (presunção 14): cancelar e carta de correção pedem `nfe_edit` (o Faturista faz); a inutilização segue com `issue_edit` | `NfePage.tsx` (`canEvents`), `NfeList.tsx`, `NfeEventsTab.tsx`, `IssuerNumberingVoids.tsx`, `profileTasks.ts` |
| PF6-2 | Decidida em 07/12/2026 | ~~Alterar valor fiscal do item e mudar "Gerar financeiro" pedem `natop_edit` (quem altera Operações)~~. Decisão do dono, 07/12/2026: permissão própria "Alterar tributação na nota" (`nfe_tax_edit`), só no perfil Responsável fiscal; Faturista e Contador não alteram. Premissa nova PF6-13: a mesma permissão vale para mudar "Gerar financeiro" na nota | `NfePage.tsx` (`canOverride`), `NfeItemFiscalDialog.tsx`, `NfeFinancialSection.tsx`, catálogo de perfis ([perfis-de-acesso.md](perfis-de-acesso.md)) |
| PF6-5 | Decidida em 07/12/2026 | ~~O rateio da receita usa a categoria "Venda de grãos" quando todos os itens são de produção própria~~. ~~Presunção 12 (04/12/2026): sem categoria automática; a pessoa escolhe e, sem ela, a nota não sai~~. Decisão do dono, 07/12/2026: a categoria é sugerida pela Operação e a falta dela é aviso | `nfeDemo.ts` (`resolveNfeDraft`, `demoIncomeApportionment`), `nfeCheck.ts`, `nfePreValidation.ts` (`apportionment_category`) |
| PF6-13 | Revisável | Mudar "Gerar financeiro" na nota usa a mesma permissão de alterar a tributação (`nfe_tax_edit`) | `NfePage.tsx` |
| PF6-14 | Revisável | Na ficha em abas, a Operação, a safra e o emissor ficam na aba Itens; cliente, destino, data de saída e frete ficam em "Destinatário e transporte"; os dados da autorização (chave e protocolo) abrem a aba Itens | `NfePage.tsx` |
| PF6-15 | Revisável | O contador de erros da aba conta só as pendências que impedem a emissão e aparece depois da primeira conferência; pendência do emissor e da Operação conta na aba Itens | `NfePage.tsx` (`issueTab`) |
| PF6-16 | Revisável | O simulador não confere a permissão `nfe_tax_edit` (não sabe quem está logado): a tela é quem esconde "Alterar"; a recusa do servidor fica com a API | `nfeDemo.ts` |
| PF6-8 | Decidida em parte pelo front oficial | ~~As notas abertas pelos repasses (Pedidos, Vendas, Venda de animais, baixa de estoque, pesagem) seguem na nota de produção~~ (Substituída em 29/12/2026 (front oficial)); as que não são do protótipo seguem na nota de produção; duplicar começa sem valores alterados e sem financeiro ajustado | `NfePage.tsx` (`HANDOFF_KEYS`), `nfeDemo.ts` (`/duplicate`) |
| PF6-17 | Revisável | O ano da regra do total a receber sai da data de saída da nota; sem ela, vale a regra de 2026 | `utils/nfePayable.ts`, `nfeDemo.ts` |
| PF6-18 | Revisável | No simulador, os vínculos exigidos por Operação vêm de um mapa próprio, porque o cadastro da Operação do protótipo não tem esses campos; as finalidades 5 e 6 entraram no catálogo fictício | `nfeDemo.ts` (`operationRequires`), `fiscalCatalogsDemo.ts` |
| PF6-19 | Revisável | O desconto da Venda entra embutido no valor unitário do item da nota | `nfeDemo.ts`, `sourcePrefill.ts` |
| PF6-11 | Decidida pelo front oficial | ~~O rótulo "Natureza de Operação" da nota de produção (repasses), da visualização de produção e do CT-e não muda nesta onda: trocar exige renomear também o campo de direção que hoje se chama "Operação"~~. Substituída em 29/12/2026 (front oficial): o rótulo é "Operação" na NF-e; o CT-e é de outra frente | `languageNfes.ts`, `languageCtes.ts` (3 idiomas) |
| PF6-3 | **Especialista fiscal** | ICMS desonerado: a nota mostra se o emissor calcula ("Calculado pelo emissor" ou "Não calculado"); o valor e o campo no XML ficam com a API, então "sai com os mesmos valores de hoje" (ESP-12 aceite 6) só se prova na API | `NfeItemFiscalDialog.tsx`, `nfeFiles.ts` |
| PF6-4 | **Especialista fiscal** | Na inutilização, número de nota rejeitada conta como usado ("à espera de correção"); inutilizar acima do último número faz a série pular a faixa | `voidNumberingRange.ts`, `issuersDemo.ts` (`demoSkipNfeNumbers`) |
| PF6-6 | Revisável | Parcela padrão: uma só, com vencimento 30 dias depois da data da nota; mais parcelas pelo "Incluir parcela" | `nfeFinancialEffect.ts` (`defaultInstallments`), `nfeDemo.ts` |
| PF6-7 | Revisável | "Corrigir na origem" com a causa na Operação abre a Operação em outra aba (para não perder a nota); causa no produto abre o painel lateral; causa no cliente leva ao campo | `NfePage.tsx` |
| PF6-9 | Revisável | Produto que não sai com nota não aparece na busca; o que a Operação não aceita aparece desabilitado, com o aviso | `NfeItemCard.tsx`, `NfePage.tsx` |
| PF6-10 | Revisável | O impacto de completar o produto conta as notas em digitação e as rejeitadas que levam o produto | `nfeDemo.ts` (`syncDraftCounts`), `productFiscalDemo.ts` |
| PF6-12 | Revisável | A primeira transmissão do emissor de GO encontra a SEFAZ fora do ar (para mostrar a regra 13); a segunda autoriza | `nfeDemo.ts` (`unavailableOnce`) |

**Ajustes fiscais de 18 a 21/12/2026 (tela 16 do documento; front oficial como referência; 22/12/2026)**

- **Operação:** o campo lista só Operações de saída ativas; a Operação **gravada** na nota continua na lista mesmo
  inativa (como o `persistedNatureOptionRef` do front oficial), no fim, com o selo de aviso "Inativa", e pode ficar
  escolhida; a conferência continua dizendo que ela está desativada. O selo é decisão de UX deste front (o oficial
  não mostra selo): para quem conhece pouco o sistema, a Operação não "some" nem parece válida sem aviso.
- **Origens novas no painel fiscal do item (C-01):** "Do emissor" (alíquota de PIS/COFINS; decisão do dono de 21/12:
  a alíquota vem do emissor, não do produto nem do grupo) e "Da Operação de devolução" (CST na NF-e de devolução).
  As duas entram em `FiscalValueOrigin`/`VALUE_ORIGINS` do kit (`fiscalKit.ts`) e no `ValueOrigin`.
- **IBS/CBS do item:** bloco como o `NfeItemIbsCbsBlock` do oficial — CST IBS/CBS, Classificação tributária, Nível da
  regra, Fonte da regra ("Parâmetro da Operação", "Parâmetro do CFOP", "Padrão da empresa"; em notas antigas também
  "Padrão da Operação", "Condição do emissor"…), Regra da ("Cópia da empresa", "Padrão da GB"), Ano da alíquota, Base
  de cálculo, CBS, IBS estadual e IBS municipal (alíquota efetiva · valor). Recolhido, com o selo "Ainda não
  obrigatório para você" e a ajuda "Conforme orientação do seu contador", enquanto a obrigação não vale para o emissor
  (decisão da API); obrigatório, aberto e sem selo. Só leitura.
- **Pendências do motor:** as frases do oficial (`taxWarnings`, em `taxEngineWarnings.ts`), inclusive "Cadastre a
  alíquota padrão de PIS/COFINS no emissor." e as longas (`regular_default_invalid`); código desconhecido mostra a
  frase da API. São só aviso: aparecem no cartão do item e no painel fiscal, numa lista própria (`PendencyList`) que
  quebra a linha livremente, sem truncar; nunca impedem emitir.

## O que mudou

**Alinhamento ao front oficial (29/12/2026; não portar as telas e o simulador):**

- Tela nova "NF-e complementar": `src/pages/Fiscal/Complementar/ComplementaryFromNfePage.tsx`,
  `complementaryService.ts` e a regra pura `complementaryRules.ts` (com teste), com `FormContainer`, `RecordHeader`,
  `RecordTabList`, `BlockNotice` e `ActionFooter`. Rota `/fiscal/nfe-emitidas/:nfeId/complementar` (`?nota=<uuid>` abre
  a gravada), só com a flag.
- `NfePage.tsx`, `NfeEmitDialog.tsx`, `NfeFinancialSection.tsx`, `NfeItemCard.tsx`, `NfeItemFiscalDialog.tsx` e
  `nfeFiles.ts`: seções, resumo, total a receber, ajuste do item, vínculos, guia e pesos.
- Regras puras (portáveis, com testes): `src/utils/nfePayable.ts` (nova), `nfePreValidation.ts` (vínculos, tipo da nota,
  pagamento e guia), `nfeFinancialEffect.ts` (origem travada, redistribuir) e `fiscalValueOverride.ts`;
  `prototype/noteTypes.ts` e `prototype/sourcePrefill.ts` (novas).
- Telas de origem: `PesagemRodoviaria/index.tsx`, `BaixaEstoque/index.tsx` e `BaixaEstoqueDetalhe.tsx` passam o código
  da origem; Vendas já passava.
- Simulador: `nfeDemo.ts` (complementar e rotas de origem), `salesDemo.ts` (venda para a nota e o vínculo de volta) e
  `fiscalCatalogsDemo.ts`.
- Textos nos 3 idiomas e nos tipos (`languageNfeEmission`, `languageNfes`, `languageFiscalKit`).

**Melhorias da análise do protótipo (decisões do dono, 07/12/2026; não portar):**

- Ficha em abas: `NfePage.tsx` compõe `RecordHeader` + `RecordTabList` do kit dentro de `FormContainer` (`fullBleed`),
  como `ProdutoFicha.tsx`; `LastChange` com o último registro do histórico; rótulos comuns de
  `languageGB.fiscalKit.record`. Textos novos em `nfeEmission.page.tabs` (Itens, Destinatário e transporte,
  Financeiro, Mensagens, Eventos, Histórico), `page.icms` e `sections` (`operation`, `recipient`, `itemMessages`),
  nos 3 idiomas e no tipo. A aba Mensagens ganhou "Mensagens por item" (o que a nota leva em cada item) além do
  complemento.
- Exceção na nota: `nfeDemo.ts` (`resolveNfeDraft`) passa a `resolveTaxation` as exceções em vigor que cobrem o item
  (`exceptionsFor`, `demoTaxExceptions`) e o que vem do grupo; `nfeService.ts` (`NfeValueOrigin` com `exception` e
  `group`; `NfeResolvedValue.exception` com o nome); `NfeItemCard.tsx` e `NfeItemFiscalDialog.tsx` mostram
  `ValueOrigin` "Da exceção" (nome na dica) e "Do grupo". `productFiscalDemo.ts` (`demoFiscalProducts`) informa o
  grupo e o que é próprio do produto.
- Permissão própria: `NfePage.tsx` usa `can('nfe_tax_edit')` no lugar de `natop_edit`.
- Rateio: `nfePreValidation.ts` ganha a pendência `apportionment_category` (aviso); `nfeCheck.ts` separa a falta de
  categoria do resto do rateio; `nfeDemo.ts` sugere a categoria da Operação com a origem "Da Operação". Frase
  `issues.apportionment_category` nos 3 idiomas.
- Lista: `NfeList.tsx` usa `GuidedEmptyState` do kit quando não há nota e não há filtro ("Nenhuma nota ainda" +
  "Emitir a primeira"; sem permissão, a ação fica desabilitada com o motivo); com filtro, o vazio simples da busca.
- Semente: toda nota de exemplo leva um complemento, para a aba Mensagens não abrir vazia.

**Presunções decididas pelo dono (04/12/2026; não portar):**

- Presunção 6: a origem "Da exceção" sai do item e de "Ver detalhes fiscais"; a tributação vem só da Operação para a
  UF do emissor ou do produto. Regra pura `src/utils/taxPrecedence.ts` (sem a camada da exceção; `TaxOrigin` só
  `operation` e `product`), `nfeDemo.ts` (não resolve exceção), `nfeService.ts` (`NfeValueOrigin` sem `exception`),
  `NfeItemCard.tsx` e `NfeItemFiscalDialog.tsx`.
- Presunção 12: `nfeDemo.ts` perde a categoria "Venda de grãos" automática; `demoIncomeApportionment` monta o rateio
  com a categoria escolhida (vazia na nota nova; as notas da semente já vêm com a categoria escolhida).
- Presunção 14: `NfePage.tsx` libera cancelar e carta de correção com `nfe_edit` (`canEvents`); `NfeList.tsx` e
  `NfeEventsTab.tsx` (comentários); a inutilização continua com `issue_edit`. Texto `events.noPermission` ("Cancelar e
  corrigir a nota são de quem emite notas.") nos 3 idiomas. O histórico guarda o autor do cancelamento e da carta.

**Onda F10 (03/12/2026; ESP-27, aceite 1):** o aviso do sino da nota rejeitada ([avisos.md](avisos.md)) abre a nota
com `?campo=rejeicao`; a tela rola uma vez até o item do produto sem o dado ou até o destinatário
(`prototype/NfePage.tsx`). O simulador expõe as notas rejeitadas de agora (`demoRejectedNfes`, em `nfeDemo.ts`); nota
reemitida e autorizada sai do sino.

**Onde fica:** Gestão Fiscal › NF-e › NFe Emitidas — `/fiscal/nfe-emitidas` (lista), `/fiscal/nfe-emitidas/novo`
(`?emissor=<uuid>` abre com o emissor escolhido) e `/fiscal/nfe-emitidas/:nfeId`. `/visualizar` continua o de
produção. Nenhum item novo no menu.

| Tela | O que a pessoa vê |
|---|---|
| Lista | `PageHeader` com "Nova nota" e "Inutilizar numeração"; `ListToolbar` com busca e `SegmentedControl` (Todas, Em digitação, Autorizadas, Rejeitadas, Canceladas); colunas nota (número e série), cliente, Operação, emissor, valor, data e situação; ações abrir, duplicar, DANFE e XML |
| Nota em digitação | Faixa C-09 quando o emissor está em homologação; "Operação e cliente" (C-11, cliente, inscrição, destino, CFOP com a descrição, finalidade, safra, data de saída, frete); "Emissor" (em leitura, com "Trocar emissor"); "Produtos" (cartão por item com C-10, resumo fiscal com C-01, "Ver detalhes fiscais", mensagens do item); "Mensagens da nota" (complemento); "Financeiro" (C-01, parcelas, C-18); rodapé com Voltar, Duplicar, Salvar rascunho e Conferir e emitir |
| Conferir e emitir | Diálogo com a C-06 e, sem pendência que impeça, o resumo e "Transmitir" com os estados do envio |
| Rejeitada ou SEFAZ fora do ar | C-16 no topo com a frase, "Detalhes da SEFAZ", "Ir para o campo" e "Corrigir na origem", ou "Tentar de novo" |
| Autorizada | Dados em leitura com número, chave e protocolo; abas "Eventos e comprovantes" (DANFE, XML, Carta de correção, Cancelar nota; linha do tempo com comprovante) e "Histórico" |
| Emissor (F4) | Bloco "Numerações inutilizadas" abaixo das séries, com o comprovante e "Inutilizar numeração" |

- **Telas novas (não portar):** `src/pages/Fiscal/NfeEmitidas/prototype/` — `NfeList.tsx`, `NfePage.tsx`,
  `NfeItemCard.tsx`, `NfeItemFiscalDialog.tsx`, `NfeProductPanel.tsx`, `NfeFinancialSection.tsx`, `NfeEmitDialog.tsx`,
  `NfeEventDialogs.tsx`, `NfeEventsTab.tsx`, `VoidNumberingDialog.tsx`, `IssuerNumberingVoids.tsx`, `nfeView.tsx` e
  `nfeFiles.ts` (DANFE em HTML, XML `nfeProc` e comprovantes gerados no navegador).
- **Emissores (F4, não portar):** `EmissorDetail.tsx` mostra as numerações inutilizadas;
  `IssuerActivationPanel.tsx` abre a nota de teste com `?emissor=`.
- **Rotas (só com a flag):** `src/router/index.tsx` — lista, nova e nota do protótipo; sem a flag, as de produção.
- **Kit usado:** `PreValidationPanel` (C-06, nova), `SidePanel` (nova), `IntentSelect` (C-11), `ValueOrigin` (C-01),
  `CompletenessIndicator` (C-10), `FiscalCodeSelect` (C-02), `ProportionalConfirmDialog` (C-05), `EnvironmentBanner`
  (C-09), `BlockNotice` (C-16), `CostApportionment` (C-18), `ChangeSaveDialog` (C-03), `EventTimeline`, `StatusTag`,
  `SimpleTable`, `HintIcon`, `FormContainer`, `PageHeader`, `ListToolbar`, `SegmentedControl`, `MaskedInput`. Mudanças
  do kit em [kit-fiscal.md](kit-fiscal.md).
- **Regras puras (portáveis, com testes):** `src/utils/nfePreValidation.ts` (C-06: agrupa, bloqueia só o que impede,
  frase única), `nfeFinancialEffect.ts` (financeiro segue a Operação; parcelas fecham o total),
  `voidNumberingRange.ts` (cinco campos; faixa com número usado recusada com os números) e `fiscalValueOverride.ts`
  (permissão e motivo; "Restaurar"; troca de Operação sem sobrescrever o que foi alterado).
- **Serviço do protótipo (não portar):** `src/pages/Fiscal/prototype/nfeService.ts` e `nfeCheck.ts` (monta a
  pré-validação para a tela e para o simulador).
- **Simulador (não portar):** `src/mocks/dev-api/handlers/nfeDemo.ts` (rotas `/prototype/nfe`, sem SEFAZ) com
  `nfeDemo.test.ts`; `issuersDemo.ts` (emissor da nota, próximo número, nota de teste, faixa inutilizada, notas em
  digitação), `operationFiscalDemo.ts` (a parte fiscal da Operação para a nota) e `productFiscalDemo.ts` (notas em
  digitação por produto). Clientes fictícios dentro e fora do estado e no exterior (CPF e CNPJ inventados com dígito
  válido; e-mails `.test`); notas em digitação, uma com os três erros plantados (H-05); rejeitada 1248 (milho sem NCM);
  autorizadas 1247 (com título e carta de correção), 1246 (sem financeiro) e 1236 (CFOP que deixou de valer);
  cancelada 1245; inutilizada 1240 a 1241. Registrado em `src/mocks/dev-api/index.ts` atrás da flag.
- **Textos:** módulo novo `nfeEmission` (`languageNfeEmission.ts` nos 3 idiomas, tipo `module-nfe-emission`, registrado
  nos 3 índices e em `@types/language/index.d.ts`), com singular e plural ("1 pendência", "N pendências"; "1 parcela",
  "N parcelas"; "1 item muda", "N itens mudam").

**Onda F8 (03/12/2026; não portar):** `NfePage.tsx` ("Devolver" no rodapé da autorizada com saldo), `NfeList.tsx` (a
linha da devolução abre a devolução, sem duplicar nem arquivos), `NfeEmitDialog.tsx` (`reference` e `ipi` no resumo;
`icms_base` opcional), `nfeService.ts` (`returnable` e `return_path`), `nfeDemo.ts` ("Devolver" pela Operação que
desfaz e pelo saldo; devoluções na lista; a 1247 com saldo, a 1245 cancelada sem "Devolver"); textos
`nfeEmission` "Devolver", "Nota de origem" e "IPI" (3 idiomas e tipo). A tela da devolução está em
[devolucao-a-partir-do-documento.md](devolucao-a-partir-do-documento.md).

**Onda F9 (03/12/2026; não portar):** a nota de teste do assistente de implantação sai pelo mesmo simulador
(`demoEmitSetupTestInvoice` em `nfeDemo.ts`): a mesma conferência da tela da nota, venda de soja para a Cerealista
Horizonte Ltda, sem título a receber (premissa PF9-7). A SEFAZ simulada passa a conhecer a inscrição estadual do
emissor da Fazenda Nova Esperança e rejeita a que não confere (motivo novo `issuer_ie`: "A SEFAZ não encontrou a
inscrição estadual {value} do emissor {issuer} no cadastro dela.", com o próximo passo, nos 3 idiomas e no tipo). A
lista mostra só as notas dos emissores do contratante de demonstração de quem entra. Detalhe em
[implantacao-fiscal.md](implantacao-fiscal.md).

**Ajustes fiscais de 18 a 21/12/2026 (22/12/2026; tela 16; não portar o simulador):**

- Campo Operação: a gravada e hoje inativa continua na lista, com o selo "Inativa" (`intentItemsWithPersisted`, regra
  pura em `src/pages/Fiscal/NfeEmitidas/prototype/nfeItemTaxation.ts`; usada em `NfePage.tsx`; `IntentSelect` do kit
  com `badge`/`badgeTone="warning"`). A nota resolvida passa a trazer o grupo de intenção da Operação
  (`NfeResolvedOperation.intent_group`).
- Refino de 22/12/2026: a lista de Operações da NF-e deixa de fora as Operações cujo Tipo é de **serviço ou frete**,
  como o recorte `document=nfe_out` do oficial (o simulador, `nfeDemo.ts`, filtra pelas características do Tipo). Sem
  isso, a "Prestação de serviço de pulverização" (902, do orçamento) aparecia na NF-e.
- Painel fiscal do item (`NfeItemFiscalDialog.tsx`): linhas "Alíquota do PIS" e "Alíquota da COFINS" com a origem "Do
  emissor" (nome do emissor na dica); CST com "Da Operação de devolução" quando a Operação é de devolução; embaixo, o
  bloco IBS/CBS e as pendências (`NfeItemIbsCbsSection.tsx`: `AdvancedSection` com `badge`, `SimpleTable`,
  `PendencyList`). O cartão do item (`NfeItemCard.tsx`) mostra as pendências embaixo do resumo fiscal.
- Kit: `FiscalValueOrigin` com `issuer` e `return_operation` (`src/components/ui/fiscalKit.ts`, textos em
  `languageFiscalKit` nos 3 idiomas); peça nova `PendencyList` (`src/components/ui/PendencyList.tsx`: título e uma
  linha por pendência com o ícone `warning`, fundo `feedBack.warn`; portável; serve também ao orçamento).
- `src/pages/Fiscal/NfeEmitidas/taxEngineWarnings.ts` portado do front oficial (portável), com os textos
  `nfeEmission.taxWarnings` e o bloco `nfeEmission.ibsCbs` (+ `operationInactive`) nos 3 idiomas e no tipo.
- Tipos da nota (`src/pages/Fiscal/prototype/nfeService.ts`): `NfeItemIbsCbs`, `NfeTaxPendency`,
  `NfeItemPisCofinsRates`; no item, `pis_cofins_rates`, `ibs_cbs` e `pendencies` (opcionais).
- Simulador (`nfeDemo.ts`): alíquota de PIS/COFINS do emissor (Tocantins 1,65% e 7,6%; Goiás sem alíquota, que gera
  a pendência quando o CST tributa); IBS/CBS do ano-teste de 2026 (CBS 0,9%, IBS estadual 0,1%, IBS municipal 0%),
  fonte "Parâmetro da Operação" na "Venda de soja — Tocantins", "Parâmetro do CFOP" nas outras vendas e nas remessas,
  "Padrão da empresa" no resto; remessa para armazém geral suspensa (CST 550, sem valor); obrigatório fora do Simples;
  pendências de exemplo (Cerealista Horizonte sem a classificação do destinatário, milho sem crédito presumido, Goiás
  com a alíquota do padrão da GB, armazém com o par padrão que não serve ao imposto regular); nota nova em digitação
  com a "Venda de soja" (inativa) para a Grãos do Planalto.

## Como validar

`yarn dev` com `VITE_DEV_MOCKS=true`; login `faturista@cerne-demo.test` ou `responsavel.fiscal@cerne-demo.test`
(qualquer senha). O simulador volta ao começo quando a página é recarregada.

1. NFe Emitidas: filtros por situação; 1248 rejeitada, 1247 e 1246 autorizadas, 1245 cancelada e as em digitação.
2. Nova nota: "O que você vai fazer?" buscando "vender soja"; cliente Cooperativa Agroindustrial Vale Verde (GO): o
   destino vira "outro estado" e o CFOP 6101 aparece com a descrição; o emissor, a inscrição e a série já vêm prontos.
3. Incluir soja e um produto que a Operação não aceita (aparece desabilitado); o item mostra a linha fiscal com a
   origem ("Da Operação · TO", "Do produto" ou "Do grupo"). ~~Na soja vendida dentro do Tocantins, o CST
   do ICMS é 51 com "Da exceção" (dica: "Diferimento do ICMS — soja em grão (TO)") e a alíquota segue "Da Operação ·
   TO".~~ Substituída em 29/12/2026 (front oficial): o CST também vem "Da Operação · TO". Na aba Financeiro, o rateio da receita nasce com a categoria da Operação ("Da Operação"); tirando a categoria,
   a conferência mostra um aviso e deixa emitir. "Ver detalhes fiscais" › Alterar (com `responsavel.fiscal`): pede o motivo e marca "Alterado por você";
   "Restaurar" volta. Com `faturista`, sem "Alterar" e com a ajuda.
4. Salvar rascunho (a nota passa a ter endereço próprio) e Conferir e emitir: o resumo mostra totais, impostos e o
   ambiente; Transmitir: "Enviando…", autorizada com o próximo número; com financeiro, o título a receber aparece na
   nota.
5. A nota em digitação de milho para Armazéns Serra Azul (MT): a conferência aponta os três erros (inscrição inválida,
   milho sem NCM, CFOP 5101 numa venda para outro estado); "Completar produto" abre o painel lateral com o impacto.
6. A 1248 rejeitada: "Detalhes da SEFAZ" (código 225) e "Corrigir na origem"; completar o NCM e emitir autoriza a 1248.
7. Uma nota com o emissor de GO: faixa de homologação; a primeira transmissão encontra a SEFAZ fora do ar ("Tentar de
   novo"); a segunda autoriza em homologação e libera a ativação da produção no emissor.
8. Na autorizada, com `faturista` ou `responsavel.fiscal`: Carta de correção (simples) e Cancelar nota (reforçada,
   motivo de 15 a 255 caracteres, resumo com o título); a aba "Eventos e comprovantes" e o "Histórico" mostram tudo,
   com quem fez. Com `faturista`, "Inutilizar numeração" não aparece.
9. "Inutilizar numeração" na lista ou no emissor de TO: a faixa 1244 a 1246 é recusada citando a 1245 cancelada e a
   1246 autorizada; uma faixa livre passa pela confirmação reforçada e aparece no emissor com o comprovante.
10. Com `contador@cerne-demo.test`: lista sem "Nova nota" e sem "Inutilizar numeração"; nota em leitura.
11. Com `VITE_FISCAL_PROTOTYPE=false`: lista, nova nota e edição de produção.
12. (F8) A 1247 autorizada: "Devolver" abre a devolução de venda; a 1245 cancelada não tem "Devolver"; com
    `contador@cerne-demo.test`, a 1247 sem "Devolver". Uma devolução emitida aparece na lista e abre a devolução.
    Roteiro completo em [devolucao-a-partir-do-documento.md](devolucao-a-partir-do-documento.md).
13. (07/12) Ficha em abas: em qualquer nota, o cabeçalho (que rola com a página) vem com total, ICMS, ambiente e última
    alteração; "Conferir e emitir" à vista na nota em digitação. Na nota dos três erros, conferir: as abas Itens e
    "Destinatário e transporte" mostram o número de pendências e a primeira com pendência abre. Na 1246 (remessa, sem
    financeiro) a aba Financeiro não aparece; numa nota em digitação sem evento, a aba Eventos não aparece; na nota
    nova não há Eventos nem Histórico. Nenhuma aba à vista abre vazia.
14. (07/12) Lista sem nenhuma nota (contratante sem notas) e sem filtro: "Nenhuma nota ainda" com "Emitir a
    primeira"; com `contador@cerne-demo.test`, a ação desabilitada com o motivo.

15. (29/12) Nota em digitação com data de saída a partir de 01/03/2027: o total a receber passa a somar IBS e CBS e as parcelas deixam
    de fechar; "Redistribuir parcelas" resolve. "Conferir e emitir" mostra IBS, CBS e o total a receber.
16. (29/12) Nota sem forma de pagamento: a conferência impede e leva ao campo. Guia com tipo e sem UF ou número: idem.
17. (29/12) Vendas, Venda de animais, baixa de estoque e pesagem › emitir nota: a nota abre preenchida, com a origem à
    vista; quando a origem já gerou financeiro, a seção Financeiro fica travada.
18. (29/12) Na 1247: "Emitir complementar" › preço, com uma diferença: gravar, conferir e transmitir; a complementar
    aparece na lista e na tela de origem. Na 1245 (cancelada), sem o botão.

Testes de 29/12/2026: os da NF-e, da complementar e da devolução passam (`src/pages/Fiscal/NfeEmitidas`,
`src/pages/Fiscal/Complementar`, `nfeDemo.test.ts`, `nfeDemo.taxes.test.ts`, `returnsDemo.test.ts` e as regras puras em
`src/utils`). Os da nota antiga estouram o tempo de 5 s com a máquina carregada e passam com `--testTimeout=40000`.
Nenhum passo novo foi conferido no navegador.

Testes de 07/12/2026 (ajustados, ainda não rodados nesta edição): `nfeDemo.test.ts` (~~exceção vence a Operação campo a
campo, fora do escopo não vale, valor alterado vence a exceção~~ — desde 29/12/2026 a exceção não entra na nota —, rateio sem categoria é aviso e não impede, categoria
sugerida pela Operação) e `nfePreValidation.test.ts` (aviso `apportionment_category`).

Testes: `npx vitest run src/mocks/dev-api/handlers/nfeDemo.test.ts src/utils/nfePreValidation.test.ts
src/utils/nfeFinancialEffect.test.ts src/utils/voidNumberingRange.test.ts src/utils/fiscalValueOverride.test.ts
src/components/ui/fiscalKitPieces.test.tsx src/mocks/dev-api/handlers/issuersDemo.test.ts
src/mocks/dev-api/handlers/productFiscalDemo.test.ts src/router/` (100 testes, sem paralelismo entre arquivos) e
`npx tsc --noEmit -p .`, verificados em 03/12/2026. Em 04/12/2026 (presunções 6, 12 e 14): `nfeDemo.test.ts`,
`src/utils/taxPrecedence.test.ts`, `src/utils/profileTasks.test.ts` e `src/mocks/dev-api/handlers/operationFiscalDemo.test.ts`
passam, e `npx tsc --noEmit -p .` sai vazio; não conferido no navegador.

Conferido no navegador em 03/12/2026 (flag ligada, 1366 px): passos 1 a 10 (no 9, a recusa da faixa com números
usados e a inutilização de 1250 a 1251 no emissor). A 768 px, com o menu principal recolhido, a nota cabe sem rolagem
lateral; com os dois menus abertos, a área útil fica com cerca de 250 px e as abas se encostam (o mesmo acontece no
detalhe do emissor da F4). Não conferidos no navegador: os downloads de DANFE, XML e comprovantes (provados pelos
testes do simulador) e o passo 11 (flag desligada, só pelo código e pelo `nfe-create-route.test.tsx`). Passo 12
conferido no navegador em 03/12/2026 (1366 px).

Ajustes fiscais de 18 a 21/12/2026 (não conferidos no navegador; a validação visual é central):

1. Fiscal › NF-e › NFe Emitidas, nota em digitação da Grãos do Planalto: o campo Operação mostra "Venda de soja" com o
   selo "Inativa"; a lista abre com as Operações de saída ativas e a "Venda de soja" no fim.
2. Nota da Cerealista Horizonte (soja, Tocantins): no cartão do item, a pendência "Falta a classificação de
   destinatário…"; em "Ver detalhes fiscais", "Alíquota do PIS"/"Alíquota da COFINS" com "Do emissor" e o bloco
   IBS/CBS aberto (regime normal) com a fonte "Parâmetro da Operação" ou "Parâmetro do CFOP".
3. Nota do armazém (autorizada 1246): CST 550, valores zerados e a pendência longa do par padrão quebrando a linha.
4. Nota de milho: pendência do crédito presumido; nota do emissor de Goiás: "alíquota de 2026… padrão da GB".
5. Testes: `npx vitest run src/pages/Fiscal/NfeEmitidas/taxEngineWarnings.test.ts
   src/pages/Fiscal/NfeEmitidas/prototype/nfeItemTaxation.test.ts src/mocks/dev-api/handlers/nfeDemo.taxes.test.ts
   src/components/ui/fiscalKit.test.ts`.

## A fazer

- [ ] **Front (kit):** abas que rolam na horizontal em tela estreita (recipe de `Tabs`), para a nota e o emissor com
  os dois menus abertos a 768 px.
- [x] **Front (F8, 03/12/2026):** "Devolver" a partir da NF-e emitida, pela emissão desta tela (detalhe em
  [devolucao-a-partir-do-documento.md](devolucao-a-partir-do-documento.md)).
- [ ] **Front (F10):** permissão por tarefa no lugar de `issue_edit` (inutilização); cancelar e carta de correção já
  pedem `nfe_edit` (presunção 14, 04/12/2026) e alterar tributação na nota já pede `nfe_tax_edit` (07/12/2026).
- [x] **Front (29/12/2026):** alinhamento ao front oficial (total a receber, vínculos, guia, origens, complementar).
- [ ] **Front (navegador):** conferir os passos 15 a 18.
- [ ] **Front:** ler os vínculos exigidos do cadastro da Operação quando ele tiver os campos (PF6-18).
- [ ] **Front (navegador):** conferir a ficha em abas, a origem ~~"Da exceção" e~~ "Do grupo", o aviso do rateio sem
  categoria, o vazio guiado da lista e o Faturista cancelando (passos 3, 13 e 14).
- [ ] **Front:** data de saída nas notas de exemplo (hoje aparece "—" em "Destinatário e transporte").
- [ ] **Backend:** recusar a alteração de tributação na nota para quem não tem `nfe_tax_edit` (o simulador não
  confere; PF6-16) e resolver ~~a exceção fiscal e~~ o grupo na ordem da tributação.
- [ ] **Backend:** emissão com a ordem da tributação e a origem de cada valor, pré-validação igual à da transmissão,
  rejeição explicada, eventos e inutilização (rota nova), DANFE, XML e comprovantes, título a receber com o rateio na
  autorização, histórico da nota; cálculo do ICMS desonerado (PF6-3).
- [ ] **Especialista fiscal:** prazos e condições legais dos eventos antes de virarem aviso (ESP-17, regra 8); PF6-3 e
  PF6-4.
- [x] ~~**Front (navegador):** conferir os passos dos ajustes de 18 a 21/12 (selo "Inativa", origens novas, bloco
  IBS/CBS e pendências longas)~~ — conferido em 22/12/2026 a 1440 px (nota da "Venda de soja" inativa e nota do
  emissor de GO com pendência).
- [ ] **Front (casca da ficha):** no `RecordHeader` da nota a 1440 px com o menu secundário aberto, "ICMS" e "Última
  alteração" quebram para uma segunda linha solta; rever o resumo do cabeçalho (fora dos ajustes fiscais).
- [ ] **Backend:** motor de tributação real na nota (IBS/CBS por item, fonte e origem da regra, pendências) e a
  alíquota de PIS/COFINS do emissor; o simulador só demonstra.
- [ ] **Front:** quando o cadastro do emissor do protótipo ganhar "Alíquota padrão de PIS (%)" e "de COFINS (%)"
  (tela 3), o simulador da nota deve lê-las de lá em vez da tabela própria (`ISSUER_PIS_COFINS`).

**Pendência de decisão (dono, 22/12/2026):** selo "Inativa" na Operação gravada fora da lista (decisão de UX deste
front; o oficial mantém a opção sem selo).

**Pendências de decisão:** ~~PF6-8 (dono);~~ PF6-3 e PF6-4 (especialista fiscal); as demais (PF6-6, PF6-7, PF6-9, PF6-10,
PF6-12 a PF6-16) são revisáveis. PF6-1 decidida em 04/12/2026 (presunção 14); PF6-2 e PF6-5 e a entrada da exceção
fiscal na nota, decididas em 07/12/2026. Da análise do protótipo de 07/12/2026, ficam sem implementar, à espera de
decisão:

- Funrural/Senar na NF-e de venda (alíquota por tipo, sub-rogação, texto na mensagem, título pelo líquido) — especialista fiscal.
- ICMS por destino: regra por UF com dentro × fora do estado, percentual de diferimento e redução de base — especialista fiscal.
- Produtor pessoa física × jurídica no emissor (muda PIS/COFINS, Funrural e reforma) — especialista fiscal.
- Transporte da carga: transportador, placa, peso bruto e líquido, vínculo com o romaneio — dono e especialista fiscal.
- ~~Nota complementar (Q-14): venda a fixar e complemento de preço ou peso — especialista fiscal (leiaute).~~ Substituída
  em 29/12/2026 (front oficial): a tela existe; o leiaute do XML segue com a API.
- ~~GTA no grupo agropecuário da NF-e (Q-34 ampliada) — especialista fiscal.~~ Substituída em 29/12/2026 (front oficial).
- Destinatário contribuinte × não contribuinte (Q-03; quatro cenários, DIFAL) — especialista fiscal.
- Consumo da própria produção sem NF-e e barter (item 7 da análise; D-17, Q-13) — dono.
- ~~"Natureza de Operação" nos repasses (item 17 da análise; PF6-11): renomear junto com o porte, numa UT só de vocabulário — dono.~~
  Substituída em 29/12/2026 (front oficial): renomeado para "Operação".

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 03/12/2026 | (commit da onda F6 fiscal) | Doc novo: NFe Emitidas no protótipo (lista, nota por intenção, pré-validação C-06, painel lateral, emissão na tela, rejeição e SEFAZ fora do ar, rascunho e duplicar, valor alterado com motivo, financeiro e rateio, C-09), eventos (cancelar, carta de correção) e inutilização na lista e no emissor, simulador e premissas PF6-1 a PF6-12 |
| 03/12/2026 | (commit da onda F8 fiscal) | "Devolver" na NF-e autorizada com saldo (não na cancelada; não para o Contador); devolução na lista abrindo a tela da devolução; resumo da emissão com a nota de origem e o IPI; caixa da F8 marcada em "A fazer" |
| 03/12/2026 | (commit da onda F9 fiscal) | Nota de teste do assistente de implantação pelo mesmo simulador, sem título a receber (PF9-7); rejeição nova pela inscrição estadual do emissor (`issuer_ie`); lista por contratante de demonstração |
| 03/12/2026 | (commit da onda F10 fiscal) | `?campo=rejeicao` (aviso do sino da nota rejeitada) leva ao item ou ao destinatário a corrigir; `demoRejectedNfes` no simulador para o sino |
| 03/12/2026 | (commit da rodada final fiscal) | Abas da nota sem espremer em 768 px: cada aba guarda a largura do rótulo e a lista de abas rola na horizontal (recipe `tabs` do tema, `src/styles/recipes/tabs.ts`); DANFE e XML conferidos no navegador |
| 04/12/2026 | (commit das presunções) | Presunção 6: tributação só da Operação (UF do emissor) e do produto, sem "Da exceção"; presunção 12: rateio da receita sem "Venda de grãos" automática (PF6-5 decidida); presunção 14: Faturista cancela e faz carta de correção com `nfe_edit`, inutilização segue com `issue_edit` (PF6-1 decidida) |
| 07/12/2026 | (a commitar) | Melhorias da análise do protótipo: ficha da nota com cabeçalho e abas (`RecordHeader` + `RecordTabList`), contador de pendências por aba, aba que não se aplica escondida; exceção fiscal vale na nota e vence a Operação por UF, o produto e o grupo; permissão própria `nfe_tax_edit` (PF6-2 decidida); rateio sem categoria vira aviso, com a categoria sugerida pela Operação (PF6-5 decidida); vazio guiado na lista; premissas PF6-13 a PF6-16; pendências de decisão da análise listadas |
| 08/12/2026 | (branch `produto-ajustes-visuais`, a commitar) | Correção do dono: ações da nota no rodapé fixo (`ActionFooter`), não no cabeçalho: Duplicar · Devolver · Salvar rascunho · Conferir e emitir (cada um quando se aplica); "Voltar" pelo X. Regra em [rodape-e-botoes-de-acao.md](rodape-e-botoes-de-acao.md) |
| 22/12/2026 | (a commitar) | Ajustes fiscais de 18 a 21/12 (tela 16): Operação gravada e inativa continua na lista com o selo "Inativa"; origens "Do emissor" (PIS/COFINS) e "Da Operação de devolução" no kit e no painel fiscal; bloco IBS/CBS por item (fontes "Parâmetro da Operação", "Parâmetro do CFOP", "Padrão da empresa"); pendências do motor com as frases do oficial (`taxEngineWarnings.ts`) na peça nova `PendencyList`; simulador com IBS/CBS, pendências e nota com Operação inativa |
| 22/12/2026 | (a commitar) | Refino (tela 16): lista de Operações da NF-e sem as de serviço e frete (recorte `nfe_out` do oficial), conferência no navegador |
| 22/12/2026 | (varredura de interface, a commitar) | Bloco IBS/CBS do item (`prototype/NfeItemIbsCbsSection.tsx`): nível, fonte, dono da regra e ano da alíquota saem da tabela e vão para a dica do título; sai o selo "Ainda não obrigatório para você" (a seção recolhida já diz). Pendências do cálculo com frases curtas (`taxWarnings`, 3 idiomas). Parcelas do formulário antigo: "A soma das parcelas pode diferir do total em centavos." (sem "comportamento do legado"; também em Contas a receber). |
| 22/12/2026 | (revisão visual das capturas, a commitar) | Visualizar da ficha antiga (`NfeDetalhe.tsx`): o título passa a dizer o que é o registro ("Nota Fiscal Emitida <código>"). |
| 29/12/2026 | (a commitar) | Alinhamento ao front oficial: tela "NF-e complementar"; total a receber com a regra de 2027 e "Redistribuir parcelas"; resumo com IPI, IBS e CBS; vínculos exigidos, tipo da nota de débito ou crédito, forma de pagamento, pesos e guia; nota a partir de Venda, Venda de animais, baixa e pesagem, com o financeiro travado quando a origem já gerou; ajuste do item ampliado; a exceção fiscal sai da nota; nomes ("Operação", "Pagamento e frete", "Informações complementares", "Conferir"); PF6-8 e PF6-11 substituídas; premissas PF6-17 a PF6-19 |
| 30/12/2026 | (a commitar) | Regras de 2027 a partir de 01/03/2027, com CBS de 10,4%, como na API oficial (antes, 01/01/2027 e 8,8%); sai a origem "Da exceção". |
