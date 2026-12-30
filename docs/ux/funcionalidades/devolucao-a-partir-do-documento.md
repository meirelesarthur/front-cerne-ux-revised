# Devolução a partir do documento

Atualizado em 29/12/2026 · Status: protótipo (não portar; atrás de `FISCAL_PROTOTYPE`) + acréscimo na C-17 do kit e
regra pura (portáveis)

Relacionados: [nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md) ("Devolver" na nota lançada),
[documentos-recebidos.md](documentos-recebidos.md) ("Devolver" no documento lançado), [nfe-emissao.md](nfe-emissao.md)
("Devolver" na NF-e autorizada; a emissão é a da F6), [kit-fiscal.md](kit-fiscal.md) (C-17 com a coluna de entrada,
C-01, C-05, C-09, C-16), [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md) (Operações que desfazem a
origem), [entrega-futura.md](entrega-futura.md) (a outra metade da onda), [fiscal-fila-de-producao.md](fiscal-fila-de-producao.md)
(onda F8)

> Fontes (fora deste repositório): Doc. 2 v1.6, T-14; ESP-16 (regras 1 a 8 e 10, aceites 1 a 7; a regra 9, nota
> complementar, fica fora pela Q-14); ESP-03 (aceite 4); ESP-01 (aceite 3, na parte da devolução); hipótese H-09; fluxo
> F-06. O texto deles não é repetido aqui.

## Regras vigentes

**Protótipo, onda F8 (03/12/2026; ESP-16).** Sem a flag, as rotas da devolução não existem e nenhuma tela mostra
"Devolver". Não há item de menu: a devolução começa sempre num documento de origem.

**Alinhamento ao front oficial (29/12/2026)**

- **Devolução em digitação.** "Conferir e emitir" grava a devolução antes de abrir o resumo; ela fica "Em digitação",
  sem número, com endereço próprio (`?devolucao=<uuid>`), e pode ser reaberta em "Devoluções emitidas" ("Abrir"). O
  número sai só na transmissão. Gravada, a Operação e o parceiro ficam só para leitura; quantidades, motivo, frete e
  observação mudam com "Salvar". Depois de enviada, nada muda.
- **A devolução em digitação reserva o saldo** da origem: outra devolução só pega o que sobra. Ao reabrir, a tela não
  conta a reserva da própria devolução.
- **Painel "Estoque e título"** (aba Itens, na devolução gravada): os itens que saem do estoque (compra) ou voltam para
  ele (venda), o título da origem com as parcelas compensadas e o crédito que sobra. Some enquanto há mudança por
  gravar. Depois da autorização, mostra o que foi feito.
- **Efeitos da autorização:** na compra, as parcelas em aberto do título são compensadas da última para a primeira, sem
  passar pelo banco, e o que exceder vira "Crédito por devolução"; na venda, o título a receber é abatido e o que
  exceder é crédito a tratar. Cancelar a devolução desfaz os dois (estoque e título), e o resumo do cancelamento diz
  cada efeito.
- **Trocar o parceiro** pede motivo de 15 a 255 caracteres (antes, só não podia ser vazio).
- **"Devolver" continua nos três lugares**, como no oficial: nota de entrada lançada, menu da linha do documento
  recebido e NF-e autorizada.
- A complementar não é devolvida por esta tela.

**Decisões do dono de 07/12/2026**

- **Ficha com cabeçalho e abas** (o padrão da ficha do Produto): no cabeçalho, o tipo (compra ou venda), "Devolução
  da NF-e …", a situação da nota de origem, o parceiro, a emissão, a Operação e o total da devolução, a última
  devolução emitida e as ações "Voltar" e "Conferir e emitir", sempre visíveis. Abas: **Itens** (Operação e parceiro,
  itens a devolver e impostos) · **Dados da nota** (frete, motivo e observação; só para quem emite) · **Devoluções
  emitidas** (só quando a nota já tem devolução) · **Nota de origem**. Cada aba mostra quantos erros tem; "Conferir e
  emitir" com problema abre a primeira aba com erro. Nenhuma aba aparece vazia.
