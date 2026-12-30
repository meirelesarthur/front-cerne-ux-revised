# Entrega futura e simples remessa

Atualizado em 29/12/2026 · Status: protótipo (não portar; atrás de `FISCAL_PROTOTYPE`) + regra pura (portável)

Relacionados: [nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md) (a entrega futura e a remessa
são lançadas na conferência da F7), [documentos-recebidos.md](documentos-recebidos.md) (de onde as notas são lançadas),
[kit-fiscal.md](kit-fiscal.md) (C-17, C-16, C-05), [devolucao-a-partir-do-documento.md](devolucao-a-partir-do-documento.md)
(a outra metade da onda), [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md) (Operações de entrega
futura e de remessa), [fiscal-fila-de-producao.md](fiscal-fila-de-producao.md) (onda F8)

> Fontes (fora deste repositório): Doc. 2 v1.6, T-27 e T-13; ESP-20 (regras 1 a 10, aceites 1 a 6; a regra 10 e a
> segunda frase da 7 ficam em "A fazer", e a 6 é parcial); ESP-01 (aceite 3, na parte da remessa); hipótese H-14;
> premissa Q-06; fluxo F-12. O texto deles não é repetido aqui.

## Regras vigentes

**Como no front oficial (29/12/2026).**

- A tela continua (o oficial também tem, em Administrativo › Estoque, logo depois de "DFe Recebidas").
- **10 notas por página**, com "Anterior", "Próxima" e "Página 1 de 2"; até 10 notas, nada disso aparece. Trocar a
  situação, um filtro ou a busca volta à primeira página. A contagem do título é a de todas as páginas.
- **Remessa estornada** fica no histórico da nota, riscada, seguida de "(estornada em 06/08/2026)", e não conta no
  recebido.
- **"Limpar filtros"** aparece quando há fornecedor, produto ou safra escolhidos.

**Protótipo, onda F8 (03/12/2026; ESP-20).** Sem a flag, o item de menu e a rota não existem e a nota de entrada é a da
F7 sem entrega futura.

**Na nota de entrada (conferência da F7)**

- A Operação do item vem do CFOP do documento quando não há linha de ordem: final 922 é a entrega futura; 116 e 117, a
  simples remessa (PF8-5). Continua editável.
- **Entrega futura:** o item não pede armazém e diz "A receber pelas remessas". Confirmar gera o título a pagar com as
  parcelas, não mexe no estoque e abre o saldo a receber por item; a confirmação diz "1 item fica a receber pela entrega
  futura (R$ …). O título a pagar nasce agora; o estoque não muda." A nota lançada diz "Abriu o saldo de entrega futura"
  e mostra a C-17 (comprado, recebido, saldo) com "Ver saldo de entrega futura" (regra 1; aceite 1).
- **Simples remessa:** o item pede a entrega futura; o sistema propõe a do mesmo fornecedor e do mesmo produto com saldo
  ("Proposta", com a explicação na dica), e a pessoa troca por outra com saldo (regra 2). A seção "Entrega futura" mostra
  a C-17 da entrega escolhida com a coluna "Esta remessa". Confirmar entra no estoque e baixa o saldo, sem título novo:
  "Baixa 60 SC de Soja TMG 7063 do saldo da NF-e 8801 · Série 1. Nenhum título novo." e "Esta nota não gera valor a
  pagar." (regras 4 e 9; aceite 2).
- Remessa acima do saldo ou sem entrega futura com saldo é bloqueada (C-16, com o motivo e o próximo passo): "A remessa
  de 70 SC de Soja TMG 7063 passa do saldo de 60 SC da NF-e 8801 · Série 1." ou "Não há entrega futura com saldo de
  Soja TMG 7063 deste fornecedor." A mesma conferência roda no simulador, com a mesma frase (regra 3; aceites 3 e 4;
  H-14).
