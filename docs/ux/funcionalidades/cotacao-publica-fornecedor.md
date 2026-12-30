# Cotação pública do fornecedor (link sem login)

Atualizado em 29/12/2026 (igualada ao front oficial) · Status: feito (tela) + protótipo (dados de demonstração, não portar)

Relacionados: [ordem-de-compra-unica-e-tipos-de-servico.md](ordem-de-compra-unica-e-tipos-de-servico.md) (aba
Cotações, mapa de cotações e Solicitação × Ordem), [cotacao-de-compra.md](cotacao-de-compra.md) (aprovação por
proposta e fornecimento parcial)

## Regras vigentes

- **29/12/2026 (front oficial) — "Não cotar" por item:** o fornecedor marca o item que não fornece; ele vai sem marca e
  sem preço (valor 0) e aparece para o comprador como "Não cotou". O envio pede todos os itens respondidos (preço ou
  "Não cotar") e ao menos um com preço.
- **29/12/2026 (front oficial) — A quantidade é a do pedido**, só leitura. Os totais usam essa quantidade.
- **29/12/2026 (front oficial) — Frete** (em reais, não negativo) e **Prazo de entrega em dias** (inteiro de 0 a 32767)
  são opcionais e vão em `freight_value` e `delivery_days`.
- **29/12/2026 (front oficial) — Preço sem IBS e CBS:** a tela avisa que os dois, quando devidos, são somados à parte na
  Ordem.
- **29/12/2026 (front oficial) — Sem juros** nas condições de pagamento.
- **08/12/2026 (dono) — "Aceita fornecimento parcial":** o fornecedor diz, na resposta, se entrega só parte dos itens
  cotados (interruptor depois do prazo de entrega; padrão **não**; o comprador também marca na resposta manual). É o
  que permite tirar um item da proposta quando outra proposta aprovada também o cotou. Regra completa em
  [cotacao-de-compra.md](cotacao-de-compra.md). Arquivos: `src/pages/Public/RequestQuotation/RequestQuotationPublicForm.tsx`
  (`ToggleRow` do kit), `src/services/v2/RequestQuotations/request-quotation-public-service.ts` (`accepts_partial` no
  envio) e `src/@types/v2/RequestQuotations/index.d.ts`. Validar: `/orcamento/demo-22-4` (senha de demonstração) mostra
  o interruptor desligado. A fazer (backend): aceitar e devolver `accepts_partial` na cotação pública.
- **Acesso:** a página `/orcamento/:hash` abre **sem login**; quem tem o link é quem pode responder (a posse do hash é
  a única autorização). A pasta `src/pages/Public/**` não importa sessão, contexto de autenticação, lojas de fazenda
  nem o cliente autenticado da API.
- ~~**Copiar o link (01/12/2026):** na aba Cotações da Solicitação, cada fornecedor tem o botão "Copiar link público
  da cotação" (ícone de corrente, ao lado do WhatsApp).~~ **Substituída em 01/12/2026** pela reunião de Suprimentos:
  no lugar de "copiar link" entra o envio por fornecedor (abaixo). O botão e as chaves de texto `copyLink*` saíram,
  com ou sem o protótipo.
- **01/12/2026 (Onda 3, protótipo) — Enviar por fornecedor, por canal.** Na aba Cotações, a linha do fornecedor tem
  um botão **"Enviar"** (no lugar do ícone do WhatsApp) que abre **"Enviar cotação a <fornecedor>"**:
  - lista os contatos: o fornecedor (celular ou, sem ele, telefone) e cada vendedor, com telefone e e-mail;
  - **WhatsApp por contato:** abre o WhatsApp com a mensagem de sempre, agora com o aviso da senha. Contato sem
    telefone (com DDD) não tem botão de WhatsApp;
  - **e-mail para vários:** caixa por contato e o botão **"Enviar e-mail para N contatos"**; o link é o mesmo para
    todos. Contato sem e-mail válido não pode ser marcado. A caixa do cabeçalho marca todos os que têm e-mail;
  - **histórico de envios** da cotação no próprio modal: quando, quem enviou, canal e destino (o mais novo primeiro).
    O WhatsApp entra no histórico ao abrir (o sistema não sabe se a mensagem foi de fato enviada).
  - ~~Sem o protótipo (`PURCHASE_ORDER_PROTOTYPE` desligado), a linha continua com o botão do WhatsApp de antes
    (modal "Enviar mensagens"), sem histórico e sem aviso de senha.~~ Substituída em 29/12/2026 (front oficial): o
    modal antigo saiu; só existe o "Enviar".