- **Cancelar a devolução pede `nfe_edit`**, a mesma permissão do cancelamento da NF-e (D-42): a Faturista cancela as
  duas. A tela esconde "Cancelar devolução" de quem não tem e o simulador recusa com "Você não tem permissão para
  cancelar a devolução.". Trocar o parceiro segue com `issue_edit`.

**Onde começa**

- "Devolver" aparece na nota de entrada lançada (rodapé), no documento recebido lançado (menu de ações da linha, em DFe
  Recebidas) e na NF-e emitida autorizada (rodapé), só quando a Operação da origem tem uma Operação que a desfaz e
  ainda há saldo em algum item; e só para quem emite NF-e (PF8-1).
- Devolução de compra: `/administrativo/doc-fiscal/:invoiceId/devolver`. Devolução de venda:
  `/fiscal/nfe-emitidas/:nfeId/devolver`. Nenhuma chave de acesso nem número de item é digitado (regra 1; aceite 2).
- Origem cancelada, não lançada ou já toda devolvida abre a tela com o aviso C-16 (motivo, próximo passo e "Abrir a nota
  de origem") e sem edição; a NF-e cancelada não oferece "Devolver" (regra 1; aceite 6).

**Itens e saldo (C-17)**

- Cada item mostra o comprado (ou vendido), o já devolvido e o saldo, calculados (regra 2). A coluna "Devolver" recebe a
  quantidade, com até 3 casas (fração de embalagem). Item com saldo zero mostra "—" e a explicação na dica.
- Quantidade acima do saldo: o campo fica em erro ("Passa do saldo.") enquanto a pessoa digita, a linha sai dos
  impostos e o aviso C-16 diz o item e o saldo ("A quantidade de Herbicida pré-emergente passa do saldo de 40 UN.").
  Com 10 de 50 devolvidas, a nova devolução de 45 é recusada na tela e no simulador, com a mesma frase (aceite 1; H-09).
- Cancelar a devolução autorizada devolve o saldo à origem (regra 6; aceite 5).

**Operação e parceiro**

- A lista de Operações só traz as que desfazem a Operação da origem (devolução de compra para a compra; devolução de
  venda para a venda), com a primeira já escolhida; o CFOP vem da Operação para o destino, com "Da Operação" (C-01)
  (regra 3; aceite 3; ESP-03, aceite 4).
- O parceiro é o da origem. "Trocar parceiro" só para quem tem a permissão (PF8-2); escolhido outro parceiro, o motivo
  passa a ser obrigatório (15 a 255 caracteres desde 29/12/2026) e vai na devolução. Sem a permissão, o controle não aparece e a dica diz por quê; o simulador
  recusa a troca com a mesma frase (regra 4; aceite 7).
- O produto é sempre o da origem; a troca de produto com permissão e motivo não é oferecida nesta onda (regra 4, em
  parte; ver "A fazer").

**Impostos (C-01 "Do documento")**

- ICMS, IPI, PIS e COFINS de cada item são os da origem na proporção da quantidade devolvida, em leitura: 10 de 50
  herbicidas (R$ 12.400,00 de produtos) levam ICMS R$ 868,00, IPI R$ 620,00, PIS R$ 204,60 e COFINS R$ 942,40; o total
  da nota é R$ 13.020,00 (produtos + IPI) (regra 5; aceite 4; PF8-3).

**Motivo, transporte e emissão**

- ~~Motivo da devolução obrigatório, até 255 caracteres (PF8-4)~~; substituída em 04/12/2026 pela regra abaixo.
- Motivo da devolução opcional, até 255 caracteres; vai para a nota quando preenchido (decisão do dono, 04/12/2026
  (presunção 19)). Observação opcional; frete escolhido na lista (sem frete por padrão).
- "Conferir e emitir" roda a mesma conferência do simulador: com problema, a tela rola até o aviso C-16; sem problema,
  abre o resumo da emissão da F6 com a nota de origem, os produtos, os impostos (IPI incluído), o total e o ambiente, e
  "Transmitir" com os estados do envio (regra 10). Emissor em homologação: a faixa C-09 no topo.
- O emissor é o da fazenda do documento de origem, em leitura (PF8-8).
- A devolução autorizada entra em "Devoluções desta nota" (número, data, motivo, Operação, total e situação) e na lista
  de NF-e emitidas, onde a linha abre a tela da devolução (sem duplicar, DANFE e XML na linha).
- Cancelar a devolução: confirmação reforçada (C-05) com o resumo (a devolução, o saldo que volta à origem, que não pode
  ser desfeito), a ciência e o motivo de 15 a 255 caracteres; ~~só com a permissão dos eventos (PF8-2)~~ só com
  `nfe_edit` (substituída em 07/12/2026, ver acima).

**Quem faz o quê**

- Responsável fiscal: devolve, troca o parceiro e cancela a devolução.
- ~~Faturista: devolve; não troca o parceiro nem cancela a devolução (PF8-2). Desde 04/12/2026 (presunção 14), a
  Faturista cancela e corrige a NF-e emitida pela tela da nota; a devolução ficou como estava (pendência abaixo).~~
  Substituída em 07/12/2026: a Faturista devolve e cancela a devolução (`nfe_edit`); não troca o parceiro
  (`issue_edit`).
- Contador: vê a origem, o saldo e as devoluções, sem campos e sem ações (PF8-1).

### Premissas revisáveis (decisões abertas assumidas na F8)

Decisão do **dono** (em destaque), do **especialista fiscal** e do **financeiro** separadas; as demais são revisáveis
sem decisão nova. As premissas PF8-5, PF8-6, PF8-7, PF8-9, PF8-10 e PF8-13 (entrega futura) estão em
[entrega-futura.md](entrega-futura.md).

| Código | Quem decide | Premissa | Onde mexe se mudar |
|---|---|---|---|
| PF8-1 | **Dono** | "Devolver" só para quem tem `nfe_create` (quem emite NF-e); o Contador só lê. O mapa definitivo por tarefa é da UT-05 (F10) | `NfePage.tsx`, `ReceivedDocumentsList.tsx`, `EntryInvoicePage.tsx`, `ReturnFromDocumentPage.tsx` |
| PF8-2 | Decidida em parte em 07/12/2026 | ~~Trocar o parceiro e cancelar a devolução pedem `issue_edit` (como eram os eventos da F6 até a presunção 14, de 04/12/2026, que levou cancelar e corrigir a NF-e para `nfe_edit`), até existir a permissão própria da ESP-16 (regra 4)~~. Decisão do dono, 07/12/2026: cancelar a devolução pede `nfe_edit`. Segue aberta só a troca de parceiro, com `issue_edit` até existir a permissão própria da ESP-16 (regra 4) | `ReturnFromDocumentPage.tsx`, `returnsDemo.ts`, `returnService.ts` |
| PF8-4 | Decidida em 04/12/2026 | ~~O motivo da devolução é obrigatório (até 255 caracteres) e vai na nota~~. Decisão do dono, 04/12/2026 (presunção 19): o motivo é opcional, até 255 caracteres, e vai na nota quando preenchido | `utils/returnBalance.ts` (`returnCheck`), `ReturnFromDocumentPage.tsx` |
| PF8-3 | **Especialista fiscal** | Impostos espelhados da origem na proporção da quantidade, item a item; o IPI soma ao total da nota; a base do ICMS não aparece no resumo da devolução. A devolução que zera o saldo do item leva o que sobra dos impostos (sem resto de arredondamento) | `utils/returnBalance.ts` (`proportionalTaxes`), `NfeEmitDialog.tsx` |
| PF8-8 | **Especialista fiscal** | O emissor da devolução de compra é o da fazenda do documento de origem; o da devolução de venda é o da NF-e de origem | `returnsDemo.ts` (`sourceFacts`) |
| PF8-12 | **Especialista fiscal (ESP-16, regra 7)** | Cancelar a nota de origem depois de uma devolução: o protótipo não assume nada (a origem cancela como antes, a devolução fica como está) | `nfeDemo.ts` (cancelamento) |
| PF8-11 | Decidida pelo front oficial | ~~O crédito com o fornecedor e o abatimento do título da venda ficam fora desta onda; no protótipo, a devolução não mexe no estoque nem no financeiro~~. Substituída em 29/12/2026 (front oficial): a autorização movimenta o estoque e compensa o título; o excedente vira crédito; cancelar desfaz | `utils/returnEffects.ts`, `returnsDemo.ts` |
| PF8-15 | Revisável | No simulador, o saldo compensado do título fica guardado só na devolução: Contas a pagar e o saldo de estoque das outras telas não mudam | `returnsDemo.ts`, `payablesDemo.ts` (`demoPayableTitleOfDocument`) |
| PF8-16 | Revisável | O frete continua na devolução em digitação; o oficial não tem esse campo nesta tela | `ReturnFromDocumentPage.tsx` |
| PF8-14 | Revisável | Sem simulação de SEFAZ fora do ar nem de rejeição na devolução: a transmissão autoriza em menos de 2 segundos | `returnsDemo.ts` (`settle`) |

## O que mudou

**Alinhamento ao front oficial (29/12/2026; não portar as telas e o simulador):**

- Regra pura nova `src/utils/returnEffects.ts` (portável, com `returnEffects.test.ts`): estoque, compensação das
  parcelas, crédito e o desfazer do cancelamento. `src/utils/returnBalance.ts`: motivo da troca do parceiro de 15 a 255
  caracteres.
- `src/pages/Fiscal/Devolucao/prototype/ReturnEffectsPanel.tsx` (novo) e `ReturnFromDocumentPage.tsx` (devolução
  gravada, "Salvar", "Abrir", resumo do cancelamento).
- `src/pages/Fiscal/prototype/returnRules.ts` (`?devolucao=`) e `returnService.ts` (`saveReturn`, `transmitReturn`; sai
  `createReturn`).
- Simulador `returnsDemo.ts`: gravar em digitação (`POST` com `draft`), alterar (`PUT /:uuid`), transmitir
  (`POST /:uuid/transmit`), reserva do saldo e efeitos.
- Textos nos 3 idiomas e no tipo (`languageFiscalReturn`).

**Ficha com abas e cancelamento com `nfe_edit` (07/12/2026; não portar):**

- `src/pages/Fiscal/Devolucao/prototype/ReturnFromDocumentPage.tsx`: a tela passa a compor `RecordHeader` +
  `RecordTabList` do kit dentro de `Tabs.Root` (como `ProdutoFicha.tsx`), com `FormContainer fullBleed` e rolagem
  própria para o cabeçalho ficar fixo. ~~O rodapé saiu: "Voltar" e "Conferir e emitir" ficam no cabeçalho.~~ (Substituída em 08/12/2026: "Conferir e
emitir" no rodapé; "Voltar" é o X.) O resumo usa
  `StatusTag` (situação da origem) e `LastChange` (última devolução); o contador de erros por aba vem da mesma
  conferência (`returnCheck`): o motivo acima de 255 caracteres conta em "Dados da nota", o resto em "Itens". Os
  rótulos do contador são os do kit (`fiscalKit.record.tabErrorsOne` e `tabErrorsMany`).
- Cancelar: `canCancel = can('nfe_edit')`; `returnService.ts` (`cancelReturn` leva `can_cancel`) e
  `returnsDemo.ts` (recusa `errors.cancelPermission` antes de qualquer outra conferência).
- Textos novos nos 3 idiomas e no tipo (`languageFiscalReturn.ts`, `module-fiscal-return`): `tabs`, `header`
  (total da devolução, última devolução e as três situações da origem) e `errors.cancelPermission`.
- Teste: `returnsDemo.test.ts` (sem `nfe_edit` o cancelamento é recusado e a devolução segue autorizada).

**Presunção 19 (04/12/2026; não portar):** o campo "Motivo" deixa de ser obrigatório (`ReturnFromDocumentPage.tsx`,
sem `isRequired`); a lista "Devoluções desta nota" só mostra o motivo quando há. Regra pura `src/utils/returnBalance.ts`
sem o problema `reason` (fica só `reasonLength`, acima de 255 caracteres); o simulador `returnsDemo.ts` aceita a
devolução sem motivo pela mesma regra. Sai o texto `blocks.reason` ("Falta o motivo da devolução.") nos 3 idiomas
(`languageFiscalReturn.ts`) e no tipo `module-fiscal-return`.

**Onde fica:** sem item de menu. Rotas (só com a flag) `/administrativo/doc-fiscal/:invoiceId/devolver` (compra) e
`/fiscal/nfe-emitidas/:nfeId/devolver` (venda), abertas por "Devolver".

| Tela | O que a pessoa vê |
|---|---|
| Devolução | ~~`FormContainer` com título, seções numa rolagem só e rodapé com Voltar e Conferir e emitir~~ (substituída em 07/12/2026: cabeçalho `RecordHeader` ~~com as ações~~ (desde 08/12/2026, "Conferir e emitir" no rodapé) e abas `RecordTabList` — Itens, Dados da nota, Devoluções emitidas e Nota de origem; as seções abaixo são as mesmas, repartidas nas abas). "Devolução da NF-e …", a origem e o tipo (compra ou venda); C-09 em homologação; C-16 da origem bloqueada; seções Nota de origem (`DetailGrid` com o emissor e "Abrir a nota de origem"), Operação e parceiro (`Select` só com as que desfazem, CFOP com C-01, "Trocar parceiro" com o motivo), Itens a devolver (C-17 com a coluna "Devolver", `NumberInput` com erro no campo), Impostos da devolução (C-01 "Do documento", `SimpleTable` com o total e "Total da nota"), Transporte e motivo (`Select` do frete, `Textarea` do motivo e da observação), C-16 da conferência e Devoluções desta nota (`SimpleTable` com `StatusTag` e "Cancelar devolução"); rodapé com Voltar e Conferir e emitir |
| Emitir | O diálogo da F6 (`NfeEmitDialog`) com a nota de origem e o IPI no resumo, e os estados do envio |
| Cancelar devolução | C-05 reforçada com o resumo, a ciência e o motivo |
| Nota de entrada, DFe Recebidas, NF-e | "Devolver" no rodapé da nota lançada, no menu da linha do documento lançado e no rodapé da NF-e autorizada |
| NFe Emitidas | A devolução emitida entra na lista com a Operação de devolução e o emissor; a linha abre a devolução |

- **Tela nova (não portar):** `src/pages/Fiscal/Devolucao/prototype/ReturnFromDocumentPage.tsx`.
- **Telas tocadas (não portar):** `NfeEmitidas/prototype/NfePage.tsx` ("Devolver"), `NfeList.tsx` (a linha da
  devolução abre a devolução, sem duplicar nem arquivos), `NfeEmitDialog.tsx` (nota de origem e IPI no resumo; base do
  ICMS opcional), `Dfe/prototype/ReceivedDocumentsList.tsx` ("Devolver" no menu da linha),
  `Invoices/prototype/EntryInvoicePage.tsx` ("Devolver" no rodapé).
- **Rotas (só com a flag):** `src/router/index.tsx` — as duas rotas de devolução (`nfe_view` na venda; `nfe_view` ou
  `invoices_view` na compra).
- **Kit:** C-17 `ItemBalance` ganhou a coluna de entrada (`entry`, aditivo); usados também `ValueOrigin` (C-01),
  `ProportionalConfirmDialog` (C-05), `EnvironmentBanner` (C-09), `BlockNotice` (C-16), `DetailGrid`, `FormSection`,
  `FormContainer`, `SimpleTable`, `StatusTag`, `Badge`, `HintIcon`, `NumberInput`, `Select`, `Textarea`.
- **Regra pura (portável, com teste):** `src/utils/returnBalance.ts` (saldo por item nunca negativo; origem bloqueada;
  quantidade inválida ou acima do saldo; impostos na proporção; Operação que desfaz; troca de parceiro com permissão e
  motivo; motivo da devolução até 255 caracteres, opcional desde 04/12/2026; a frase de cada recusa) com `returnBalance.test.ts`.
- **Serviço do protótipo (não portar):** `src/pages/Fiscal/prototype/returnRules.ts` (rotas e caminhos) e
  `returnService.ts` (origem, emitir, acompanhar e cancelar).
- **Simulador (não portar):** `src/mocks/dev-api/handlers/returnsDemo.ts` (rotas `/prototype/returns`; a mesma
  conferência da tela; envio como o da F6; cancelamento que devolve o saldo) com `returnsDemo.test.ts`;
  `receivedDocumentsDemo.ts` (NF-e 30144 da Campo Forte, 50 herbicidas a R$ 1.240,00 com ICMS, IPI, PIS e COFINS,
  lançada, com "Devolver"); `nfeDemo.ts` ("Devolver" na autorizada com saldo; a 1245 cancelada sem; devoluções na lista);
  `fiscalOperationsDemo.ts` (Operações 23 "Devolução de venda de grãos" e 24 "Compra de defensivos no balcão", sem
  ordem). Registrado em `src/mocks/dev-api/index.ts` atrás da flag.
- **Textos:** módulo novo `fiscalReturn` (`languageFiscalReturn.ts` nos 3 idiomas, tipo `module-fiscal-return`,
  registrado nos índices); `nfeEmission` ganhou "Devolver", "Nota de origem" e "IPI"; `receivedDocuments`, o "Devolver"
  da linha e da nota.

## Como validar

`yarn dev` com `VITE_DEV_MOCKS=true`; login `responsavel.fiscal@cerne-demo.test`, `faturista@cerne-demo.test` ou
`contador@cerne-demo.test` (qualquer senha). O simulador volta ao começo quando a página é recarregada: navegue pelo
menu, sem recarregar, para ver o efeito nas outras telas.

1. Doc. Fiscal / Entrada › NF-e 30144 (lançada) › "Devolver": comprado 50, já devolvido 0, saldo 50; a Operação só
   oferece "Devolução de insumos ao fornecedor", CFOP 5201 "Da Operação"; o emissor é o da Fazenda Boa Vista, em
   homologação (faixa C-09).
2. Devolver 10: impostos ICMS R$ 868,00, IPI R$ 620,00, PIS R$ 204,60, COFINS R$ 942,40, total R$ 13.020,00.
   "Conferir e emitir" sem motivo: segue sem aviso (presunção 19); o resumo traz a nota de origem e o IPI; Transmitir: autorizada; o saldo passa a 40 e a devolução aparece em "Devoluções desta nota".
3. Digitar 45 (ou 55): o campo fica em erro ("Passa do saldo."), os impostos zeram e o aviso diz o saldo de 40 UN.
4. "Cancelar devolução" (reforçada, motivo de 15 caracteres ou mais): situação "Cancelada" e o saldo volta a 50.
5. Gestão Fiscal › NFe Emitidas: a devolução aparece com a Operação de devolução e o emissor; a 1245 (cancelada) abre
   sem "Devolver"; a 1247 (autorizada) tem "Devolver" e abre a devolução de venda (vendido 30.000 KG).
6. `/fiscal/nfe-emitidas/<uuid da 1245>/devolver` direto: aviso "A nota de origem está cancelada.", sem campos.
7. DFe Recebidas › visão "Lançados" › menu da NF-e 30144: "Devolver".
8. Na 1247, "Trocar parceiro": escolhido outro cliente, pede o motivo da troca.
9. Com `faturista`: "Devolver" e a emissão, sem "Trocar parceiro". Com `contador`: sem "Devolver" na nota de entrada e
   na NF-e; a devolução abre em leitura (origem, saldo e devoluções; só Voltar).
10. Com `VITE_FISCAL_PROTOTYPE=false`: nenhuma tela mostra "Devolver" e as rotas não existem.
11. (07/12/2026) Na devolução da 30144: o cabeçalho (que rola com a página) vem com o fornecedor, a Operação, o total da
    devolução e "Conferir e emitir"; abas Itens, Dados da nota e Nota de origem ("Devoluções emitidas" só aparece
    depois da primeira devolução). Digitar 55 no item: a aba Itens mostra "1" no contador. Um motivo com mais de 255
    caracteres não é aceito pelo campo (o contador de "Dados da nota" serve à recusa do simulador).
12. (07/12/2026) Com `faturista`, depois de emitir uma devolução: "Cancelar devolução" aparece na aba "Devoluções
    emitidas" e cancela. Com `contador`: sem o botão; abas Itens, Devoluções emitidas (se houver) e Nota de origem.

13. (29/12/2026) Devolver 10 da 30144 e "Conferir e emitir": o endereço ganha `?devolucao=`, a situação é "Em
    digitação". Fechar o resumo: a aba Itens mostra "Estoque e título" (o que sai do estoque, as parcelas compensadas e
    o crédito, se houver). Mudar a quantidade: o painel some até "Salvar". Abrir outra devolução da mesma nota: o saldo
    já desconta as 10. Transmitir: o painel mostra o que foi feito. "Cancelar devolução": o resumo diz cada efeito que
    será desfeito.
14. (29/12/2026) "Trocar parceiro" com motivo de menos de 15 caracteres é recusado.

Testes: `npx vitest run src/utils/returnBalance.test.ts src/mocks/dev-api/handlers/returnsDemo.test.ts
src/mocks/dev-api/handlers/nfeDemo.test.ts src/mocks/dev-api/handlers/receivedDocumentsDemo.test.ts
src/components/ui/fiscalKitPieces.test.tsx` e `npx tsc --noEmit -p .`, verificados em 03/12/2026. Em 04/12/2026
(presunção 19): `returnBalance.test.ts` e `returnsDemo.test.ts` (devolução sem motivo aceita; acima de 255 recusada)
passam e o `tsc` sai vazio; o passo 2 sem motivo não foi conferido no navegador.

Conferido no navegador em 03/12/2026 (flag ligada, 1366 px): passos 1 a 9 (no 9, a Faturista só na devolução de venda,
antes de existir devolução para cancelar). Não conferidos: "Cancelar devolução" escondido para a Faturista (só pelo
código e pelo teste do simulador); o passo 10 (flag desligada, só pelo código); a troca de parceiro até a emissão (o
teste do simulador cobre a recusa sem permissão e o motivo). Na rodada final fiscal (03/12/2026): o Contador sem as
ações e as telas em 768 px e no celular.

Em 07/12/2026 (ficha com abas e cancelamento com `nfe_edit`): `tsc` e testes rodados pela sessão que integra as
mudanças do dia (ver [fiscal-fila-de-producao.md](fiscal-fila-de-producao.md)); os passos 11 e 12 não foram conferidos
no navegador.

## A fazer

- [x] **Front (F8, 03/12/2026):** devolução a partir da nota de entrada, do documento recebido e da NF-e emitida, com
  saldo, Operações que desfazem, impostos proporcionais, troca de parceiro com permissão e motivo, emissão pela F6 e
  cancelamento que devolve o saldo.
- [ ] **Front:** DANFE e XML da devolução (hoje a linha da devolução não oferece os arquivos); SEFAZ fora do ar e
  rejeição na devolução (PF8-14); troca de produto com permissão e motivo (ESP-16, regra 4).
- [x] **Front (07/12/2026):** ficha com cabeçalho e abas; cancelar a devolução com `nfe_edit`.
- [x] **Front (29/12/2026):** devolução em digitação que reserva o saldo, "Estoque e título", motivo da troca com
  mínimo (front oficial).
- [ ] **Front (navegador):** conferir os passos 13 e 14.
- [ ] **Front:** o título compensado aparecer também em Contas a pagar e em Contas a receber (PF8-15).
- [ ] **Front (navegador):** conferir os passos 11 e 12 (cabeçalho, abas, contador e cancelamento pela Faturista).
- [ ] **Front (F10):** permissão própria para trocar o parceiro e para devolver, no lugar de `issue_edit` e `nfe_create`
  (PF8-1, PF8-2).
- [ ] **Backend:** cancelar a devolução com a permissão do cancelamento da NF-e (`nfe_edit`), lida da sessão (no
  protótipo ela vai no corpo, `can_cancel`).
- [ ] **Backend:** devolução ligada aos itens da origem (saldo por item na API, recusa acima do saldo também ao gravar),
  Operações que desfazem pelo tipo de operação, impostos espelhados, cancelamento que devolve o saldo, referência da
  nota de origem no XML; crédito com o fornecedor (PF8-11).
- [ ] **Especialista fiscal:** PF8-3, PF8-8 e PF8-12 (ESP-16, regra 7); nota complementar (Q-14).

- [ ] **Front (navegador):** conferir o passo 2 sem motivo (presunção 19).
- [ ] **Backend:** motivo da devolução opcional (até 255 caracteres), na nota só quando preenchido.

**Pendências de decisão:** PF8-1 e a troca de parceiro da PF8-2 (dono; PF8-4 decidida em 04/12/2026, presunção 19;
cancelar a devolução decidido em 07/12/2026: `nfe_edit`); PF8-3, PF8-8 e PF8-12 (especialista fiscal: impostos
espelhados, emissor da devolução e cancelar a origem depois de devolvida; não viram regra sem ele); PF8-5 (CFOP que
sugere a Operação, em [entrega-futura.md](entrega-futura.md)); PF8-11 (financeiro); Q-14 (nota complementar: a análise
de 07/12/2026 recomenda responder "sim", para venda a fixar e complemento de preço ou peso; especialista fiscal para o
leiaute); Q-29 (fechar o mapa tarefa → permissão antes do porte; ver [perfis-de-acesso.md](perfis-de-acesso.md));
barter como compra com entrega futura + venda para entrega futura, na fase 2 (D-17/Q-13; não implementado); PF8-14 é
revisável.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 03/12/2026 | (commit da onda F8 fiscal) | Doc novo: devolução a partir do documento no protótipo (rotas da compra e da venda, "Devolver" na nota de entrada, no documento recebido e na NF-e, C-17 com a coluna "Devolver", Operações que desfazem, impostos proporcionais, troca de parceiro com permissão e motivo, emissão pela F6, cancelamento que devolve o saldo, Contador em leitura), simulador e premissas PF8-1 a PF8-4, PF8-8, PF8-11, PF8-12 e PF8-14 |
| 03/12/2026 | (commit da rodada final fiscal) | Telas estreitas: as três grades de dois campos (Operação e CFOP, parceiro, frete) ficam numa coluna quando não cabem duas com largura mínima (`fitColumns` do kit, `ReturnFromDocumentPage.tsx`) e as ações do cabeçalho descem (`FormContainer`); Contador, 768 px e celular conferidos no navegador |
| 04/12/2026 | (commit das presunções) | Presunção 19: motivo da devolução opcional (até 255 caracteres; vai na nota quando preenchido), PF8-4 decidida; PF8-2 sem a referência aos eventos da F6 (presunção 14); passo 2 |
| 07/12/2026 | (a commitar) | Decisões do dono de 07/12/2026: ficha com cabeçalho e abas (`RecordHeader` + `RecordTabList`; Itens, Dados da nota, Devoluções emitidas, Nota de origem; contador de erros por aba; ações no cabeçalho, sem rodapé) e cancelar a devolução com `nfe_edit` (tela, serviço e simulador com a mesma frase; PF8-2 decidida em parte); textos `tabs`, `header` e `errors.cancelPermission` nos 3 idiomas; teste do simulador; pendências do especialista e Q-29 listadas |
| 08/12/2026 | (branch `produto-ajustes-visuais`, a commitar) | Correção do dono: "Conferir e emitir" no rodapé fixo (`ActionFooter`), não no cabeçalho; "Voltar" pelo X. Regra em [rodape-e-botoes-de-acao.md](rodape-e-botoes-de-acao.md) |
| 29/12/2026 | (a commitar) | Alinhamento ao front oficial: devolução em digitação que reserva o saldo, `?devolucao=`, número só na transmissão; "Estoque e título" com a prévia e o que foi feito; compensação do título e crédito, desfeitos no cancelamento (PF8-11 substituída); motivo da troca do parceiro de 15 a 255 caracteres; "Abrir" e "Cancelar" em "Devoluções emitidas"; premissas PF8-15 e PF8-16 |