- O saldo nunca fica negativo; saldo zero conclui a entrega futura; remessa parcial mantém o saldo aberto (regras 5 e 7;
  aceite 5).
- O histórico da nota registra "Abriu o saldo de entrega futura" e "Baixou o saldo da entrega futura NF-e …".
- **Safra (decisão do dono, 04/12/2026 (presunção 16)):** a nota de entrega futura tem o campo "Safra", escolhido pela
  pessoa entre as safras da NF-e (FE-40), na seção "Entrega futura"; ~~opcional, como na NF-e~~ (substituída em
  07/12/2026 pela regra abaixo). A safra escolhida vai para o saldo de entrega futura. Substitui a safra pela data de
  emissão (PF8-7, riscada abaixo).
- **Safra obrigatória no insumo (decisão do dono, 07/12/2026):** a entrega futura de **insumo** (tipo de produto
  fiscal "insumo": adubo, semente, defensivo) exige a safra, porque a compra antecipada vai para o custo da safra;
  sem ela, o custo cairia na safra errada. Recusa: "Falta a safra da entrega futura de {produto}." com o próximo
  passo "Escolha a safra…". Nos outros tipos de produto a safra segue opcional. A entrega futura **sem ordem de
  compra continua permitida** (PF8-6, confirmada).

**Saldo de entrega futura (T-27)**

- Item "Entrega futura" em Administrativo › Estoque, depois de "DFe Recebidas" (só com a flag; D-14 segue aberta para o
  lugar definitivo).
- **Lista no padrão das outras (decisão do dono, 07/12/2026):** título com a contagem e, numa linha só, a busca (por
  nota, fornecedor, produto ou safra), o botão "Filtros" (abre fornecedor, produto e safra e mostra quantos estão
  aplicados) e o seletor da situação. ~~O seletor de situação e os três filtros ficavam soltos, sem a barra da
  lista.~~ Substituída em 07/12/2026.
- **Estado vazio guiado (decisão do dono, 07/12/2026):** sem nenhuma entrega futura lançada e sem filtro, a tela diz o
  que a lista guarda e oferece "Lançar nota de entrega futura", que abre os documentos recebidos. Com filtro ou busca
  sem resultado, segue a frase "Nenhuma entrega futura encontrada".
- Visões Abertas (padrão), Concluídas, Encerradas e Todas, com as contagens; filtros por fornecedor, produto e safra (regra
  8). ~~A safra vem da data de emissão (PF8-7).~~ Substituída em 04/12/2026: a safra é a escolhida na nota de entrega
  futura e o filtro usa esse valor (decisão do dono, presunção 16); sem safra escolhida, o painel mostra "—" e a nota
  não entra no filtro por safra.
- No topo, as remessas que não acharam entrega futura com saldo, em destaque (C-16), cada uma com "Vincular" (abre a
  remessa na conferência); quem só consulta vê "Abrir a nota" (regra 3; aceite 4).
- "Saldo por fornecedor": fornecedor (com o CNPJ), notas em aberto e o que falta receber por produto — responde quanto
  falta de um fornecedor sem abrir as notas (aceite 6).
- **Termo (decisão do dono, 04/12/2026):** quem vende e entrega é o **fornecedor**, como no resto do Cerne (cadastro de
  Fornecedores, nota de entrada, Operações). ~~"Revenda" no filtro, no painel e nas mensagens~~ substituída em
  04/12/2026. "Revenda de insumos" continua sendo um tipo de fornecedor no cadastro, e "revenda" segue só no sentido de
  mercadoria comprada para revender (Compra para revenda, Venda de mercadoria; ~~Mercadoria para revenda~~ deixou de
  ser tipo de produto em 04/12/2026, presunção 5).
- Por nota: situação (Aberta, Concluída, Encerrada), "Abrir a nota", emissão, fazenda, safra, valor, a C-17 (comprado,
  recebido, saldo) e as remessas vinculadas (nota, data e quantidade). Concluída diz "todo o saldo foi recebido";
  encerrada diz quando, por quem e o motivo.