- **01/12/2026 (Onda 3, protótipo) — Senha no link público.** Antes de mostrar a cotação, `/orcamento/:hash` pede a
  senha: os **4 primeiros dígitos do CNPJ ou CPF do fornecedor, só números**. Quem confere é o servidor (no protótipo,
  o simulador); a senha certa nunca vai para o navegador antes de ser digitada. Senha errada mostra o erro no campo
  com as tentativas que restam; **na 5ª errada, a tela de limite de tentativas** (a mesma do 429). O desbloqueio fica
  só na sessão da aba (recarregar não pede de novo; outra aba ou outro navegador pede).
- **01/12/2026 (Onda 3) — Mensagens.** O WhatsApp e o e-mail dizem que a senha são os 4 primeiros dígitos do CNPJ/CPF
  do fornecedor, sem escrever a senha.
- **01/12/2026 (Onda 3) — E-mail em lote do cabeçalho fica.** "Enviar e-mail" para as cotações selecionadas continua:
  é outro caso (várias cotações, vários fornecedores de uma vez), e o "Enviar" da linha cobre o envio a um fornecedor.
  O texto desse e-mail é do servidor; a regra da senha nele é tarefa do backend (ver "A fazer").
- **Estados:** carregando; não encontrado (**404 nunca diferencia** "não existe" de outro erro); limite de tentativas
  (**429 sem tentativa automática**); erro com "tentar de novo"; já enviada; formulário.
- **O que o fornecedor preenche, por item:** marca e valor unitário (obrigatórios) e uma observação de até 60
  caracteres. Produto e quantidade são **somente leitura**; o total da linha e o total geral são calculados na tela. O
  servidor recalcula tudo com a quantidade real.
- **Além dos itens:** condição de pagamento (ao menos uma; parcelas e intervalo), responsável, validade da cotação e,
  só quando a cotação exige, anexo em PDF.
- **27/11 — Envio só com todos os itens com preço maior que zero** ou "Não cotar" (29/12/2026) (o campo de valor devolve
  0 quando o fornecedor apaga o preço); marca por item, condição, responsável e validade seguem obrigatórios.
- **27/11 — A observação do comprador aparece em destaque no resumo**, não mais dentro do formulário.
- **27/11 — Os itens são sempre uma tabela com edição na própria linha** (marca, valor unitário e observação), para
  lançar muitos produtos sem rolar de cartão em cartão; no celular a tabela rola dentro do próprio quadro, sem rolar a
  página de lado. **Enter desce para o mesmo campo da linha de baixo** (marca → marca, valor → valor) e nunca envia o
  formulário. ~~Um cartão por item no celular (27/11, primeira versão)~~ — substituída no mesmo dia.
- ~~**27/11 — Quantidade ofertada:** coluna "Qtde ofertada" editável, com a marca "Parcial" quando menor que a pedida; a
  linha e o total usavam a quantidade ofertada.~~ **Substituída em 29/12/2026 (front oficial):** a quantidade é a do
  pedido, só leitura.
- **27/11 — As condições de pagamento também são uma tabela com edição na linha:** forma de pagamento, parcelas e
  intervalo editáveis; valor total e valor da parcela calculados; remover (lixeira) no fim da linha e "Adicionar
  condição" embaixo. Regras de antes mantidas: adicionar só com a condição anterior completa, confirmação ao remover e
  nunca remover a última. ~~Uma condição por cartão numerado (`RepeaterList`, 27/11)~~ — substituída no mesmo dia.
- ~~**30/11 — Juros opcional por condição de pagamento:** coluna "Juros (%)" que somava ao valor total da condição e à
  parcela.~~ **Substituída em 29/12/2026 (front oficial):** não há juros na cotação.
