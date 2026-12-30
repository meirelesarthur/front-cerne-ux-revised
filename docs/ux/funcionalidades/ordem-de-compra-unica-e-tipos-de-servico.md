# Solicitação e Ordem de compra, Tipos de serviço e Operações

Atualizado em 29/12/2026 (Ordem igual à do front oficial: total a pagar com IBS e CBS, parcelas por forma, saldo por linha, CT-e, safra e filtro da lista) · antes, em 08/12/2026 (aprovação da Cotação por proposta, nova rodada e Ordens por fornecedor no perfil Simples; decisões do dono de 02/12, incluindo o objeto único de compra; Tipos de serviço e Serviços; leva 2 da Ordem: rateio do custo, "Vincular nota" e conferência física; onda F1 da fila fiscal: busca de itens pelo tipo de produto; onda F2: rateio sobre a C-18; onda F7a: "Vincular nota" pela nota de entrada por conferência; onda F7b: "Gerar financeiro", Operação por linha na Ordem da Cotação e permissões) · Status: feito + protótipo (não portar) + proposta

Relacionados: [ordem-de-servico-apontamento.md](ordem-de-servico-apontamento.md) (fim da OS, Apontamento, Web × App),
[central-de-agrupador.md](central-de-agrupador.md) (centrais do menu),
[nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md) ("Vincular nota" com a flag fiscal),
[documentos-recebidos.md](documentos-recebidos.md) (ordem sugerida na lista)

> O nome do arquivo (`ordem-de-compra-unica-...`) ficou do começo da frente; desde 26/11 a tela única é a de
> **Solicitações de compra** e a **Ordem de compra** é outra coisa (ver "Regras vigentes").

## Regras vigentes

**Ordem de compra igual à do front oficial (29/12/2026; protótipo, não portar: as regras já existem no oficial)** — onde
um texto mais antigo deste documento disser diferente sobre a Ordem, vale este bloco

- **Total a pagar** = itens (sem a bonificação) − saldo cancelado + despesas + **IBS e CBS**. A linha de bonificação
  mostra o imposto, mas ele não entra no total. A faixa da alçada continua pelo total dos itens.
- **Impostos:** IBS e CBS por item, com o cálculo de demonstração do orçamento (nenhuma alíquota nova). "Recalcular" só
  em "Aguardando aprovação" ou "Aguardando a compra"; as parcelas acompanham o novo total na mesma proporção.
- **Parcelas:** cada uma tem vencimento, percentual, valor e **forma de pagamento** (a do topo vale para as novas e para
  as que a seguiam). A soma tem de ser igual ao total a pagar (um centavo de arredondamento passa), nenhuma vence antes da
  data da Ordem e sem valor a pagar não há parcela. "Editar parcelas" só em "Aguardando a compra". Com título gerado, a
  situação de cada uma (paga, paga em parte, vencida, em aberto) vem do Contas a pagar.
- **Entrega:** "Editar entrega" muda previsão, local, transportadora, descarga e observação enquanto a Ordem aguarda a
  compra ou está parcialmente recebida; trocar a previsão guarda a **previsão original**.
- **Cancelar saldo é por linha:** a quantidade vai até o saldo da linha e a justificativa é obrigatória. A coluna
  "Cancelado" mostra o que saiu.
- **A Operação da linha é só leitura na Ordem:** quem escolhe é a Cotação ou a criação da avulsa.
- **Frete e serviço:** a linha é de produto (NF-e), serviço (NFS-e) ou frete (CT-e), pelo Tipo da operação. Com serviço ou
  frete, a Ordem mostra o saldo por documento. **"Vincular CT-e"** baixa as linhas de frete na proporção do saldo; CT-e
  acima do saldo só com aceite (fecha o frete), e um CT-e não baixa duas ordens.
- **Conferência física:** quem conferiu e a hora são do sistema. **"Dar baixa sem nota"** só na linha de serviço, com
  quantidade até o saldo. Quantidade diferente do saldo só avisa.
- **Avulsa com produto e serviço gera duas ordens:** a de produto fica com o código, o frete e as despesas; a de serviço
  leva "-2". Cada parcela é repartida na proporção das duas.
- **Avulsa:** a fazenda é a **ativa no topo do sistema** (sem campo); a **safra** é opcional e só oferece as ativas na data
  da compra; produto repetido com a mesma Operação é recusado; valor **acima da maior alçada** do tipo não cria a Ordem.
- **"Mais ações":** transferir (desabilitado em aprovação), assumir (só sem responsável), informar situação, PDF da ordem e
  enviar ordem ao fornecedor, conforme a situação e a permissão de editar.
- **Lista:** filtro lateral (fornecedor, situação, fazenda, operação e período), 10 por página e total a pagar com frete e
  impostos.

**Aprovação por proposta e Ordens por fornecedor (decisões do dono de 08/12/2026; protótipo, não portar)** — detalhe,
premissas PP-1 a PP-9 e roteiros em [cotacao-de-compra.md](cotacao-de-compra.md)

- **08/12/2026 — Uma Ordem por proposta aprovada.** A Cotação é aprovada por **proposta** do fornecedor: cada proposta
  aprovada vira uma Ordem com todos os itens dela, o preço, o frete, a condição de pagamento e o prazo cotados.
  ~~Vencedor por item: uma Ordem por fornecedor escolhido em cada item.~~ Substituída em 08/12/2026.
- **08/12/2026 — Numeração:** vale a premissa de 02/12 ("Mais de um fornecedor ao finalizar", abaixo): a Ordem de maior
  valor mantém o código e as outras viram filhas "-2", "-3"…. O valor da Ordem, para essa conta, é o da proposta
  (itens + frete − desconto; premissa PP-1).
- **08/12/2026 — Nova rodada de cotação:** os itens que nenhuma proposta aprovada cobre viram um pedido-filho **na etapa
  Cotação**, com vínculo com o pai e o número seguinte ao das Ordens filhas ("0025-4"). As Ordens não esperam por
  ela; quando a rodada é finalizada, o filho vira Ordem com o mesmo código (premissa PP-4).
- **08/12/2026 — Item em mais de uma proposta aprovada** só sai de proposta que aceita **fornecimento parcial** (campo da
  proposta; padrão "não"); duas que cotaram o mesmo item e não aceitam não são aprovadas juntas.
- **08/12/2026 — Perfil Simples:** "Aceitar e cotar" agrupa os itens pelo fornecedor padrão do produto e gera **uma Ordem
  por fornecedor**, ao preço da Solicitação (~~sempre um fornecedor só~~). A Operação é uma para a Solicitação; se ela
  não aceita algum item, cada Ordem pede a sua.
- **08/12/2026 — Aviso das Ordens geradas:** a Ordem de um pedido que gerou mais de uma mostra "Esta solicitação gerou N
  ordens de compra" (ou "Esta cotação gerou…", quando o pedido nasceu na Cotação) com o link de cada uma.
- **08/12/2026 — Condições na Ordem (premissa PP-5):** a Ordem que nasce da proposta já vem com a previsão de entrega,
  a condição de pagamento com as parcelas e o frete; o desconto entra negativo em "Outras despesas" até existir o
  campo de desconto.

**Onda F1 da fila fiscal (02/12/2026; protótipo, não portar; só com `FISCAL_PROTOTYPE`)** — ver
[fiscal-fila-de-producao.md](fiscal-fila-de-producao.md) e [kit-fiscal.md](kit-fiscal.md)

- **Busca de itens pelo tipo de produto** (ESP-03, regra 4 e aceite 3; ESP-08, regra 16 e aceite 11): na **Ordem avulsa**
  e na **Cotação direta**, o item da linha sai do catálogo de produtos e a busca só traz os produtos cujo **tipo de
  produto fiscal** é aceito pelo Tipo da Operação da linha (na Ordem, a Operação da linha ou, vazia, a da ordem; na
  Cotação, a da cotação). Sem Operação escolhida, o campo fica desabilitado com "Escolha a Operação para buscar o
  produto".
- **Digitar um produto que existe mas ficou de fora** mostra a mensagem de bloqueio do kit (C-16): o motivo (a
  Operação, o tipo e o que ele aceita), o próximo passo e o atalho **"Ver tipo de operação"**, que abre a ficha do tipo
  em outra aba (a ordem não se perde).
- **Produto já escolhido que a Operação da linha deixou de aceitar** (trocou a Operação): a linha mostra a recusa e a
  ordem não é gravada. O simulador recusa igual (422), com **a mesma frase** (`productNotAcceptedText`).
- Sem a flag, a linha volta ao texto livre de antes.

**Cadastros (Tipos de serviço, Serviços e Operações)**

- **24/11 — Renomeação:** o cadastro atual de **Operações** passa a se chamar **"Tipos de serviço"** e o de
  **Atividades** passa a se chamar **"Serviços"**.
- ~~**Recomendação (24/11):** muda só o que a pessoa vê (rótulos, menu, títulos, mensagens, web e app). Tabelas,
  colunas, rotas da API e chaves de permissão (`operations_*`, `activities_*`) continuam com o nome antigo.~~
  **Superada pela esteira 115 do oficial (25-26/11):** API e front oficiais renomearam tudo (`service_types`,
  `/service-types`, `service-types_*`; `services`, `/services`, `services_*`); `/operations*` e `/activities*` saíram da
  API. Relatórios não mudam (regra do repositório). Detalhe em
  [tipos-de-servico-e-servicos.md](tipos-de-servico-e-servicos.md).
- **26/11 — Tipo de serviço guarda todos os parâmetros:** é ele que diz o que o Apontamento pede (~~uso,~~ exige safra,
  cultura, lote e área utilizada, lançamentos obrigatórios, gera produção, ocorrência, fotos, texto, assinatura,
  avisar ao concluir) e tem o parâmetro **"Gera execução"**:
  - **Sim:** o serviço comprado por ordem do tipo Serviço gera a execução (Apontamento) ao ser recebido;
  - **Não:** a ordem só registra a compra e o custo.
  **02/12/2026 (dono):** confirmada — os parâmetros do Apontamento (14, sem o Uso) e o "Gera execução" ficam no Tipo
  de serviço, o que **substitui
  o item 4 da DEC-003** ("parâmetros no Serviço"); são **proposta para a API** (o oficial ainda não os tem). O **Uso**
  saiu do Tipo de serviço, como no oficial, e as regras "uso × campos" deixaram de existir.
- ~~**26/11 — Serviço é só uma descrição simples com situação** (ativo ou inativo), sem parâmetros.~~ **Substituída em
  02/12/2026 (dono):** o Serviço tem **um** Tipo de serviço (obrigatório; um Tipo tem N Serviços, como no oficial),
  **Valor/Hectare** (obrigatório, `>= 0`) e ~~**Tipo de custo** (Custeio, Investimento, À Definir)~~ — desde a leva
  fiscal de 02/12/2026 (D-21), **Categoria financeira padrão** (obrigatória), com a classificação Custeio/Investimento
  herdada dela (ver [tipos-de-servico-e-servicos.md](tipos-de-servico-e-servicos.md)) —, além de descrição e
  situação.
- ~~**24/11 — Os parâmetros ficam no Serviço.**~~ **Substituída em 26/11** pelas regras acima. ~~Como um Serviço pode
  estar em vários Tipos de serviço (ligação muitos-para-muitos), vale a regra do Tipo de serviço escolhido no par
  "Tipo de serviço · Serviço".~~ **02/12/2026:** a ligação é 1:N; vale a regra do Tipo de serviço do Serviço.
- **Apontamento (24/11):** um campo só, chamado **"Serviço"**, que mostra "Tipo de serviço · Serviço" (ex.:
  "Pulverização · Aplicação de herbicida") ~~e continua enviando `operation_uuid` e `activity_uuid`~~. **02/12/2026:** o
  Apontamento deste repo já envia e lê `service_type_uuid` e `service_uuid` e mostra "Tipo de serviço" e "Serviço",
  como o oficial; o campo único continua proposta (com 1:N, o Serviço já diz o Tipo).
- **24/11 — Nasce um cadastro novo, "Operações"**, usado na **Ordem de compra**: campo obrigatório no cabeçalho, sem
  Atividade, levado à despesa gerada. Não é o cadastro antigo (esse virou "Tipos de serviço"). **01/12/2026:** a
  Operação é a mesma dos documentos fiscais ([operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md));
  no protótipo, já é o campo obrigatório da Ordem avulsa e aparece no detalhe e na lista da Ordem.
- **26/11 — A Operação é da Ordem de compra** (a entidade nova, de fornecedor único), não da Solicitação: a regra de
  24/11 foi escrita quando "Ordem de compra" era o nome da Solicitação; a decisão do dono confirma que o campo fica na
  Ordem (gerada ou avulsa) e segue dela para a despesa.
- ~~**24/11 — A Operação classifica o custo:** cada Operação tem categoria financeira e centro de custo padrão; na
  autorização, o rateio vem preenchido com eles (100%) e quem organiza a despesa pode ajustar ou dividir, como hoje.~~
  **Substituída em 02/12/2026 (dono, leva 2 da Ordem):** a Operação tem só a **categoria financeira padrão** (o
  **centro de custo é da fazenda**, nunca da Operação) e o rateio nasce na Ordem só para o que vira custo na compra —
  ver "Custo, rateio e saldo da Ordem", abaixo.
- **26/11 — Ordem de compra do tipo Serviço passa a usar Tipo de serviço e Serviço** (campo "Serviço" no item), em vez
  de texto livre. Ainda não está no protótipo nem na API (ver "A fazer").

**Objeto único de compra (decisões do dono de 02/12/2026)**

- **02/12/2026 — Solicitação, Cotação e Ordem de compra são etapas de UM MESMO OBJETO.** No banco é um registro só (hoje
  `request_purchases`, cujo `status` já percorre Solicitação → Cotação → aprovação/ciência → compra → recebimento). No
  front as três funcionalidades continuam separadas, mas **funcionam como filtros por etapa**: cada tela lista só os
  objetos da sua etapa e, ao mudar de etapa, o objeto "anda" de uma tela para a outra.
- **02/12/2026 — Um código só em todas as etapas:** a **0022** é Solicitação, depois Cotação, depois Ordem.
  ~~Códigos próprios COT-xxxx (Cotação) e OC-xxxx (Ordem)~~ saíram do mock e das telas.
- **02/12/2026 — Três pontos de partida:** Nova solicitação (nasce na etapa Solicitação), Nova cotação (nasce na etapa
  Cotação, sem passar pela Solicitação) e Nova ordem avulsa (nasce na etapa Ordem). A numeração é uma só (0032, 0033…).