- "Encerrar saldo" (só na aberta e só com a permissão, PF8-9): confirmação simples (C-05) com a nota e o saldo que deixa
  de ser esperado e o motivo obrigatório (até 255 caracteres); sem motivo, "Informe o motivo do encerramento." A nota
  vai para "Encerradas" (regra 6).
- Contador: vê tudo, sem "Encerrar saldo".

### Premissas revisáveis (decisões abertas assumidas na F8)

Decisão do **dono** (em destaque), do **especialista fiscal** e do **financeiro** separadas; as demais são revisáveis
sem decisão nova. As premissas PF8-1 a PF8-4, PF8-8, PF8-11, PF8-12 e PF8-14 (devolução) estão em
[devolucao-a-partir-do-documento.md](devolucao-a-partir-do-documento.md).

| Código | Quem decide | Premissa | Onde mexe se mudar |
|---|---|---|---|
| PF8-6 | Decidida em 07/12/2026 | A entrega futura do fornecedor nasce sem ordem de compra (a Operação não exige ordem); com ordem, a nota casa com a linha como na F7. Decisão do dono, 07/12/2026: sem ordem permitido; safra obrigatória na entrega futura de insumo | `fiscalOperationsDemo.ts` (Operação 21), `utils/futureDeliveryBalance.ts` (`futureDeliveryHarvestProblem`) |
| PF8-15 | Revisável (07/12/2026) | "Insumo" é o tipo de produto fiscal do item (`insumo`); a nota com insumo e outro tipo pede a safra por causa do insumo; a frase cita o primeiro insumo | `utils/futureDeliveryBalance.ts` |
| PF8-16 | Revisável (07/12/2026) | A busca da lista filtra na tela o que o simulador devolveu (nota, fornecedor, produto e safra); o resumo "Saldo por fornecedor" não muda com a busca | `FutureDeliveryPage.tsx` |
| PF8-7 | Decidida em 04/12/2026 | ~~Safra pela data de emissão da nota de entrega futura, de julho a junho (05/10/2026 → Safra 2026/2027)~~. Decisão do dono, 04/12/2026 (presunção 16): a safra é escolhida na nota de entrega futura, como na NF-e | `EntryInvoicePage.tsx` (campo "Safra"), `receivedDocumentsDemo.ts`, `futureDeliveryDemo.ts` (sem `harvestOf`) |
| PF8-9 | **Dono** | Encerrar o saldo pede `invoices_edit` (comprador ou gestor de suprimentos, na ESP-20); ver o painel pede `invoices_view` | `FutureDeliveryPage.tsx`, `navigationPermissions.ts`, `src/router/index.tsx` |
| PF8-5 | **Especialista fiscal (Q-06)** | Sem linha de ordem, o CFOP do documento sugere a Operação: final 922 entrega futura; 116 e 117 simples remessa | `entryInvoiceCheck.ts` (`suggestItemOperation`, `isFutureDeliveryCfop`) |
| PF8-10 | **Financeiro (Q-06)** | O título nasce na nota de entrega futura, pelo valor inteiro, e a parte dela aparece como "Itens de estoque" (estoque a receber, fora do rateio); a remessa não gera título | `entryInvoiceCheck.ts`, `EntryPaymentSection.tsx`, `receivedDocumentsDemo.ts` |
| PF8-13 | Revisável | A remessa casa com a entrega futura pelo fornecedor e pelo nome do produto; havendo mais de uma com saldo, a mais antiga é a proposta | `utils/futureDeliveryBalance.ts` (`deliveriesFor`, `proposeFutureDelivery`) |

## O que mudou

**Front oficial, 29/12/2026 (não portar: o oficial já tem).**