- **27/11 — Uma única barra de rolagem lateral** nas tabelas (a do `SimpleTable`); a duplicada que apareceu nos itens
  saiu.
- **27/11 — O cabeçalho usa a logo oficial do CERNE** (a mesma da barra lateral, versão clara ou escura conforme o
  tema) ao lado do título "Cotação de compra", no lugar do ícone genérico.
- ~~**27/11 — "Sem estoque" por item**, com `available: false`, e "N sem estoque" para o comprador.~~ **Substituída em
  29/12/2026 (front oficial):** "Não cotar".
- ~~**27/11 — Previsão de entrega** (data, obrigatória), em `delivery_date`.~~ **Substituída em 29/12/2026 (front
  oficial):** Prazo de entrega em dias, opcional.
- ~~Foco automático no primeiro valor unitário ao abrir~~ — **Substituída em 27/11:** com o resumo no topo, o foco
  empurrava a tela para baixo e abria o teclado no celular.

## O que mudou

**Igualada ao front oficial (29/12/2026; a tela é portável, o simulador não):**

- **Itens** (`RequestQuotationPublicItems.tsx`, `RequestQuotationPublicItemRow.tsx`, `publicQuotationProgress.ts`):
  colunas #, Produto, Quantidade (leitura), Marca, Valor unitário, Total, Observação e "Não cotar" com hint; aviso de
  preço sem IBS e CBS. Saem "Qtde ofertada", "Parcial" e "Sem estoque".
- **Formulário** (`RequestQuotationPublicForm.tsx`, `request-quotation-public-schema.ts`): Frete e Prazo de entrega
  (dias) no lugar da previsão em data.
- **Condições de pagamento** (`RequestQuotationPublicPaymentRow.tsx`, `publicQuotationTotals.ts`): sem a coluna Juros.
- **Regra comum** (`src/utils/quotationResponse.ts`, com teste): frete, prazo e total conferidos do mesmo jeito na tela, no
  link público, na resposta manual e no simulador.
- **Serviço e tipos** (`request-quotation-public-service.ts`, `src/@types/v2/RequestQuotations/index.d.ts`): envio com
  `freight_value` e `delivery_days`; sem quantidade, juros, `available` e `delivery_date`.

**Onda 3 (01/12/2026, protótipo — não portar enquanto a API não existir):**

- **`Solicitacao/RequestQuotationTab.tsx`:** com o protótipo, botão "Enviar" por linha (abre o modal novo); sem ele, o
  WhatsApp de antes. O botão "Copiar link público" (`handleCopyPublicLink`, ícone `FiLink`) saiu.
- **`Solicitacao/prototype/QuotationSendDialog.tsx` (novo):** o modal "Enviar cotação a <fornecedor>" com `CustomDialog`,
  `SimpleTable`, `Checkbox`, `IconButtonTable`, `StatusTag` e `toaster` do kit.
- **`Solicitacao/prototype/quotationSendContacts.ts` (novo, com teste):** monta os contatos, diz quem pode receber
  e-mail ou WhatsApp, marca/desmarca e monta assunto e corpo do e-mail.
- **`Solicitacao/prototype/quotationSendService.ts` (novo):** `GET /prototype/request-quotations/{uuid}/send-history` e
  `POST /prototype/request-quotations/{uuid}/send` (`{ channel: 'email', recipients: [{ name, email }], subject,
  message }` ou `{ channel: 'whatsapp', recipients: [{ name, phone }] }`; devolve o histórico).
- **`utils/requestQuotationWhatsApp.ts`:** aviso de senha opcional (`passwordNotice`) logo depois do link; sem ele, o
  texto é o do legado (com teste).
- **`utils/requestQuotationPassword.ts` (novo, com teste):** regra da senha (4 primeiros dígitos de CPF/CNPJ, só
  números), limpeza do campo e a avaliação da tentativa (certa, errada com as que restam, bloqueada na 5ª).