- **02/12/2026 — Mudanças de etapa:** "Aceitar e cotar" muda o objeto para a Cotação (~~a situação "Convertida em
  cotação"~~ sumiu); "Finalizar e gerar ordens" muda para a Ordem (direto, ou depois da ciência e da aprovação).
- **Premissa (02/12/2026) — Mais de um fornecedor ao finalizar:** o objeto vira a Ordem do fornecedor de **maior
  valor** e mantém o código; para cada outro fornecedor nasce um **objeto-filho** já na etapa Ordem, com código
  "0022-2", "0022-3"… (do maior para o menor valor) e vínculo com o pai (`parent_uuid`, como a sub-solicitação de hoje).
  Com um fornecedor, o objeto inteiro vira Ordem. **08/12/2026:** continua valendo, agora por proposta aprovada (e,
  no perfil Simples, por grupo de fornecedor); o que nenhuma proposta cobre vira um filho na etapa **Cotação** (nova
  rodada), numerado depois das Ordens filhas.
- **02/12/2026 — Endereço antigo:** abrir a tela de uma etapa por que o objeto já passou mostra o aviso **"Este pedido
  agora está em <etapa>"** com o link para a tela da etapa atual (mesmo uuid); o que aconteceu naquela etapa continua
  para leitura (é o destino dos links de "Origem").
- **Premissa (02/12/2026) — "Criadas por mim"** (tela de Solicitações) lista os objetos do solicitante **em qualquer
  etapa**, com a coluna **"Etapa"**, que leva à tela certa; o clique na linha também abre a etapa atual.
- **02/12/2026 — Origem e rastreio:** o objeto guarda o histórico das etapas (quem moveu e quando). A aba "Origem" da
  Ordem mostra a etapa anterior (a Cotação 0022, com data e comprador); a Cotação mostra a Solicitação (se houve: data e
  solicitante); o **filho mostra o pai**. Continua "cada um mostra só o passo anterior".
- **02/12/2026 — O "tipo" na Solicitação e na Cotação é a OPERAÇÃO**, que pauta as mecânicas por trás (produto ou
  serviço vem do Tipo de operação; a alçada usa o tipo de operação; restrições futuras de produto). Na Solicitação, o
  campo ~~"Produto ou serviço"~~ virou **Operação** (as ativas de entrada); por baixo, para a API atual, grava o tipo
  legado derivado do Tipo de operação (produto → P, serviço → S, ambos → P — premissa para "ambos"); `?tipo=` legado
  continua (restringe as Operações às de mesmo produto/serviço). Listas e filtros mostram e filtram por **Operação**
  (coluna "Operação" no lugar de "Tipo"). A Cotação **herda** a Operação da Solicitação e pode trocar enquanto Aberta;
  a Ordem já tinha (cabeçalho e linha).
- **02/12/2026 — Tudo o que já funcionava continua:** ciência do encarregado e aprovação por alçada na Cotação
  (Completo/Padrão), Simples gerando a Ordem na hora, Ordem avulsa com alçada, envio ao fornecedor e link público com
  senha, mapa de cotações, bonificação, parcelas, recebimento parcial, mínimo de cotações e total escolhido.

**Custo, rateio e saldo da Ordem (decisões do dono de 02/12/2026, leva 2 da Ordem; convergência com a fiscal)**

Base: `CORE_WORKSPACE/06-Propostas_Evolucao/convergencia-suprimentos-fiscal.md` (seção 3, itens 4 e 5; seções 4, 5 e
5.1) e o Doc. 2 fiscal (C-12, C-17, C-18, ESP-19, ESP-30 regra 5, ESP-34; Q-22, D-19, D-21).

- **02/12/2026 — O rateio da Ordem (peça C-18) só vale para o custo que nasce na compra:** item **sem armazém** e
  **serviço** (Q-22, ESP-34). Para cada linha assim, o rateio (categoria financeira, centro de custo e percentual)
  **nasce dos padrões**, na ordem da ESP-30 (regra 5): **Operação (categoria padrão) → produto (ou o Serviço) →
  fornecedor → categoria na fazenda**. ~~O **centro de custo vem da fazenda da Ordem** (o centro padrão dela), nunca da
  Operação.~~ (Substituída em 02/12/2026 pela onda F2 fiscal, com `FISCAL_PROTOTYPE`; sem a flag fiscal vale como
  estava.) **O centro nunca vem da Operação (D-25): vem do produto (se for da fazenda da Ordem), senão do rateio
  padrão da categoria na fazenda, senão do centro padrão da fazenda** (premissas PF2-3 e PF2-4, em
  [categorias-financeiras.md](categorias-financeiras.md)). Cada divisão mostra a **origem** pela C-01 ("Da Operação",
  "Do produto", "Rateio padrão da categoria"… ou "Ajustado").
- **02/12/2026 — Classificação e conta em leitura:** a classificação **Custeio/Investimento** aparece só para leitura,
  herdada da categoria (D-21); ~~a conta contábil é **"Definida pela categoria"** (D-19 = A)~~ (substituída em
  02/12/2026, onda F2: com a flag fiscal, **a conta contábil da categoria aparece pelo código e nome**, ou "Sem conta
  contábil"; D-19 = A). Detalhe da peça em [rateio-unico.md](rateio-unico.md).
- **02/12/2026 — Fechamento:** cada **linha** da Ordem fecha **100%** (premissa PR-1); o erro aponta a divisão e a
  diferença; nada é ajustado em silêncio (ESP-30, regras 2 e 10).
- **02/12/2026 — Item de armazém não tem rateio na Ordem:** a linha mostra **"O custo nasce na saída do estoque
  (requisição ou apontamento)."**; a de custo na compra, "O custo nasce na compra (veja o rateio)." A bonificação
  (não gera financeiro) não tem rateio.
- **02/12/2026 — O ordenador de despesas ajusta o rateio na aprovação:** no painel de aprovação (Cotação e Ordem), quem
  está **na vez** e é **ordenador de despesas** (ficha do Aprovador) ganha **"Ajustar rateio"** antes de aprovar; os
  demais veem o rateio **em leitura** (ESP-30, regra 7). O ajuste feito na Cotação **segue para a Ordem** (ESP-30,
  regra 6).
- **02/12/2026 — O saldo da Ordem só baixa pela nota vinculada:** ~~"Registrar recebimento" (NF + quantidades, baixava
  o saldo)~~ virou **"Vincular nota"**: a nota (número, série, emissão, fornecedor) e os itens dela; a tela casa **item a
  item** com as linhas da Ordem (**produto + operação**; compra e bonificação separadas) e mostra **nota × ordem × saldo
  × recebido** (C-12, C-17). Ao confirmar, baixa o saldo e a nota entra na aba Notas fiscais com os itens vinculados.
  - **Fornecedor diferente do da Ordem bloqueia**; a mesma nota (número + série) também; item sem linha de mesmo
    produto e operação também (PR-7); **quantidade acima do saldo bloqueia**.
  - **Divergência de preço acima da tolerância** (premissa PR-5: **2%**) marca a linha e manda a Ordem para a
    **aprovação pela alçada** (o mesmo painel); o saldo só baixa quando aprovada (PR-6).
  - **03/12/2026 — onda F7a fiscal (com `FISCAL_PROTOTYPE`):** "Vincular nota" abre a **nota de entrada por
    conferência** já com esta ordem (um motor só para a Ordem e para Doc. Fiscal / Entrada). Os bloqueios de
    fornecedor, nota repetida e ordem cancelada continuam; ~~item sem linha e quantidade acima do saldo bloqueiam~~ — lá
    viram **divergência com decisão por item** (aceitar ~~, recusar o item~~ ou pedir ajuste; item sem linha ou linha sem
    saldo só ~~recusa ou~~ pede ajuste). ~~A alçada do preço continua a mesma (PR-6).~~ Substituída em 04/12/2026
    (decisão do dono, presunções 9 e 10): com a flag, a nota de entrada nunca vai à alçada, sem a tolerância de 2%; o
    preço acima aceito só fica registrado, e "Recusar o item" saiu. Sem a flag fiscal, o diálogo desta
    leva. Detalhe em [nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md).
- **02/12/2026 — "Conferência física"** (o antigo recebimento): registro da **chegada física sem mexer no saldo** — ~~quem
  conferiu, quando~~, observação e as quantidades conferidas; **opcional**. Premissa PR-9: para **serviço sem nota**, é o
  único jeito de **concluir** a linha (~~"Serviço sem nota: concluir a linha com esta conferência"~~ "Dar baixa sem nota"
  baixa o saldo dela). Quem conferiu, a data e o nome do interruptor: Substituída em 29/12/2026 (front oficial).
- **02/12/2026 — "Parcialmente recebida" continua**, agora movida pela nota vinculada (e pela conclusão do serviço sem
  nota).

**Onda F7b da fila fiscal (03/12/2026; protótipo, não portar; só com `FISCAL_PROTOTYPE`)** — ver
[fiscal-fila-de-producao.md](fiscal-fila-de-producao.md) e
[nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md) (Contas a pagar)

- **"Gerar financeiro"** (ESP-25, regra 5 e aceite 3; ESP-30, aceites 1 e 2): na Ordem recebida (situações 8 e 9) e
  **sem nota vinculada** — o serviço concluído pela conferência física (PR-9). O diálogo traz em leitura o fornecedor, a
  fazenda e o valor (o recebido × o preço das linhas que geram financeiro), e já preenchidas as parcelas da ordem (na
  mesma proporção; sem parcelas, uma a 30 dias) e o rateio da ordem (C-18, "Do documento"). Tudo revisável; o ajuste
  vale só para o título e fica no histórico dele. "Gerar título" cria o título; o botão vira **"Ver título"** e a aba
  Pagamento lista os títulos a pagar da ordem, ligados (PF7-27).
- **Um título só** (ESP-25, aceite 4): a ordem que já tem título, ou que tem nota vinculada (o título nasce da nota),
  não gera outro; a recusa tem a mesma frase na tela e no simulador (`payableFromPurchase`). Se outra pessoa gerou o
  título enquanto o diálogo estava aberto, a recusa aparece e a ordem recarrega com "Ver título".
- ~~**Operação por linha na Ordem gerada pela Cotação** (ESP-23, regra 2): com a ordem "Aguardando a Compra" (6), a linha
  que não recebeu nada troca a Operação na coluna "Operação", só entre as Operações da mesma classe (gera financeiro ou
  bonificação), para o total não mudar; a recusa tem a mesma frase na tela e no simulador (`lineOperation`) (PF7-26).~~
  Substituída em 29/12/2026 (front oficial): a coluna é só leitura.
- **Quem faz o quê na Ordem** (PF7-29): cancelar saldo, conferência física ~~e trocar a Operação da linha~~, editar entrega e
  parcelas, recalcular impostos e vincular CT-e (29/12/2026) pedem `request-purchases_edit`; "Vincular nota", `request-purchases_edit` ou `invoices_create` (a Faturista vincula a nota);
  "Gerar financeiro", `request-purchases_financial`. O Contador só consulta: a Ordem abre sem botões além de "Voltar".
  Sem a flag fiscal, como antes.

| Código | Quem decide | Premissa | Onde mexe se mudar |
|---|---|---|---|
| ~~PF7-26~~ | **Dono** | ~~A Operação da linha da Ordem da Cotação só muda com a ordem "Aguardando a Compra" (6), na linha sem nada recebido, e para a mesma classe (gera financeiro ou bonificação)~~ Substituída em 29/12/2026 (front oficial) | ~~`lineOperation.ts`, `/line-operation`~~ (removidos) |
| PF7-27 | **Financeiro** | "Gerar financeiro" só na ordem recebida (8 e 9) sem nota; valor = recebido × preço das linhas que geram financeiro, mais frete, seguro, outras despesas e IBS/CBS na parte recebida (29/12/2026, como a API); parcelas da ordem na mesma proporção ou uma a 30 dias; rateio herdado da ordem | `src/utils/payableFromPurchase.ts` (`orderPayableBase`, `orderFinancialAction`, `defaultPayableDue`) |
| PF7-29 | **Dono** | Permissões da Ordem como acima; a Faturista vincula a nota e o Contador só consulta. O mapa definitivo de perfis é da UT-05 | `PurchaseOrderEntityDetail.tsx` (`canEdit`, `canLinkInvoice`, `canFinancial`) |

**Solicitação de compra × Ordem de compra (conceito de 26/11, depois da conversa do dono com o CEO)**

- **26/11 — A Solicitação de compra continua como era:** mantém os ajustes visuais e a tela única com o combo de status.
  O nome "Ordem de compra" dado a ela em 24/11 (`521ead7`) foi desfeito (`2920f89`).
- **26/11 — A Ordem de compra é de um único fornecedor.** Começa sozinha (**avulsa**) ou ~~nasce de uma
  Solicitação~~ — **01/12/2026 (Onda 4):** nasce de uma **Cotação** ("Finalizar e gerar ordens", com o preço cotado) e
  mostra a Cotação de origem; nunca direto da Solicitação (ver [cotacao-de-compra.md](cotacao-de-compra.md)).
  **02/12/2026:** ~~"é nova", uma entidade à parte~~ — é a etapa Ordem do objeto único (ver acima).
- ~~**26/11 — Uma Solicitação gera N Ordens:** se um fornecedor não tem todos os itens, nascem várias ordens, uma por
  fornecedor. A Solicitação continua viva e ligada às suas Ordens, e mostra quanto de cada item já está em ordem.~~
  **Substituída em 01/12/2026** (reunião, Onda 4): a **Cotação** gera as Ordens, uma por fornecedor escolhido; ~~a
  Solicitação termina "Convertida em cotação" ao virar Cotação e mostra só a Cotação~~ — **02/12/2026 (objeto único):**
  o mesmo objeto muda de etapa; com mais de um fornecedor, os outros viram filhos ("0022-2"…).
- **26/11 — A tela única com o combo de status é a lista de Solicitações** (menu "Solicitações de compra"); as Ordens
  têm lista e detalhe próprios (menu "Ordens de compra"). **02/12/2026:** cada lista traz só os objetos da sua etapa
  (exceto "Criadas por mim", premissa acima).
- **26/11 — O que é da Ordem (fornecedor único) sai da Solicitação:** fornecedor, previsão de entrega, entrega,
  pagamento, notas fiscais, recebimento e cancelar saldo. Na Solicitação ficam cotação (onde se escolhem os
  fornecedores), autorização, rateio, vínculos, ~~"Gerar ordens"~~, duplicar e reabrir. **01/12/2026 (Onda 4):** a
  cotação (envio, mapa, respostas) e "Gerar ordens" passaram para a tela da Cotação; na Solicitação fica "Aceitar e
  cotar".
- **26/11 — A previsão de entrega é uma só, da ordem** (o fornecedor é um só), não de cada item.
- **02/12/2026 — A Ordem avulsa acima da aprovação automática passa pela alçada** (decisão do dono), com a mesma regra
  da Cotação: tipo de operação da Ordem, faixa pelo **total financeiro da Ordem** (sem a bonificação e sem as despesas),
  aprovadores da faixa que controlam a fazenda da Ordem, ordem pela hierarquia e 2ª aprovação pelo encarregado de quem
  aprovou. Nasce **"Aguardando aprovação"** e só fica **ativa ("Aguardando a compra")** quando aprovada; a **recusa**
  (com motivo) deixa a Ordem **"Recusada"**. **Sem ciência** (a ciência é depois da cotação, e a avulsa não tem
  cotação). Dentro da aprovação automática (ou no perfil Simples), nasce direto. A criação mostra o caminho (direto ou
  aprovação) **antes de salvar**. ~~A avulsa não passa por aprovação (26/11)~~.
- **02/12/2026 — Reembolso, Adiantamento e Despesa fixa saem de vez da Solicitação** (decisão do dono): não só da
  criação — também do atalho `?tipo=`, da leitura, das listas e dos dados de demonstração. Os "tipos e categorias" de
  compra deram lugar a **Operação e Tipo de operação**; ~~na Solicitação fica só **"Produto ou serviço"**~~ — mais tarde
  no mesmo dia, o "tipo" da Solicitação virou a **Operação** (ver "Objeto único", acima).
  ~~R, A e B aparecem com o próprio nome, só leitura (Onda 2)~~.
- ~~**25/11 (Pietro, decisão 4 do plano) — 4 categorias no lugar dos 11 tipos:** Produto (Produto);
  Serviço (Serviço, Diária, Empreitada, Frete, Manutenção); Reembolso e adiantamento (só financeiro); Despesa fixa.
  Manutenção dentro de Serviço é ponto a conferir na F0. 26/11: a categoria aparece na Solicitação e na Ordem.~~
  **Substituída em 01/12/2026** (ver [suprimentos-ondas-reuniao-01-12.md](suprimentos-ondas-reuniao-01-12.md),
  Onda 2): na Ordem de compra, Tipo e Categoria viram a **Operação** (cadastro de Operações, só as ativas de
  entrada); na Solicitação, o tipo vira ~~**"Produto ou serviço"** (grava P ou S por baixo)~~ — **02/12/2026:** a
  **Operação** (grava o tipo legado derivado do Tipo de operação) — e a Categoria sai.
- ~~**25/11 — 2 marcações:** Emergencial vira a marcação **Urgência** (perfil Simples) e Compra efetuada vira
  **Regularização** (pula a cotação); 26/11: a marcação aparece na Solicitação e na Ordem.~~ **Substituída em
  01/12/2026:** a marcação sai de tudo; quem tem pressa abre a Ordem avulsa (ver
  [suprimentos-ondas-reuniao-01-12.md](suprimentos-ondas-reuniao-01-12.md), Onda 1). Emergencial e Compra efetuada
  caem em Produto.
- ~~**Protótipo com 6 categorias** (Insumos, Manutenção, Serviços, Adiantamento e reembolso, Despesas fixas, Frete),
  mantendo Emergencial e Compra efetuada como tipos~~ — **substituída em 26/11** pela regra acima (`9df55f8`).
- **26/11 — A nova OS entra em Serviço**, pelo "Gera execução" do Tipo de serviço, sem categoria nova.
- ~~**24/11 — Todas as telas de solicitação convergem numa única "Ordens de compra"**, filtrável por status
  (solicitação, cotação, aprovação, compra, recebimento, encerradas).~~ **Substituída em 26/11:** convergem numa única
  **"Solicitações de compra"**, com o mesmo filtro por status.

**Visual e protótipo**

- **25/11 — Pedido do dono para o visual:** a ordem de compra é complexa e a aba de cotações estava ruim; visual
  minimalista e funcional, no padrão do sistema.
- **25/11 — Protótipo da Ordem de compra (não portar):** serve para apresentar o fluxo antes de a API existir. Só liga
  com dados fictícios; no front oficial fica sempre desligado. O `StepTrack` do kit é portável.
- ~~**27/11 — Etapas da Solicitação por perfil, terminando na Ordem de compra:** **Simples** Pedido → Ordem de compra;
  **Padrão** Pedido → Cotação → Aprovação → Ordem de compra; **Completo** Pedido → **Ciência** → Cotação → Aprovação →
  Ordem de compra. A **ciência do gestor vem logo depois do pedido** (perfil Completo).~~ **Substituída em 01/12/2026**
  (Onda 4): **Simples** Pedido → Cotação (automática) → Ordem; **Padrão** Pedido → Cotação → Aprovação → Ordem;
  **Completo** Pedido → Cotação → Ciência → Aprovação → Ordem (dupla ciência depois da cotação), mostradas na
  Solicitação, na Cotação e na Ordem. Recebimento e encerramento são de cada Ordem, na tela dela. ~~Padrão e Completo com as mesmas etapas, a "ciência da diretoria" depois da aprovação e
  a linha indo até Recebimento e Encerrada~~ — substituída em 27/11.
- ~~**27/11 — A previsão de entrega da Ordem é só leitura** (sem "Alterar previsão"). "Definir/Alterar previsão" no
  detalhe da Ordem (26/11) — substituída em 27/11.~~ Substituída em 29/12/2026 (front oficial): "Editar entrega".
- **27/11 — Mapa de cotações abre em pop-up, no lugar do Excel:** compara os fornecedores item a item, com o **mais
  barato no geral primeiro** (quem cotou todos os itens, do menor para o maior total; depois quem cotou parte; por
  último quem não respondeu), o **menor preço de cada item** em destaque e ~~o "**melhor de cada item**" (total,
  quantos fornecedores e economia sobre o melhor total)~~. **Substituída em 08/12/2026:** no lugar, a "**Sugestão de
  menor custo**" por propostas inteiras (total, quantas propostas e quantos itens cobre), mais as linhas Validade e
  "Aceita fornecimento parcial".
- **02/12 (Onda 6) — Parametrizações separadas:** a tela ~~"Fluxo da ordem de compra"~~ virou **"Fluxo de compra"**
  (só perfil e aprovação automática), dentro do grupo **Parametrizações** de Suprimentos, ao lado de **Faixas de
  cotação** e **Alçadas de aprovação**. A Cotação passa a exigir o mínimo de cotações da faixa e, acima da aprovação
  automática, a aprovação da alçada. Detalhe em [parametrizacoes-de-compra.md](parametrizacoes-de-compra.md).
- **26/11 — Aprovação automática por Valor, Prazo e Contagem** (tela "Fluxo da ordem de compra", protótipo): a soma
  das ordens aprovadas sem aprovador dentro do **prazo** (diário, semanal, mensal ou anual) não passa do **valor**;
  acima dele, a ordem vai para o aprovador. A **contagem** decide a janela: **dias corridos** conta para trás a partir
  de hoje (1, 7, 30 ou 365 dias, incluindo hoje); **período fechado** corta no início do período (hoje, segunda-feira
  da semana, dia 1 do mês, 1º de janeiro).
- ~~**26/11 — "Aprovação automática até" (valor por ordem) com o interruptor "Limite diário"**~~ (outra sessão, sem
  commit). **Substituída em 26/11** pela regra acima.
- ~~**26/11 — Aprovação automática com valor por ordem, limite diário e transações por dia, que se redistribuíam
  (limite diário = valor por ordem × transações por dia)**~~ (commit `9b70d01`). **Substituída em 26/11** pela regra
  acima.
- **26/11 — Cores:** o status **"Pedido Não Aprovado"** passou de rosa para **laranja sóbrio** (token `supplyStatus5`),
  distinto do vermelho de Cancelado; a linha do tipo **Emergencial** ficou em **rosado pastel** (token
  `supplyEmergencyRowBg`).

## O que mudou

### Ordem igual à do front oficial (protótipo, não portar, 29/12/2026)

| Onde | O que a pessoa vê |
|---|---|
| Lista | "Filtros" abre o filtro lateral; 10 ordens por página; o total é o total a pagar |
| Detalhe, aba Itens | Colunas "Cancelado" e IBS/CBS, etiqueta do tipo da linha, totais ("Total dos itens", "Bonificação (informativo)", "Total a pagar"), saldo por documento e a seção de impostos com "Recalcular" |
| Detalhe, abas Entrega e Pagamento | "Editar entrega", "Previsão original", forma e situação de cada parcela, "Editar parcelas", "Soma das parcelas" × total a pagar |
| Detalhe, aba Histórico | "Histórico (n)": decisões e movimentações numa aba só (~~histórico acima das abas~~) |
| Detalhe, ações | "Mais ações", "Cancelar saldo" por linha, "Vincular CT-e", "Conferência física" com "O que chegou" e "Dar baixa sem nota" |
| Nova ordem avulsa | Safra, forma de pagamento, gerador e editor de parcelas, prévia dos impostos e do total a pagar, aviso das duas ordens e bloqueio acima da maior alçada |

- **Nomes trocados:** "Total financeiro" → "Total dos itens"; "Total da ordem com despesas" → "Total a pagar"; "Total
  parcelado" → "Soma das parcelas"; "Pedido-pai" → "Pedido de origem"; "Nova ordem de compra avulsa" → "Nova ordem
  avulsa"; "Condição de pagamento" → "Forma de pagamento"; "1º vencimento" → "Vencimento da 1ª parcela"; "Dias entre
  parcelas" → "Intervalo entre parcelas (dias)"; "Vlr. unitário" → "Unitário"; "Produto / descrição" → "Item"; "Conferido
  por" → "Quem conferiu"; "Itens conferidos" → "O que chegou"; "concluiu a linha" → "baixa sem nota".
- **Telas (`src/pages/Administrativo/OrdensCompra/prototype/`):** `PurchaseOrderEntityDetail`, `PurchaseOrderEntityList`,
  `PurchaseOrderStandaloneForm`, `PhysicalConferenceDialog` e `Solicitacao/prototype/PrototypeFinancePanels` refeitas; novos
  `OrderActionDialogs`, `OrderMoreActions`, `OrderInstallmentsEditor`, `OrderTaxes`, `OrderDetailParts`,
  `StandaloneOrderPanels` e `FilterSidePurchaseOrders`. Saíram `StandaloneInstallmentsTable` e `lineOperation`.
- **Regras puras (mesma pasta):** `orderInstallments`, `orderGroups`, `orderMoreActionItems`, `purchaseHarvest`,
  `purchaseOrderLines`, `purchaseOrderReceiving` e `standaloneOrder`; a tela e o simulador usam as mesmas funções e frases.
- **Simulador (não portar):** rotas novas em `purchaseOrdersDemo.ts` (entrega, parcelas, impostos, CT-e, cancelar por
  linha, prévia da avulsa, "Mais ações"), dados em `purchaseOrderFlowDemo.ts` e a Ordem **0028** (NPK com frete).
- **Textos:** módulo `orderFlow` (`languagePurchaseOrderFlow.ts` nos 3 idiomas e no tipo); as chaves antigas sem uso saíram.

### Tela única de Solicitações de compra (feito, 25/11; nome corrigido em 26/11)

> Nasceu como "Ordens de compra" em 25/11; desde 26/11 é a lista de **Solicitações** (menu "Solicitações de compra").
> A rota ficou a mesma.

- **Rota:** `/administrativo/ordens-de-compra?visao=<visão>`; abre com qualquer uma das 6 permissões de leitura das
  listas. Sem `?visao`, abre em **Todas**.
- **Visões**, num **seletor único** (`components/ui/ViewSelect.tsx`: ícone + nome + contador; menu com todas e check
  na atual): Todas (`/request-purchases?scope=all`), Criadas por mim (`/request-purchases`), Comigo (`my-processes`),
  Para eu aprovar (`/request-authorizations`), Em cotação (`in-quotation`), Em compra (`in-purchase`), Recebimento
  (`/request-receipts`), Rejeitadas (`rejected?status=5`) e Canceladas (`rejected?status=10`). Cada visão só aparece
  para quem tem a permissão da lista de origem; `?visao=encerradas` (link antigo) abre Rejeitadas.
- **Linha única de controles:** busca e, à direita dela, o seletor; no outro extremo, configurar colunas, Filtros e
  **Novo** (fixo em toda visão, para quem pode criar). Toda visão tem busca e Filtros ("Comigo" ganhou os dois).
- **Contador** de cada visão: o `pagination.total` da própria lista, pedido com 1 item
  (`OrdensCompra/usePurchaseOrderViewCounts.ts`); atualiza junto com a lista.
- **Clique na linha** abre a ordem: em "Para eu aprovar", a tela de autorização; nas demais, a **visualização**. Na rota
  antiga de "Criadas por mim" o clique também passou a abrir a visualização (antes abria a edição).
- **Aviso de ordens negadas** (`DeniedRequestsModal`) não abre na tela única; continua nas rotas antigas.
- **Como:** cada visão é a lista atual embutida (`components/EmbeddedList.tsx`), com mesmas colunas, filtros, ações por
  linha e diálogos. O contexto agora leva: `toolbarStart`/`toolbarEnd` (seletor e Novo na linha da busca),
  `fixedFilter` (situação ou escopo imposto pela visão), `onRowOpen` (clique na linha) e o ponto `actionsTarget`, para
  onde o `HeaderGrid` manda os botões da lista. Leem o contexto: `ContainerGrid`, `PageHeader`, `HeaderGrid`,
  `ListToolbar`, `Table` e `DeniedRequestsModal`; fora da tela única nada muda.
- **Menu:** Suprimentos mostra "Solicitações de compra" e "Parâmetros SLA" (com o protótipo ligado, também "Ordens de
  compra" e "Fluxo da ordem de compra"). **01/12/2026:** com o protótipo ligado, ~~"Parâmetros SLA"~~ sai do menu, a
  rota `/administrativo/sla` some e a ação "Relatório SLA" sai das listas (Substituída em 01/12/2026, ver
  [suprimentos-ondas-reuniao-01-12.md](suprimentos-ondas-reuniao-01-12.md)); sem o protótipo, nada muda. Chave `UNIFIED_PURCHASE_ORDERS_ENABLED`
  (`config/v2/purchaseOrdersFeature.ts`); com `false` volta o menu antigo. As rotas antigas seguem vivas (sino,
  favoritos, links).
- O que ainda depende da API está em "A fazer".

### Visual da Ordem de compra (feito, 25/11)

- **Topo:** situação (tag com a cor da lista), código e responsável atual na linha do título, sem faixa própria.
- **Ações de trâmite** (Receber, Transferir, Voltar etapa, Justificativa da cotação, Finalizar) no **rodapé**, à
  direita, antes de Salvar; só aparecem para quem pode executá-las.
- **Dados Gerais fixos acima das abas**, sem títulos de seção: Código, Tipo, Prioridade, Data do pedido, Solicitante,
  Encarregado (e NF-e na visualização), depois Descrição/Chamado, Justificativa e Observação. Edição em 3 colunas e
  áreas de texto com 3 linhas; visualização em 4 colunas e 2 linhas, para as abas aparecerem na primeira tela
  (1366×768).
- **Abas** abaixo: Itens, Anexos, Histórico, Cotações e, só na visualização e quando há dado, Autorização,
  Recebimento, Rateio e Sub Solicitações (`RequestPurchaseViewSections.tsx`, uma seção por aba; Responsável,
  Prioridade, Tipo e Mapa de cotações não se repetem). `?tab=0` antigo abre Itens; erro de validação em Dados Gerais
  rola até eles.
- **Itens, Anexos e Rateio/Sub Solicitações em tabela** (`SimpleTable`), com cabeçalho "título + contador + ação" e
  vazio tracejado (`Solicitacao/RequestTabParts.tsx`). Itens editáveis na própria linha; **todo item tem Valor (R$) e
  Descrição** (obrigatórios só onde o schema exige; o envio já manda os dois). Anexos com upload compacto
  (`FileUpload compact`).
- **Histórico em linha do tempo** (`components/ui/EventTimeline.tsx`): do mais recente para o mais antigo, ponto na
  cor da situação, data, responsável, tempo gasto e justificativa.
- **Cotações:** os cartões altos viraram um **comparativo**:
  - resumo no topo: fornecedores, respondidas ("3 de 15") e menor valor com o fornecedor;
  - tabela (`SimpleTable`) com Fornecedor (data e quem cotou), Situação, Valor, Desconto, **Valor final** e Saving;
    recebidas primeiro, do menor para o maior valor final, com a marca "Menor valor"; cotação ainda não recebida
    mostra "—" no lugar de R$ 0,00 (regra em `quotationRanking.ts`, com teste);
  - marcar todas no cabeçalho; "Enviar e-mail (n)" só aparece com cotação marcada;
  - "Enviar para autorização" saiu do menu de cada cotação (ele age sobre a ordem, não sobre a cotação) e foi para o
    cabeçalho da aba; com ao menos uma cotação recebida ele vira a ação principal e "Adicionar fornecedor" fica
    secundário.

### Mudanças globais que nasceram aqui (feito, 25/11)

- **Ícone de configurar colunas** em todas as listas: papel `columns-settings` (`Columns3CogIcon`, HugeIcons) em
  `design/icons.ts`; o botão do `GridSettingsFloatingPanel` ganhou a moldura e a altura do "Filtros".
- **`FormContainer`:** a área de rolagem não alarga mais com conteúdo largo (`min-width: 0`); tabelas largas rolam
  dentro delas.
- **`Table`:** aceita "abrir linha" vindo do `EmbeddedList` (`onRowOpen`), sem mudar as outras telas.

### Cores de status e linha Emergencial (feito, 26/11)

- **Pedido Não Aprovado (status 5):** laranja sóbrio no lugar do rosa do legado. Token `supplyStatus5` em
  `styles/theme/semantic/light.ts` e `dark.ts` (tipo em `@types/theme.d.ts`); usado por
  `constants/RequestPurchases/request-purchase-status.ts`.
- **Linha do tipo U (Emergencial):** rosado pastel, token `supplyEmergencyRowBg` (claro e escuro), aplicado pela
  `Table` (`getRowHighlight`) com a regra `components/Suprimentos/emergencyRow.ts` nas listas de Suprimentos.

### Protótipo visual para apresentação (protótipo, não portar)

Plano: documento "Ordem de compra — protótipo visual para apresentação" (roteiro de 9 passos, 16 peças, 5 lotes),
feito sobre o plano "Ordem de compra — validação e plano" (fases F0–F6). Mostra o fluxo antes de construir a API.

- **Chave:** `PURCHASE_ORDER_PROTOTYPE` (`config/v2/purchaseOrderPrototype.ts`). Só liga com os dados fictícios
  (`yarn dev` com mocks ou build de demonstração); `VITE_PURCHASE_ORDER_PROTOTYPE=false` desliga. No front oficial é
  sempre `false`.
- **Dados de demonstração** (`mocks/dev-api/handlers/purchaseOrdersDemo.ts`): 10 ordens de fazenda, uma em cada
  situação, com itens, movimentações, aprovador, rateio e cotações coerentes; respondem às 9 visões da lista, ao
  detalhe e às cotações. A ordem do roteiro é a **0012** (adubação de plantio, compra efetuada, AgroNutri). Nomes
  todos fictícios.
- **Campos de protótipo** (ainda não existem na API; tipos em `Solicitacao/prototype/prototypeFields.ts`): na ordem,
  `flow_profile` (Simples, Padrão, Completo), `winning_provider`, `buyer`, `cancelled_at_step`, `delivery_forecast` (~~a
  mais tarde entre os itens~~; 26/11: uma data da ordem), `delivery` (`freight_type` CIF/FOB, `place`, `carrier`, `needs_unloading`, `note`)
  `approvals[]` (`level`, `level_label`, `user`, `status` approved/rejected/pending, `decided_at`, `note`), `payment`
  (`condition`, `installments[]` com `seq`/`due_date`/`value`/`status`, `expenses` frete/seguro/outras), `invoices[]`
  (`issuer`, `number`, `series`, `issued_at`, `entered_at`, `value`) e `receipt_partial`; no item, `unit_price`,
  `received_quantity` e `cancelled`. A origem usa os campos que a API já tem (`parent`, `children`), só que hoje não
  vêm no detalhe.

| Lote | Peça | Onde | Situação |
|---|---|---|---|
| 1 | Dados de demonstração | `mocks/dev-api/handlers/purchaseOrdersDemo.ts` | feito |
| 1 | Etapas da OC no topo (Pedido → Cotação → Aprovação → Compra → Recebimento → Encerrada; a etapa que o perfil não tem não aparece e a numeração conta só as que existem; parada em vermelho) | `components/ui/StepTrack.tsx` (kit, portável) + `Solicitacao/prototype/purchaseOrderSteps.ts` (regra, com teste) | feito |
| 1 | Fornecedor e comprador no topo. **26/11:** na Solicitação ficaram Comprador e "Ordens de compra geradas"; o fornecedor é da Ordem | `Solicitacao/prototype/PurchaseOrderProcessBar.tsx` | feito; mudou em 26/11 |
| 2 | Itens com saldo na visualização: Qtde, Vlr. unitário, Vlr. total, Recebido, Saldo, Previsão e total (edição continua no `RequestItemRow`). **26/11:** na Solicitação, Recebido/Saldo viraram **Em ordem / Sem ordem**, a Previsão por item saiu e o rodapé diz "Total da solicitação"; Recebido e Saldo estão na Ordem | `Solicitacao/prototype/PrototypeItemsTable.tsx`; conta em `itemTotals` (com teste) | feito |
| 2 | ~~Previsão de entrega no topo da Solicitação, selo "Atrasada" e "Alterar"~~ — **26/11:** a previsão é da Ordem (uma por ordem, "Definir/Alterar previsão" no detalhe dela) | `PurchaseOrderProcessBar.tsx`; regra `isDeliveryLate` (com teste) | feito |
| 2 | Selo "Atrasada" na lista (Todas e Criadas por mim) | `Solicitacao/index.tsx`, coluna Descrição | feito |
| 2 | Aba Entrega: frete CIF/FOB, transportadora, descarga, destino e observação. **26/11:** saiu da Solicitação e está na Ordem (`PrototypeDeliveryPanel`) | `RequestPurchaseViewSections.tsx`, seção `delivery` | feito |
| 3 | Aprovações na aba Histórico (nível de alçada, aprovador, situação, data, parecer), acima da linha do tempo | `Solicitacao/prototype/PrototypeApprovalsTable.tsx`; campo `approvals[]` | feito |
| 3 | Aba Vínculos na visualização: ordem de origem e derivadas, com link (no lugar de Sub Solicitações); dado de demonstração: 0022 separada da 0013 | `RequestPurchaseViewSections.tsx`, seção `links` | feito |
| 3 | Duplicar: botão no rodapé (quem pode criar), diálogo com os itens marcáveis e "Nova ordem" preenchida (data de hoje; sem código, anexos, cotações e histórico) | `DuplicateOrderDialog.tsx`; regra `buildDuplicateState` (com teste); leitura do estado em `CreateOrUpdateSolicitacao.tsx` (por `location.key`, porque /visualizar e /novo reaproveitam a instância) | feito |
| 4 | Aba Pagamento: condição, despesas (frete, seguro, outras), parcelas e conferência parcelas × (itens + despesas). **26/11:** saiu da Solicitação e está na Ordem | `Solicitacao/prototype/PrototypeFinancePanels.tsx`; regra `paymentCheck` (com teste) | feito |
| 4 | Aba Notas fiscais: NFs com a soma ao lado do total. **26/11:** saiu da Solicitação e está na Ordem | `PrototypeFinancePanels.tsx` | feito |
| 4 | Registrar recebimento: NF + quantidade (inteira) por item (padrão = saldo); saldo cai e, sem saldo, vira recebida; NF entra na aba. **26/11:** ação da Ordem (`PrototypeReceiptDialog`), não mais da Solicitação | `PrototypeOrderActions.tsx` (rodapé); rota simulada `/prototype/receipt` | feito |
| 4 | Cancelar saldo, cancelar item e reabrir, com justificativa. **26/11:** Cancelar saldo é da Ordem; "Cancelar item" saiu da Solicitação; Reabrir ficou na Solicitação | `PrototypeOrderActions.tsx`, `PrototypeItemsTable.tsx`; rotas `/prototype/cancel-balance`, `/cancel-item`, `/reopen` | feito |
| 5 | Tela "Fluxo da ordem de compra" (`/administrativo/ordens-de-compra/parametros`, item de menu `adm-sup-flx` em Suprimentos): perfil Simples/Padrão/Completo, ~~categorias com os tipos atuais~~ (saíram em 01/12/2026), cotação por faixa de valor (editável), aprovação automática por **Valor, Prazo (diário, semanal, mensal, anual) e Contagem (dias corridos ou período fechado)**, com a frase "Hoje entram na soma as ordens de <início> até <hoje>" e níveis de alçada; "Salvar" só avisa (protótipo) | `OrdensCompra/PurchaseOrderFlowSettings.tsx`; regra `Solicitacao/prototype/autoApprovalWindow.ts` (com teste); rota e menu só com `PURCHASE_ORDER_PROTOTYPE`. A regra de redistribuição `autoApprovalLimits.ts` (e seu teste) saiu | feito |
| 5 | Diagrama do fluxo (F0): uma linha de etapas por perfil, só com as etapas que o perfil tem (linhas de tamanhos diferentes), legenda do que muda e as exceções (recusa, recebimento parcial, cancelamento, reabrir) | topo da mesma tela, `StepTrack` | feito |
| 5 | ~~Categoria no lugar do Tipo: campo somente leitura ao lado de Tipo, derivado dele. 6 categorias — 26/11: 4 categorias + 2 marcações (o campo mostra, por exemplo, "Produto · Urgência"); tabelas "Categorias" e "Marcações" no "Fluxo da ordem de compra"~~ **01/12/2026:** marcações e as duas tabelas saíram (Onda 1); o seletor de 11 tipos virou **"Produto ou serviço"** (grava P ou S) e o campo Categoria saiu (Onda 2) | `Solicitacao/prototype/requestItemKind.ts` (`itemKindOfType`, com teste; `purchaseOrderCategories.ts` removido); `CreateOrUpdateSolicitacao.tsx`; `Solicitacao/index.tsx` | feito; mudou em 01/12 |

**Ações simuladas (lote 4):** chamam `/request-purchases/{uuid}/prototype/*` (`prototype/prototypeActions.ts`), rotas
que só existem nos dados de demonstração. Mudam a ordem na memória do navegador e cada uma vira um evento na linha do
tempo; **recarregar a página volta tudo ao estado inicial** (útil para repetir a apresentação). Com o protótipo ligado,
o "Receber" original (API real) fica escondido.

### ~~Solicitação gera N Ordens de compra (protótipo, não portar, 26/11)~~

> **Substituída em 01/12/2026 (reunião, Onda 4).** O botão, o diálogo (`GenerateOrdersDialog.tsx`), a lista de Ordens
> geradas na aba Vínculos (`PrototypeGeneratedOrders.tsx`), as colunas "Em ordem / Sem ordem" dos itens e a rota
> simulada `generate-orders` saíram da Solicitação. Quem gera as Ordens é a Cotação ("Finalizar e gerar ordens", com o
> preço cotado); a regra `generateOrders.ts` continua e é reaproveitada lá. Ver [cotacao-de-compra.md](cotacao-de-compra.md).
> O texto abaixo fica como histórico.

- **Solicitação, rodapé:** "Gerar ordens de compra" (enquanto houver item sem ordem e a Solicitação não estiver
  encerrada ou cancelada). No diálogo, cada linha diz quanto do item vai para qual fornecedor; "Dividir" cria outra
  linha do mesmo item para outro fornecedor; quantidade inteira. Nasce **uma Ordem por fornecedor** e a Solicitação
  continua aberta.
- **Solicitação, aba Vínculos:** "Solicitação de origem", "Solicitações derivadas", **"Ordens de compra geradas"**
  (código que abre a Ordem, fornecedor, itens, previsão e situação) e **"Itens em ordem"** (pedido, em ordem, sem
  ordem). **Faixa do topo:** Comprador e "Ordens de compra geradas".
- Arquivos: `Solicitacao/prototype/generateOrders.ts` (`itemCoverage`, `validateGenerateOrders`,
  `buildGenerateOrdersPayload`, com teste), `GenerateOrdersDialog.tsx`, `PrototypeGeneratedOrders.tsx`,
  `PrototypeOrderActions.tsx`, `RequestPurchaseViewSections.tsx`; rota simulada
  `/request-purchases/{uuid}/prototype/generate-orders`. Kit: `CustomDialog`, `NumberInput`, `Select`, `SimpleTable`.

### Tela própria da Ordem de compra (protótipo, não portar, 26/11)

- **Lista** `/administrativo/ordens-de-compra/ordens` (menu Suprimentos → "Ordens de compra", `adm-sup-oc`): visões
  Abertas / Recebidas / Todas (com contagem), origem (qualquer, da solicitação, avulsas), busca por código,
  fornecedor, solicitação, fazenda ou operação; colunas situação, código (abre o detalhe), fornecedor, **Operação**
  (01/12/2026), solicitação de origem (abre a Solicitação) ou "Avulsa", fazenda, previsão de entrega e total. Botão
  **"Nova ordem avulsa"**.
- **Detalhe** `/administrativo/ordens-de-compra/ordens/:uuid`: situação no topo; dados da ordem (fornecedor e
  telefone, fazenda, data, **previsão de entrega da ordem** com "Definir/Alterar previsão", total, ~~Categoria ·
  marcação~~ **Operação** (01/12/2026)); **Origem** com link para a Solicitação (abre na aba Vínculos) ou "começou sozinha"; abas **Itens**
  (qtde, unitário, total, **Recebido**, **Saldo**), **Entrega**, **Pagamento** e **Notas fiscais**; rodapé
  **Registrar recebimento** (~~parcial fica "Compra Efetuada"~~ — 02/12, Onda 5: "Parcialmente recebida"; sem saldo
  vira "Compra Recebida") e **Cancelar saldo**. **02/12 (Onda 5):** a Origem virou a última aba e cada linha tem a sua
  Operação (ver "Ordem de compra — Onda 5" abaixo).
- **Nova ordem avulsa** `/administrativo/ordens-de-compra/ordens/nova`: fornecedor, fazenda, previsão,
  ~~categoria (obrigatória) e marcação~~ — **01/12/2026: Operação (obrigatória; só as ativas de entrada)**, itens (descrição, quantidade inteira e valor unitário, com total na hora), **Entrega**
  (só grava com o local) e **Pagamento** (só grava com a condição; parcelas iguais sobre itens + despesas, em
  centavos, a última absorve o arredondamento, com prévia "N parcela(s) de R$ X — total R$ Y").
- Arquivos: `OrdensCompra/prototype/purchaseOrderEntity.ts` (tipos, chamadas e regras de lista e saldo, com teste),
  `standaloneOrder.ts` (validação, parcelas e envio, com teste), `PurchaseOrderEntityList.tsx`,
  `PurchaseOrderEntityDetail.tsx`, `PurchaseOrderStandaloneForm.tsx`; painéis reaproveitados de
  `Solicitacao/prototype/PrototypeFinancePanels.tsx` (`PrototypeDeliveryPanel`, `PrototypePaymentPanel`,
  `PrototypeInvoicesPanel`); rotas só com `PURCHASE_ORDER_PROTOTYPE`; dados em `purchaseOrdersDemo.ts` (rotas
  `/prototype/purchase-orders*`: ordens geradas pelas Solicitações — a 0012 já com a OC-0012-1 — e avulsas OC-0031 e
  OC-0029). Kit: `PageHeader`, `ViewSelect`, `ListToolbar`, `SimpleTable`, `StatusTag`, `FormContainer`,
  `InputReadOnly`, `CustomDialog`, `RepeaterList`, `ToggleRow`, `MaskedInput`.

### Etapas por perfil e mapa de cotações (protótipo, não portar, 27/11)

- **Etapas:** regra `Solicitacao/prototype/purchaseOrderSteps.ts` (com teste) ganhou a etapa **Ciência** (só no
  Completo, logo após o pedido; a situação 4 "Aguardando Ciência" fica nela, e no perfil sem Ciência conta como
  Aprovação) e `profilePath` (o caminho de cada perfil); a linha **termina em "Ordem de compra"** (situação 6 em
  andamento; 7, 8 e 9 concluída). Recebimento e Encerrada saíram da linha da Solicitação.
- **Tela "Fluxo da ordem de compra":** cada perfil num cartão, nome e resumo em cima e a linha de etapas **numerada**
  na largura toda (antes, todas apareciam como concluídas e Padrão e Completo ficavam iguais); a dica explica que a
  Solicitação termina ao gerar as Ordens.
- **Kit `StepTrack`:** o nome da etapa quebra em até 2 linhas; ganhou a prop opcional `group` (faixa com o nome do
  grupo acima das etapas), que hoje não é usada. Sem `group`, nada muda.
- **Detalhe da Ordem:** "Alterar previsão" e o diálogo saíram; a previsão fica só para leitura.
- **Dados de demonstração:** a **0021** (Completo) para na Ciência logo depois do pedido; a **0022** virou "Plantio do
  milho — talhão 12" com **5 itens** (semente, inoculante, tratamento de sementes, NPK e herbicida) e **4 cotações**
  com preço por item, frete, desconto, prazo e condição (duas cotaram só parte dos itens).
- **Mapa de cotações:** na aba Cotações, "Mapa de Cotações" abre `QuotationMapDialog` (com o protótipo ligado; sem ele,
  continua o Excel). Resumo (melhor total, ~~melhor de cada item~~ — 08/12/2026: sugestão de menor custo por propostas —
  e cotações recebidas), tabela item × fornecedor (preço
  unitário e total da linha; menor preço em verde com "Menor"; "—" quando não cotou; marcas "Melhor total" e "N de 5
  itens") e, embaixo, subtotal, frete, desconto, total, prazo e condição. Regra `Solicitacao/prototype/quotationMap.ts`
  (com teste); rota simulada `/request-purchases/{uuid}/prototype/quotation-map`. Kit: `CustomDialog`, `SimpleTable`,
  `StatusTag`.

### Ordem de compra — Onda 5 da reunião de 01/12 (protótipo, não portar, 02/12)

Plano em [suprimentos-ondas-reuniao-01-12.md](suprimentos-ondas-reuniao-01-12.md) (Onda 5, premissas P5-x).

- **Aba "Origem"** no fim, depois de Notas fiscais: "Gerada a partir da cotação COT-xxxx" (link), o código, a data e o
  comprador da Cotação; na avulsa, "Ordem avulsa: começou sozinha, sem cotação." O bloco Origem saiu do topo. A Ordem
  mostra só a Cotação (o passo anterior), não a Solicitação. `quotation` do `purchaseOrderEntity.ts` ganhou `date` e
  `buyer`.
- **Operação por linha:** cada item tem a sua Operação (padrão = a da Ordem). No detalhe, a coluna "Operação" mostra a
  da linha; a linha cuja Operação é de um tipo que **não gera financeiro** (no cadastro de demonstração, "Bonificação de
  fornecedor", tipo "Bonificação recebida") leva a etiqueta **"Bonificação"**, valor unitário e total em cinza (só
  informativos) e fica **fora do "Total financeiro"**; embaixo aparece "Bonificação (informativo)". O "Total" dos
  dados da ordem, da lista, da aba Pagamento e da aba Notas fiscais passou a ser o **total financeiro**.
- **Ordem avulsa — compra + bonificação:** cada linha tem o seletor "Operação" (vazio = "Mesma da ordem"); o botão
  **"Adicionar bonificação"** cria uma linha com a primeira operação que não gera financeiro e a descrição da última
  linha preenchida (o mesmo produto). Na bonificação o valor unitário é opcional. O envio leva `operation_uuid` em
  cada item. Total financeiro e "Bonificação (informativo)" embaixo dos itens.
- ~~**Ordem avulsa — parcelas em tabela:** com a condição de pagamento, as parcelas aparecem numa **tabela editável**
  (vencimento e valor na própria linha, como as condições de pagamento da cotação pública), nascidas iguais do nº de
  parcelas, do 1º vencimento e do intervalo sobre **total financeiro + despesas**. Ajustar uma parcela deixa a tabela
  "à mão" ("Recalcular parcelas" volta às iguais; mudar nº, 1º vencimento, intervalo ou despesas gera de novo).
  Embaixo, a mesma conferência "soma das parcelas × total" da aba Pagamento (`PaymentCheckBanner`, extraído de
  `PrototypePaymentPanel`). Não grava com parcela sem vencimento/valor nem com a soma diferente do total.~~ Substituída
  em 29/12/2026 (front oficial): `OrderInstallmentsEditor` (ver "Ordem igual à do front oficial", acima).
- **Recebimento por linha e "Parcialmente recebida":** ~~o "Registrar recebimento" lista cada linha com saldo (compra e
  bonificação separadas, com a operação e a etiqueta)~~ — desde a leva 2 de 02/12/2026, o saldo baixa pelo **"Vincular
  nota"** (casamento item a item, compra e bonificação separadas) e a chegada é a **"Conferência física"** (ver "Leva 2
  da Ordem", abaixo). Enquanto houver saldo em qualquer linha a Ordem fica
  **"Parcialmente recebida"** (situação 7 por baixo, rótulo do mock) e continua aberta; zerando tudo, "Compra Recebida".
  ~~Parcial ficava "Compra Efetuada" (26/11)~~.
- **Lista:** coluna **"Saldo"** — "Com saldo (n)" (linhas com saldo) ou "Sem saldo". O filtro de Ordens com saldo é a
  visão "Abertas"; o relatório de Ordens com saldo é backend (plano, Onda 5).
- **Dados de demonstração:** **OC-0030** (avulsa, AgroNutri, Santa Rita): 10 galões de adjuvante em "Compra de
  defensivos" e 2 do mesmo produto em "Bonificação de fornecedor"; total financeiro R$ 890,00 em 2 parcelas de
  R$ 445,00. O seletor de Operações devolve `generates_financial` do tipo (`fiscalOperationsDemo.ts`).
- Arquivos: regra pura `OrdensCompra/prototype/purchaseOrderLines.ts` (saldo por linha, total financeiro, bonificação,
  linhas com saldo, situação do recebimento; com teste, usada também pelo mock); `standaloneOrder.ts` (operação por
  item, bonificação, parcelas editáveis e conferência; com teste); `StandaloneInstallmentsTable.tsx` (novo);
  `PurchaseOrderEntityDetail.tsx`, `PurchaseOrderStandaloneForm.tsx`, `PurchaseOrderEntityList.tsx`,
  `purchaseOrderEntity.ts`; `Solicitacao/prototype/PrototypeFinancePanels.tsx` (`PaymentCheckBanner`),
  `PrototypeOrderActions.tsx` (etiqueta e operação no recebimento); `operationService.ts` (`generates_financial` na
  opção); mock `purchaseOrdersDemo.ts` e `fiscalOperationsDemo.ts`. Kit: `SimpleTable`, `StatusTag`, `RepeaterList`,
  `Select`, `MaskedInput`, `InputReadOnly`, `Tabs`.
- **Ajuste visual (Onda 6, 02/12):** a etiqueta **"Bonificação"** (detalhe, avulsa e "Registrar recebimento") passou a
  ser o `Badge` do kit na variante **`info`** (azul claro). ~~`StatusTag` com o token `blue.600`, o mesmo da situação
  7, que no tema é verde~~ — parecia situação. Arquivos: `PurchaseOrderEntityDetail.tsx`,
  `PurchaseOrderStandaloneForm.tsx`, `Solicitacao/prototype/PrototypeOrderActions.tsx`.

### Parametrizações de compra — Onda 6 da reunião de 01/12 (protótipo, não portar, 02/12)

- Menu Compras › **Parametrizações**: **Fluxo de compra** (`adm-sup-flx`, a antiga "Fluxo da ordem de compra"),
  **Faixas de cotação** (`adm-sup-fxc`) e **Alçadas de aprovação** (`adm-sup-alc`). Telas, regras, dados de
  demonstração e a junção com "Autorizadores" em [parametrizacoes-de-compra.md](parametrizacoes-de-compra.md); o que
  muda na Cotação em [cotacao-de-compra.md](cotacao-de-compra.md).
- A tabela fixa ~~"Níveis de alçada" (Encarregado, Diretoria acima de R$ 100.000, Ciência do gestor)~~ saiu: o
  "Quem aprova" do Fluxo de compra é lido das Alçadas cadastradas. As aprovações antigas da Solicitação (0012, 0016,
  0018, 0021) seguem como dado histórico de demonstração.

### Decisões do dono de 02/12/2026 (protótipo, não portar)

Plano em [suprimentos-ondas-reuniao-01-12.md](suprimentos-ondas-reuniao-01-12.md) ("Decisões do dono de 02/12").

**Ordem avulsa com alçada**

- **Nova ordem avulsa:** bloco **"Caminho da ordem"** (depois dos itens), recalculado a cada mudança, pelo **total
  financeiro** (sem a bonificação): "Perfil Simples: a ordem nasce ativa…", "Dentro da aprovação automática (até R$
  15.000,00 no prazo; já usado R$ X): a ordem nasce ativa…", "Acima da aprovação automática: a ordem nasce 'Aguardando
  aprovação' — alçada <tipo> · <faixa>, N aprovação(ões); aprovadores da faixa nesta fazenda: …" (com "Não aprovam nesta
  fazenda: …" e, no Completo, "a ordem avulsa não passa pela ciência do encarregado"), ou o aviso de bloqueio ("Sem
  alçada de aprovação para o tipo…" / "Sem aprovadores da alçada… na <fazenda>…"). Sem fazenda, operação ou itens:
  "Escolha a fazenda e a operação e preencha os itens…". O botão vira **"Criar e enviar para aprovação"** quando vai
  para a alçada e fica desabilitado quando bloqueado (o servidor simulado também recusa).
- **Detalhe:** situação **"Aguardando aprovação"** (roxo, a mesma cor da Cotação que aguarda a alçada) e o painel
  **"Aprovação da alçada"** — o mesmo da Cotação (`ApprovalRoundPanel`): a vez de cada um, "Aguardando <nome>" para o
  encarregado que espera, "Agora: 2ª aprovação, de <encarregado>…", "Aprovar como <pessoa>" / "Recusar" (motivo) só
  para quem está na vez e o ~~"Histórico de aprovações"~~ **"Histórico de decisões"** (29/12/2026, front oficial). Sem "Registrar recebimento" nem "Cancelar saldo" até
  aprovar. Completa a aprovação, a Ordem fica **"Aguardando a Compra"**; recusada, **"Recusada"** (vermelho) com o
  campo **"Motivo da recusa"**.
- **Lista:** visão nova **"Em aprovação"** (entre Abertas e Recebidas); a recusada só aparece em "Todas". Na coluna
  "Saldo", a Ordem em aprovação ou recusada mostra "—".
- **Regras puras** (com teste): `standaloneOrder.ts` — `STANDALONE_ORDER_STATUS` (3 aguardando aprovação, 5 recusada,
  6 ativa, os números da Solicitação por baixo), `standaloneApprovalValue` (total financeiro) e
  `nextStandaloneOrderStatus` (criar, aprovar, recusar). A decisão do caminho é a da Cotação (`finishDecision`) e a vez
  é a mesma (`approvalTurn`, `canDecideApprovalNow`) — fonte única em `parametrizacoes/purchaseParameters.ts`.
- **Painel comum** (fonte única com a Cotação): `OrdensCompra/parametrizacoes/ApprovalRoundPanel.tsx`
  (`ApprovalRoundPanel`, `ParameterNotice`, `ExcludedApprovers`), extraído de `Cotacoes/prototype/QuotationApprovalPanel.tsx`;
  textos comuns em `prototype.approvalRound` (3 idiomas + tipo); os próprios da Ordem em `prototype.purchaseOrder`
  (`approvalWaiting`, `rejectTitle`, `rejectDescription`, `approvalLogTitle`, `approvalDone`, `rejectionNote`, `path*`,
  `createForApproval`, `createdForApproval`, `views.aprovacao`).
- **Dados de demonstração** (`purchaseOrdersDemo.ts`): `GET /prototype/purchase-orders/approval-preview?value=&operation_uuid=&farm_uuid=`
  (prévia), a criação aplica a mesma decisão (422 sem alçada ou sem aprovador), `POST
  /prototype/purchase-orders/{uuid}/approve` e `/reject` (`{ approver_uuid, note }`; fora da vez, 422; recusa sem motivo,
  422). A soma da aprovação automática no prazo passou a contar as Cotações **e** as avulsas que nasceram ativas por ela.

**Premissas (revisáveis, a confirmar com o dono)**

- **PA-1 — Valor da alçada = total financeiro sem as despesas** (frete, seguro, outras), como o "Total" da Ordem (P5-3).
  A decisão falou em "total financeiro da Ordem (sem bonificação)"; as despesas ficam fora.
- **PA-2 — Recusada é final** (situação 5 por baixo, rótulo "Recusada"): não volta para aprovação; para comprar, abre
  outra avulsa. Na Cotação a recusa devolve a "Em análise" porque dá para finalizar de novo; a avulsa não tem esse passo.
- **PA-3 — Perfil Simples:** a avulsa nasce ativa sem aprovação, como a Cotação no Simples (o perfil é o do contratante).
- **PA-4 — Sem alçada para o tipo ou sem aprovador da faixa na fazenda, a avulsa não é criada** (como a Cotação não
  finaliza). Alternativa: criar e deixar parada — não adotada.
- **PA-5 — Aprovação automática compartilhada:** Cotações e avulsas somam no mesmo limite do prazo.

**Reembolso, Adiantamento e Despesa fixa fora de vez**

- `?tipo=R`, `?tipo=A` e `?tipo=B` são ignorados com o protótipo (o formulário nasce vazio; regra
  `prototypeInitialRequestType`, com teste). Saiu o campo só leitura que mostrava o nome desses tipos na Solicitação.
- Coluna/campo Tipo (`requestTypeLabel`): com o protótipo, só "Produto" ou "Serviço"; outro tipo fica sem rótulo (a
  etiqueta não aparece). Sem o protótipo, o rótulo da API (produção intocada).
- Dados de demonstração: a **0019** virou "Manutenção elétrica — painéis dos pivôs 1 a 3" (Serviço, cancelada) e a
  **0020** "Colheita manual de café — equipe temporária" (Serviço, recebida), mantendo as situações; `TYPE_LABEL` do mock
  sem R, A e B.
- Conferência de "tipos e categorias": os filtros de Tipo das listas (Solicitação, Autorização, Recebimentos) já
  oferecem só Produto/Serviço com o protótipo; o seletor dos 11 tipos só aparece sem o protótipo; "categoria" que sobrou
  no protótipo é a **categoria financeira do rateio** (outra coisa, não a categoria de compra). O cadastro antigo de
  Autorizadores (que lista os 11 tipos nas regras) está redirecionado com o protótipo.

**Limpezas de 02/12**

- **Menos etiquetas** (pedido do dono): na rodada de aprovação, decisão e "Aguardando" em texto; na lista das Ordens,
  "Com saldo (n)" em texto laranja (~~etiqueta~~); no detalhe, "Cancelado" do saldo em texto; no diálogo "Enviar" da
  Cotação, "Fornecedor"/"Vendedor" e o canal do histórico em texto. Continuam etiqueta: situações (Ordem, Cotação,
  aprovador Ativo/Inativo, parcela Paga/Em aberto) e "Bonificação" (`Badge` `info`, decisão da Onda 6).
- Histórico da Solicitação **0016**: "Ciência do encarregado do solicitante (perfil Completo)" (~~"Ciência do gestor —
  depois da cotação"~~).
- Chave i18n `quotationMap.cheapest` (sem uso) removida nos 3 idiomas e no tipo.

### Objeto único de compra — decisões do dono de 02/12/2026 (protótipo, não portar)

Solicitação, Cotação e Ordem de compra viraram **etapas de um mesmo objeto** (um registro, um código). As três telas
ficaram, como filtros por etapa. Tudo só com `PURCHASE_ORDER_PROTOTYPE` e nos dados de demonstração.

**Mapa etapa × situação da API atual (PROPOSTA)**

| Etapa | Situações de `request_purchases.status` | Observação |
|---|---|---|
| Solicitação | 1 Solicitação (e 4 Aguardando Ciência, quando a ciência vem antes da cotação — dado antigo, a 0021) | "Aceitar e cotar" leva à Cotação |
| Cotação | 2 Cotação em andamento (Aberta / Em análise), 3 Aguardando aprovação, 4 Aguardando ciência, 11 Analisar processo | "Finalizar e gerar ordens" leva à Ordem |
| Ordem | 6 Aguardando a compra, 7 Compra efetuada (ou "Parcialmente recebida" com saldo), 8 Compra recebida | No protótipo, a avulsa também usa 3 (Aguardando aprovação) e 5 (Recusada) |
| Finais (qualquer etapa) | 5 Pedido não aprovado, 9 Pedido finalizado, 10 Pedido cancelado | Ex.: 0018 recusada e 0019 cancelada na Solicitação; Cotação cancelada (10) fica na Cotação |

Regra em `OrdensCompra/prototype/purchaseStage.ts` (`STAGE_API_STATUSES`, `stagesOfApiStatus`, com teste): a situação
sozinha **não** decide a etapa (a 4 e as finais aparecem em mais de uma; a avulsa usa 3 e 5 na Ordem).

**O que falta na API** (o protótipo simula):

- [ ] **Etapa explícita** no registro (`stage`: solicitacao, cotacao, ordem) e a etapa em que nasceu; o histórico das
      etapas (quem moveu, quando) junto das movimentações.
- [ ] **Filhos por fornecedor** ao finalizar: `parent_id` + código "<pai>-N", itens com o item do pai
      (`request_item_uuid`), Ordem com o fornecedor único.
- [ ] **Listas por etapa** (`?stage=` no `GET /request-purchases` e afins) e "Criadas por mim" em qualquer etapa.
- [ ] **Operação** no registro (`operation_uuid` no POST/PUT e no filtro das listas); tipo legado derivado do Tipo de
      operação (ou o `type` deixa de ser pedido); troca da Operação na Cotação aberta.
- [ ] Situações novas já listadas: "Em análise" (derivada), "Aguardando ciência" depois da cotação, "Parcialmente
      recebida", avulsa "Aguardando aprovação"/"Recusada" (ver as Ondas 4 a 6 e as decisões de 02/12).
- [ ] ~~"Convertida em cotação" (situação 9 por baixo, P4-2)~~: não existe mais (o objeto muda de etapa).

**O que mudou no front**

- **Solicitação:** o campo ~~"Produto ou serviço"~~ virou **Operação** (as ativas de entrada; `?tipo=` restringe às de
  mesmo produto/serviço); por baixo, o tipo legado sai do Tipo de operação (`legacyTypeOfOperationKind`). A Operação vai
  logo depois de salvar (`POST /request-purchases/{uuid}/prototype/operation`; o serviço de produção não a manda) e não
  muda depois de salva (o tipo é imutável na API). A **Nova solicitação** passou a gravar nos dados de demonstração
  (código 0032, 0033…; `GET /request-purchases/next-code` da mesma sequência). Com o pedido em outra etapa, o topo e a
  aba Cotações mostram o aviso "Este pedido agora está em <etapa>" (`StageNotice`); a faixa de etapas segue a etapa
  atual e o lado direito mostra "Etapa" (link). "Aceitar e cotar" e "Reabrir" só na etapa Solicitação; a aba Vínculos
  também. ~~`ConvertedQuotationCard`~~ removido.
- **Aceitar e cotar:** a Operação vem preenchida com a da Solicitação (pode trocar); o pedido vai para a Cotação com o
  mesmo código e a tela abre a Cotação (no Simples, a Cotação automática finaliza e abre a Ordem).
- **Cotação:** lista só da etapa Cotação, visões **Em andamento / Canceladas / Todas** (~~Finalizadas~~ — a finalizada
  já é Ordem); origem em texto ("Da solicitação"/"Direta"). Detalhe: Operação editável enquanto Aberta ou Em análise;
  "Origem" = a etapa Solicitação do mesmo pedido (data e solicitante, com link); aba de cotações, mapa e envio pelo uuid
  do próprio pedido (~~registro de apoio `support_uuid`~~); finalizada, aviso "agora está em Ordem de compra" e a aba
  das Ordens com o pedido e os filhos.
- **Ordem:** lista só da etapa Ordem, coluna **"Origem"** ("Da cotação", "Divisão de 0022" com link, "Avulsa";
  ~~coluna "Cotação" com COT-xxxx~~); "Da cotação" inclui os filhos; a busca acha pelo código do pai. Aba "Origem": a
  Cotação do mesmo pedido (data e comprador), o pai (no filho) ou "Avulsa". A faixa de etapas aparece também no filho.
- **Listas da tela única (Solicitações, Meus processos, Cotações antigas, Compras, Rejeitados, Recebimentos) e
  Autorização:** coluna/campo **Operação** em texto (~~Tipo Produto/Serviço~~; fonte única `RequestTypeBadge`,
  `requestTypeColumnLabel`); filtro de **Operação** no lugar do filtro de Tipo (`FilterSideSolicitacao`,
  `FilterSideAutorizacao`, `FilterSideRecebimentos`, opções em `useOperationFilterOptions`), que vai à API como
  `operation_uuid` (os serviços passaram a repassar o parâmetro; proposta, ignorado enquanto a API não tiver).
  "Criadas por mim" ganhou a coluna **"Etapa"** (link) e o clique na linha abre a etapa atual.
- **Mock:** uma coleção só (`PURCHASES`) com `stage`, `born`, `stages` (histórico), `parent`, `operation_uuid` e os
  dados de cada etapa (`quote`, `order`); as rotas `/request-purchases*`, `/prototype/quotations*` e
  `/prototype/purchase-orders*` são visões dela. ~~Coleções `ORDERS`, `QUOTATIONS` e `STANDALONE_ORDERS`; registro de
  apoio oculto (904); rotas de recebimento/cancelamento na Solicitação~~.

**Dados de demonstração**

| Código | Etapa | Nasceu | O que mostra |
|---|---|---|---|
| 0012 e 0012-2 | Ordem | Solicitação | Passou pela Cotação (aprovada por João e Marina); NPK com a AgroNutri (0012, parcialmente recebida: 20 de 40 t) e ureia com a Campo Forte (filho 0012-2) |
| 0013 | Cotação | Solicitação | Em análise, 2 respostas; R$ 108.800 exige 3 (bloqueia no "Finalizar") |
| 0014 | Cotação | Solicitação | Em análise, 1 de 3 (roteiros de "Adicionar fornecedor" e "Cancelar cotação") |
| 0015 | Solicitação | Solicitação | Perfil Simples: "Aceitar e cotar" finaliza na hora e abre a Ordem 0015 |
| 0016, 0017, 0020 | Ordem | Solicitação | Já passaram pela Cotação (0016 aprovada pela Ana, ciência pulada; 0017 e 0020 Simples, encerrada e recebida) |
| 0018, 0019 | Solicitação | Solicitação | Recusada e cancelada (dados antigos) |
| 0021 | Solicitação | Solicitação | Aguardando ciência antes da cotação (dado antigo, "Para eu aprovar") |
| 0022 | Solicitação | Solicitação | Roteiro principal (Completo): 5 respostas já pedidas; vira Cotação 0022 e, finalizada, Ordem 0022 + filhos |
| 0023 | Cotação | Cotação | Direta (lubrificantes), 2 de 3; gera direto: 0023 (Posto) + 0023-2 (TratorMaq) |
| 0029, 0030, 0031 | Ordem | Ordem | Avulsas (recebida; compra + bonificação; diesel) |

~~COT-0001…COT-0004, OC-0012-1, OC-0029…OC-0031~~. A 0022 deixou de ser "separada da 0013" (o `parent` passou a ligar
os filhos por fornecedor). Fornecedor novo: Transportes Rio Grande (frete da 0017; CNPJ fictício, senha 5261).

**Premissas (revisáveis, a confirmar com o dono)**

- **PO-1 — Filhos por fornecedor:** o pai fica com o fornecedor de maior valor (empate: o primeiro escolhido); os
  filhos são numerados do maior para o menor valor, a partir de 2 (`splitOrdersBySupplier`, `childCode`).
- **PO-2 — "Criadas por mim" em qualquer etapa**, com a coluna "Etapa"; as outras visões só a etapa Solicitação.
- **PO-3 — Endereço antigo mostra o aviso** (com o link), não redireciona: a etapa anterior fica legível (é o destino
  da "Origem").
- **PO-4 — "Ambos" → P** no tipo legado; com `?tipo=S`, operações "ambos" não aparecem.
- **PO-5 — A Operação da Solicitação não muda depois de salva** (o tipo legado é imutável na API); troca-se na Cotação,
  enquanto **Aberta ou Em análise** (por baixo, as duas são "aberta"). Trocar na Cotação re-deriva o tipo no simulador.
- **PO-6 — Nova solicitação sem fazenda** no formulário: na demonstração nasce na Fazenda Santa Rita.
- **PO-7 — Cancelada fica na etapa Cotação** (situação 10); recusada/cancelada na Solicitação ficam na Solicitação.
- **PO-8 — O filho herda** solicitante, fazenda, Operação, perfil, comprador e entrega do pai; pagamento e previsão
  ficam por conta de cada Ordem.

**Arquivos:** regra `OrdensCompra/prototype/purchaseStage.ts` (+ teste); `Solicitacao/prototype/StageNotice.tsx`
(novo: `StageNotice`, `StageLink`); `Solicitacao/prototype/useOperationFilterOptions.ts` (novo);
`Solicitacao/prototype/requestItemKind.ts` (`legacyTypeOfOperationKind`, `operationMatchesType`; ~~`itemKindTypeOptions`~~);
`prototypeFields.ts`, `prototypeActions.ts` (`setPrototypeRequestOperation`; ~~receipt, cancel-balance, cancel-item~~),
`PurchaseOrderProcessBar.tsx`, `PrototypeOrderActions.tsx`, `AcceptAndQuoteDialog.tsx`, `duplicateOrder.ts`,
`CreateOrUpdateSolicitacao.tsx`, `RequestItemRow.tsx`, `RequestPurchaseViewSections.tsx`, `Solicitacao/index.tsx`,
`FilterSideSolicitacao.tsx`; `Cotacoes/prototype/quotationEntity.ts`, `quotationEntityRules.ts` (+ teste),
`QuotationEntityList.tsx`, `QuotationEntityDetail.tsx`, `FinishQuotationDialog.tsx`; `OrdensCompra/index.tsx`,
`OrdensCompra/prototype/purchaseOrderEntity.ts` (+ teste), `PurchaseOrderEntityList.tsx`, `PurchaseOrderEntityDetail.tsx`;
`components/Suprimentos/RequestTypeBadge.tsx`; listas `Compras`, `Cotacoes` (antiga), `MeusProcessos`, `Recebimentos`,
`Rejeitados/rejectedColumns.tsx`; `Autorizacao/FilterSideAutorizacao.tsx`, `RequestAuthorizationInfoSection.tsx`,
`Recebimentos/FilterSideRecebimentos.tsx`; serviços `RequestPurchases`, `RequestAuthorizations` e `RequestReceipts`
(repasse de `operation_uuid`) e os tipos de filtro; `OperacoesFiscais/operationService.ts` (`item_kind`); mock
`purchaseOrdersDemo.ts` (reescrito), `fiscalOperationsDemo.ts`, `purchaseParametersDemo.ts` (comentário); textos
`prototype.stage`, `prototype.operation` e ajustes em `quotationEntity`/`purchaseOrder` (3 idiomas + tipo; ~~`convertedTitle`,
`convertedText`, `openQuotation`, `linksTitle`, `noQuotation`, `purchaseOrder.quotation`, `itemKind.label/placeholder`,
`views.finalizadas`~~).

### Leva 2 da Ordem — rateio do custo, "Vincular nota" e conferência física (protótipo, não portar, 02/12/2026)

Decisões do dono de 02/12/2026 (regras em "Custo, rateio e saldo da Ordem", acima). Tudo só com
`PURCHASE_ORDER_PROTOTYPE` e nos dados de demonstração.

**Rateio do custo (C-18)**

- **Aba Itens:** embaixo de cada produto, onde nasce o custo — "O custo nasce na saída do estoque (requisição ou
  apontamento)." (armazém) ou "O custo nasce na compra (veja o rateio)." (sem armazém e serviço); a bonificação não tem
  texto (a etiqueta já diz). Embaixo da tabela, a seção **"Rateio do custo"** (leitura): Item (com o total da linha e
  "Ajustado por <nome> em <data>"), Categoria financeira, Classificação (Custeio/Investimento, da categoria), Conta
  contábil ("Definida pela categoria"), Centro de custo, %, Valor e Origem. Sem linha com custo na compra: "Nenhum item
  vira custo na compra: os itens de armazém viram custo na saída do estoque."
- **Aprovação (Ordem e Cotação):** no painel comum (`ApprovalRoundPanel`, prop nova `apportionment`), quem está na vez e
  é ordenador de despesas ganha **"Ajustar rateio"** na linha dele, e o painel diz "Rateio do custo: <nome> (ordenador
  de despesas, na vez) pode ajustar antes de aprovar; os demais veem em leitura." (ou "ninguém na vez é ordenador…").
  O editor (`CostApportionmentDialog`) divide cada linha por categoria e centro de custo **da fazenda**, com o
  percentual (o valor é calculado), "Adicionar divisão" (já com o que falta para 100%), o saldo à vista
  (`RemainingBalance` do kit: "Distribuído 60% / 100% · Faltam 40%") e o erro apontando a divisão ("Divisão 2: escolha
  o centro de custo.", "A soma dá 60% (diferença de 40%)."). Só a linha que mudou fica "Ajustado".
- **Cotação:** com a rodada aberta, a seção "Rateio do custo" dos itens escolhidos aparece embaixo do painel; o ajuste
  segue para a Ordem (e para os filhos por fornecedor) ao finalizar.
- **Onda F2 fiscal (02/12/2026, com `FISCAL_PROTOTYPE`):** a seção e o editor passam a compor a peça única do kit
  (`CostApportionment`, C-18): por linha da Ordem, a tabela em leitura (categoria com "Custeio / Investimento", centro,
  conta contábil da categoria, %, valor e origem C-01, com o total) e, no editor do ordenador, valor e percentual (um
  calcula o outro), centros ligados à categoria primeiro e a frase comum da recusa ("O rateio soma 90% (diferença de
  10%)."), a mesma do simulador. ~~O texto do editor "Ordenador de despesas: ajuste a categoria…"~~ sai (alta
  fidelidade; as ajudas ficam nos campos). Sem a flag fiscal, o painel da leva 2. Detalhe em
  [rateio-unico.md](rateio-unico.md).

**Vincular nota e conferência física**

- Rodapé da Ordem aberta: **"Cancelar saldo"**, **"Conferência física"** e **"Vincular nota"** (~~"Registrar
  recebimento"~~).
- **Vincular nota** (`LinkInvoiceDialog`): número, série, emissão e fornecedor (emitente, vem o da Ordem); a tabela
  **"Itens da nota × ordem"** vem preenchida com as linhas que têm saldo (PR-10) — item da nota (produto, operação e a
  etiqueta Bonificação), linha da ordem ("Linha 1"), pedido, recebido, saldo, **qtde na nota** e **vlr. nota**
  (editáveis), vlr. ordem e a conferência por item: "Confere", "Fora desta nota", "Sem linha na ordem: bloqueia",
  "Acima do saldo: bloqueia", "Preço 3,67% acima: vai para aprovação", "Preço X% abaixo da ordem". "Tirar" tira o item
  da nota; "Incluir item na nota" (produto da ordem + operação) acrescenta outro. Embaixo, o motivo do bloqueio (ex.:
  "A nota é de Campo Forte Fertilizantes e a ordem é de Posto Estrada Real: fornecedor diferente não vincula."), o aviso
  da aprovação ou "Tudo confere…", e o valor da nota. O botão vira **"Vincular e enviar para aprovação"** com
  divergência e fica desabilitado com bloqueio.
- **Divergência na alçada:** a Ordem fica "Aguardando aprovação" com o resumo "Divergência de preço na nota 5600 (Diesel
  S10: R$ 6,27 → R$ 6,50, +3,67%) — alçada Compra para consumo · Acima de R$ 20.000,00, valor R$ 34.456,00…", a vez de
  cada um e "Recusar a divergência" (a nota não é vinculada; a Ordem volta para a compra). Aprovada, a nota é vinculada
  e o saldo baixa.
- **Conferência física** (`PhysicalConferenceDialog`): conferido por (pessoa), data, observação e a quantidade
  conferida de cada linha em aberto; na linha de serviço, o interruptor "Serviço sem nota: concluir a linha com esta
  conferência". A aba **Entrega** ganhou a lista **"Conferências físicas"** (quando, quem, itens conferidos — "(concluiu
  a linha)" — e observação).
- **Aba Notas fiscais:** coluna **"Itens vinculados"** ("Diesel S10: 3.000 × R$ 6,27"), quando a nota os tem.

**Premissas (revisáveis, a confirmar com o dono)**

- **PR-1 — Rateio fecha 100% por LINHA** da Ordem (não pela Ordem inteira): cada linha com custo na compra tem as suas
  divisões.
- **PR-2 — Sem produto cadastrado** (avulsa com descrição livre, Cotação direta), vale o "Movimenta estoque" do Tipo da
  operação: Sim = item de armazém (ex.: Compra de insumos); Não = sem armazém (ex.: Compra para consumo). Na avulsa, a
  descrição igual ao nome de um produto de demonstração usa o produto.
- **PR-3 — Centro de custo padrão da fazenda:** cada fazenda tem um ("Geral — Santa Rita", "Geral — Boa Vista" na
  demonstração). Fornecedor e categoria na fazenda ainda não têm padrão no protótipo (a regra já os aceita, nessa
  ordem); o Serviço da linha ainda não existe na Ordem ("A fazer" de 26/11), então a 2ª origem hoje é o produto.
- **PR-4 — Quem ajusta:** só o ordenador de despesas **na vez**, em qualquer rodada da alçada (avulsa, Cotação e
  divergência de nota). No protótipo, quem lança a Ordem não ajusta o rateio (a ESP-30 permite; fica para a peça C-18
  completa).
- **PR-5 — Tolerância de preço: 2%** sobre o preço da ordem, por linha. Só **acima** vai para a alçada; abaixo, só
  destaca. A bonificação não confere preço (o valor é informativo).
- **PR-6 — A divergência vai sempre para a alçada** (sem a aprovação automática e em qualquer perfil, inclusive o
  Simples): alçada do tipo de operação da Ordem, valor = total financeiro da Ordem com os preços da nota nas linhas que
  vieram nela. Sem alçada ou sem aprovador na fazenda, a nota não vincula. Recusada, a nota não é vinculada e a Ordem
  volta à situação de antes.
- **PR-5 e PR-6 valem só para o diálogo "Vincular nota" sem `FISCAL_PROTOTYPE`.** Com a flag, a nota de entrada
  nunca vai à alçada: preço acima da ordem, em qualquer percentual, é divergência; "Aceitar" vincula na hora e a
  diferença fica registrada na movimentação da Ordem (decisão do dono, 04/12/2026 (presunção 9); ver
  [nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md)).
- **PR-7 — Item da nota sem linha de mesmo produto e operação bloqueia** (inclusive bonificação numa Ordem sem linha de
  bonificação); a mesma nota (número + série) não vincula duas vezes.
- **PR-8 — Valor da nota = soma dos itens que geram financeiro** (a bonificação não entra).
- **PR-9 — Conferência física:** opcional e sem efeito no saldo; só a linha de **serviço** pode ser concluída por ela,
  até o saldo. A quantidade conferida de produto pode passar do pedido (é só o registro da chegada).
- **PR-10 — Itens da nota preenchidos:** no protótipo, vêm das linhas com saldo (como se o XML tivesse sido lido); na
  API, vêm do XML (ESP-19, regra 1). Com a flag fiscal (F7a, 03/12/2026), vêm do documento recebido de demonstração
  (o XML fictício da lista DFe Recebidas).

**Dados de demonstração**

- Produtos com armazém ou não (`DEMO_PRODUCTS` em `purchaseOrdersDemo.ts`): defensivos, fertilizantes, sementes e os
  lubrificantes do estoque da oficina = armazém; diesel, peças trocadas na hora (rolamento, retentor, filtros,
  motorredutor) e material de escritório = sem armazém; serviço nunca tem armazém. Cada produto tem a categoria padrão.
- Centros de custo por fazenda (`DEMO_COST_CENTERS` em `purchaseParametersDemo.ts`; rota
  `GET /prototype/cost-centers/options?farm_uuid=`).
- **0031** passou a ter duas linhas: diesel (sem armazém, rateio "Combustíveis e lubrificantes · Geral — Santa Rita")
  e óleo 15W-40 (armazém); total R$ 33.306,00 em 1 parcela.
- **0024** (nova): Cotação direta de serviço tomado na Boa Vista (revisão do trator e da plantadeira, R$ 17.400,00),
  "Aguardando aprovação" da Ana (alçada Serviço tomado; ordenadora de despesas).
- Notas antigas (0012, 0017, 0029) ganharam os itens vinculados.

**Arquivos:** regras `OrdensCompra/prototype/costApportionment.ts` e `purchaseOrderReceiving.ts` (com teste, novos);
telas `CostApportionmentPanel.tsx`, `LinkInvoiceDialog.tsx`, `PhysicalConferenceDialog.tsx` e chamadas
`costApportionmentService.ts` (novos); `PurchaseOrderEntityDetail.tsx`, `purchaseOrderEntity.ts`
(~~`registerPurchaseOrderReceipt`~~; `linkPurchaseOrderInvoice`, `registerPurchaseOrderConference`,
`purchaseOrderCostLines`, `purchaseOrderReceivingLines`); `parametrizacoes/ApprovalRoundPanel.tsx` (prop
`apportionment`); `Cotacoes/prototype/QuotationApprovalPanel.tsx`, `quotationEntity.ts` (`cost_lines`);
`Solicitacao/prototype/PrototypeOrderActions.tsx` (~~`PrototypeReceiptDialog`~~), `prototypeActions.ts`
(~~`PrototypeReceiptPayload`~~), `prototypeFields.ts` (itens da nota), `PrototypeFinancePanels.tsx` (coluna "Itens
vinculados"); mock `purchaseOrdersDemo.ts` (~~rota `receipt`~~; `link-invoice`, `conference`, `apportionment` da Ordem e
da Cotação), `purchaseParametersDemo.ts` (centros de custo), `fiscalOperationsDemo.ts` (`demoOperationMovesStock`);
textos `prototype.costApportionment`, `prototype.invoiceLink`, `prototype.conference` e `invoices.items` (3 idiomas +
tipo; ~~`prototype.receipt`~~). Kit: `SimpleTable`, `RepeaterList`, `RemainingBalance`, `Select`, `MaskedInput`,
`NumberInput`, `ToggleRow`, `Badge`, `CustomDialog`, `ParameterNotice`.

### Onda F1 da fila fiscal — busca de itens pelo tipo de produto (protótipo, não portar, 02/12/2026)

- **Ordem avulsa** (`/administrativo/ordens-de-compra/ordens/nova`) e **Cotação direta**
  (`/administrativo/ordens-de-compra/cotacoes/nova`): o campo "Produto / descrição" da linha vira a busca do catálogo
  (`OrdensCompra/prototype/OperationProductField.tsx`, sobre o `SelectCombobox` do formulário), filtrada pela regra
  `productsForOperationType` (`OperacoesFiscais/operationRules.ts`). As mensagens saem de `productFilterText.ts` (o
  simulador usa o mesmo texto). Mensagem de bloqueio: `BlockNotice` (C-16, kit). A grade da linha usa
  `gridAutoFlow="row dense"` para o aviso ocupar a linha inteira embaixo dos campos.
- **Diálogos "Vincular nota fiscal" e "Conferência física"** (alta fidelidade): o parágrafo de explicação no corpo
  saiu e virou hint (`HintIcon`) ao lado do título.
- **`ParameterNotice`** (aviso das parametrizações, usado na Ordem e na Cotação) passou a usar o `BlockNotice` do kit:
  mesmo visual, uma fonte só.
- **Simulador:** `purchaseOrdersDemo.ts` — os produtos de demonstração ganharam o tipo de produto fiscal (insumo, uso e
  consumo) e entraram um imobilizado ("Pulverizador de barras 2.000 L", "Plantadeira 9 linhas"), uma mercadoria para
  revenda ("Ração para cães 15 kg") e quatro serviços ("Pulverização aérea (ha)", "Revisão de máquinas (hora
  técnica)", "Frete de insumos (t)", "Diária de colheita manual"); `demoPurchaseProducts()` alimenta
  `GET /prototype/purchase-products` (em `fiscalCatalogsDemo.ts`); o POST da Ordem avulsa e o da Cotação direta recusam
  o produto que o tipo da Operação da linha não aceita. `fiscalOperationsDemo.ts`: a opção de Operação traz
  `accepted_product_types` e o mock exporta `demoOperationTypeRule`.

### Onda F7a da fila fiscal — "Vincular nota" pela nota de entrada (protótipo, não portar, 03/12/2026)

- **"Vincular nota"** (rodapé da Ordem aberta, `OrdensCompra/prototype/PurchaseOrderEntityDetail.tsx`): com
  `FISCAL_PROTOTYPE`, leva a `/administrativo/doc-fiscal/novo?ordem=<uuid>`: os documentos recebidos do fornecedor da
  Ordem, a lançar, com "Conferir" (e "Enviar XML"); a conferência abre com esta ordem escolhida. Sem a flag fiscal, o
  `LinkInvoiceDialog` da leva 2.
- **Motor:** `OrdensCompra/prototype/purchaseOrderReceiving.ts` ganhou `conferEntryInvoice` (C-12: casamento por
  produto + Operação, decisão por item, bloqueios); o `matchInvoice` do diálogo segue igual.
- **Efeito na Ordem:** confirmada a nota, ela entra na aba Notas fiscais com os itens vinculados e o saldo baixa
  ("Parcialmente recebida"); ~~com preço acima, a Ordem vai para a alçada como no diálogo (PR-6)~~ (substituída em
  04/12/2026, presunção 9: com preço acima aceito, a nota vincula na hora e a diferença fica na movimentação). A Ordem continua a
  fonte única do saldo (`purchaseOrdersDemo.ts`: ordens em aberto do fornecedor, `demoLinkEntryInvoice`,
  `demoEntryLinkState`; a nota 77310 da 0012 ficou ligada ao documento lançado da lista).
- Regras, premissas (PF7-1 a PF7-17) e roteiro em
  [nota-de-entrada-por-conferencia.md](nota-de-entrada-por-conferencia.md).

### Ordens por proposta aprovada e por fornecedor — decisões do dono de 08/12/2026 (protótipo, não portar)

- **Ordem de compra** (`OrdensCompra/prototype/PurchaseOrderEntityDetail.tsx`): abaixo da faixa de etapas, o aviso "Esta
  solicitação gerou N ordens de compra" (ou "Esta cotação gerou…") com o código e o fornecedor de cada Ordem; a Ordem
  aberta aparece como "esta ordem" e as outras são links (`CodeLink`). Só quando o pedido gerou duas ou mais. Campo
  `sibling_orders` no detalhe (`purchaseOrderEntity.ts`).
- **Ordem que nasce da proposta:** já traz a previsão de entrega (prazo cotado) e, na aba Pagamento
  (`PrototypePaymentPanel`), a condição, o frete, o desconto (negativo em "Outras despesas", premissa PP-5) e as
  parcelas, que conferem com o total.
- **Nova rodada de cotação:** os itens sem cobertura viram um filho na etapa Cotação (`nextRoundOf` no simulador;
  numeração `nextRoundSeq` em `src/utils/quotationProposals.ts`).
- **Perfil Simples:** "Aceitar e cotar" por fornecedor (`Solicitacao/prototype/AcceptBySupplierPanel.tsx`; regras em
  `src/utils/supplierGroups.ts`) gera uma Ordem por grupo. Kit: `SidePanel` ganhou o tamanho `xl` (960px, aditivo).
- Telas, regras e textos da Cotação: ver "Aprovação por proposta…" em [cotacao-de-compra.md](cotacao-de-compra.md).

### Onda F7b da fila fiscal — "Gerar financeiro", Operação por linha e permissões (protótipo, não portar, 03/12/2026)

| Onde | O que a pessoa vê |
|---|---|
| Rodapé da Ordem recebida sem nota | "Gerar financeiro" (com `request-purchases_financial`); depois do título, "Ver título" |
| Diálogo "Gerar financeiro" | `CustomDialog` de formulário com o título, a ordem e o fornecedor e a dica de que os dados vêm da ordem (`HintIcon`); fornecedor, fazenda e valor (`DetailGrid`); parcelas (vencimento em `Input`, valor em `MoneyInput`, "Adicionar parcela", o total das parcelas); rateio (C-18 editável); recusa pela C-16; "Cancelar" e "Gerar título" |
| Aba Pagamento | "Títulos a pagar" (`RequestTabHeader` com a contagem e a dica) com o código ligado (`CodeLink`), o tipo e a origem |
| ~~Aba Itens (Ordem da Cotação, "Aguardando a Compra")~~ | ~~A coluna "Operação" vira seletor (`Select`) na linha que não recebeu nada, só com as Operações da mesma classe~~ Substituída em 29/12/2026 (front oficial): só leitura; `lineOperation.ts`, o serviço e a rota do simulador saíram |

- **Telas (não portar):** `OrdensCompra/prototype/PurchaseOrderEntityDetail.tsx` (botões pelas permissões, "Gerar
  financeiro"/"Ver título", aba Pagamento com os títulos, seletor da Operação da linha) e
  `OrdensCompra/prototype/GenerateFinancialDialog.tsx` (diálogo novo).
- **Regras puras:** `OrdensCompra/prototype/lineOperation.ts` (quando a linha troca a Operação e quais Operações
  aparecem; com `lineOperation.test.ts`, que também roda o simulador) e `src/utils/payableFromPurchase.ts` (portável;
  o que a ordem já sabe e o título único).
- **Serviço:** `purchaseOrderEntity.ts` ganhou `payables` (títulos da ordem) e `setPurchaseOrderLineOperation`.
- **Simulador (não portar):** `purchaseOrdersDemo.ts` — a 0020 (colheita manual de café, serviço da Cerrado Agro
  Comércio) recebida pela conferência física, com parcela; `POST /prototype/purchase-orders/:uuid/financial` (cria o
  título em `payablesDemo.ts`, com a mesma recusa da regra) e `POST /prototype/purchase-orders/:uuid/line-operation`.
- **Textos:** `requestPurchases` (Operação da linha: rótulo de acessibilidade, gravada e as duas recusas) e o módulo
  novo `payables` (diálogo, atalhos e recusas), nos 3 idiomas e no tipo.

### Ajustes globais de 26/11

- **Trilha do topo:** `findItemByPath` (`config/v2/navigationTree.ts`) escolhe o item de menu **mais específico**
  quando não há caminho exato (antes as telas da Ordem mostravam "Solicitações de compra"). Vale para todas as telas.
- **Quantidade inteira** nos diálogos "Gerar ordens" e "Registrar recebimento" (digitar "200" dá 200).

### Tipos de serviço, Serviços e cadastro novo de Operações

- **27/11 (protótipo, não portar):** telas de cadastro de **Tipos de serviço** (com todos os parâmetros e o "Gera
  execução") e de **Serviços** (~~só descrição, situação e os tipos em que aparece~~), com dados de demonstração, em
  [tipos-de-servico-e-servicos.md](tipos-de-servico-e-servicos.md).
- **02/12 (protótipo, não portar; Apontamento real):** decisões do dono de 02/12 e alinhamento com o oficial — Operação
  agrícola fora do menu e da rota, Serviço com um Tipo, Valor/Hectare e Tipo de custo, Uso fora, caminhos e
  permissões do oficial, "Despesas de Serviço", exclusão de Tipo com Serviço bloqueada; o Apontamento passa a enviar
  `service_type_uuid`/`service_uuid` (mesmo doc).
- Ainda por fazer: o cadastro de verdade (API), o Apontamento lendo os parâmetros e o campo "Serviço" na ordem (ver
  "A fazer" abaixo e o doc acima).

## Como validar

**Ordem igual à do front oficial (29/12/2026)**

1. Ordem **0028** (NPK com frete, "Aguardando a compra"): total dos itens R$ 35.100,00, IBS e CBS somados no total a
   pagar, e a soma das parcelas igual a ele; saldo por documento com NF-e e CT-e.
2. "Editar parcelas": mude um valor → a diferença aparece e não grava até fechar; troque a forma de uma parcela.
3. "Editar entrega": troque a previsão → aparece a "Previsão original".
4. "Vincular CT-e": o de R$ 900,00 baixa 7,2 do frete e some da busca; o de R$ 3.400,00 pede o aceite.
5. "Cancelar saldo": quantidade acima do saldo ou sem justificativa é recusada; com 2 do NPK, o total e as parcelas caem.
6. Nova ordem avulsa com um produto e um serviço: aviso de duas ordens; ao criar, nascem a do código e a "-2".
7. Lista: filtro lateral por fornecedor e período, contador de filtros e troca de página.
8. Testes: `npx vitest run src/pages/Administrativo/OrdensCompra/prototype
   src/mocks/dev-api/handlers/purchaseOrderFlowDemo.test.ts`. Ainda não conferido no navegador.

**Tela única de Ordens de compra**

1. Abrir `/administrativo/ordens-de-compra` (sem `?visao`): abre em Todas.
2. Trocar a visão no seletor ao lado da busca; conferir o contador de cada uma e que só aparecem as visões da sua
   permissão.
3. `?visao=encerradas` abre Rejeitadas.
4. Clicar numa linha: em "Para eu aprovar" abre a autorização; nas demais, a visualização.
5. Com `UNIFIED_PURCHASE_ORDERS_ENABLED = false`, o menu antigo de Suprimentos volta.

**Visual da Ordem de compra**

1. Abrir uma ordem na visualização em 1366×768: Dados Gerais em 4 colunas e as abas visíveis na primeira tela.
2. Aba Cotações: resumo no topo, comparativo ordenado do menor para o maior valor final, "—" em cotação não recebida.
3. Aba Histórico: linha do tempo do mais recente para o mais antigo.

**Protótipo (só com dados fictícios: `yarn dev` com mocks ou build de demonstração)**

1. Roteiro dos 9 passos: 1–2 em "Fluxo da ordem de compra"; 3 na lista (Todas, contadores, selo Atrasada); 4 na
   0012 ou em Duplicar; 5 na aba Cotações; 6 em Histórico → Aprovações; 7 em Pagamento e Entrega; 8 em "Registrar
   recebimento"; 9 em "Cancelar saldo" e na linha do tempo.
2. `/administrativo/ordens-de-compra/parametros`, seção Aprovação: Valor, Prazo e Contagem numa linha; com Mensal +
   Período fechado a frase diz "de 01/<mês> até hoje"; com Semanal + Dias corridos, "dos últimos 7 dias até hoje".
   Regra `Solicitacao/prototype/autoApprovalWindow.ts` (com teste); a regra antiga `autoApprovalLimits.ts` saiu.
3. Recarregar a página: as ações simuladas voltam ao estado inicial.

**Solicitação × Ordem de compra (protótipo, dados fictícios)**

1. Menu Suprimentos: "Solicitações de compra" abre a tela única; "Ordens de compra" abre a lista das Ordens.
2. ~~Solicitação **0013** → "Gerar ordens de compra" → "Dividir"…~~ **01/12/2026 (Onda 4):** as Ordens nascem da
   Cotação — roteiro em [cotacao-de-compra.md](cotacao-de-compra.md) ("Como validar"): 0022 → Aceitar e cotar →
   Finalizar e gerar ordens.
3. Clicar no código da ordem: abre o detalhe da Ordem; a aba "Origem" da **0012** mostra a etapa Cotação do mesmo
   pedido (02/12/2026, objeto único; ~~"Gerada a partir da cotação COT-0001", a OC-0012-1~~).
4. **0031** (avulsa; ~~OC-0031~~): ~~"Registrar recebimento" de 3.000~~ (leva 2, 02/12: "Vincular nota" com o diesel
   em 3.000 e o óleo tirado da nota) → saldo 2.000, NF na aba Notas fiscais; "Cancelar saldo" → "Compra Recebida" e os
   botões somem.
5. **0012-2** (~~OC-0012-1~~): a previsão de entrega aparece só para leitura (sem "Alterar previsão").
6. "Nova ordem avulsa": salvar vazio acusa o fornecedor; preencher fornecedor, fazenda, ~~categoria~~ operação (01/12/2026), um item, local de
   entrega e condição com 3 parcelas → a Ordem abre com Entrega e Pagamento ("parcelas conferem com o total").
7. Na Solicitação 0012 não aparecem mais as abas Entrega, Pagamento e Notas fiscais (02/12: e o topo avisa "Este pedido
   agora está em Ordem de compra").
8. Recarregar a página volta tudo ao estado inicial.

**Ordem de compra — Onda 5 (02/12; conferido no navegador em 02/12; códigos do objeto único)**

1. Lista das Ordens: coluna "Saldo" ("Com saldo (2)" na 0030; "Com saldo (1)" na 0012 e na 0012-2). ~~OC-0030,
   OC-0012-1~~.
2. **0030:** linhas "Compra de defensivos" (10) e "Bonificação de fornecedor" (2, etiqueta "Bonificação" em azul
   claro — `Badge` `info`, Onda 6); "Total
   financeiro" R$ 890,00 e "Bonificação (informativo)" R$ 178,00. ~~"Registrar recebimento"~~ (leva 2, 02/12: "Vincular
   nota", compra e bonificação casadas em linhas separadas) com 8 e 1 → saldos 2 e 1, a
   Ordem fica "Parcialmente recebida" e os botões continuam (aberta).
3. Aba **Origem**: a 0012 mostra a Cotação 0012 (link), 03/11/2026 e Carlos Menezes; a 0012-2 mostra o pai 0012; a 0030
   mostra "Ordem avulsa". ~~OC-0012-1 mostra COT-0001~~.
4. **Nova ordem avulsa:** item 10 × R$ 89,00, "Adicionar bonificação" (vem "Bonificação de fornecedor" e a mesma
   descrição) com 2; condição "30/60 dias", 2 parcelas, 1º vencimento → tabela com 2 × R$ 445,00 e "Parcelas conferem
   com o total"; mudar a 1ª para R$ 500,00 → "Parcelado R$ 55,00 a mais" e "Recalcular parcelas"; ajustar a 2ª para
   R$ 390,00 → confere; "Criar ordem" → **0032** (~~OC-0032~~; a numeração é a mesma da Solicitação e da Cotação) com
   as duas linhas e as parcelas R$ 500,00 e R$ 390,00.

**Decisões do dono de 02/12 (recarregue a página antes)**

1. **Avulsa abaixo da aprovação automática:** Nova ordem avulsa, Fazenda Santa Rita, operação "Compra de fertilizantes",
   1 item de 10 × R$ 500,00 → "Caminho da ordem": dentro da aprovação automática (até R$ 15.000,00) → "Criar ordem" →
   a Ordem nasce "Aguardando a Compra".
2. **Avulsa acima, faixa de 1 aprovação com hierarquia:** a mesma, com 40 × R$ 500,00 (R$ 20.000,00) → "Acima da
   aprovação automática… alçada Compra de insumos · De R$ 10.000,00 a R$ 50.000,00, 1 aprovação(ões); aprovadores da
   faixa nesta fazenda: João Batista Lima, Marina Duarte" → **"Criar e enviar para aprovação"** → "Aguardando
   aprovação": só o João com "Aprovar como"; a Marina mostra "Aguardando João Batista Lima" → "Aprovar como João Batista
   Lima" → "Aguardando a Compra" e o histórico com a aprovação.
3. **Dupla aprovação pelo encarregado:** 120 × R$ 500,00 (R$ 60.000,00) → alçada acima de R$ 50.000,00, 2
   aprovação(ões), João e Carlos (e "Não aprovam nesta fazenda: Beatriz Lemos") → aprovar como Carlos → "Agora: 2ª
   aprovação, de Ana Paula Ribeiro (encarregado de Carlos Menezes)" e o aviso de que a Ana não controla a Santa Rita →
   aprovar como Ana → "Aguardando a Compra".
4. **Recusa:** numa avulsa "Aguardando aprovação", "Recusar" com motivo → "Recusada", "Motivo da recusa" e o histórico;
   a visão "Em aprovação" da lista fica sem ela e "Todas" mostra "Recusada".
5. **Bloqueio:** operação "Frete de insumos" (tipo Frete sobre compra, sem alçada), 400 × R$ 70,00 → aviso "Sem alçada
   de aprovação para o tipo Frete sobre compra: cadastre em Alçadas de aprovação antes de criar a ordem." e o botão
   "Criar ordem" desabilitado.
6. **Reembolso/Adiantamento/Despesa fixa:** `/administrativo/solicitacao/novo?tipo=R` abre o formulário sem tipo
   escolhido; a lista de Solicitações não tem nenhum desses tipos (a 0019 e a 0020 aparecem como Serviço — 02/12,
   objeto único: a coluna é a Operação, e a 0020 já é Ordem).
7. Conferido no navegador em 02/12/2026: passo 1 até o caminho ("Dentro da aprovação automática… já usado R$ 0,00",
   sem criar), passos 2 e 3 completos (OC-0032; desde o objeto único, 0032), passo 4 com a recusa da Ana na rodada do passo 3 ("Recusada", motivo e
   histórico; lista: "Em aprovação 0", "Todas 5" com a recusada e saldo "—"), passos 5 e 6; histórico da 0016 com
   "Ciência do encarregado do solicitante".
8. Testes: `npx vitest run src/pages/Administrativo/OrdensCompra src/pages/Administrativo/Solicitacao/prototype`.

**Objeto único de compra (02/12/2026; recarregue a página antes e navegue pelo menu — recarregar volta ao inicial)**

1. **Nova solicitação com Operação:** Solicitações de compra → "Novo(a)": o campo é **Operação** (código previsto
   0032); salvar sem ela acusa "Escolha a operação."; escolher "Compra de fertilizantes", descrição, justificativa e um
   item → salvar → em "Criadas por mim" aparece a **0032** com a Operação e "Etapa: Solicitação".
2. **Aceitar e cotar:** abrir a 0032 → "Aceitar e cotar" (a Operação vem preenchida) → marcar dois fornecedores →
   abre a **Cotação 0032** (mesmo código e uuid), "Origem: veio da etapa Solicitação do mesmo pedido — pedido de <data>,
   por <solicitante>"; ela some de "Todas" (Solicitações) e aparece em Cotações ("Da solicitação").
3. **Finalizar com 2 fornecedores:** **0022** → "Aceitar e cotar" (5 fornecedores marcados, "Compra de sementes") →
   Cotação 0022 → "Finalizar e gerar ordens" → trocar o milho para a AgroNutri ("2 ordem(ns) — total R$ 84.295,50") →
   "Enviar para aprovação" → "Dar ciência como João Batista Lima" → "Aprovar como João Batista Lima" → "Aprovar como
   Marina Duarte" → a Cotação fica "Finalizada" com o aviso "Este pedido agora está em Ordem de compra" e a aba das
   Ordens com **0022** (AgroNutri, R$ 48.055,50) e **0022-2** (Campo Forte, R$ 36.240,00). Sem trocar o milho: 0022
   (Sementes Brasil), 0022-2 (Campo Forte) e 0022-3 (AgroNutri).
4. **Aba Origem:** Ordem 0022 → "Veio da etapa Cotação do mesmo pedido", 0022, data e comprador; Ordem 0022-2 →
   "Pedido-filho de 0022" (link) e o "Pedido-pai".
5. **Gera direto:** Cotações → **0023** (direta) → "Finalizar e gerar ordens" ("Dentro da aprovação automática") →
   "Gerar 2 ordem(ns)" → Ordens **0023** (Posto, R$ 5.868,00) e **0023-2** (TratorMaq, R$ 5.244,00); a lista das
   Ordens mostra a origem "Da cotação" e "Divisão de 0023".
6. **Nova cotação direta:** Cotações → "Nova cotação" → fazenda, Operação, um item e um fornecedor → nasce a **Cotação
   0032** (ou o próximo número), "Cotação direta: começou sem solicitação"; a Operação troca no detalhe enquanto Aberta.
7. **Nova ordem avulsa:** Ordens → "Nova ordem avulsa" → nasce a **Ordem** com o próximo número da mesma sequência.
8. **Simples:** Solicitação **0015** → "Aceitar e cotar" com a TratorMaq → abre direto a **Ordem 0015**.
9. **Endereço antigo:** `/administrativo/solicitacao/<uuid da 0012>/visualizar` (a 0012 já é Ordem) → "Este pedido agora
   está em Ordem de compra" com "Abrir em Ordem de compra"; a aba Cotações mostra o mesmo aviso.
10. **Filtro de Operação:** Solicitações → Filtros → Operação "Compra de sementes" → só a 0022.
11. Conferido no navegador em 02/12/2026: passos 1, 2, 3 (variante com o milho na AgroNutri), 4, 5, 6, 7, 8, 9 e 10.
12. Testes: `npx vitest run src/pages/Administrativo/OrdensCompra/prototype/purchaseStage.test.ts
    src/pages/Administrativo/Solicitacao/prototype/requestItemKind.test.ts`.

**Leva 2 da Ordem — rateio, "Vincular nota" e conferência física (02/12/2026; recarregue a página antes e navegue sem
recarregar entre os passos de um mesmo roteiro)**

1. **Item sem armazém × armazém:** Ordem **0031** → aba Itens: o diesel diz "O custo nasce na compra (veja o rateio)." e
   o óleo 15W-40 "O custo nasce na saída do estoque (requisição ou apontamento)."; "Rateio do custo" só com o diesel:
   Combustíveis e lubrificantes · Custeio · "Definida pela categoria" · Geral — Santa Rita · 100% · R$ 31.350,00 ·
   origem Operação. **0016** (serviço): Serviços de terceiros · Custeio · origem Operação. **0030** (só armazém):
   "Nenhum item vira custo na compra…".
2. **Fornecedor diferente bloqueia:** 0031 → "Vincular nota" → número 5521 → Fornecedor (emitente) "Campo Forte" → "A
   nota é de Campo Forte Fertilizantes e a ordem é de Posto Estrada Real: fornecedor diferente não vincula." e o botão
   desabilitado.
3. **Item sem linha bloqueia:** volte ao Posto; "Incluir item na nota" com Diesel S10 + "Bonificação de fornecedor",
   quantidade 50 → "Sem linha na ordem: bloqueia". "Tirar" o item.
4. **Casamento e saldo:** diesel 3.000, "Tirar" o óleo → "Tudo confere", valor R$ 18.810,00 → "Vincular nota" → a Ordem
   fica **"Parcialmente recebida"**, a nota 5521 aparece em Notas fiscais com "Diesel S10: 3.000 × R$ 6,27" e o saldo do
   diesel fica 2.000.
5. **Nota repetida e divergência de preço:** "Vincular nota" com o número 5521 → "A nota 5521, série 1, já está
   vinculada…"; troque para 5600, tire o óleo e ponha o diesel a R$ 6,50 → "Preço 3,67% acima: vai para aprovação" e o
   botão "Vincular e enviar para aprovação" → a Ordem fica **"Aguardando aprovação"** com o resumo da divergência
   (alçada Compra para consumo · Acima de R$ 20.000,00, valor R$ 34.456,00), a Marina na vez e a Ana fora da fazenda.
6. **Ordenador ajusta o rateio:** na linha da Marina (ordenadora de despesas), "Ajustar rateio" → centro Soja e 60% →
   "A soma dá 60% (diferença de 40%)." → "Adicionar divisão" (nasce com 40%, pede o centro) → Milho → "Fecha 100%" →
   "Salvar rateio" → o rateio mostra Soja 60% (R$ 18.810,00) e Milho 40% (R$ 12.540,00), origem "Ajustado" e
   "Ajustado por Marina Duarte em …".
7. **Aprovação vincula:** "Aprovar como Marina Duarte" → a nota 5600 entra em Notas fiscais ("Diesel S10: 2.000 × R$
   6,50"), o diesel fica sem saldo e a Ordem segue "Parcialmente recebida" (falta o óleo). Variante: "Recusar" com
   motivo → a nota não é vinculada e a Ordem volta para a compra.
8. **Conferência física sem saldo:** "Conferência física" → Conferido por Ana, óleo 4 → "Registrar conferência" → a
   aba Entrega lista a conferência e a Ordem continua "Parcialmente recebida" (saldo do óleo 4).
9. **Serviço sem nota:** Ordem **0016** → "Conferência física" → João, 420, ligar "Serviço sem nota: concluir a linha com
   esta conferência" → "Compra Recebida", "(concluiu a linha)" na aba Entrega e os botões somem.
10. **Cotação com rateio:** Cotação **0024** ("Aguardando aprovação" da Ana) → "Rateio do custo" com os dois serviços
    (Manutenção de máquinas · Geral — Boa Vista) → "Ajustar rateio" (só na linha da Ana) → o motor para "Máquinas e
    oficina — Boa Vista" → "Salvar rateio" (só essa linha fica "Ajustado") → "Aprovar como Ana Paula Ribeiro" →
    "Abrir em Ordem de compra" → a Ordem 0024 traz o rateio ajustado.
11. **Quem não é ordenador vê em leitura:** Nova ordem avulsa, Fazenda Santa Rita, operação "Compra de combustíveis e
    lubrificantes", item "Diesel S10" 2.500 × R$ 6,27 (R$ 15.675,00: acima da aprovação automática, faixa até R$
    20.000,00 da alçada de consumo) → "Criar e enviar para aprovação" → só o João (não é ordenador) está na vez: sem
    "Ajustar rateio" e o aviso "ninguém na vez é ordenador de despesas, então ele fica em leitura"; o rateio aparece em
    leitura na aba Itens. (Uma avulsa de "Compra de fertilizantes" com descrição livre não tem rateio: o tipo movimenta
    estoque, então a linha conta como armazém — PR-2.)
12. Conferido no navegador em 02/12/2026: passos 1 a 11.
13. Testes: `npx vitest run src/pages/Administrativo/OrdensCompra/prototype/costApportionment.test.ts
    src/pages/Administrativo/OrdensCompra/prototype/purchaseOrderReceiving.test.ts`.

**Onda F7b fiscal — "Gerar financeiro" e Operação por linha (com `FISCAL_PROTOTYPE`, 03/12/2026)**

1. Login `responsavel.fiscal@cerne-demo.test`. Ordem **0020** ("Compra Recebida", sem nota) → "Gerar financeiro": o
   diálogo traz Cerrado Agro Comércio, Fazenda Boa Vista e R$ 9.600,00, uma parcela e o rateio "Mão de obra · Geral —
   Boa Vista" com a conta "4.1.3.01.004 · Mão de obra temporária e avulsa" e "Do documento" → "Gerar título": "Título
   CP-xxxx gerado.", a aba Pagamento lista o título e o botão vira "Ver título", que abre o título (origem "Ordem de
   compra · Ordem 0020").
2. ~~Ordem **0016** (da Cotação, "Aguardando a Compra") → aba Itens → "Operação da linha 1" → "Mão de obra de terceiros
   (diárias)": a Operação fica gravada e o "Total financeiro" não muda (R$ 54.600,00); "Bonificação de fornecedor" não
   aparece na lista.~~ Substituída em 29/12/2026 (front oficial): a coluna "Operação" é só leitura.
3. Com `contador@cerne-demo.test`: 0020 e 0016 só com "Voltar", sem o seletor da Operação. Com
   `faturista@cerne-demo.test`: a 0016 com "Vincular nota", sem "Gerar financeiro" e sem o seletor.
4. Testes: `npx vitest run src/pages/Administrativo/OrdensCompra/prototype/lineOperation.test.ts
   src/utils/payableFromPurchase.test.ts src/mocks/dev-api/handlers/payablesDemo.test.ts`.
5. Conferido no navegador em 03/12/2026 (1366 px): passos 1 a 3 e a recusa do segundo título (gerado por outro caminho
   com o diálogo aberto: "A ordem 0020 já tem título a pagar." e a ordem recarrega com "Ver título"). Não conferido: a
   flag desligada (só pelo código). A tabela de itens da Ordem já passava um pouco da largura a 1366 px antes desta onda
   (rolagem lateral da própria tabela, também na 0017, sem seletor); o seletor da Operação cabe no mínimo da coluna.

**Etapas e mapa de cotações (27/11)**

1. "Fluxo da ordem de compra": três cartões com caminhos diferentes (2, 4 e 5 etapas), todos terminando em "Ordem de
   compra", e o Completo com Ciência logo depois do Pedido.
2. Solicitação **0021**: a faixa do topo para em "Ciência".
3. Solicitação **0022** → aba Cotações → "Mapa de Cotações": abre o pop-up; AgroNutri vem primeiro ("Melhor total",
   R$ 85.135,50); ~~"melhor de cada item" R$ 82.270,50 com 3 fornecedores~~ (08/12/2026) "Sugestão de menor custo" R$
   82.767,50 com 2 propostas, cobrindo 5 de 5 itens (valor calculado pela regra; não conferido no navegador); Campo
   Forte "2 de 5 itens" e Sementes Brasil "3 de 5 itens".
4. **Ordens por proposta e por fornecedor (08/12/2026):** roteiros 17 a 21 de
   [cotacao-de-compra.md](cotacao-de-compra.md) — Cotação **0025** gera as Ordens **0025**, **0025-2** e **0025-3** e a
   nova rodada **0025-4**; a Solicitação **0026** (perfil Simples) gera **0026** e **0026-2**; cada Ordem mostra o aviso
   "Esta solicitação gerou N ordens de compra" com os links; a aba Pagamento da 0025 traz a condição, o frete e as
   parcelas da proposta. A **0012** (com o filho 0012-2) também mostra o aviso. Conferido no navegador em 08/12/2026
   (0025 e 0026).

**Cores**

1. Na lista, uma ordem em "Pedido Não Aprovado" aparece com a tag laranja (não rosa), nos temas claro e escuro.
2. Uma ordem do tipo Emergencial (U) aparece com a linha em rosado pastel.

**Testes automáticos**

- **Onda F1 da fila fiscal (02/12/2026, com `FISCAL_PROTOTYPE`):** Nova ordem avulsa → Operação "Compra de
  defensivos" → a busca do item traz só insumos (Adjuvante, Herbicida, Inoculante, Inseticida, Milho, NPK, Soja,
  Tratamento de sementes, Ureia); digitar "diesel" mostra "Nenhum produto aceito por esta Operação" e, abaixo da
  linha, '"Diesel S10" não aparece na busca: a Operação "Compra de defensivos" é do tipo "Compra de insumos", que aceita
  só Insumo.' com "Ver tipo de operação" (abre `/cadastros-base/tipos-de-operacao/demo-ot-002` em outra aba). Escolher
  "Ureia 45%" e trocar a Operação da linha para "Compra de combustíveis e lubrificantes": a recusa aparece e "Criar
  ordem" não grava; o simulador devolve 422 com a mesma frase. Nova cotação com "Aplicação por terceiros": só os 4
  serviços. Sem a flag (`VITE_FISCAL_PROTOTYPE=false`), o item volta ao texto livre. Conferido no navegador em
  02/12/2026 (com a flag ligada).
- `npx vitest run src/pages/CadastrosBase/OperacoesFiscais` (`operationRules.test.ts`: tipos de produto aceitos;
  `productFilterText.test.ts`: as frases da busca e da recusa).
- `npx vitest run src/pages/Administrativo/Solicitacao src/pages/Administrativo/OrdensCompra`
  (inclui `quotationRanking.test.ts`, `OrdensCompra/purchaseOrderViews.test.ts` e os testes do protótipo em
  `Solicitacao/prototype/`: `purchaseOrderSteps`, `duplicateOrder`, `prototypeFields`, `purchaseOrderCategories`,
  `generateOrders`; e da Ordem em `OrdensCompra/prototype/`: `purchaseOrderEntity`, `standaloneOrder`,
  `purchaseOrderLines` — Onda 5; `costApportionment` e `purchaseOrderReceiving` — leva 2 de 02/12/2026).
- `npx vitest run src/config` (menu, permissões e trilha do topo).
- `npx vitest run src/components/Suprimentos/emergencyRow.test.ts src/components/Table.getRowHighlight.test.tsx`
- `npx tsc --noEmit -p .`

## A fazer

**Ordem igual à do front oficial (29/12/2026)**

- [x] **Front (protótipo):** as diferenças da Ordem (detalhe, lista e avulsa) e os nomes novos.
- [ ] **Front:** conferir as telas no navegador (1366 px e celular), nos 3 idiomas.
- [x] **Front (fiscal):** "Gerar financeiro" soma as despesas e o IBS/CBS do que chegou (`orderReceivedExtras`), como a API.

**Ordens por proposta aprovada e por fornecedor (decisões de 08/12/2026)**

- [x] **Front (protótipo):** uma Ordem por proposta aprovada, nova rodada para os itens sem cobertura, Ordens por
      fornecedor no perfil Simples e aviso das Ordens geradas.
- [ ] **Backend:** campo "Aceita fornecimento parcial" (e validade) na proposta do fornecedor.
- [ ] **Backend:** aprovação por proposta — criar uma Ordem por proposta aprovada, com frete, desconto, condição de
      pagamento e prazo cotados; recusar item em duas Ordens e proposta sem parcial com item faltando.
- [ ] **Backend:** nova rodada de cotação — filho na etapa Cotação, com `parent_uuid` e os itens sem cobertura.
- [ ] **Backend:** "aceitar e cotar" do perfil Simples por grupos de fornecedor, com Operação por Ordem quando preciso.
- [ ] **Backend:** as Ordens irmãs no detalhe da Ordem (para o aviso) e campo de desconto na Ordem.

**Ordem de compra do tipo Serviço usa Tipos de serviço e Serviços (decisão de 26/11)**

- [ ] **Ajustar o cadastro de Tipo de serviço e de Serviço.** Tipo de serviço com os parâmetros (anexo "Mapa de
  impacto no backend"); ~~Serviço só com descrição e situação (decisão de 26/11)~~ Serviço com um Tipo, Valor/Hectare e
  Tipo de custo (02/12). Telas no protótipo; API dos parâmetros ainda por fazer.
- [ ] **Tipo de serviço define se gera execução.** Parâmetro Sim/Não "Gera execução", junto dos demais parâmetros do
  Tipo de serviço: com Sim, o serviço comprado por ordem desse tipo gera a execução no campo (Apontamento) ao ser
  recebido; com Não, a ordem só registra a compra e o custo.
- [ ] **Ordem do tipo Serviço escolhe Tipo de serviço · Serviço.** O item da ordem usa o campo único "Serviço" (mostra
  "Tipo de serviço · Serviço"), no lugar do produto ou da descrição livre; o resto da ordem não muda.
- [ ] **Backend:** guardar Tipo de serviço e Serviço no item da ordem de serviço e o "Gera execução" em `operations`
  (hoje a tabela dos Tipos de serviço); no recebimento, gerar a execução só quando o tipo pedir. Hoje a despesa já cria
  Apontamento ou Pastagem pelo par Tipo de serviço + Serviço (anexos "Mapa de impacto no backend" e "Cadastro novo de
  Operações"): rever junto, para não gerar em dobro.
- [ ] **Protótipo:** depois do ajuste do cadastro, mostrar na ordem 0016 (tipo Serviço) o campo "Serviço" e, na tela
  de Tipos de serviço, o "Gera execução".

**Tipos de serviço e Serviços (renomeação e parâmetros)**

- [x] ~~**Front, só rótulos:** "Tipos de serviço" e "Serviços" no menu, nas telas de cadastro e no Apontamento.
  Sem mudar API.~~ Feito no oficial pela esteira 115 (com a API renomeada); neste repo, Apontamento com os campos e
  rótulos novos em 02/12. O campo único "Serviço" segue proposta.
- [ ] **Backend:** colunas de parâmetro em ~~`operations`~~ `service_types` (ou tabela 1:1), com o "Gera execução";
  ~~`activities` só com descrição e situação~~; devolver os parâmetros na lista de opções e na sincronização do app;
  validar no `AppropriationRules` e no `AppropriationSyncHandler`.
- [ ] **Front:** cadastro de Tipos de serviço com a seção "O que o apontamento pede" e o "Gera execução" (protótipo
  feito); ~~cadastro de Serviços só com descrição e situação~~; o Apontamento lê os parâmetros do Tipo de serviço
  escolhido.
- [ ] **App:** baixar os parâmetros na sincronização e aplicar a mesma regra offline; campo único "Serviço" na Etapa 1
  do apontamento (FLX-064, 065 e 141).

**Operações (cadastro novo) na Ordem de compra**

- [ ] **Backend e front:** cadastro novo de Operações (`purchase_operations`, nome provisório), campo obrigatório na
  ordem e ligação com a despesa gerada e com o rateio da autorização (anexo "Cadastro novo de Operações").

**Ordem de compra única — o que depende da API** (confirmado no código do backend, develop `27fcb49cc`)

- [ ] **Todas:** `ListRequestPurchasesAction` restringe ao `user_id`; falta aceitar `scope=all`. Até lá, Todas =
  Criadas por mim.
- [ ] **Rejeitadas × Canceladas:** `listRejected` não aplica `status`; até lá, as duas mostram as situações 5 e 10.
- [ ] **Comigo:** `listMyProcesses` não chama `applyListFilters`; até lá, busca e Filtros não têm efeito.
- [ ] Contagem por visão num pedido só (hoje são 9 pedidos).
- [ ] Status múltiplo (`status[]`), `scope`, `allowed_actions` e contagem por grupo de status; depois o front passa a
  usar o endpoint único (anexo "Ordem de compra única — análise e proposta").

**Solicitação × Ordem de compra (26/11)**

- [ ] **Backend:** ~~entidade Ordem de compra~~ — 02/12/2026 (objeto único): a etapa Ordem do mesmo registro
  (fornecedor único; itens com `request_item_uuid`; previsão, entrega, pagamento, NFs e recebimento na Ordem), ordem
  avulsa nascendo na etapa Ordem, filhos por fornecedor e etapa explícita — ver "Objeto único de compra › O que falta na
  API". ~~Rota de gerar ordens a partir da Solicitação~~.
- [ ] **Front oficial:** portar a lista, o detalhe, a ordem avulsa e o "Gerar ordens" quando a API existir (hoje tudo é
  protótipo).
- [ ] **Front:** a Central "Trabalho e compras" ainda tem o card "Ordem de compra" abrindo o formulário de
  Solicitação; renomear para "Solicitação de compra" ou levar à Ordem (ver doc do Apontamento).
- [x] **Front:** editar entrega e pagamento depois de criada a Ordem (29/12/2026: "Editar entrega" e "Editar parcelas").
- [ ] **Backend (Onda 5):** `operation_uuid` por item da Ordem; total financeiro e parcelas só com as linhas cuja
  Operação gera financeiro; saldo por linha; situação "Parcialmente recebida"; parcelas com vencimento e valor livres
  (validar a soma); `date` e `buyer` da Cotação de origem no detalhe da Ordem.
- [ ] **Backend/fiscal (Onda 5):** conciliar os itens da nota da SEFAZ com as linhas da Ordem (compra e bonificação);
  relatório de Ordens com saldo. (02/12/2026, leva 2: o casamento item a item já está no protótipo — "Vincular nota";
  falta a API e a leitura do XML.)
- [x] **Front:** Operação por linha também nas Ordens geradas pela Cotação ~~(hoje herdam a da Cotação; só a avulsa
  escolhe por linha)~~ — feito no protótipo em 03/12/2026 (onda F7b, com `FISCAL_PROTOTYPE`; PF7-26).
- [ ] **Backend (F7b):** ~~troca da Operação da linha da Ordem com a mesma regra (situação 6, linha sem recebimento,
  mesma classe)~~ (sem objeto desde 29/12/2026); "Gerar financeiro" da ordem recebida sem nota, com as parcelas e o rateio herdados e o título único
  recusado também ao gravar (ESP-25, regra 5 e aceites 3 e 4); a lista de títulos da ordem; a permissão
  `request-purchases_financial` e o mapa de perfis da PF7-29 (UT-05).
- [ ] **Front:** a tabela de itens da Ordem cabe a 1366 px sem rolagem lateral (já passava antes da F7b).
- [x] **Front (protótipo, 02/12):** Ordem avulsa acima da aprovação automática pela alçada (caminho na criação, painel
  comum com a Cotação, "Em aprovação" na lista, recusa com motivo); Reembolso, Adiantamento e Despesa fixa fora de vez
  da Solicitação.
- [ ] **Backend (02/12):** rodada de aprovação da Ordem avulsa — situações "Aguardando aprovação" e "Recusada" da Ordem
  (no protótipo, 3 e 5 por baixo), decisão pela alçada do tipo de operação com o total financeiro, vez pela cadeia de
  encarregados, motivo da recusa, histórico de decisões e a soma da aprovação automática com as Cotações.
- [ ] **Backend (02/12):** recusar `type` R, A e B na criação de Solicitação de compra (hoje o enum da API ainda aceita
  os 11 tipos).

**Leva 2 da Ordem — rateio, nota vinculada e conferência física (decisões do dono de 02/12/2026)**

- [x] **Front (protótipo, 02/12):** rateio só do item sem armazém e do serviço, nascido dos padrões (Operação →
  produto; centro da fazenda), com classificação e conta em leitura; ajuste pelo ordenador de despesas na vez (Ordem e
  Cotação, herdado pela Ordem); "Vincular nota" com casamento item a item, bloqueios e divergência pela alçada;
  "Conferência física" sem mexer no saldo (serviço sem nota conclui).
- [ ] **Backend:** rateio por linha da Ordem (categoria, centro de custo da fazenda, percentual, origem, quem ajustou e
  quando), com a mesma regra de 100% por linha na API e a herança Cotação → Ordem → nota → título (ESP-30, regras 2 e
  6); centro de custo padrão da fazenda; produto com "entra em armazém" (ou o destino pelo tipo do produto, ESP-03) e
  categoria padrão.
- [ ] **Backend:** "vincular nota" — vínculo nota × ordem × item gravado, casamento por produto + operação, bloqueios
  (fornecedor, nota repetida, sem linha, acima do saldo), divergência de preço pela alçada com a tolerância
  parametrizável e baixa do saldo só pela nota (ESP-19, regras 3 a 5, 9 e 10).
- [ ] **Backend:** conferência física (quem, quando, observação, quantidades) e a conclusão da linha de serviço sem nota.
- [ ] **Front:** a peça C-18 única no kit (hoje `OrdensCompra/prototype/CostApportionmentPanel.tsx`, só protótipo), com
  o ajuste por quem lança o documento (ESP-30, permissões) e a mesma peça na autorização, no "Gerar financeiro", na nota
  e nos títulos. (03/12/2026: no protótipo fiscal, a C-18 do kit já está na nota de entrada (F7a), no "Gerar
  financeiro" e no título em leitura (F7b).)
- [ ] **Front:** o Serviço na linha da Ordem (ver "Ordem do tipo Serviço", acima) — aí a 2ª origem do rateio da linha de
  serviço passa a ser o Serviço.
- [ ] **Front:** a tabela de itens do detalhe da Ordem passa da largura do cartão em 1366 px com o submenu aberto (pede
  866 px num cartão de 822 px, pelas larguras mínimas das colunas) e rola na horizontal. Não corrigida na rodada final
  fiscal (03/12/2026): reduzir as colunas mexe em todas as visões da Ordem; avaliar junto com o Serviço na linha.
- [ ] **Fiscal:** a nota de entrada por conferência (ESP-19) lendo o XML no lugar dos itens preenchidos do protótipo; a
  bonificação casando com a nota (convergência, seção 5.1, item 3). (03/12/2026, onda F7a: a conferência e o casamento
  da bonificação pela Operação já estão no protótipo, com a flag fiscal; faltam a API, a leitura do XML e a decisão Q-27,
  premissa PF7-10.)

**App**

- [ ] Ordem de compra no app (fase 2: pedir no campo e aprovar pelo celular), já nascendo com Operação.

**Levantamento**

- [ ] Rodar `contagens-impacto.sql` para saber quantas OS existem por status, quantas atividades estão em mais de um
  tipo de serviço e o volume de ordens de compra por status.

### Pendências de decisão

- **Divergência de preço (29/12/2026):** no oficial é decidida na nota de entrada, como aqui com a flag fiscal. Sem a flag,
  o diálogo antigo ainda manda a Ordem para a alçada: manter esse caminho ou retirar?
- **Solicitação × Ordem (26/11):** em que etapa a Solicitação gera as ordens (depois da cotação? da aprovação?); o
  que acontece com a situação da Solicitação quando tudo está em ordem; de onde vêm entrega e pagamento da Ordem
  gerada (na demonstração, a 1ª ordem herda os da Solicitação) e se podem ser editados depois.
- ~~**Categorias (25/11):** Manutenção dentro de Serviço — conferir com o uso real na F0.~~ Sem objeto desde
  01/12/2026 (a Categoria saiu; Manutenção cai em Serviço em "Produto ou serviço").
- ~~O que a Operação da compra representa~~ — decidido: **classifica o custo**, preenchendo o rateio da autorização
  (anexo "Cadastro novo de Operações"). Falta decidir:
  - se a Operação pode ter **mais de um** par categoria/centro padrão, já com percentuais; (02/12/2026: a Operação tem
    só a categoria padrão — ver o item seguinte.)
  - ~~o que acontece quando a fazenda da ordem não tem o centro de custo da Operação (hoje a API recusa centro de custo
    inválido para a fazenda)~~ — sem objeto desde 02/12/2026 (dono): o centro de custo é da fazenda da Ordem, nunca da
    Operação;
  - o campo `classification` da ordem: entender o uso atual antes de decidir se a Operação o substitui. (02/12/2026: a
    classificação Custeio/Investimento vem da categoria, D-21.)
- **Leva 2 da Ordem (02/12/2026):** confirmar as premissas PR-1 a PR-10 (rateio 100% por linha; sem produto, vale o
  "movimenta estoque" do tipo; centro padrão da fazenda; só o ordenador na vez ajusta; tolerância de 2% só acima;
  divergência sempre na alçada, com o valor pelos preços da nota; item sem linha bloqueia; valor da nota sem a
  bonificação; conferência só conclui serviço; itens da nota preenchidos no protótipo).
- **Onda F7b fiscal (03/12/2026):** PF7-26 e PF7-29 (dono); PF7-27 (financeiro).
- Nome final para evitar o conflito "Serviços" (cadastro) × "Serviço" (tipo da ordem). Sugestão: no cadastro,
  "Serviços (da fazenda)"; na ordem, "Serviço de terceiro". (02/12: o conflito com Gerais › "Serviços" acabou — ele
  virou "Despesas de Serviço", como no oficial.)
- Se Pastagem, Planejamentos, Rateios e Contas a pagar também passam a usar o campo único "Serviço".

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 24/11/2026 | `ce57040` | Mapa de impacto da ordem de compra única e dos tipos de serviço (este doc) |
| 25/11/2026 | `ea4dc50` | Tela única de Ordens de compra com as listas embutidas |
| 25/11/2026 | `fb9b2f0` | Comparativo de cotações; Dados Gerais em seções |
| 25/11/2026 | `c07d122` | Itens, Anexos e Histórico em tabela; Valor (R$) e Descrição em todo item |
| 25/11/2026 | `8b172b4` | `FormContainer` sem alargar; `FileUpload compact` |
| 25/11/2026 | `0ab63c3` | Histórico em linha do tempo (`EventTimeline`) |
| 25/11/2026 | `efa2b97` | Dados Gerais fixos acima das abas; ações no rodapé |
| 25/11/2026 | `0b54da2` | Ícone de colunas global |
| 25/11/2026 | `6de6146` | Visualização compacta; seções extras viram abas |
| 25/11/2026 | `8e0985a` | Seletor de visão, Todas, Rejeitadas × Canceladas, Novo fixo, busca em Comigo |
| 25/11/2026 | `fee7831` | Clique na linha abre a visualização |
| 25/11/2026 | `f284445` | Documentação desta funcionalidade e mapa de mudanças atualizados |
| 25/11/2026 | `304a251` | Hash dos commits no histórico da ordem de compra |
| 25/11/2026 | `03a6adf` | `StepTrack` no kit para etapas de um processo |
| 25/11/2026 | `0128201` | Dados de demonstração da ordem de compra para o protótipo |
| 25/11/2026 | `e7448fe` | Protótipo visual da ordem de compra para apresentação |
| 25/11/2026 | `160069c` | Protótipo da ordem de compra documentado e mapa regenerado |
| 25/11/2026 | `a3905cc` | Etapas que o perfil do fluxo não tem ficam ocultas |
| 26/11/2026 | `52c98da` | Linha Emergencial de Suprimentos em tom pastel |
| 26/11/2026 | `9b70d01` | Aprovação automática com limite diário e transações por dia (substituído no mesmo dia) |
| 26/11/2026 | — (outra sessão, código ainda sem commit) | Decisão: parâmetros e "Gera execução" no Tipo de serviço, Serviço só descrição e situação; "A fazer" da ordem do tipo Serviço; aprovação automática com interruptor "Limite diário" e valor na mesma linha; "Pedido Não Aprovado" em laranja; doc reestruturado pela lei 6 |
| 26/11/2026 | `9df55f8` | 4 categorias + 2 marcações no lugar dos 11 tipos |
| 26/11/2026 | `2920f89` | Solicitação de compra volta a se chamar Solicitação (desfaz os textos de `521ead7`) |
| 26/11/2026 | `d62b262`, `9c216de` | Solicitação gera N Ordens por fornecedor (regra, diálogo e aba Vínculos) |
| 26/11/2026 | `4aabe89`, `618ec24` | Previsão por ordem, quantidade inteira, "Total da solicitação" |
| 26/11/2026 | `c77ee03`, `5ead0e6` | Tela própria da Ordem de compra (lista e detalhe) |
| 26/11/2026 | `1ed4512` | Entrega, pagamento, notas e recebimento vão para a Ordem |
| 26/11/2026 | `e3aa804`, `446d425` | Ordem avulsa pela tela, com entrega e pagamento; trilha do topo pelo caminho mais específico (PR #2, integrado na `main` em `d6d4285`) |
| 26/11/2026 | `91bd88c` | Doc consolidado: conceito Solicitação × Ordem nas regras vigentes, seções novas, validação, "A fazer" e pendências |
| 26/11/2026 | `38f101a` | Aprovação automática por Valor, Prazo e Contagem (no lugar de valor por ordem, limite diário e transações); Operação é da Ordem de compra |
| 27/11/2026 | (este commit) | Etapas da Solicitação por perfil terminando na Ordem de compra, com Ciência no Completo; previsão da Ordem só leitura; mapa de cotações em pop-up; 0022 com 5 itens e 4 cotações |
| 01/12/2026 | `b8c3435` | Título, subtítulo e rótulo de acessibilidade da tela única (`hub`) passam de "Ordens de compra" para "Solicitações de compra" nos 3 idiomas; a Ordem de compra é entidade própria e pode nascer sem Solicitação |
| 01/12/2026 | `56bef00` | Onda 1 da reunião de 01/12: com o protótipo, Parâmetros SLA saem do menu e da rota e "Relatório SLA" sai das listas; marcação sai da Solicitação, da Ordem avulsa, do detalhe e do mock; seções Categorias e Marcações saem da tela Fluxo. Regras antigas riscadas |
| 01/12/2026 | `5563339` | Onda 2 da reunião de 01/12: Operação no lugar da Categoria na Ordem (avulsa, detalhe, lista e mock); "Produto ou serviço" no lugar dos 11 tipos na Solicitação; Categoria e Prioridade fora da Solicitação. Regras de Categoria riscadas |
| 02/12/2026 | (este commit) | Onda 5 da reunião de 01/12: aba "Origem" no fim (Cotação com data e comprador); Operação por linha, compra + bonificação do mesmo produto, total financeiro sem a bonificação; parcelas em tabela editável na avulsa com a conferência; recebimento por linha e "Parcialmente recebida"; coluna "Saldo" na lista; OC-0030 de demonstração. Regras antigas riscadas |
| 02/12/2026 | (commit da Onda 6) | Onda 6 da reunião de 01/12: "Fluxo da ordem de compra" vira "Fluxo de compra" no grupo Parametrizações, com Faixas de cotação e Alçadas de aprovação (doc próprio); tabela fixa de alçada riscada; etiqueta "Bonificação" no `Badge` `info` do kit |
| 02/12/2026 | (commit de Tipos de serviço e Serviços) | Decisões do dono de 02/12 riscadas nas regras de cadastro (Serviço com um Tipo, Valor/Hectare e Tipo de custo; Uso fora; parâmetros no Tipo substituem o item 4 da DEC-003); recomendação "só rótulos" superada pela esteira 115 do oficial; Apontamento com `service_type_uuid`/`service_uuid`. Detalhe em [tipos-de-servico-e-servicos.md](tipos-de-servico-e-servicos.md) |
| 02/12/2026 | (commit da Onda 4) | Onda 4 da reunião de 01/12: "Solicitação gera N Ordens" riscada (a Cotação gera as Ordens); a Ordem mostra a Cotação de origem (`quotation`, link "Cotação COT-xxxx"; origem "Da cotação" ou "Avulsas"); etapas por perfil com a Cotação também no Simples e a Ciência depois da Cotação; "Em compra" e "Recebimento" fora da tela única com o protótipo |
| 02/12/2026 | (commit das decisões de 02/12) | Decisões do dono: Ordem avulsa acima da aprovação automática passa pela alçada (caminho na criação, "Aguardando aprovação"/"Recusada", painel comum com a Cotação, visão "Em aprovação"; premissas PA-1 a PA-5); Reembolso, Adiantamento e Despesa fixa fora de vez da Solicitação (`?tipo=`, leitura, mock 0019/0020); limpezas (menos etiquetas, "Ciência do encarregado" na 0016, `cheapest` removida) |
| 02/12/2026 | (commit do objeto único) | Decisões do dono: Solicitação, Cotação e Ordem são etapas de um mesmo objeto (um código só, filtros por etapa, três pontos de partida, filhos por fornecedor "0022-2", aviso "agora está em <etapa>", histórico das etapas, "Criadas por mim" com a coluna Etapa) e a Operação é o "tipo" da Solicitação e da Cotação (coluna e filtro nas listas); mapa etapa × situação da API (proposta) e o que falta na API; mock com uma coleção só; premissas PO-1 a PO-8; roteiros com os códigos novos (~~COT-xxxx, OC-xxxx~~) |
| 02/12/2026 | (commit da leva 2 da Ordem) | Decisões do dono (convergência com a fiscal): rateio do custo (C-18) só do item sem armazém e do serviço, nascido dos padrões (Operação → produto; centro da fazenda), classificação e conta em leitura, 100% por linha; item de armazém com "O custo nasce na saída do estoque"; ordenador de despesas na vez ajusta o rateio na aprovação (Ordem e Cotação, herdado); ~~"Registrar recebimento"~~ vira "Vincular nota" (casamento item a item, bloqueios, divergência de preço pela alçada) e "Conferência física" (sem mexer no saldo; serviço sem nota conclui); regra "A Operação classifica o custo" (24/11) riscada; premissas PR-1 a PR-10; dados 0031 (mista) e 0024 (Cotação de serviço) |
| 02/12/2026 | (commit da varredura de textos) | Textos explicativos retirados da tela (alta fidelidade); explicações viraram hint |
| 02/12/2026 | (commit da onda F1 fiscal) | Onda F1 da fila fiscal (`FISCAL_PROTOTYPE`): busca de itens da Ordem avulsa e da Cotação direta pelo tipo de produto aceito pelo Tipo da Operação, com mensagem de bloqueio (C-16) e atalho para a ficha do tipo; recusa igual no simulador; produtos de demonstração com tipo fiscal (+ imobilizado, revenda e serviços); explicações dos diálogos "Vincular nota fiscal" e "Conferência física" viram hint; `ParameterNotice` sobre o `BlockNotice` do kit |
| 02/12/2026 | (commit da onda F2 fiscal) | Onda F2 (`FISCAL_PROTOTYPE`): rateio da Ordem e da Cotação sobre a C-18 do kit; centro do produto e rateio padrão da categoria na fazenda no rateio que nasce (regra do centro da fazenda riscada, PF2-3/PF2-4); conta da categoria pelo código e nome; Diesel S10 e Rolamento 32212 com centro padrão |
| 03/12/2026 | (commit da onda F7a fiscal) | Onda F7a (`FISCAL_PROTOTYPE`): "Vincular nota" abre a nota de entrada por conferência com a ordem (um motor só, `conferEntryInvoice`); bloqueio de item sem linha e acima do saldo riscado com a flag (vira decisão por item); PR-10 com a origem dos itens na flag; a Ordem como fonte única do saldo para a nota de entrada no simulador |
| 03/12/2026 | (commit da onda F7b fiscal) | Onda F7b (`FISCAL_PROTOTYPE`): "Gerar financeiro" na Ordem recebida sem nota (diálogo com fornecedor, valor, parcelas e C-18 herdados e revisáveis; "Ver título"; títulos na aba Pagamento; título único com a mesma recusa na tela e no simulador); Operação por linha na Ordem da Cotação (item do "A fazer" marcado); botões da Ordem pelas permissões (Contador só consulta, Faturista vincula a nota); premissas PF7-26, PF7-27 e PF7-29 |
| 03/12/2026 | (commit da rodada final fiscal) | Conferido no navegador: com `VITE_FISCAL_PROTOTYPE=false` a Ordem não mostra "Gerar financeiro"; a tabela de itens que transborda em 1366 px ficou aberta no "A fazer" |
| 04/12/2026 | (commit das presunções) | Com `FISCAL_PROTOTYPE`, a nota de entrada nunca vai à alçada e "Recusar o item" sai (presunções 9 e 10, detalhe em `nota-de-entrada-por-conferencia.md`); PR-5 e PR-6 ficam só para o diálogo sem a flag |
| 08/12/2026 | (branch `cotacao-por-proposta`) | Decisões do dono: uma Ordem por proposta aprovada (~~vencedor por item~~), com frete, condição e prazo cotados; nova rodada de cotação como filho na etapa Cotação; perfil Simples com uma Ordem por fornecedor padrão; aviso "Esta solicitação gerou N ordens de compra" na Ordem; "melhor de cada item" do mapa riscado (sugestão por propostas); `SidePanel` com tamanho `xl`; exemplos 0025 e 0026 |
| 29/12/2026 | (a commitar) | Ordem igual à do front oficial: total a pagar com IBS e CBS, forma e edição de parcelas, editar entrega, cancelar saldo por linha, CT-e e saldo por documento, "Mais ações", safra, duas ordens na avulsa mista, filtro lateral e paginação; nomes novos; riscadas a troca da Operação da linha, a previsão só leitura e a condição com parcelas automáticas |

## Anexo: Mapa de impacto no backend (Tipos de serviço e Serviços)

- **Data:** 24/11/2026 (parâmetros revistos em 26/11).
- **Fontes:** backend `GB.Cerne.Api` (cópia do branch develop, commit `27fcb49cc`: modelos, migrações, rotas,
  repositórios e requests) e este front. O dump do banco **não foi lido**, por regra do projeto; as contagens de uso
  estão em `CORE_WORKSPACE/07-Extracoes_Produto/contagens-impacto.sql`, para quem tem acesso ao banco rodar.

### Como é no backend

| Item | Hoje |
|------|------|
| Tabelas | `operations` (nome, descrição, agrupador, uso, ordem, ativo) e `activities` (nome, descrição, tipo custeio/investimento/indefinido, uso, valor por hectare, ativo) |
| Ligação | ~~Muitos-para-muitos pela tabela `operation_activities`: uma atividade pode estar em várias operações~~ **Desde a esteira 115 (UT-001008): 1:N** — `services.service_type_id`, um Tipo de serviço por Serviço |
| Uso | `OperationUse` e `ActivityUse`: Ambos, Agricultura, Pecuária |
| Permissões | `operations_*` (view, create, edit, delete, count, planned) e `activities_*` |

### Onde operação e atividade são usadas (backend)

| Área | Tabelas | Tela no front |
|------|---------|---------------|
| Apontamento | `appropriations`, `appropriation_production` | Operacional › Apontamentos |
| Pastagem | `pastures`, `pasture_services`, `pasture_equipments`, `pasture_inputs`, `pasture_productions` | Operacional › Pastagem |
| Planejamento agrícola | `planning_operations`, `planning_activities`, `planning_other_activities` | Operacional › Planejamentos |
| Planejamento pecuário | `planning_livestock_operations`, `planning_livestock_activities`, `planning_livestock_other_activities` | (pecuária) |
| Rateios | `apportionment_items` (atividade) | Cadastros › Rateios |
| Ordem de Serviço | `service_orders` | Desligada no web; ativa no app |
| Despesa (Contas a pagar) | Não guarda: `aprop_agri_operation_uuid` cria um **Apontamento** e `aprop_pec_operation_uuid` cria uma **Pastagem** | Financeiro › Contas a pagar |
| NF de entrada | Não guarda: `items.*.aprop_operation_uuid` cria um **Apontamento** | NF de entrada |
| App (sincronização) | `AppropriationsPullResource`, `AppropriationSyncHandler`, `MyServiceOrdersPullResource` | App Operação |

Fora do escopo: `activity_cost_centers`, apesar do nome, liga centro de custo a talhão (`Marker`), não ao cadastro de
Atividades. `NatureOperation` (natureza da operação fiscal em NF-e/CT-e) é outro cadastro e **não muda**.

### Recomendação: renomear só o que a pessoa vê

| Camada | Muda? | Por quê |
|--------|-------|---------|
| Rótulos, menu, títulos, mensagens (web e app) | **Sim** | "Operações" → "Tipos de serviço"; "Atividades" → "Serviços" |
| Tabelas, colunas e rotas da API (`operations`, `activities`, `operation_id`) | **Não** | São usadas em 20+ tabelas, no app, na sincronização, nos relatórios e na auditoria. Renomear no banco tem alto risco e nenhum ganho para o usuário |
| Permissões (`operations_*`, `activities_*`) | ~~**Não** (só o rótulo na tela de perfis)~~ **Mudaram no oficial** (`service-types_*`, `services_*`, esteira 115) | ~~Trocar a chave quebra perfis já configurados~~ |
| Relatórios | **Não** (regra do repo) | Relatórios e Dashboards não são tocados; registrar a divergência de nome |

**Apontamento:** um campo só, **"Serviço"**, mostrando "Tipo de serviço · Serviço" (ex.: "Pulverização · Aplicação de
herbicida"), ~~que continua enviando `operation_uuid` e `activity_uuid`. Isso resolve o caso de um serviço que está em
mais de um tipo de serviço (a ligação é muitos-para-muitos).~~ **02/12/2026:** a API renomeou os campos
(`service_type_uuid`, `service_uuid`) e a ligação virou 1:N; o Apontamento deste repo já usa os campos novos.

### Referência do ERP: o que o formulário pede

O ERP de revendas (tela "Tipos de Serviços da Agenda") organiza assim:
- **Pai:** subtipos de serviço, com uma característica (Evento, Agenda, Tarefa). Exemplos: Participação em eventos,
  Visita técnica, Visita comercial, Tarefas.
- **Filhos:** os tipos de serviço do pai. Exemplos de "Participação em eventos": Feiras, Reunião na empresa, Workshop,
  Palestra técnica, Dia de campo.
- **Parâmetros de cada filho:** decidem que entradas extras o registro exige. São perguntas Sim/Não (requer safra,
  requer cultura, ação corretiva, justificativa, requer assinatura, vários clientes, digita cliente, enviar e-mail,
  exibe no relatório, atividade gerencial) e limites (mínimo de imagens, mínimo e máximo de caracteres do texto e da
  legenda da imagem).

**Decidido (26/11, substitui a decisão de 24/11; confirmado em 02/12):** "Tipo de serviço" (ex-Operação) é o pai e
**guarda todos os parâmetros**, inclusive se gera ou não execução. "Serviço" (ex-Atividade) é o filho ~~e é **só uma
descrição simples com situação** (ativo ou inativo), sem parâmetros~~ (02/12: com um Tipo, Valor/Hectare e Tipo de
custo; sem parâmetros do Apontamento). Os parâmetros do Tipo de serviço montam o Apontamento, no web e no
app:

| Parâmetro do Tipo de serviço | Efeito no Apontamento | Equivalente no ERP |
|----------------------|-----------------------|--------------------|
| ~~Uso (Agricultura, Pecuária, Ambos)~~ (saiu em 02/12) | ~~Mostra talhão, cultura e safra ou lote e categoria~~ | Característica |
| Exige safra | Safra obrigatória | Requer safra |
| Exige cultura | Cultura obrigatória | Requer cultura |
| Exige lote | Lote obrigatório (pecuária) | — |
| Exige área utilizada | Área utilizada obrigatória; senão o campo some | — |
| Lançamentos obrigatórios | Quais grupos precisam de ao menos um item: mão de obra, máquinas, insumos | — |
| Gera produção | Mostra o grupo Produção | — |
| Exige ocorrência ou ação corretiva | Ocorrência com diagnóstico obrigatória | Ação corretiva, Justifica |
| Mínimo de fotos | Quantas fotos no mínimo | Qtde mín. img |
| Texto mínimo e máximo | Tamanho da descrição | Qtde mín./máx. caracter |
| Exige assinatura | Assinatura do responsável no app | Requer assinatura |
| Avisar ao concluir | E-mail ou notificação para alguém | Enviar e-mail |
| **Gera execução** | Sim: o serviço comprado por ordem do tipo Serviço gera a execução (Apontamento) ao ser recebido. Não: a ordem só registra compra e custo | — |

**Serviço (filho):** ~~só **descrição** e **situação** (ativo ou inativo).~~ **02/12:** descrição, situação, um Tipo de
serviço, Valor/Hectare e Tipo de custo. Nenhum parâmetro do Apontamento.

**Por que isso importa:** hoje as regras do formulário estão fixas no código (ex.: área utilizada obrigatória; no app,
armazém de produção obrigatório). Com os parâmetros no Tipo de serviço, a fazenda configura e o Apontamento se ajusta.
Isso também resolve o Apontamento pecuário sem um formulário separado.

**O que precisa:**
- **Backend:** colunas de parâmetro em ~~`operations`~~ `service_types` (a tabela dos Tipos de serviço) ou tabela 1:1,
  com o "Gera execução"; ~~`activities` fica só com descrição e situação~~; devolver os parâmetros na lista de opções
  e na sincronização do app (`AppropriationsPullResource` e recursos de cadastro); validar no `AppropriationRules` e
  no `AppropriationSyncHandler`, para o app offline não gravar o que a API vai recusar.
- **Front:** tela de cadastro de Tipos de serviço com a seção "O que o apontamento pede" e o "Gera execução"; ~~cadastro
  de Serviços com só descrição e situação~~; o formulário do Apontamento lê os parâmetros do Tipo de serviço escolhido.
- **App:** baixar os parâmetros na sincronização e aplicar a mesma regra offline.
- ~~**Decidido (24/11): os parâmetros ficam no Serviço.**~~ **Substituído em 26/11:** os parâmetros ficam no **Tipo de
  serviço**. ~~Como um Serviço pode estar em vários Tipos de serviço (muitos-para-muitos em `operation_activities`), a
  regra que vale é a do Tipo de serviço escolhido no par "Tipo de serviço · Serviço".~~ **02/12:** 1:N; vale a regra
  do Tipo de serviço do Serviço.

### Conflitos de nome a resolver

- **"Serviço" já é um tipo de Ordem de compra** (P Produto, S Serviço, A Adiantamento). "Serviços" no cadastro e
  "Ordem de compra do tipo Serviço" vão conviver. Sugestão: no cadastro, "Serviços (da fazenda)"; na ordem, "Serviço de
  terceiro".
- **"Operações" muda de significado.** O nome passa a ser do cadastro novo da compra. Durante a transição, telas,
  relatórios e o app antigo ainda dizem "Operação" querendo dizer "Tipo de serviço". Os relatórios não mudam (regra do
  repo), então a divergência fica registrada.
- **Tabela `operations` x cadastro "Operações" novo:** a tabela antiga guarda os Tipos de serviço. O cadastro novo
  precisa de **outra tabela** (sugestão: `purchase_operations`) para não colidir.

## Anexo: Cadastro novo de Operações (proposta para a Ordem de compra)

| Item | Proposta |
|------|----------|
| Tabela | `purchase_operations` (nome provisório): nome, descrição, uso (Ambos, Agricultura, Pecuária), **categoria financeira e centro de custo padrão**, ativo, tenant, uuid; exclusão lógica e auditoria como os demais cadastros |
| Ordem de compra | `request_purchases.purchase_operation_id` **obrigatório** em ordens novas; validado na API (`RequestPurchaseRequest`). Ordens antigas ficam sem e só exigem ao editar |
| Despesa gerada | A operação da ordem vai para a despesa no `GenerateRequestReceiptFinancialAction`, junto com o rateio. É uma classificação de **custo** (financeiro), separada da apropriação agronômica que a despesa já faz por Tipo de serviço + Serviço (cria Apontamento ou Pastagem) |
| Permissões | Novas: `purchase-operations_view`, `_create`, `_edit`, `_delete` |
| Menu | Administrativo › Compras › **Operações** (ou Cadastros › Suprimentos) |
| Front | Cadastro novo (lista + formulário, como o de Tipos de serviço); campo no formulário da ordem; coluna e filtro na lista; exibição no detalhe |

### Decisão: a Operação classifica o custo (24/11)

**Como a ordem classifica o custo hoje:** na autorização, quem organiza a despesa (`expense_organizer`) define o
**rateio** da ordem: categoria financeira × centro de custo × percentual (`RecategorizeRequestPurchaseRatioAction`,
tabela pivô `categories` com `center_id` e `percent`), além de `classification` e safra. A despesa gerada no
recebimento segue esse rateio.

**Recomendação: a Operação alimenta o rateio, não o substitui.**

| Item | Proposta |
|------|----------|
| Cadastro de Operações | Cada operação tem **categoria financeira** e **centro de custo** padrão |
| Ao criar a ordem | Quem pede escolhe a Operação (obrigatória); não precisa saber de plano de contas |
| Na autorização | O rateio vem **preenchido** com a categoria e o centro da Operação, 100%. O organizador da despesa pode ajustar ou dividir, como hoje |
| Despesa gerada | Leva a Operação e o rateio final |
| Relatórios | Custo por Operação passa a existir; os relatórios atuais não mudam (regra do repo) e um relatório novo fica para depois |

**Por que assim:** quem pede a compra (campo, fazenda) entende "Manutenção de máquinas", não "categoria 3.1.02 × centro
Oficina". O financeiro continua dono do rateio. E nada do que já funciona na autorização e no financeiro precisa mudar.

As pendências desta decisão estão em "Pendências de decisão".

## Anexo: Ordem de compra única — análise e proposta

> Escrito em 24/11, quando a tela única se chamava "Ordens de compra". Desde 26/11 ela é a lista de **Solicitações**;
> a análise das listas e do backend continua valendo para ela.

### Antes: 7 telas, 7 listas, escopos diferentes

| Tela (menu) | Rota no front | Endpoint | Quem vê | Status |
|-------------|---------------|----------|---------|--------|
| Ordens de compra | `/administrativo/solicitacao` | `GET /request-purchases` | **Só as que eu criei** | Filtro de 1 status |
| Meus Processos | `/administrativo/meus-processos` | `GET /request-purchases/my-processes` | **Sob minha responsabilidade** | Todos menos finalizado e cancelado |
| Rejeitados / Cancelados | `/administrativo/rejeitados` | `GET /request-purchases/rejected` | Das fazendas a que estou vinculado | 5 e 10 |
| Cotações | `/administrativo/cotacoes` | `GET /request-purchases/in-quotation` | Toda a empresa | 1 e 2 |
| Autorização | `/administrativo/autorizacao` | `GET /request-authorizations` | **Para eu aprovar** | 3, 4 e 11 |
| Compras | `/administrativo/compras` | `GET /request-purchases/in-purchase` | Toda a empresa | **Todos**, com filtro de 1 status |
| Recebimentos | `/administrativo/recebimentos` | `GET /request-receipts` | Toda a empresa | Fila de recebimento |

As telas não diferem só pelo status: diferem pelo **escopo** (minhas, sob minha responsabilidade, para eu aprovar,
toda a empresa) e pela **permissão** (`request-purchases_*`, `request-quotation_*`, `request-authorization_*`,
`request-buy_*`, `request-receipts_*`).

### Proposta: uma lista, dois filtros e ações por linha

- **Filtro "Visão" (escopo):** Criadas por mim · Sob minha responsabilidade · Para eu aprovar · Das minhas fazendas ·
  Todas. Cada visão só aparece para quem tem a permissão correspondente ("Todas" exige `request-buy_view` ou
  `request-quotation_view`).
- **Filtro "Status" (vários ao mesmo tempo), em grupos:**

  | Grupo na tela | Status do sistema |
  |---------------|-------------------|
  | Solicitação | 1 Solicitação |
  | Em cotação | 2 Cotação em andamento |
  | Em aprovação | 3 Aguardando aprovação · 4 Aguardando ciência · 11 Analisar processo |
  | Em compra | 6 Aguardando compra · 7 Compra efetuada |
  | Recebida | 8 Compra recebida |
  | Encerradas | 9 Finalizado · 5 Não aprovado · 10 Cancelado |

- **Ações por linha, conforme status e permissão:** Cotar (`request-quotation_edit`), Enviar para aprovação, Aprovar
  ou recusar (`request-authorization_edit`), Comprar (`request-buy_edit`), Receber ou confirmar serviço
  (`request-receipts_edit`), Financeiro (`request-purchases_financial`), Transferir, Reabrir e Cancelar. As telas de
  trabalho de cada etapa continuam existindo, abertas a partir da linha.
- **Menu de Suprimentos depois:** Ordens de compra · Operações (novo) · Parâmetros SLA (Autorizadores continua em
  Cadastros base). Meus processos, Rejeitados, Cotações, Autorização, Compras e Recebimentos viram visões ou filtros
  salvos da lista.

### O que o backend precisa

| Mudança | Onde | Observação |
|---------|------|------------|
| Status múltiplo (`status[]`) | `RequestPurchaseFilterData`, `listWithFilters` | Hoje todos os endpoints aceitam só 1 status |
| Parâmetro de escopo (`scope=mine,responsible,to_approve,farms,all`) no `GET /request-purchases` | `RequestPurchaseController@index`, repositório | Hoje o `index` é **só do criador** (`user_id`). As regras de escopo já existem em `listMyProcesses`, `listPendingAuthorizations` e `listInPurchaseQueue`; é reaproveitar |
| Ações permitidas por linha (`allowed_actions`) | `RequestPurchaseResource` | Evita o front recalcular regra de status × permissão |
| Contagem por grupo de status | Novo endpoint ou `meta` do `index` | Para os números nas abas ou chips |
| Manter os endpoints antigos | Rotas atuais | O app e os relatórios continuam funcionando durante a transição |

**Dá para começar só no front?** Sim, em parte. A visão "Todas" com filtro de status já existe
(`/request-purchases/in-purchase` traz todos os status da empresa). As outras visões chamam os endpoints atuais
(`index`, `my-processes`, `request-authorizations`). Fica faltando o filtro de **vários status** de uma vez e as
contagens, que dependem do backend.

## Anexo: App (GB CERNE APP)

- **Tipos de serviço e Serviços:** a Etapa 1 do apontamento no app Operação (FLX-064, 065 e 141) troca os seletores
  "Operação" e "Atividade" pelo campo único "Serviço". Os dados sincronizados continuam os mesmos (`operation_id`,
  `activity_id`).
- **Ordem de compra:** o app não tem ordem de compra hoje. Na fase 2 (pedir no campo e aprovar pelo celular), a ordem
  já nasce com Operação.
- **OS:** segue o plano de [ordem-de-servico-apontamento.md](ordem-de-servico-apontamento.md).

## Anexo: Ordem sugerida de entrega

1. **Front, só rótulos:** "Tipos de serviço" e "Serviços" no menu, nas telas de cadastro e no Apontamento (campo
   único). Sem mudar API.
2. **Front:** lista única de Ordens de compra com as visões sobre os endpoints atuais e filtro de 1 status. **Feito em
   25/11** (ver "O que mudou").
3. **Backend:** `status[]`, `scope`, `allowed_actions` e contagens; o front passa a usar o endpoint único.
4. **Backend e front:** cadastro novo de Operações e campo obrigatório na ordem; ligação com a despesa.
5. **App:** rótulos e campo único no apontamento; depois a ordem de compra.