- **Tela:** `FutureDeliveryPage.tsx` com a paginação (`PER_PAGE`, sobre o que a busca deixou), "Limpar filtros" e a
  remessa estornada riscada; teste novo `FutureDeliveryPage.test.tsx`.
- **Serviço e simulador:** `reversed_at` em `FutureDeliveryShipment` (`futureDeliveryService.ts`);
  `demoSeedReversedShipment` em `futureDeliveryDemo.ts`, chamada pela semente de `receivedDocumentsDemo.ts`: a NF-e
  30090 tem a remessa NF-e 30117 (15 t) estornada, com o recebido em zero.
- **Textos:** `futureDelivery.pagination`, `filters.clear` e `card.shipmentReversed`, nos 3 idiomas e no tipo.

**Decisões de 07/12/2026 (não portar a tela e o simulador; a regra pura é portável).**

- **Lista:** `src/pages/Fiscal/EntregaFutura/prototype/FutureDeliveryPage.tsx` passa a compor `ListToolbar` (busca,
  "Filtros" com a contagem e o `ViewSelect` da situação em `actions`) e `GuidedEmptyState` (C-08) no vazio sem filtro;
  os três `Select` aparecem ao abrir "Filtros" ou quando há filtro aplicado.
- **Safra do insumo, regra pura:** `src/utils/futureDeliveryBalance.ts` ganha `futureDeliveryHarvestProblem` (os itens
  de insumo sem safra) e `harvestRequiredText` (a frase), com teste em `futureDeliveryBalance.test.ts`.
- **Safra do insumo, simulador:** `src/mocks/dev-api/handlers/futureDeliveryDemo.ts` ganha
  `demoFutureDeliveryHarvestRefusal` (a recusa, com a frase da tela) e aceita `product_type` nos itens de
  `OpenFutureDeliveryInput`; teste em `futureDeliveryDemo.test.ts` (inclui que toda entrega futura da semente tem
  safra). **Falta ligar** a recusa na confirmação da nota de entrada (`receivedDocumentsDemo.ts`, antes de
  `demoOpenFutureDelivery`) e o erro no campo "Safra" de `EntryInvoicePage.tsx`: ver "A fazer".
- **Textos:** `futureDelivery.searchPlaceholder`, `empty.action` e `blocks.harvestRequired` nos 3 idiomas e no tipo
  (`languageFutureDelivery.ts`, `module-future-delivery`).

**Presunção 16 (04/12/2026; não portar): safra escolhida.**

- **Nota de entrada:** `EntryInvoicePage.tsx` (edição mínima) — na seção "Entrega futura", o `Select` do kit "Safra"
  ("Selecione a safra") quando a nota tem item de entrega futura; em leitura, a safra no `DetailGrid` ("—" sem safra).
- **Regra pura:** `src/utils/futureDeliveryBalance.ts` perde `harvestOf` (o cálculo de julho a junho) e o teste dele.
- **Serviço e simulador (não portar):** `receivedDocumentsService.ts` — `harvest` no rascunho (`EntryDraft`) e
  `harvests` nas opções; `receivedDocumentsDemo.ts` — as safras da NF-e nas opções (`demoHarvests`, de `nfeDemo.ts`),
  a safra do rascunho vai para a entrega futura, e as sementes 8801 e 30090 são lançadas com Safra 2026/2027 e Safra
  2025/2026; `futureDeliveryService.ts` e `futureDeliveryDemo.ts` — `harvest` pode ser vazio e o filtro usa a escolhida.
  `FutureDeliveryPage.tsx` mostra "—" sem safra.
- **Textos:** `receivedDocuments.entry.delivery.harvest` e `harvestPlaceholder` ("Safra", "Selecione a safra";
  "Harvest", "Select the harvest"; "Zafra", "Seleccione la zafra") nos 3 idiomas e no tipo.