- **Página pública:** `RequestQuotationPublicPasswordGate.tsx` (novo) pede a senha antes do GET; `publicQuotationAccess.ts`
  (novo) guarda o token do desbloqueio no `sessionStorage` (com `try/catch`); `index.tsx` mostra a senha, o 429 depois
  de 5 erros e pede a senha de novo se o token for recusado (401). O token vai no cabeçalho `X-Quotation-Access` do GET
  e do POST (`request-quotation-public-service.ts`, que ganhou `unlockPublicRequestQuotation`). Sem o protótipo, nada
  disso aparece e as requisições são as de antes.
- **Simulador (`mocks/dev-api`):** fornecedores com CNPJ/CPF fictícios (dígitos verificadores válidos, números
  inventados) e 1 a 3 vendedores (`.test`), há contato sem e-mail e contato sem telefone de propósito; o documento
  **não sai** em nenhuma resposta. Rotas novas: `POST /public/request-quotations/{hash}/unlock` (200 com token, 422 com
  `meta.remaining_attempts`, 429 na 5ª), GET/POST público exigem o token (401 sem ele), e as duas rotas de envio acima,
  com um histórico inicial na 0022 (a AgroVale ainda sem envio). O simulador ganhou a opção `asError` (resposta de
  erro de verdade do axios, só para quem a usa) e o leitor de cabeçalho `header()`.
- **Textos:** `requestQuotation.send.*` (modal), `whatsApp.passwordNotice` e `publicForm.passwordGate.*` nos 3 idiomas e
  no tipo; `whatsApp.copyLinkLabel`, `copyLinkSuccess` e `copyLinkError` saíram.

Repaginação de apresentação (27/11); schema, `useMutation`, tratamento de 409/429/422/404, nomes de campo e payload
**não mudaram**.

- **`index.tsx`:** fundo neutro e cartão com cabeçalho (ícone, "GB Cerne", "Cotação de compra"); resumo e passos antes
  do formulário; estados de erro e vazio com `<Icon/>` do kit (o `react-icons` saiu); logo depois de enviar mostra o
  cartão de sucesso com o total, sem esperar a releitura; resposta sem lista de itens vira erro com "tentar de novo".
- **`RequestQuotationPublicIntro.tsx` (novo):** resumo em cartões (solicitação, fazenda, cotação para, descrição), a
  observação do comprador em destaque e **"Como preencher"** em 3 passos (Preços, Condições, Dados e envio).
- **`RequestQuotationPublicForm.tsx`:** seções (`FormSection`) Itens, Condições de pagamento, Dados do responsável (2
  colunas) e Anexo; **barra de envio fixa** no rodapé. Única mudança de lógica: o callback de sucesso recebe o total
  enviado.
- **`RequestQuotationPublicItems.tsx` e `RequestQuotationPublicItemRow.tsx`:** **tabela** (`SimpleTable` do kit) em
  qualquer largura, com a coluna "#" e as células editáveis na linha; rola por dentro do quadro no celular; Enter
  desce de linha. O cartão por item saiu.
- **Quantidade ofertada:** coluna editável em `RequestQuotationPublicItemRow.tsx` (campo `items.N.quantity` do
  formulário, que já existia e agora vem editável); `publicQuotationProgress.ts` ganhou `isPartialOffer` e a regra do
  "preenchido" considera a quantidade (com teste). O envio passa `items[i][quantity]` (tipo
  `PublicRequestQuotationItemPayload` e `request-quotation-public-service.ts`).
- **`RequestQuotationPublicPaymentRow.tsx`:** condições em `SimpleTable` com edição na linha. **`tableKeyboard.ts`
  (novo):** Enter desce para o mesmo campo da linha de baixo, nas duas tabelas.
- **`index.tsx`:** logo oficial (`assets/Logo.svg` e `Logo-white.svg`) no cabeçalho.
- **`RequestQuotationPublicPaymentRow.tsx`:** `RepeaterList` do kit, um cartão numerado por condição; mantidas a
  confirmação de remoção, a trava de última condição e "adicionar só com a anterior completa".
- **Juros (30/11):** coluna em `RequestQuotationPublicPaymentRow.tsx` com o `PercentInput` do kit; `TotalCell` mostra o
  total com juros e a linha "+ R$ X de juros"; `publicQuotationTotals.ts` ganhou `interestAmount` e
  `totalWithInterest` (com teste); campo `interest` no formulário, no schema (opcional, 0–100), no tipo
  `PublicRequestQuotationPaymentPayload` e no envio (`request-quotation-public-service.ts`). Textos `fields.interest`,
  `placeholders.interest`, `interestNote` e a dica da seção nos 3 idiomas e no tipo. O teste do schema ganhou a
  `delivery_date` que faltava no dado de teste.
- **`RequestQuotationPublicSubmitBar.tsx` (novo):** total com `aria-live`, "N de M itens preenchidos" e botão
  **Enviar** grande, desabilitado enquanto faltar preço.
- **`RequestQuotationPublicSuccess.tsx` (novo):** cartão com ícone, total e aviso de que o comprador foi notificado; o
  mesmo componente serve para "já enviada", com texto próprio.
- **`publicQuotationProgress.ts` (novo, com teste):** itens preenchidos, regra que libera o envio e formatação em R$.
- **Textos:** chaves novas em `publicForm` nos 3 idiomas e no tipo (`heading`, `brandName`, `summary`, `howTo`,
  `itemsSection`, `paymentsExtra`, `respondentSection`, `fileSection`, `submitBar`, `successState`,
  `rateLimitedTitle`). As chaves antigas sem uso continuam nos arquivos.
- **Só demonstração (não portar):** `request-quotation-public-service.ts` liga o simulador ao cliente público
  (`installDevMocks`, sem efeito fora do modo de demonstração); `purchaseOrdersDemo.ts` ganhou a rota pública
  `/public/request-quotations/demo-<solicitação>-<índice>` (GET e POST) e a cotação pendente da **AgroVale** na 0022.

## Como validar

**Senhas de demonstração** (4 primeiros dígitos do documento fictício; links da Solicitação 0022):

| Fornecedor | Documento (fictício) | Senha | Link da 0022 |
|---|---|---|---|
| Sementes Brasil Central | CNPJ 63.510.829/0001-54 | 6351 | `/orcamento/demo-22-0` |
| Cerrado Agro Comércio | CPF 846.239.170-96 | 8462 | `/orcamento/demo-22-1` |
| AgroNutri Insumos Ltda | CNPJ 41.827.365/0001-71 | 4182 | `/orcamento/demo-22-2` |
| Campo Forte Fertilizantes | CNPJ 27.391.486/0001-92 | 2739 | `/orcamento/demo-22-3` |
| **AgroVale Distribuidora** | CNPJ 71.439.026/0001-89 | **7143** | **`/orcamento/demo-22-4`** (pendente) |
| Posto Estrada Real | CNPJ 58.204.713/0001-57 | 5820 | (outras solicitações) |
| TratorMaq Peças Agrícolas | CNPJ 39.061.572/0001-16 | 3906 | (outras solicitações) |

0. Senha (protótipo): abrir `/orcamento/demo-22-4` pede a senha. Digitar `1234` → "Senha incorreta. Restam 4
   tentativas."; digitar `7143` → a cotação abre. Recarregar a página não pede de novo (a mesma aba). Em outro link
   (ex.: `demo-22-3`), 5 senhas erradas mostram "Muitas tentativas"; recarregar a página zera o contador (simulador).
1. Com os dados de demonstração, abrir `/orcamento/demo-22-4` (cotação pendente da AgroVale na Solicitação 0022, 5
   itens, sem login), já com a senha: resumo, observação do comprador e os 3 passos; barra fixa "0 de 5 itens
   preenchidos" e Enviar desabilitado.
2. Preencher marca e valor dos 5 itens (ex.: 880, 17.5, 150, 3150, 50): a barra mostra "5 de 5" e o total; o botão
   habilita.
3. Enviar sem responsável: os erros aparecem nos campos. Preencher tudo e enviar: cartão de sucesso com o total e o
   aviso ao comprador.
4. Em qualquer largura: tabela de itens (no celular rola dentro do quadro, sem rolar a página de lado) e barra fixa;
   no valor unitário do item 1 digitar e apertar Enter leva o cursor ao valor do item 2.