**Onde fica:** Administrativo › Estoque › Entrega futura — `/administrativo/entrega-futura` (item novo no menu, só com a
flag). A entrega futura e a remessa são lançadas em Doc. Fiscal / Entrada (`/administrativo/doc-fiscal/novo?documento=…`).

| Tela | O que a pessoa vê |
|---|---|
| Saldo de entrega futura | `PageHeader` com a contagem; ~~`ViewSelect` e três `Select` soltos~~ (substituída em 07/12/2026) `ListToolbar` com a busca, "Filtros" (fornecedor, produto, safra) e o `ViewSelect` (Abertas, Concluídas, Encerradas, Todas); vazio guiado (`GuidedEmptyState`) sem nenhuma entrega futura; C-16 das remessas sem entrega futura com "Vincular"; "Saldo por fornecedor" (`SimpleTable`); uma `FormSection` por nota com `StatusTag`, "Abrir a nota", "Encerrar saldo", `DetailGrid`, C-17 e as remessas |
| Encerrar saldo | C-05 simples com a nota, o saldo e o motivo (`Textarea`) |
| Nota de entrada · entrega futura | Destino "A receber pelas remessas", sem armazém; confirmação com o título e "o estoque não muda"; depois, a seção "Entrega futura" com a C-17 e "Ver saldo de entrega futura" |
| Nota de entrada · remessa | Campo "Entrega futura" no item, com "Proposta"; seção "Entrega futura" com a C-17 e a coluna "Esta remessa"; confirmação com a baixa do saldo e "Nenhum título novo"; C-16 acima do saldo ou sem entrega futura |

- **Tela nova (não portar):** `src/pages/Fiscal/EntregaFutura/prototype/FutureDeliveryPage.tsx`.
- **Telas tocadas (não portar):** `Invoices/prototype/EntryInvoicePage.tsx` (seção "Entrega futura", confirmação,
  linha do lançamento, histórico, recusas) e `EntryItemDetail.tsx` (destino da entrega futura e o campo da entrega
  futura na remessa).
- **Menu e rota (só com a flag):** `src/config/v2/navigationTree.ts` (`adm-est-ent`, depois de `adm-est-dfe2`),
  `navigationPermissions.ts` (`invoices_view`), `src/router/index.tsx`.
- **Kit:** nenhuma peça nova; usados `ItemBalance` (C-17), `BlockNotice` (C-16), `ProportionalConfirmDialog` (C-05),
  `PageHeader`, `ViewSelect`, `Select`, `FormSection`, `DetailGrid`, `SimpleTable`, `StatusTag`, `Badge`, `HintIcon`,
  `Textarea`, `ContainerGrid`.
- **Regra pura (portável, com teste):** `src/utils/futureDeliveryBalance.ts` (saldo por item nunca negativo; conclusão
  no saldo zero; entrega futura do fornecedor e do produto; proposta; conferência da remessa; encerramento com motivo e
  permissão; a frase de cada recusa; ~~safra~~ saiu em 04/12/2026, presunção 16) com `futureDeliveryBalance.test.ts`.
- **Conferência do protótipo (não portar):** `src/pages/Fiscal/prototype/entryInvoiceCheck.ts` ganhou a entrega futura e
  a remessa (Operação pelo CFOP, item a receber sem armazém, remessa com a entrega proposta, recusas), com 5 testes
  novos em `entryInvoiceCheck.test.ts`.
- **Serviço do protótipo (não portar):** `src/pages/Fiscal/prototype/futureDeliveryService.ts` (lista e encerramento);
  `receivedDocumentsService.ts` (as entregas futuras do fornecedor no detalhe do documento).