5. ~~Juros~~ (saiu em 29/12/2026). **Não cotar (29/12/2026, não conferido no navegador):** marcar "Não cotar" num item
   desliga marca e valor e conta como respondido; com todos marcados, não envia. Informar Frete e Prazo de entrega (dias)
   e enviar: no Mapa de propostas o comprador vê os dois e "Não cotou" no item.
6. ~~Copiar o link~~ (substituído em 01/12/2026). **Enviar:** na Solicitação 0022, aba Cotações, a linha da AgroVale
   tem "Enviar" (sem ícone de corrente). O modal lista AgroVale (Fornecedor), Renata Prado, Otávio Reis (sem e-mail:
   caixa travada) e Lúcia Moraes (sem telefone: sem WhatsApp); o histórico diz "Nenhum envio registrado ainda". Marcar
   AgroVale, Renata e Lúcia → "Enviar e-mail para 3 contatos" → aviso "E-mail enviado para 3 contatos." e 3 linhas
   no histórico. O WhatsApp do Otávio abre a mensagem com o link e o aviso da senha (sem os dígitos) e entra no
   histórico. Nas outras linhas da 0022 o histórico já vem com envios de 23 e 24/11.
7. Sem o protótipo (`VITE_PURCHASE_ORDER_PROTOTYPE=false`): ~~a linha volta a ter só o ícone do WhatsApp~~ (o modal
   antigo saiu em 29/12/2026) a página pública não pede senha.
8. Testes: `npx vitest run src/pages/Public src/pages/Administrativo/Solicitacao src/utils
   src/validations/schemas/RequestQuotations` (inclui `requestQuotationPassword.test.ts`,
   `quotationSendContacts.test.ts`, `requestQuotationWhatsApp.test.ts`, `publicQuotationProgress.test.ts`,
   `publicQuotationTotals.test.ts` e o teste do schema) e `npx tsc --noEmit -p .`.

## A fazer

- [ ] **Backend (08/12/2026):** campo `accepts_partial` na resposta pública da cotação (gravar e devolver).
- [ ] **Produto:** o valor unitário usa 4 casas (regra do legado): digitar "880" vira "R$ 0,0880" (a máscara enche da
  direita). Decidir se a cotação pública passa a aceitar 2 casas ou se mantém as 4 com orientação na tela.

- [ ] **Front:** a mensagem do campo "responsável" aparece em inglês cru do schema (`reponsible must be a ...`) quando
  vazio; trocar por texto traduzido (o schema não foi tocado).
- [ ] **Front/kit:** `Select` e `NumberInput` compartilhados não dão nome acessível aos campos de forma de pagamento,
  parcelas e intervalo (só o rótulo visual).
- [ ] **Front/kit:** no celular, o botão de remover condição do `RepeaterList` ocupa uma faixa ao lado do cartão e
  estreita a condição.
- [ ] **Front:** colunas Marca e Observação ficam estreitas na tabela e o texto longo corta; avaliar largura mínima ou
  quebra de linha.
- [ ] **Validar com o negócio:** ver o estado "já enviada" e o 404 reais (o simulador não deixa a cotação como
  recebida e devolve 200 para hash desconhecido).
- [x] **Front (29/12/2026):** "Não cotar", Frete, Prazo de entrega em dias e aviso de preço sem IBS e CBS, como no front
  oficial.
- [ ] **Front:** conferir no navegador o passo 5.
- ~~Backend e produto: gravar a quantidade ofertada, `available`, `delivery_date` e os juros por condição.~~ Sem objeto
  desde 29/12/2026 (front oficial): esses campos saíram da cotação pública.

- [ ] **Backend (Onda 3):** senha do link no servidor: `POST /public/request-quotations/{hash}/unlock` (ou equivalente)
  conferindo os 4 primeiros dígitos do CNPJ/CPF do fornecedor, com limite de tentativas por hash e por IP (429), e um
  token de acesso curto exigido no GET e no POST públicos (no protótipo: cabeçalho `X-Quotation-Access`). O documento
  nunca sai na resposta pública.
- [ ] **Backend (Onda 3):** envio por fornecedor: e-mail para vários contatos (o mesmo link) e registro do WhatsApp ao
  abrir; histórico por cotação (quem, quando, canal, destino) devolvido na Cotação. Contrato de referência: rotas
  `/prototype/request-quotations/{uuid}/send` e `.../send-history` do simulador.