- **Simulador (não portar):** `src/mocks/dev-api/handlers/futureDeliveryDemo.ts` (rotas `/prototype/future-deliveries`)
  com `futureDeliveryDemo.test.ts`; `receivedDocumentsDemo.ts` (013 NF-e 8801, entrega futura de 100 SC de soja da
  AgroVale, lançada; 014 NF-e 8834, remessa de 40, lançada; 015 NF-e 8862, remessa de 70, a lançar; 016 NF-e 8875,
  remessa de 60, a lançar; 017 NF-e 8851, 20 SC de milho sem entrega futura; 018 NF-e 8890, entrega futura de 50 SC de
  milho, a lançar; 019 NF-e 30090, entrega futura de 40 t de NPK da Campo Forte, Safra 2025/2026, em aberto — as
  lançadas da semente passam pela mesma confirmação da tela); `fiscalOperationsDemo.ts` (Operações 21 "Compra de
  insumos para entrega futura", sem ordem, e 22 "Recebimento de insumos de entrega futura");
  `operationPackageData.ts` (uso das Operações novas). CNPJ inventados; nenhum dado real.
- **Textos:** módulo novo `futureDelivery` (`languageFutureDelivery.ts` nos 3 idiomas, tipo `module-future-delivery`,
  registrado nos índices); `receivedDocuments.entry.delivery` (campo, destino, proposta, coluna, confirmação, linhas do
  lançamento e histórico); "Entrega futura" em `languageSidebar` e `languageSidebarDescriptions`.

## Como validar

`yarn dev` com `VITE_DEV_MOCKS=true`; login `responsavel.fiscal@cerne-demo.test` ou `contador@cerne-demo.test`
(qualquer senha). O simulador volta ao começo quando a página é recarregada: navegue pelo menu, sem recarregar.

1. Administrativo › Estoque › Entrega futura (depois de "DFe Recebidas"): 2 abertas — NF-e 8801 da AgroVale (100 SC,
   recebido 40, saldo 60, com a remessa 8834) e NF-e 30090 da Campo Forte (40 t de NPK, Safra 2025/2026). "Saldo por
   fornecedor": AgroVale 60 SC de Soja TMG 7063; Campo Forte 40 t de NPK 08-28-16. No topo, a remessa 8851 (20 SC de milho)
   em destaque, com "Vincular".
2. "Encerrar saldo" na 30090 sem motivo: "Informe o motivo do encerramento."; com o motivo, a nota sai das abertas e
   aparece em "Encerradas" com quando, quem e o motivo.
3. Doc. Fiscal / Entrada › NF-e 8875 (remessa de 60): a entrega futura 8801 vem "Proposta"; a C-17 mostra 100, 40, 60 e
   "Esta remessa" 60. Confirmar: "Baixa 60 SC … Nenhum título novo."; a nota lançada mostra recebido 100 e "Sem saldo".
   "Ver saldo de entrega futura": a 8801 está em "Concluídas", com as duas remessas.
4. NF-e 8862 (remessa de 70) num estado novo: "Confirmar entrada" mostra "… passa do saldo de 60 SC …"; depois do passo
   3, "Não há entrega futura com saldo …", e a 8862 aparece no destaque do painel.
5. NF-e 8890 (entrega futura de 50 SC de milho): "A receber pelas remessas"; na seção "Entrega futura", escolher a
   safra em "Safra"; Confirmar: "… O título a pagar nasce agora; o estoque não muda."; a nota lançada mostra "Abriu o
   saldo de entrega futura. Título CP-xxxx …" e a safra escolhida; no painel, a 8890 aparece no filtro dessa safra.
6. Com `contador@cerne-demo.test`: o painel sem "Encerrar saldo" e com "Abrir a nota" no lugar de "Vincular".
7. Com `VITE_FISCAL_PROTOTYPE=false`: sem o item de menu e sem a rota.
8. (07/12/2026) No painel: a busca "agrovale" deixa só a NF-e 8801; "Filtros" abre fornecedor, produto e safra e o
   botão mostra quantos estão aplicados; a situação troca no seletor da mesma linha. Busca sem resultado: "Nenhuma
   entrega futura encontrada".
9. (07/12/2026) Com `implantacao@cerne-demo.test` (contratante novo, sem notas): "Nenhuma compra com entrega futura em
   aberto" com "Lançar nota de entrega futura", que abre DFe Recebidas.
10. (07/12/2026) Safra do insumo: coberta pelos testes (regra pura e recusa do simulador); na tela da nota de entrada
    ainda não aparece (ver "A fazer").

11. (29/12/2026) Na NF-e 30090, "Remessas vinculadas" mostra a NF-e 30117 riscada, com "(estornada em 06/08/2026)", e o
    recebido segue 0. A paginação só aparece com mais de 10 notas (a semente tem 2 abertas): coberta pelo teste
    `src/pages/Fiscal/EntregaFutura/prototype/FutureDeliveryPage.test.tsx`.

Testes: `npx vitest run src/utils/futureDeliveryBalance.test.ts src/mocks/dev-api/handlers/futureDeliveryDemo.test.ts
src/pages/Fiscal/prototype/entryInvoiceCheck.test.ts src/mocks/dev-api/handlers/receivedDocumentsDemo.test.ts
src/mocks/dev-api/handlers/operationFiscalDemo.test.ts` e `npx tsc --noEmit -p .`, verificados em 03/12/2026. Em
04/12/2026 (presunção 16), os mesmos passam (a safra das sementes vem da escolha, o filtro por safra segue igual) e o
`tsc` sai vazio; o campo "Safra" da nota de entrada não foi conferido no navegador.

Conferido no navegador em 03/12/2026 (flag ligada, 1366 px): passos 1 a 6. Na rodada final fiscal (03/12/2026): os
filtros por fornecedor, produto e safra um a um, a visão "Todas", a Faturista e o Contador sem as ações, as telas em 768 px
e no celular, e o passo 7 (flag desligada: sem o item de menu).

Em 07/12/2026 (lista no padrão, vazio guiado e safra do insumo): testes novos em `futureDeliveryBalance.test.ts` e
`futureDeliveryDemo.test.ts`; `tsc` e testes rodados pela sessão que integra as mudanças do dia; os passos 8 e 9 não
foram conferidos no navegador (o passo 9 supõe que o contratante novo não tem entrega futura).

## A fazer

- [x] **Front (F8, 03/12/2026):** painel do saldo de entrega futura, entrega futura e remessa na nota de entrada,
  remessa sem entrega futura em destaque, encerramento com motivo.
- [ ] **Front:** cancelar uma remessa lançada devolve o saldo (ESP-20, regra 7; a nota lançada ainda não tem
  cancelamento); o encerramento numa linha do "Histórico" da nota (hoje fica na própria entrega futura, com quem, quando
  e o motivo) (regra 6); a marca "remessa" da DF-e como ponto de partida do vínculo (regra 10; hoje o vínculo parte do
  CFOP, PF8-5).
- [ ] **Front (navegador):** conferir o campo "Safra" na nota de entrega futura e o filtro do painel (presunção 16).
- [x] **Front (07/12/2026):** lista com `ListToolbar`, vazio guiado, regra pura e recusa do simulador da safra
  obrigatória no insumo.
- [x] **Front (07/12/2026):** safra obrigatória do insumo ligada na nota de entrada: `receivedDocumentsDemo.ts` chama
  `demoFutureDeliveryHarvestRefusal` antes de gravar (com o `product_type` de cada item) e `EntryInvoicePage.tsx`
  marca o campo "Safra" como obrigatório, mostra o erro nele e avisa ao confirmar, com a mesma frase
  (`futureDelivery.blocks.harvestRequired`). Teste em `futureDeliveryDemo.test.ts` (a entrega futura de milho híbrido
  sem safra é recusada; com a safra, lança).
- [x] **Front (29/12/2026):** paginação, "Limpar filtros" e remessa estornada riscada, como no oficial.
- [ ] **Front (navegador):** conferir os passos 8, 9 e 11.
- [ ] **Backend:** safra da nota de entrega futura (escolhida; obrigatória quando há item de insumo, decisão de 07/12/2026) gravada com o saldo; saldo a receber por item na API, vínculo remessa × entrega futura, baixa e conclusão, recusa acima do
  saldo também ao gravar, encerramento com motivo e histórico, painel por fornecedor com filtros.
- [ ] **Especialista fiscal e financeiro:** PF8-5 e PF8-10 (Q-06); entrega futura na venda e barter ficam fora.

**Pendências de decisão:** o vazio guiado com "Lançar nota de entrega futura" (decisão do dono, 07/12/2026) e a busca
não existem no oficial: ficaram até o dono decidir (29/12/2026); PF8-9 (dono; PF8-7 decidida em 04/12/2026, presunção 16; PF8-6 e a safra decididas em
07/12/2026: sem ordem permitido, safra obrigatória no insumo); PF8-5 (especialista fiscal, Q-06: o CFOP que sugere a
Operação não vira regra sem ele); PF8-10 (financeiro, Q-06); D-14 (lugar do item no menu, junto da Central de
configurações; não implementado); barter como compra com entrega futura + venda para entrega futura, na fase 2, e
consumo da própria produção sem NF-e (D-17/Q-13, análise de 07/12/2026, item 7; não implementado); PF8-13, PF8-15 e
PF8-16 são revisáveis.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 03/12/2026 | (commit da onda F8 fiscal) | Doc novo: saldo de entrega futura no protótipo (item de menu, visões, filtros, resumo por revenda, nota com C-17 e remessas, remessa sem entrega futura em destaque, encerrar com motivo), entrega futura e remessa na nota de entrada (título sem estoque; estoque sem título; recusas acima do saldo e sem entrega futura), simulador e premissas PF8-5 a PF8-7, PF8-9, PF8-10 e PF8-13 |
| 03/12/2026 | (commit da rodada final fiscal) | Telas estreitas: os filtros ficam em até 3 colunas com largura mínima (`fitColumns` do kit, `FutureDeliveryPage.tsx`), os dados da nota no painel em até N colunas (`DetailGrid`) e as ações do cabeçalho descem quando não cabem (`FormContainer`); filtros, visões, Faturista, Contador, 768 px, celular e flag desligada conferidos no navegador |
| 04/12/2026 | (commit do termo fornecedor) | Decisão do dono: "revenda" vira "fornecedor" no filtro, no painel "Saldo por fornecedor" e nas mensagens (encerrar saldo, remessa sem entrega futura, remessa acima do saldo), nos 3 idiomas (`languageFutureDelivery.ts`), e nos comentários, mocks e testes; "Revenda de insumos" (tipo de fornecedor) e "revenda" no sentido de mercadoria para revender ficam |
| 04/12/2026 | (commit das presunções) | Presunção 16: safra escolhida na nota de entrega futura (campo "Safra", como na NF-e), sem o cálculo de julho a junho (`harvestOf` removido; PF8-7 decidida); o filtro usa a safra escolhida; passo 5 |
| 07/12/2026 | (a commitar) | Decisões do dono de 07/12/2026: lista no padrão (`ListToolbar` com busca, "Filtros" e o seletor de situação) e estado vazio guiado (`GuidedEmptyState`); safra obrigatória na entrega futura de insumo (regra pura `futureDeliveryHarvestProblem` e recusa do simulador `demoFutureDeliveryHarvestRefusal`, com testes; falta ligar na nota de entrada); PF8-6 decidida (sem ordem permitido); premissas PF8-15 e PF8-16; textos novos nos 3 idiomas; pendências do especialista, D-14 e barter listadas |
| 29/12/2026 | (a commitar) | Como no front oficial: 10 notas por página, "Limpar filtros" e remessa estornada riscada com a data; semente da 30090 com a remessa 30117 estornada; passo 11 |