- [ ] **Backend (Onda 3):** o texto do e-mail (no envio por fornecedor e no e-mail em lote) explica a regra da senha,
  sem escrever a senha.
- [ ] **Front (ao portar):** ligar o "Enviar" e a senha às rotas reais e trocar a regra da flag pelo que a API
  devolver (ex.: a página pública pede senha quando o GET responder 401).

### Pendências de decisão

- **Onda 3 — senha fraca:** 4 dígitos do CNPJ são fáceis de descobrir; o limite de tentativas no servidor reduz o
  risco. Avaliar uma senha gerada por envio numa fase seguinte (ver plano, pendência 4).
- **Onda 3 — o WhatsApp registra ao abrir**, não ao enviar (o sistema não tem como saber se a mensagem saiu). Se o
  negócio quiser outra regra, muda só o momento do registro.
- **Onda 3 — contato sem telefone não tem WhatsApp** no modal novo. O legado abria o WhatsApp mesmo sem número (a
  pessoa escolhia o contato lá); ~~fora do protótipo esse comportamento continua~~ (o modal antigo saiu em
  29/12/2026).

- ~~**Produto:** juros sobre o total ou % ao mês.~~ Sem objeto desde 29/12/2026 (front oficial): não há juros.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 27/11/2026 | `fab09ae` | Repaginação da cotação pública: resumo, passos, tabela e cartões, barra de envio, condições em `RepeaterList`, cartão de sucesso; link de demonstração `demo-22-4` |
| 27/11/2026 | `946814c` | Itens sempre em tabela com edição na linha e Enter descendo de linha (o cartão do celular saiu); logo oficial do CERNE no cabeçalho |
| 27/11/2026 | (este commit) | Coluna Qtde ofertada editável (vem com o total, marca "Parcial", total usa a ofertada); condições de pagamento em tabela com edição na linha; Enter desce de linha nas duas tabelas; uma só barra de rolagem |
| 27/11/2026 | (este commit) | Sem estoque por item (formulário, mapa de cotações e aba Cotações) e campo Previsão de entrega após a validade |
| 30/11/2026 | (este commit) | Coluna Juros (%) opcional nas condições de pagamento: soma ao Valor Total da condição e recalcula a parcela |
| 01/12/2026 | `694ba87` | Botão "Copiar link público da cotação" por fornecedor na aba Cotações da Solicitação (`RequestQuotationTab.tsx`; textos nos 3 idiomas), para enviar o link sem depender do WhatsApp |
| 01/12/2026 | (este commit) | Nota da reunião de 01/12: "copiar link" será trocado por envio por e-mail com senha (Onda 3); o botão fica até lá (premissa revisável) |
| 01/12/2026 | (este commit) | Onda 3 (protótipo): "Enviar" por fornecedor (WhatsApp ou e-mail por contato, histórico), senha no link público (4 primeiros dígitos do CNPJ/CPF, 5 tentativas), aviso da senha nas mensagens, fornecedores de demonstração com documento e vendedores; "Copiar link" removido |
| 08/12/2026 | (branch `cotacao-por-proposta`) | Decisão do dono: "Aceita fornecimento parcial" é campo da proposta — interruptor no formulário público (`ToggleRow`, padrão "não", hint), enviado como `accepts_partial`; textos nos 3 idiomas e no tipo; o simulador grava também a validade |
| 22/12/2026 | (varredura de interface, a commitar) | Enviar cotação (`prototype/QuotationSendDialog.tsx`): saem o subtítulo e o aviso da senha; os dois textos viram dica (`HintIcon`) ao lado de "Contatos". |
| 29/12/2026 | (migração do front oficial, a commitar) | Cotação pública igualada ao front oficial: "Não cotar" (~~Sem estoque~~), quantidade só leitura (~~Qtde ofertada~~), Frete, Prazo de entrega em dias (~~Previsão de entrega em data~~), aviso de preço sem IBS e CBS; ~~juros~~ e modal antigo de WhatsApp removidos |
