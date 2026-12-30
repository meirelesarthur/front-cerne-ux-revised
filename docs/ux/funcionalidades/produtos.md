# Produtos (catálogo)

Atualizado em 29/12/2026 · Status: feito (formulário em etapas, sem a flag) + protótipo (não portar: ficha com
cabeçalho com abas, lista com a completude, tipo e tributação padrão no Grupo de produto e os grupos-padrão, atrás
de `FISCAL_PROTOTYPE`)

Relacionados: [emissores.md](emissores.md) (onda F4, mesma entrega), [kit-fiscal.md](kit-fiscal.md) (peças C-02, C-03,
C-04, C-05, C-10, C-14, C-15), [operacoes-e-tipos-de-operacao.md](operacoes-e-tipos-de-operacao.md) (tipos de produto
aceitos), [fiscal-fila-de-producao.md](fiscal-fila-de-producao.md) (onda F4), [../componentes-ds.md](../componentes-ds.md)
(`RecordHeader` e `RecordTabList`, novos no kit; `EntryTable`, novo em 08/12/2026)

> Fontes (fora deste repositório): Doc. 2 v1.6, T-09 e ESP-11 (regras 1 a 9, aceites 1 a 5), ESP-02 (aceite 2),
> premissas D-02, Q-07 e Q-16. O texto deles não é repetido aqui.

## Regras vigentes

- **29/12/2026 — aba "Códigos nos fornecedores", como o front oficial** (com a flag; substitui a aba "Fornecedores"):
  - Fica **depois da Fiscal**. Uma linha por código que o fornecedor usa para o produto: Fornecedor (com o documento),
    Código, Unidade, Fator, Última Operação e Atualizado.
  - A **nota de entrada confirmada ensina** o código, a Operação e a data; a nota seguinte acha o produto por ele.
  - **Fornecedor padrão é opcional e no máximo um.** O resumo diz quem é, ou que não há. Um interruptor na linha marca e
    retira; fornecedor desativado não pode ser marcado. O padrão continua agrupando os itens no "Aceitar e cotar".
  - Um código de um fornecedor pertence a **um produto só**: se já é de outro, a gravação recusa. A unidade é opcional e o
    fator é direto (acabou o "multiplicar ou dividir" nesta aba).
  - Excluir pede confirmação; se é o último código do fornecedor padrão, avisa que ele deixa de ser o padrão.
  - As mudanças valem ao **Salvar** a ficha (no oficial, cada linha grava na hora). Duplicar o produto não copia os
    códigos.
- **29/12/2026 — nomes do ICMS:** "Situação do ICMS (CST)" e "Situação do ICMS (CSOSN)", como no oficial (~~"(regime
  normal)"~~ e ~~"(Simples Nacional)"~~).
- **22/12/2026 — ajustes fiscais de 18 a 21/12/2026 (decisão do dono de 21/12, como o front oficial):**
  - **Sem alíquota de PIS/COFINS no produto nem no grupo:** a alíquota vem do emissor ("Alíquota padrão de PIS/COFINS",
    ver [emissores.md](emissores.md)). A ficha do protótipo nunca teve esses campos; na etapa Fiscal sem a flag
    (`ProdutoFiscalTab.tsx`) saíram os campos "Alíquota de PIS" e "Alíquota de COFINS" (o valor já gravado segue no
    envio sem mudança: o contrato da API não muda nesta tela). O protótipo não tem o bloco "Valores próprios" (IPI,
    redução de base, FCP, cEnq) do oficial, então nada foi acrescentado; nem o aviso amarelo de NCM sem grupo da reforma.
  - **Grupo de produto › Tributação padrão em abas "Regime normal" e "Simples Nacional"** (como o oficial). No protótipo
    só o ICMS muda por regime: CST e alíquota do ICMS no normal, CSOSN no Simples; origem, unidade tributável e as
    situações de PIS, COFINS e IPI valem para os dois e ficam fora das abas (decisão de UX do pacote P2: no modelo do
    protótipo esses campos são um só; repetir nas duas abas faria a mesma mudança aparecer duas vezes). Refino de
    22/12/2026 (R1): esses campos comuns ficam todos ANTES das abas, em 2 colunas (origem, unidade, PIS, COFINS, IPI);
    ~~PIS, COFINS e IPI depois das abas, em 3 colunas~~ (substituído em 22/12/2026: pareciam da aba aberta e o texto do
    CST era cortado). O diálogo de
    gravação ("N produtos seguem este valor") nunca listou PIS/COFINS. A alíquota de IPI do oficial fica pendente (o
    produto do protótipo não tem esse campo).

**Ficha do produto com abas (protótipo; decisões do dono de 07/12/2026)**

- Uma ficha só para detalhe, edição e criação, com **cabeçalho com abas** ~~cabeçalho fixo (fica no topo ao rolar)~~
  (substituída em 07/12/2026, decisão do dono: o cabeçalho fixo ficou ruim no produto; o cabeçalho rola com a página,
  `RecordHeader` com `sticky` desligado por padrão; desde 08/12/2026 em uma linha só, ver "Cabeçalho da ficha em uma
  linha" abaixo): código, descrição,
  grupo, tipo de produto com a origem ("Do grupo" / "Do produto"), unidade de estoque, situação, completude para nota
  ("Pronto para nota", "Falta para emitir · N" ~~"Faltam N informações"~~ — substituída em 07/12/2026 pelos dois
  estados da completude, ver [kit-fiscal.md](kit-fiscal.md) —, "Não sai com nota") e última alteração. Ações: no detalhe, Editar,
  Duplicar e Desativar (ou Ativar); na edição e na criação, Cancelar e Salvar.
- Abas: **Geral · Unidades e embalagens · Estoque e rastreio · Fiscal · Códigos nos fornecedores · Agronômico ·
  Operações · Histórico** (~~"Fornecedores", antes da Fiscal~~: substituída em 29/12/2026, front oficial; onde o texto
  abaixo diz aba "Fornecedores", leia "Códigos nos fornecedores"). A aba Agronômico só aparece para produto de defensivo, semente ou fertilizante (pela categoria).
- **Abas conforme o tipo (pedido do dono, 07/12/2026: "nem extenso nem em etapas; cabeçalho fixo e abas conforme cada
  tipo"; premissa PR-12):** o tipo de produto fiscal que vale (o do grupo ou a exceção do produto) decide as abas:
  insumo (e produto ainda sem tipo) → todas; uso e consumo → sem Agronômico; imobilizado → sem Agronômico e sem
  rastreio (a aba vira **Estoque**: controle, dados por fazenda e categoria financeira); produção própria → sem
  Fornecedores e sem Agronômico; serviço → Geral, Fornecedores, Fiscal, Operações e Histórico (a **unidade de medida**
  fica na Geral e a unidade tributável na Fiscal). Agronômico continua dependendo também da categoria. Trocar o grupo
  ou o tipo recalcula as abas na hora; os dados de uma aba escondida **não são apagados** (mesma lógica da ESP-11 de
  não apagar sozinho) e os erros dela não impedem salvar (tela e simulador iguais).
- **Nenhuma aba longa (07/12/2026):** cada aba cabe em até cerca de 1,5 tela em 1440×900; na aba Fiscal da ficha a
  "Tributação do produto" abre recolhida (os valores vêm do grupo) e a reforma segue recolhida.
- **Criar produto sem sair da tela (07/12/2026):** com a flag, o "Cadastrar produto" da nota de entrada e o
  `ProductFormModal` (criar produto na Solicitação, na Cotação, no Orçamento, no Contrato de venda, na Pastagem e na
  NF-e) abrem a mesma ficha com cabeçalho e abas num modal, num passo só (sem etapas e sem o painel de completar
  depois). Na nota de entrada, o item sugere descrição, unidade, NCM e o vínculo com o fornecedor e o código dele
  (D-50). ~~Editar pelo `ProductFormModal` segue o formulário de produção.~~ Substituída em 07/12/2026 pela regra
  abaixo.
- **Editar pelo modal também é a ficha (decisão do dono, 07/12/2026):** com a flag, editar o produto pelo
  `ProductFormModal` em qualquer tela (Solicitação, Cotação, Orçamento, Ordem de compra, NF-e, Contrato de venda,
  Pastagem, Pesagem) abre a mesma ficha com cabeçalho e abas, carregada pelo serviço da ficha; nenhum fluxo de
  produto com a flag usa o formulário em etapas. Mudar a classificação fiscal ou o grupo pelo modal pede motivo e
  vigência, como na página. Produto que não está no cadastro da ficha mostra "Produto não encontrado no cadastro de
  produtos." (desde 08/12/2026 os itens da Solicitação, da Cotação e da Ordem apontam para o cadastro; a frase só
  aparece para um uuid que não existe).
- **Nenhuma aba vazia nos produtos de exemplo (decisão do dono, 07/12/2026):** nos ~~38~~ 53 produtos de demonstração
  (08/12/2026: 38 de fazenda + 15 que vieram dos exemplos de compra), toda
  aba que o tipo mostra tem conteúdo (embalagens, estoque por fazenda, fornecedores com código, classificação fiscal,
  agronômico quando aparece, Operações e ao menos uma alteração no histórico). O produto "incompleto para nota" mostra
  na aba Fiscal o que falta.
- Na edição e na criação, depois da primeira tentativa de salvar, cada aba mostra quantos erros tem; Salvar confere a
  ficha inteira e abre a primeira aba com erro. O simulador recusa o mesmo, com a mesma frase.
- **Unidades e embalagens:** unidade de estoque obrigatória, da lista de unidades (uma lista, sem duplicatas como
  "l"/"LT"); embalagens de compra e venda (ex.: Saco 20 kg, Saca 60 kg, Big bag 1.000 kg, Tonelada, Galão 20 L,
  Caixa 4×5 kg), cada uma com unidade, uso, conversão (multiplicar ou dividir), fator maior que zero, peso bruto e
  líquido (líquido até o bruto), GTIN conferido pelo dígito verificador ou "Sem GTIN" (nunca vazio nem texto livre) e
  situação; a unidade tributável fica nesta aba, vinda do grupo quando o produto não define a própria.
- **Embalagens em "campos acima + tabela que acumula" (decisão do dono, 08/12/2026):** ~~um bloco grande de campos por
  embalagem, com "Adicionar embalagem" no fim e a lixeira ao lado~~ (substituída em 08/12/2026). Na edição e na
  criação, uma linha de campos (Embalagem, Uso, Conversão, Fator, Peso bruto, Peso líquido, GTIN ou "Sem GTIN") com
  **Adicionar embalagem**; ~~"Embalagem ativa" na linha de campos~~ (substituído no mesmo dia, ajuste do dono): a
  embalagem sempre nasce ativa. Adicionar confere com as mesmas regras e frases de sempre (fator maior que zero, GTIN
  com dígito verificador ou "Sem GTIN", líquido até o bruto, sem linha repetida) e só então joga a linha na tabela,
  limpando os campos. A tabela mostra Embalagem · Uso · Conversão ("1 SC = 60 KG") · Peso bruto · Peso líquido · GTIN
  · Situação · ações (editar e remover). **Situação** é um interruptor na própria linha (Ativa / Inativa), que muda
  a embalagem direto, sem entrar na edição da linha e sem aumentar a altura dela (se a linha está em edição, os campos
  acompanham). Editar devolve a linha para os campos (o botão vira **Salvar alteração** + **Cancelar**, a linha fica
  marcada "Em edição"); remover tira a linha na hora, sem confirmação (como antes). No detalhe, só a tabela, e a
  situação aparece como **etiqueta** (Ativa / Inativa), não como interruptor desabilitado — é como as outras fichas
  mostram situação em leitura (decisão registrada em 08/12/2026). Erro de uma embalagem já na tabela aparece na
  própria linha e continua contando na aba Unidades e embalagens.
- **Aba Fiscal do detalhe compacta (decisão do dono, 08/12/2026):** ~~cada campo num cartão alto (rótulo em caixa
  alta, valor e etiqueta de origem embaixo)~~ (substituída em 08/12/2026). Cada campo é um campo de leitura na altura
  do formulário (38 px, como os campos desabilitados das outras abas): rótulo normal acima, valor em uma linha com
  reticências e o texto inteiro no tooltip, etiqueta de origem ("Do grupo" / "Do produto") à direita do rótulo; grade
  de 4 colunas no desktop. A completude ("Pronto para nota") continua no topo e o histórico na aba Histórico.
- **Cabeçalho da ficha em uma linha (decisão do dono, 08/12/2026):** ~~linha pequena com o código, título com a
  situação e o resumo em pares rótulo/valor embaixo~~ (substituída em 08/12/2026). O cabeçalho (`RecordHeader`) fica
  em uma linha só: código e nome, depois o resumo (grupo, tipo, unidade…) separado por divisórias e, à direita, o
  `aside` (completude, última alteração) e as ações. Em tela estreita a linha quebra, com o grupo da direita alinhado
  à direita.
- **Estoque e rastreio:** controla estoque; o que a entrada exige (lote, validade, data de fabricação; germinação e
  pureza só para semente); **por fazenda** (o produto é da empresa toda): estoque mínimo, armazém padrão e centro de
  custo padrão, sempre da fazenda da linha, sem fazenda repetida; categoria financeira padrão da empresa.
- **Imobilizado não tem rastreio (decisão do dono, 07/12/2026; premissa PR-13):** lote, validade e fabricação não se
  aplicam a imobilizado (o bem é controlado como patrimônio). Quando o tipo que vale é imobilizado, a nota de entrada
  e o simulador ignoram as marcações de rastreio, mesmo gravadas; o dado fica guardado (não é apagado) e volta a valer
  se o tipo mudar (`effectiveTracking`).
- **Fornecedores (D-50, 07/12/2026):** vínculos fornecedor → código do produto no fornecedor, embalagem do
  fornecedor, ~~conversão~~ e fator; sem código repetido no mesmo fornecedor; ~~com vínculos, exatamente um padrão~~
  (substituídas em 29/12/2026, front oficial: fator direto e no máximo um padrão, ver o alto desta seção).
  **08/12/2026:** o fornecedor padrão é o que agrupa os itens no "Aceitar e cotar" do perfil Simples (uma Ordem por
  fornecedor; ver [cotacao-de-compra.md](cotacao-de-compra.md)). ~~No protótipo a compra ainda usa um espelho desse
  vínculo nos produtos de demonstração dela (premissa PP-7 de lá).~~ **Substituída em 08/12/2026 (dono):** a compra lê
  este vínculo direto da ficha, na hora — o fornecedor padrão, o código do produto no fornecedor, a embalagem e o
  fator. Trocar o fornecedor padrão aqui muda o agrupamento da próxima Solicitação. A ficha do fornecedor mostra os
  mesmos vínculos pelo outro lado ("Produtos fornecidos", [fornecedores.md](fornecedores.md)), sem cópia.
- **Catálogo único (decisão do dono, 08/12/2026):** há um catálogo só de produtos e um cadastro só de fornecedores
  para Produtos, Solicitação, Cotação, Ordem de compra, Nota de entrada e NF-e. Os produtos que só existiam nos
  exemplos de compra entraram no cadastro (15 produtos, ex.: 000205 Óleo hidráulico ISO 68, 000704 Rolamento 32212,
  000405 Diária de colheita manual), com ficha completa e sem sair com nota; os exemplos de compra
  apontam para o cadastro por uma tabela de correspondência no simulador. A lista de fornecedores da aba Fornecedores
  vem do cadastro de fornecedores.
- **Agronômico:** princípios ativos (lista) com concentração e unidade (g/kg, g/L, %); registro MAPA; classe
  toxicológica (lista); "Exige receituário agronômico" (dica: abre o grupo de receituário na NF-e); cultivar para
  semente. Defensivo exige princípio ativo, registro MAPA e classe; semente exige a cultivar.
- **Fiscal:** é a etapa Fiscal da onda F4 (abaixo), sem o título da etapa, sem a unidade tributável (está em Unidades,
  menos no serviço) e sem as Operações
  (aba própria). **Operações:** as Operações em que o produto pode ser usado. **Histórico:** o histórico da
  classificação (C-04).
- **Tributação padrão no grupo (D-51, 07/12/2026):** o Grupo de produto tem, além do tipo, a tributação padrão:
  origem, unidade tributável, situações do ICMS (regime normal e Simples), alíquota do ICMS, PIS, COFINS e IPI. O
  produto herda e só guarda a exceção: cada campo mostra "Do grupo" ou "Do produto" com "Usar o do grupo"; escolher o
  mesmo valor do grupo volta a seguir o grupo. NCM, CEST, código ANP, benefício e GTIN são sempre do produto. A
  completude e o simulador usam o valor que vale (o próprio ou o do grupo).
- Trocar a tributação padrão (ou o tipo) de um grupo com produtos que o seguem abre o `ChangeSaveDialog` ("N produtos
  seguem a tributação do grupo", vigência, motivo) e grava o histórico de cada produto cujo valor muda, com "(do
  grupo)" no valor; o produto com valor próprio não muda.
- **Grupos-padrão (D-52, 07/12/2026)**, um tipo fiscal por grupo: Insumos agrícolas, Insumos pecuários e Insumos de
  industrialização → insumo; Insumos gerais → uso e consumo; Máquinas, equipamentos e veículos → imobilizado; Peças e
  manutenção → uso e consumo; Combustíveis e lubrificantes → uso e consumo; Produção → produção própria; Serviços →
  serviço. Sem "Revenda" nem "Exportação".
- Lista: colunas código, descrição, grupo, tipo, unidade, nota fiscal e situação; filtro "Incompletos para nota".

**Formulário (produção, sem a flag; 27/10/2026)**

- Sem a flag, o formulário de produção continua em 3 etapas: **Identificação · Estoque e Financeiro · Fiscal**.
  Diferença deliberada para o DS (que tem *Identificação · Estoque e unidades · Financeiro e operação*): o front mantém **Estoque e Financeiro** (já agrupa unidades, estoque e preços) e **Fiscal** (não existe no DS).
- Validação por etapa: "Próximo" com campos vazios fica na etapa e marca os erros.
- Navegação livre clicando no stepper; as 3 etapas continuam montadas (só ocultas); mesma lógica de `useProductFormController`.
- Rodapé: Cancelar na 1ª etapa, Anterior nas demais, Salvar na última, com "Etapa X de 3".
- Sem a flag, na etapa Fiscal, as seções *Fiscal Clássico*, *Reforma Tributária — IBS/CBS/IS* e *Zona Franca de Manaus / Doação* só aparecem com "Produto Fiscal = Sim".
- ~~Com a flag, o formulário em 3 etapas com a etapa Fiscal da onda F4 e o detalhe longo com o bloco "Classificação
  fiscal".~~ Substituída em 07/12/2026 pela ficha com abas (acima).

**Etapa Fiscal do produto (protótipo, onda F4, 03/12/2026; ESP-11)**

- A etapa abre com "Este produto sai com nota fiscal (venda, remessa, devolução)?". Com "Sim", tipo de produto, NCM,
  origem e unidade tributável passam a ser obrigatórios; com "Não", a etapa não é exigida (regra 1).
- "Sim" → "Não" com dados preenchidos nunca apaga sozinho: o diálogo mostra quantas informações deixam de ser usadas e
  oferece "Desativar o uso fiscal e manter os dados" (padrão) ou "Apagar a classificação" (regra 2).
- ~~O tipo de produto fiscal vem da lista fixa da plataforma, sem "Outros", e fica sempre à vista: ele decide em quais
  Operações o produto entra, na nota e na compra (regra 3; ESP-03).~~ Substituída em 04/12/2026 pela regra abaixo.
- **Tipo de produto fiscal pelo grupo (decisão do dono, 04/12/2026).** O tipo (lista fixa da plataforma, sem "Outros";
  regra 3, ESP-03) é marcado no Grupo de produto (Estrutura › Grupos de produto) e todo produto do grupo o segue. No
  produto ele fica sempre à vista, com a etiqueta "Do grupo" e o nome do grupo; o produto só guarda tipo próprio quando
  é diferente do grupo (exceção, etiqueta "Do produto" e o botão "Usar o do grupo"). O tipo que vale (o próprio ou o do
  grupo) decide as Operações, na nota e na compra, e a completude.
- Trocar o tipo no grupo que tem produtos que o seguem é gravar parâmetro fiscal: diálogo com o impacto ("N produtos
  seguem o tipo do grupo", C-03), a vigência (C-15) e o motivo obrigatório; o histórico de cada um desses produtos
  registra a troca ("Insumo (do grupo)" → "Uso e consumo (do grupo)"). Produto com tipo próprio não muda.
- Sem o tipo "Mercadoria para revenda" (decisão do dono, 04/12/2026, presunção 5): a lista é insumo, produção própria,
  uso e consumo, imobilizado e serviço. Quem diz que a compra ou a venda é revenda é a Operação ("Compra para revenda"
  e "Venda de mercadoria" aceitam insumo e uso e consumo), não o produto.
- NCM, CEST, origem, unidade tributável, benefício fiscal e código ANP vêm do seletor de códigos (C-02): código sempre
  com descrição, só o que está em vigência, nunca texto livre, "0" ou vazio não valem como provisório (regra 4;
  ESP-02, aceite 2). Código gravado que saiu de vigência continua legível e vira pendência.
- Combustível e lubrificante exigem o código ANP; serviço não tem NCM, CEST, origem, código ANP nem IPI (regra 9;
  premissas PF4-2 e PF4-3). Campo que não vale para o produto sai da tela e da completude.
- "Tributação do produto" fica numa seção avançada (C-14): vale quando a Operação não tem regra para a UF do emissor;
  a regra da Operação vem antes (D-02, alternativa a). Alíquota do ICMS vazia (no produto e no grupo) usa a da
  Operação. Desde 07/12/2026 (D-51), o campo vazio no produto usa primeiro a tributação padrão do grupo.
- "Reforma tributária" (situação do IBS e da CBS e classificação tributária) fica recolhida, com o selo "Ainda não
  obrigatório para você", e os códigos vêm do seletor (Q-07).
- Completude (C-10) no topo da etapa e na lista: "Pronto para nota", "Falta 1 informação" / "Faltam N informações" com
  o que falta, ou "Não sai com nota" (regra 5). A lista tem o filtro "Incompletos para nota" (aceite 3).
- "Operações em que pode ser usado": as Operações ativas cujo tipo aceita o tipo do produto; mudar o tipo muda a lista
  (aceite 4).
- "Aplicar modelo" e "Copiar de outro produto" mostram a prévia "antes e depois" e só aplicam ao confirmar (regra 7).
  O modelo substitui só os campos que define; copiar traz tudo, inclusive "sai com nota", menos o tipo de produto,
  que continua o do destino (PF4-19; o tipo vem do grupo desde 04/12/2026).
- "Apagar a classificação" pede a confirmação reforçada (C-05, `clear_product_classification`); o tipo de produto fica
  (PF4-5) e o histórico guarda os valores antigos.
- Gravar a classificação mudada é gravar parâmetro fiscal: diálogo com o impacto (C-03: notas em digitação que usam o
  produto), a vigência (C-15) e o motivo obrigatório (ESP-04). O histórico (C-04) guarda antes, depois, autor e motivo,
  com código e descrição. Produto novo grava a classificação junto, como criação.
- O simulador recusa o mesmo que a tela, com a mesma frase (critério geral 11; `productFiscalProblems`).
- Sem unidade fiscal por UF (Q-16).
- O NCM sai da Identificação e fica só na etapa Fiscal (PF4-1) — na ficha com abas, na aba Fiscal. Quem só consulta
  (Contador, Faturista) vê a classificação na aba Fiscal do detalhe e não edita (PF4-6).

### Premissas revisáveis (decisões abertas assumidas na F4)

| Código | Premissa | Onde mexe se mudar |
|---|---|---|
| PF4-1 | O NCM sai da Identificação e vai para a etapa Fiscal; a regra antiga "NCM obrigatório no grupo Produção" dá lugar a "obrigatório quando sai com nota" | `ProductFormFields.tsx` (`fiscalStep`), `product-schema.ts` (`ncmInFiscalStep`), `ProdutoDetalhe.tsx` |
| PF4-2 | **Pede decisão do especialista.** Combustível (código ANP obrigatório) = NCM que começa com 2710 (óleos de petróleo, inclusive lubrificantes) ou 2207 (álcool etílico) | `productFiscalCompleteness.ts` (`FUEL_NCM_PREFIXES`) |
| PF4-3 | **Pede decisão do especialista.** Serviço não tem NCM, CEST, origem, código ANP nem IPI | `productFiscalCompleteness.ts` (`fieldApplies`) |
| PF4-4 | Códigos ANP, de benefício fiscal (por UF) e da reforma tributária são de demonstração; conferir na carga real | `fiscalCatalogsDemo.ts` |
| PF4-5 | Desativar o uso fiscal ou apagar a classificação mantém o tipo de produto, que decide as Operações também na compra | `ProductFiscalStep.tsx` |
| PF4-6 | Editar a classificação usa a permissão de editar produto (`products_edit`); o papel de responsável fiscal é da F10 | `ProdutoFormPrototype.tsx` |
| PF4-18 | A lista com a completude não traz a exclusão que a lista de produção tem (sem regra de exclusão de produto com histórico fiscal ainda) | `prototype/ProdutosList.tsx` |
| PF4-19 | Aplicar modelo substitui só os campos que o modelo define e marca "Sim"; copiar traz a classificação do outro produto, menos o tipo de produto (desde 04/12/2026) | `productFiscalCompleteness.ts` (`applyFiscalTemplate`, `copyFiscalClassification`) |
| PF4-20 | O impacto (C-03) de mudar a classificação são as notas em digitação que usam o produto; notas emitidas não mudam | `productFiscalDemo.ts` (`draft_invoices`), `ProdutoFormPrototype.tsx` |

As premissas PF4-7 a PF4-17 são dos Emissores ([emissores.md](emissores.md)).

### Premissas revisáveis do tipo pelo grupo (04/12/2026)

| Código | Premissa | Onde mexe se mudar |
|---|---|---|
| PG-1 | O produto mostra a origem do tipo com a etiqueta "Do grupo", que não está entre as seis etiquetas da ESP-01 (regra 5) | `fiscalKit.ts` (`RegistrationValueOrigin`), `ProductFiscalStep.tsx`, `ProductFiscalSummary.tsx` |
| PG-2 | O grupo pode ficar sem tipo; aí o produto que sai com nota fica incompleto até ter o tipo (no grupo ou no próprio produto) | `productGroupsDemo.ts`, `productFiscalCompleteness.ts` (`withGroupType`) |
| PG-3 | Escolher no produto o mesmo tipo do grupo volta a seguir o grupo (não guarda cópia) | `productFiscalCompleteness.ts` (`ownProductType`) |
| PG-4 | Trocar o grupo do produto na Identificação muda o tipo que vale sem pedir motivo; o motivo é pedido ao gravar a etapa Fiscal, como qualquer mudança da classificação | `ProdutoFormPrototype.tsx` |
| PG-5 | ~~Os grupos de demonstração nascem com o tipo: Produção → produção própria; Insumos → insumo; Combustíveis e lubrificantes e Peças e manutenção → uso e consumo; Máquinas e implementos → imobilizado; Serviços → serviço; Revenda → insumo~~ Substituída em 07/12/2026 pelos grupos-padrão da D-52 (regras vigentes) | `productGroupsDemoStore.ts` |

### Premissas revisáveis da ficha com abas (07/12/2026)

| Código | Premissa | Onde mexe se mudar |
|---|---|---|
| PR-1 | O detalhe é a mesma ficha com os campos desabilitados; a aba Fiscal do detalhe mostra a classificação em leitura (código com descrição e a origem de cada valor) | `ProdutoFicha.tsx`, `ProductRecordSections.tsx`, `ProductFiscalSummary.tsx` |
| PR-2 | O contador de erros das abas aparece depois da primeira tentativa de salvar (não enquanto a pessoa ainda preenche) | `ProdutoFicha.tsx` (`submitted`) |
| PR-3 | O centro de custo padrão é por fazenda (o centro de custo pertence a uma fazenda), junto com o mínimo e o armazém; a categoria financeira padrão é da empresa | `productRecordRules.ts` (`ProductFarmStock`), `ProductRecordSections.tsx` |
| PR-4 | Duplicar copia a ficha inteira menos o código e, desde 29/12/2026, os códigos nos fornecedores, com "(cópia)" na descrição; as embalagens nascem com "Sem GTIN" (o GTIN é de um produto só) | `ProdutoFicha.tsx` (`duplicateOf`) |
| PR-5 | A aba Agronômico aparece pela categoria (Defensivos → defensivo; Sementes → semente; Fertilizantes e corretivos → fertilizante). Defensivo exige princípio ativo, registro MAPA e classe toxicológica; semente exige cultivar; fertilizante usa os princípios ativos como garantias (N, P₂O₅, K₂O) | `productRecordRules.ts`, `productCatalogDemoData.ts` (`DEMO_CATEGORIES`) |
| PR-6 | A unidade tributável é editada na aba Unidades (não na Fiscal), com a origem do grupo; o erro dela conta na aba Unidades. Exceção desde 07/12/2026: serviço não tem a aba Unidades, e a unidade tributável fica na Fiscal (PR-12) | `ProductRecordSections.tsx` (`UnitsSection`), `productRecordRules.ts` (`problemTab`) |
| PR-7 | Trocar o grupo na edição conta como mudança da classificação (muda o que vale): pede motivo e vigência | `ProdutoFicha.tsx` (`save`) |
| PR-8 | ~~Fornecedores: com vínculos, exatamente um padrão (remover o padrão passa o padrão ao primeiro que sobrou)~~ Substituída em 29/12/2026 (front oficial): no máximo um padrão, que pode não existir (marcar um desmarca o outro). O código não se repete no mesmo fornecedor (sem diferença de maiúsculas) nem em outro produto | `productRecordRules.ts`, `ProductSupplierCodesSection.tsx` |
| PR-9 | A tributação padrão do grupo cobre origem, unidade tributável, situações do ICMS, alíquota do ICMS, PIS, COFINS e IPI; benefício fiscal e reforma tributária ficam só no produto. O impacto da troca conta os produtos com algum campo vindo do grupo | `productFiscalCompleteness.ts` (`GROUP_TAXATION_FIELDS`), `productFiscalDemo.ts` (`demoGroupProductUsage`) |
| PR-10 | **Pede decisão do especialista.** As situações e a origem padrão de cada grupo-padrão e os NCM novos dos produtos de exemplo são de demonstração | `productGroupsDemoStore.ts`, `fiscalCatalogsDemo.ts` |
| PR-11 | Desativar pede confirmação simples (o produto some da compra, da nota e do estoque e pode voltar); ativar é direto | `ProdutoFicha.tsx` |
| PR-12 | Abas por tipo de produto fiscal que vale: insumo (e sem tipo) → todas; uso e consumo → sem Agronômico; imobilizado → sem Agronômico e sem rastreio (aba "Estoque"); produção própria → sem Fornecedores e sem Agronômico; serviço → Geral, Fiscal, Fornecedores ("Códigos nos fornecedores" desde 29/12/2026), Operações e Histórico (unidade de medida na Geral, unidade tributável na Fiscal). Aba escondida não apaga dados nem bloqueia por erro; ao voltar o tipo, os dados reaparecem como estavam | `productRecordRules.ts` (`productRecordLayout`, `visibleRecordProblems`), `ProductRecordForm.tsx`, `productFiscalDemo.ts` (`checkRecord`) |
| PR-13 | Recomendação aceita pelo dono em 07/12/2026: imobilizado não pede lote, validade nem fabricação (nem germinação e pureza); com o tipo que vale imobilizado, a nota de entrada e o simulador ignoram as marcações gravadas, sem apagá-las (voltam a valer se o tipo mudar) | `productRecordRules.ts` (`effectiveTracking`), `productFiscalDemo.ts` (`toProductData`, `has_lot`) |

## O que mudou

**Códigos nos fornecedores, 29/12/2026 (não portar: o oficial já tem).**

- **Tela:** `prototype/ProductSupplierCodesSection.tsx` (nova, sobre a `EntryTable` do kit, com `Badge`, `HintIcon` e
  `DeleteConfirmDialog`), com teste; sai a seção antiga de `ProductRecordSections.tsx`.
- **Regra pura:** `src/utils/productRecordRules.ts` (ordem das abas, no máximo um padrão, unidade opcional,
  `defaultSupplierOf`, `withDefaultSupplier`).
- **Simulador:** `productFiscalDemo.ts` recusa código de outro produto e fornecedor desativado como padrão, e guarda a
  última Operação e a data; `receivedDocumentsDemo.ts` lê esses códigos e grava os da nota confirmada
  (`demoLearnSupplierCode`).
- **Textos:** `productRecord.suppliers`, `tabs.suppliers` e `problems`; situações do ICMS em `languageProductFiscal.ts`;
  nos 3 idiomas e no tipo.

**Onde fica:** rotas `/cadastros-base/produtos` (lista) · `/cadastros-base/produtos/novo` · `/cadastros-base/produtos/:uuid` · código `src/pages/CadastrosBase/Produtos/Catalogo/` · referência DS `cerne/src/pages/cadastros/produtos/ProdutoForm.tsx` (wizard de 3 etapas com `FormSection`).

**Formulário em etapas (DS) — UX-produtos-001, 27/10/2026**

| Antes | Agora |
|---|---|
| 3 abas (Identificação · Estoque e Financeiro · Fiscal), campos soltos numa grade | **Stepper de 3 etapas** (mesmo `ui/steps` de Fazendas/Pessoas), título de etapa (`StepHeader`) e **seções** (`FormSection`): *Dados essenciais* e *Classificação* |
| Rodapé Cancelar/Anterior/Próximo/Salvar montado à mão | `ui/StepFooter` com "Etapa X de 3" (Cancelar na 1ª etapa, Anterior nas demais, Salvar na última) |
| Grupo no fim da 2ª linha e NCM em 3 colunas | Grupo abre a seção *Classificação* (Grupo · Categoria · Classe · Ativo / É Equipamento · Controla Lote · NCM em 2 colunas) |

- Textos novos (`form.stepTitles`, `form.sections`, `form.stepCounter`) em PT/EN/ES.

**Seções nas etapas 2 e 3 — UX-produtos-002, 27/10/2026**

Etapas organizadas com `FormSection` (título + grade, sem divisor), como o DS:

| Etapa | Seções |
|---|---|
| 2 · Estoque e financeiro | **Controle de estoque** (mín., controla estoque, valor de referência, custo médio) · **Informações adicionais** (princípio ativo) · **Financeiro e armazenagem** (categoria financeira, armazém, centro de custo, endereçamento) · **Cultura e qualidade** · **Embalagens** |
| 3 · Dados fiscais | **Tributação do produto** (produto fiscal, regra fiscal…) · **Fiscal Clássico** · **Reforma Tributária — IBS/CBS/IS** · **Zona Franca de Manaus / Doação** (as três últimas aparecem com "Produto Fiscal = Sim") |

- As três seções fiscais já tinham título; trocou o título solto + caixa com borda pelo `FormSection` (mesmo visual das demais). Nenhum campo, regra ou ordem de campos mudou.
- Textos novos: `form.stockSections` e `form.fiscalGeneral` (PT/EN/ES).

**Etapa Fiscal, lista e detalhe — onda F4 da fila fiscal, 03/12/2026 (protótipo, não portar)**

Tudo atrás de `FISCAL_PROTOTYPE`; sem a flag, as rotas abrem as telas de produção.

| Tela | O que a pessoa vê |
|---|---|
| Lista (`/cadastros-base/produtos`) | Colunas código, descrição, grupo, tipo de produto, nota fiscal (C-10, com o que falta na dica) e situação; filtro "Todos" / "Incompletos para nota" (`SegmentedControl`); a linha abre o detalhe; "Editar" só com `products_edit` |
| Formulário (`/novo` e `/:uuid`) | Identificação e Estoque iguais aos de produção (o NCM sai da Identificação); etapa Fiscal nova: pergunta "Sim/Não", completude, tipo de produto, "Classificação" (C-02), "Tributação do produto" (C-14), "Reforma tributária" recolhida com selo, "Operações em que pode ser usado", ações "Aplicar modelo", "Copiar de outro produto" e "Apagar a classificação"; ao salvar com a classificação mudada, o `ChangeSaveDialog` (impacto, vigência, motivo) |
| Detalhe (`/:uuid/detalhe`) | Bloco "Classificação fiscal" no fim: completude, a classificação em leitura (código com descrição), as Operações e o "Histórico da classificação" (C-04); o NCM sai dos dados de identificação |

- **Telas novas:** `src/pages/CadastrosBase/Produtos/Catalogo/prototype/` — `ProdutosList.tsx` (lista),
  `ProdutoFormPrototype.tsx` (formulário; reaproveita `useProductFormController` e `ProductFormFields`),
  `ProductFiscalStep.tsx` (etapa), `ProductFiscalDialogs.tsx` (Sim → Não, apagar, aplicar modelo, copiar),
  `ProductFiscalSummary.tsx` (bloco do detalhe) e `productFiscalView.tsx` (rótulos, valores e a prévia "antes e
  depois").
- **Produção, aditivo e só com a flag:** `ProductFormFields.tsx` (prop `fiscalStep`; com ela, o NCM some da
  Identificação), `useProductFormController.ts` e `product-schema.ts` (opção `ncmInFiscalStep`), `ProdutoDetalhe.tsx`
  (NCM escondido e o bloco fiscal). Sem a prop e sem a opção, nada muda.
- **Kit usado:** `FiscalCodeSelect` (C-02), `CompletenessIndicator` (C-10, com o estado "Não sai com nota"),
  `AdvancedSection` (C-14, com o selo da reforma), `ProportionalConfirmDialog` (C-05; largura `lg` nas prévias),
  `ChangeSaveDialog` (C-03 e C-15), `ChangeHistory` (C-04, pelo `RecordHistory` do protótipo), `ChoiceCardGroup`, `SelectCombobox`,
  `SegmentedControl`, `ListToolbar`, `PageHeader`, `FormSection`, `PercentInput` (com `onClear` e `tooltip`),
  `SimpleTable`, `StatusTag`. Mudanças do kit em [kit-fiscal.md](kit-fiscal.md).
- **Regras puras (portáveis):** `src/utils/productFiscalCompleteness.ts` (obrigatórios, problemas com a frase de cada
  campo, completude, combustível, campos por tipo, desativar, apagar, aplicar modelo, copiar, prévia) e o teste;
  `src/utils/fiscalCodeRules.ts` ganhou as listas `unidade_tributavel`, `anp`, `beneficio`, `cst_ibs_cbs` e
  `cclass_trib`.
- **Serviço do protótipo (não portar):** `src/pages/Fiscal/prototype/productFiscalService.ts`;
  `src/pages/Fiscal/prototype/fiscalTexts.ts` (frases das recusas, iguais na tela e no simulador).
- **Simulador (não portar):** `src/mocks/dev-api/handlers/productFiscalDemo.ts` — dez produtos fictícios (soja pronta
  com 2 notas em digitação, milho sem NCM, diesel com ANP, lubrificante sem ANP, pulverizador imobilizado, pulverização
  aérea como serviço, ureia, NPK, ração que deixou de sair com nota e filtro de óleo), quatro modelos de tributação,
  histórico inicial e o cadastro de produção desses mesmos produtos (com a classe pelo grupo); teste
  `productFiscalDemo.test.ts`. `fiscalCatalogsDemo.ts` ganhou as listas acima e NCM de ração, filtro, pulverizador e
  plantadeira; `fiscalOperationsDemo.ts` ganhou duas Operações de saída (só com a flag fiscal) e
  `demoOperationsAcceptingProductType`.
  Registrados em `src/mocks/dev-api/index.ts` atrás da flag.
- **Textos:** módulo novo `productFiscal` (`languageProductFiscal.ts` nos 3 idiomas, tipo `module-product-fiscal`,
  registrado nos 3 índices e em `@types/language/index.d.ts`), com singular e plural ("1 informação", "N
  informações"; "1 nota em digitação", "N notas").

**Tipo de produto fiscal pelo grupo — 04/12/2026 (protótipo, não portar)**

| Tela | O que a pessoa vê |
|---|---|
| Grupos de produto (`/cadastros-base/produtos/grupos`) | Coluna "Tipo de produto fiscal" na lista; na ficha, o campo "Tipo de produto fiscal" (com dica). Salvar um tipo novo com produtos que seguem o grupo abre o `ChangeSaveDialog` ("N produtos seguem o tipo do grupo", vigência e motivo) |
| Produto › etapa Fiscal | O tipo mostra o que vale; abaixo, "Do grupo" com o nome do grupo, ou "Do produto" com o botão "Usar o do grupo" quando é exceção |
| Produto › detalhe | "Tipo de produto" com a etiqueta "Do grupo" ou "Do produto" |

- **Telas de produção, aditivo e só com a flag:** `BaseRegistrations/ProductGroups/CreateOrUpdateProductGroups.tsx`
  (campo, diálogo de alteração, recarga das consultas do protótipo) e `BaseRegistrations/ProductGroups/index.tsx`
  (coluna). Sem a flag, nada muda.
- **Protótipo:** `ProductFiscalStep.tsx` (props `groupType` e `groupName`; etiqueta e "Usar o do grupo"),
  `ProdutoFormPrototype.tsx` (busca o grupo escolhido na Identificação e grava `group_uuid`), `ProductFiscalSummary.tsx`,
  `ProductFiscalDialogs.tsx` (copiar mantém o tipo), `NfeProductPanel.tsx` (classificar o produto pela NF-e também
  segue o grupo) e `productFiscalService.ts` (`group` no detalhe, `getProductGroupUsage`).
- **Kit:** `ValueOrigin` ganhou a origem `group` ("Do grupo"; `RegistrationValueOrigin` em `fiscalKit.ts`), detalhe em
  [kit-fiscal.md](kit-fiscal.md).
- **Regras puras (portáveis):** `productFiscalCompleteness.ts` ganhou `withGroupType` (tipo que vale) e `ownProductType`
  (o que o produto guarda); `copyFiscalClassification` mantém o tipo do destino.
- **Simulador (não portar):** `productGroupsDemoStore.ts` (sete grupos de demonstração com o tipo, PG-5) e
  `productGroupsDemo.ts` (lista, opções, ficha, criar, alterar com motivo e histórico de cada produto que segue o grupo,
  excluir só grupo sem produto, impacto em `/prototype/product-groups/:uuid/usage`); `productFiscalDemo.ts` guarda só a
  exceção e entrega o tipo que vale à lista, às Operações, à NF-e e à nota de entrada. Tipos em
  `@types/v2/ProductGroups/product-group.d.ts` (campos opcionais).
- **Textos:** `languageGruposProduto` (seção `fiscal`), `languageProductFiscal` (`useGroupType`, `fromGroup` e a dica nova
  do tipo) e `languageFiscalKit` (`valueOrigin.group`), nos 3 idiomas e nos tipos.

**Ficha com abas, tributação padrão no grupo e grupos-padrão — 07/12/2026 (protótipo, não portar)**

| Tela | O que a pessoa vê |
|---|---|
| Lista (`/cadastros-base/produtos`) | A coluna "Unidade de estoque" entre o tipo e a nota fiscal; 38 produtos de fazenda |
| Ficha (`/novo`, `/:uuid`, `/:uuid/detalhe`) | Cabeçalho com o resumo ~~e as ações~~ (rola com a página; desde 08/12/2026 as ações ficam no rodapé); abas com contador de erros; Salvar abre a primeira aba com erro; a classificação mudada abre o `ChangeSaveDialog`; Duplicar abre `/novo?de=<uuid>` |
| Grupo de produto (`/cadastros-base/produtos/grupos/:uuid`) | Seção "Tributação padrão" (seletor C-02 e a alíquota); salvar com produtos no grupo pede vigência e motivo e mostra "N produtos seguem a tributação do grupo" |

- **Kit (portável):** `components/ui/RecordHeader.tsx` (cabeçalho de ficha, com as abas) e `components/ui/RecordTabList.tsx`
  (abas com contador de erros), com o teste `RecordHeader.test.tsx`; registrados em
  [componentes-ds.md](../componentes-ds.md). Usados também: `CompletenessIndicator`, `ValueOrigin`, `LastChange`,
  `StatusTag`, `RepeaterList`, `ToggleRow`, `FormSection`, `FiscalCodeSelect`, `ChangeSaveDialog`,
  `DeleteConfirmDialog`.
- **Regras puras (portáveis):** `src/utils/productRecordRules.ts` (tipos da ficha, GTIN com dígito verificador,
  problemas por campo e a aba de cada um, primeira aba com erro, normalização, casamento por fornecedor e código) e o
  teste; `productFiscalCompleteness.ts` ganhou `GROUP_TAXATION_FIELDS`, `withGroupDefaults`, `ownFiscalValues`,
  `valueFromGroup` e `groupTaxationChanges` (com testes).
- **Telas do protótipo:** `prototype/ProdutoFicha.tsx` (a ficha), `prototype/ProductRecordSections.tsx` (abas Geral,
  Unidades, Estoque, Fornecedores e Agronômico), `prototype/productRecordService.ts` (ler, criar, gravar, ativar e as
  listas); `ProductFiscalStep.tsx` (origem de cada campo da tributação, `omitFields`, `showOperations`);
  `ProductFiscalSummary.tsx` (origem da tributação, `showOperations`, `showHistory`); `ProdutosList.tsx` (coluna
  unidade). Rotas em `src/router/index.tsx`: com a flag, `/novo`, `/:uuid` e `/:uuid/detalhe` abrem a ficha.
  `ProdutoFormPrototype.tsx` (formulário em 3 etapas do protótipo) deixou de ter rota (removido em 07/12/2026).
- **Grupo de produto (produção, aditivo e só com a flag):** `BaseRegistrations/ProductGroups/CreateOrUpdateProductGroups.tsx`
  (seção "Tributação padrão" e o impacto) e `@types/v2/ProductGroups/product-group.d.ts` (`taxation`, opcional).
- **Simulador (não portar):** `productCatalogDemoData.ts` (novo: unidades, categorias por grupo, fazendas,
  armazéns, fornecedores, princípios ativos, classes toxicológicas, cultivares e os 38 produtos); `productFiscalDemo.ts`
  reescrito sobre a ficha (rotas `/prototype/product-record-options`, `/prototype/products/:uuid/record`,
  `/prototype/products/record`, `/prototype/products/:uuid/enabled`; `demoRecordGroupDefaultsChange`,
  `demoProductBySupplierCode`); `productGroupsDemoStore.ts` (os 9 grupos-padrão com a tributação) e
  `productGroupsDemo.ts` (lê e grava `taxation`); `fiscalCatalogsDemo.ts` (NCM dos produtos novos). Testes:
  `productFiscalDemo.test.ts` e `productGroupsDemo.test.ts` ajustados e ampliados.
- **Textos:** módulo novo `productRecord` (`languageProductRecord.ts` nos 3 idiomas, tipo `module-product-record`,
  registrado nos 3 índices e em `@types/language/index.d.ts`); `languageGruposProduto` (`taxationTitle`,
  `taxationHint`, `followingTaxationOne/Many`).

**Abas conforme o tipo, abas curtas e criar produto num passo — 07/12/2026 (protótipo, não portar)**

- Regra pura `productRecordLayout` (abas por tipo e categoria, aba "Estoque" sem rastreio, unidade na Geral no
  serviço) e `visibleRecordProblems` (erro de aba escondida não bloqueia), com `problemTab`, `tabProblemCounts` e
  `firstTabWithProblem` olhando as abas que aparecem: `src/utils/productRecordRules.ts` (+ testes em
  `productRecordRules.test.ts`). O simulador recusa o mesmo (`checkRecord` em
  `src/mocks/dev-api/handlers/productFiscalDemo.ts`).
- Miolo da ficha extraído para ser usado pela página e pelo modal: `prototype/ProductRecordForm.tsx`
  (`useProductRecordForm`, `useRecordTab`, `ProductRecordPanels`, `EMPTY_RECORD`); `ProdutoFicha.tsx` passa a compor
  esse miolo. Seções: `GeneralSection` com a unidade de medida (`unitInGeneral`) e `StockSection` sem rastreio
  (`tracking`), em `ProductRecordSections.tsx`. `ProductFiscalStep` ganhou `compact` (sem título da etapa e com a
  tributação recolhida ao abrir), usado na aba Fiscal.
- Modal novo `prototype/ProductRecordModal.tsx`: `CustomDialog` (tamanho de formulário) com `RecordHeader` +
  `RecordTabList` do kit e o miolo da ficha; Salvar confere tudo e abre a primeira aba com erro. Usado na nota de
  entrada (`src/pages/Invoices/prototype/EntryInvoicePage.tsx`, no lugar de `CreateProductFromXmlModal` + painel de
  completar) e no `ProductFormModal.tsx` (só criar, com a flag).
- Textos novos em PT/EN/ES e no tipo: `productRecord.tabs.stockOnly` ("Estoque") e
  `productRecord.general.fields.unit` ("Unidade de medida").
- Altura medida em 1440×900 (área da ficha com 762 px), herbicida em edição: Geral 762, Unidades 1.045, Estoque
  1.021, Fornecedores 762, Fiscal 929 (antes 1.313), Agronômico 762, Operações 764 (px de rolagem).

**Editar pelo modal na ficha, imobilizado sem rastreio e abas sem vazio — 07/12/2026 (protótipo, não portar)**

- `prototype/ProductRecordModal.tsx` ganhou o modo edição (`productUuid`): carrega a ficha por `getProductRecord`,
  grava por `saveProductRecord`, mostra o código no cabeçalho e o histórico, e pede motivo e vigência pelo
  `ChangeSaveDialog` do kit quando a classificação ou o grupo mudam. Produto fora do cadastro da ficha: estado vazio
  com "Produto não encontrado no cadastro de produtos." e Voltar. O retorno passou a se chamar `onSaved` (criar ou
  gravar); `src/pages/Invoices/prototype/EntryInvoicePage.tsx` ajustado.
- `ProductFormModal.tsx`: com a flag, criar e editar usam o `ProductRecordModal`; todas as telas que abrem o produto
  na hora passam por ele (`RequestItemProductField`, `RequestQuotationItemsPanel`, `BudgetItemsEditor`,
  `NfeItemsTab`, `CreateOrUpdateContratoVenda`, `ProductionFieldArray`, `PesagemRodoviaria/dialogs/ProductDialog`).
- `prototype/ProdutoFormPrototype.tsx` (formulário em 3 etapas do protótipo, sem uso) removido; os comentários de
  `ProductFormFields.tsx` e `useProductFormController.ts` atualizados.
- Textos novos em PT/EN/ES e no tipo: `productRecord.header.editProduct` ("Editar produto") e
  `productRecord.header.notFound`.
- Regra pura `effectiveTracking` em `src/utils/productRecordRules.ts` (+ 2 testes): imobilizado zera lote, validade,
  fabricação, germinação e pureza sem mexer no dado gravado (PR-13). O simulador
  (`src/mocks/dev-api/handlers/productFiscalDemo.ts`, `toProductData`) entrega `has_lot` pelo rastreio que vale; a
  colheitadeira (000303) tem lote gravado e não pede lote.
- Produtos de exemplo completados (`productCatalogDemoData.ts`): calcário, diesel, gasolina, lenha, detergente,
  máquinas, filtro e correia ganharam embalagens, estoque por fazenda e fornecedores com código; ração, pulverização
  aérea e análise de solo, fornecedor; o histórico inicial (`seedHistory`) tem a conferência da classificação de todos
  os 38. Teste novo `src/mocks/dev-api/handlers/productCatalogDemoTabs.test.ts` (com a flag ligada) percorre os 38 e
  confere que toda aba visível tem conteúdo; `productFiscalDemo.test.ts` ganhou o teste do `has_lot` do imobilizado.

**Embalagens em tabela, aba Fiscal compacta e cabeçalho em uma linha — 08/12/2026 (protótipo, não portar; peças do kit
portáveis)**

- Aba Unidades e embalagens (`prototype/ProductRecordSections.tsx`, `UnitsSection`): a lista de blocos
  (`RepeaterList`) deu lugar à peça nova do kit **`EntryTable`** (`src/components/ui/EntryTable.tsx`): linha de campos
  em cima (os mesmos `Select`, `NumberInput` e `Input` de antes; sem o `ToggleRow` de "Embalagem ativa"), botões
  embaixo à direita (`actionsPlacement="below"`) Adicionar / Salvar alteração +
  Cancelar, tabela `SimpleTable` embaixo com a coluna de ações (`IconButtonTable` editar e remover) e o estado vazio
  tracejado. O rascunho fica na aba; Adicionar confere o rascunho por `productRecordProblems` (mesma regra e frase da
  ficha; a linha em edição sai da conta para a repetição acusar no rascunho). Situação na edição com o `Switch` do kit
  (`ui/switch.tsx`, `size="sm"`, rótulo Ativa / Inativa, leitura "Embalagem ativa {embalagem}") dentro da célula; no
  detalhe, `StatusTag`. Os erros `packagings.N.*` da ficha seguem iguais (contador da aba e Salvar), agora mostrados sob o nome da
  embalagem na linha da tabela.
- Aba Fiscal do detalhe (`prototype/ProductFiscalSummary.tsx`, prop nova `compact`, ligada por
  `prototype/ProductRecordForm.tsx`): `DetailGrid` com a variante nova **`field`** (aditiva em
  `src/components/Form/DetailGrid.tsx` e `src/components/Form/ViewField.tsx`; o padrão `card` não muda) — rótulo de
  13 px acima, caixa de 38 px com contorno 1,5 px e o fundo do campo desabilitado, valor em uma linha com reticências e
  tooltip, e `aside` (o `ValueOrigin`) à direita do rótulo; 4 colunas no desktop, 2 no tablet. O detalhe antigo
  (`ProdutoDetalhe.tsx`) continua com os cartões.
- Cabeçalho (`src/components/ui/RecordHeader.tsx`, alterado à parte pelo coordenador): uma linha com código e nome,
  resumo com divisórias e, à direita, `aside` e ações; quebra em tela estreita com o grupo da direita alinhado à
  direita.
- Textos novos em PT/EN/ES e no tipo (`productRecord.units`): `savePackaging`, `editPackaging`, `removePackaging`,
  `editingRow`, `columns.status`, `columns.actions`, `statuses.active` / `statuses.inactive`.
- As Alçadas de compra (`ApprovalRuleLevels.tsx`) **não** migraram para o `EntryTable`: têm a junção de nível repetido
  com aviso, a faixa aberta e os avisos por aprovador; ficam como estão (registrado em `componentes-ds.md`).

## Como validar

Ficha com abas (07/12/2026; com a flag, login `responsavel.fiscal@cerne-demo.test`; navegar pelo menu, porque
recarregar a página reinicia o simulador):

A. Estrutura › Produtos: ~~38~~ 53 produtos (08/12/2026), coluna "Unidade de estoque"; "Incompletos para nota" deixa o milho (000102), o
   lubrificante (000202) e o inseticida (000512).
B. Abrir o herbicida glifosato (000510): cabeçalho com código, grupo "Insumos agrícolas", tipo "Insumo · Do grupo",
   unidade KG, "Ativo", "Pronto para nota" e a última alteração; rolar a aba: o cabeçalho e as abas ficam no topo. Abas
   Unidades (Saco 5 kg e Caixa 4×5 kg com GTIN), Estoque (Santa Rita 200 e Boa Vista 40), Fornecedores (2, um padrão),
   Agronômico (glifosato 720 g/kg, MAPA, classe 5, receituário).
C. Editar › Unidades: ~~trocar o GTIN da primeira embalagem por `7891000315508` e Salvar: abre a aba Unidades com "1"
   no contador e a frase "GTIN inválido: confira os dígitos."~~ (substituído em 08/12/2026 pelo passo P) — lápis da
   primeira embalagem, GTIN `7891000315508` e "Salvar alteração": a frase "GTIN inválido: confira os dígitos." aparece
   no campo e a linha não muda; com `7891000315507`, a tabela atualiza e Salvar grava.
D. Editar a Ureia (000501) › Fiscal: "Situação do ICMS (CST)" com "Do produto" e "Usar o do grupo"; o botão
   volta a "Isenta · Do grupo". Salvar: pede o motivo (classificação mudada).
E. Estrutura › Grupos de produto › Insumos agrícolas: "Tributação padrão"; trocar a situação do ICMS e salvar: o
   diálogo mostra "N produtos seguem a tributação do grupo" e recusa sem motivo; com motivo, o histórico do NPK
   (000502) mostra o valor "(do grupo)"; a Ureia não muda.
F. Duplicar o herbicida: abre a criação com "(cópia)", embalagens com "Sem GTIN" e sem código; Salvar cria e abre o
   detalhe do novo.
G. Novo produto: Salvar vazio abre a aba Geral com os erros; escolher Insumos agrícolas › Sementes mostra a aba
   Agronômico (cultivar) e, em Estoque, germinação e pureza.

Formulário de produção (sem a flag):

1. Abrir `/cadastros-base/produtos/novo`: conferir título, seções e rodapé.
2. Clicar "Próximo" com tudo vazio: fica na 1ª etapa com 6 campos inválidos.
3. Clicar em "Fiscal" no stepper: mostra "Dados fiscais" e "Etapa 3 de 3" com Anterior/Salvar.
4. Etapa 2 mostra as 5 seções; etapa 3, com Produto Fiscal = Sim, mostra as 4 seções.

Passos 1 a 4 sem a flag. Com a flag (`yarn dev` com `VITE_DEV_MOCKS=true`; login
`responsavel.fiscal@cerne-demo.test`, qualquer senha). Os passos 5 a 16 são da onda F4 e do tipo pelo grupo (03 e
04/12/2026); desde 07/12/2026 o formulário e o detalhe são a ficha com abas (etapa Fiscal = aba Fiscal; bloco do
detalhe = aba Fiscal, Operações e Histórico) e o grupo "Insumos" chama-se "Insumos agrícolas", com 11 produtos:

5. Estrutura › Produtos: a coluna "Nota fiscal" mostra "Pronto para nota", "Falta 1 informação" (milho 000102, sem NCM;
   lubrificante 000202, sem ANP) e "Não sai com nota"; "Incompletos para nota" deixa só os dois.
6. Editar o milho › etapa Fiscal: completude "Falta 1 informação"; escolher o NCM 1005.90.10 pelo seletor (buscar por
   "milho"): passa a "Pronto para nota". Salvar: o diálogo pede o motivo (vazio é recusado com "Informe o motivo da
   alteração.") e mostra a vigência; o detalhe mostra o NCM com a descrição e o histórico com antes, depois e motivo.
7. "Aplicar modelo" e "Copiar de outro produto": a prévia mostra só o que muda; "Cancelar" não muda nada.
8. "Apagar a classificação": confirmação reforçada, com o botão liberado só depois de marcar a ciência; o tipo de
   produto fica.
9. Mudar "Sim" para "Não": o diálogo oferece manter (padrão) ou apagar.
10. Diesel (000201): código ANP preenchido; trocar o NCM por um de fora da 27.10 tira o campo ANP. Pulverização aérea
    (000401, serviço): ao responder "Sim", a etapa não mostra NCM, CEST, origem, ANP nem IPI.
11. "Reforma tributária" recolhida com o selo; "Tributação do produto" em "Avançado", com a dica da ordem.
12. Entrar com `contador@cerne-demo.test` ou `faturista@cerne-demo.test`: a lista sem "Editar"; o detalhe mostra a
    classificação, as Operações e o histórico, sem editar.
13. Com `VITE_FISCAL_PROTOTYPE=false`: lista, formulário e detalhe de produção, com o NCM na Identificação.

Tipo pelo grupo (com a flag; navegar pelo menu, porque recarregar a página reinicia o simulador):

14. Estrutura › Grupos de produto: a coluna "Tipo de produto fiscal" mostra Insumos = Insumo, Produção = Produção
    própria.
15. Editar a Ureia (000501) › etapa Fiscal: "Insumo" com "Do grupo · Insumos". Trocar para "Uso e consumo": aparece "Do
    produto" e "Usar o do grupo"; o botão volta a "Insumo · Do grupo". O detalhe mostra a mesma etiqueta.
16. Abrir o grupo Insumos, trocar o tipo para "Uso e consumo" e salvar: o diálogo diz "2 produtos seguem o tipo do
    grupo" e recusa sem motivo; com motivo, grava. Em Produtos (aba "Todos"), Ureia e NPK passam a "Uso e consumo"; o
    histórico da Ureia mostra "Insumo (do grupo)" → "Uso e consumo (do grupo)". (Conferido em 04/12/2026 com
    "Mercadoria para revenda", antes de o tipo sair.)

Testes automáticos: os 9 testes de Produtos e `npx tsc --noEmit -p .` sem erros — verificados em 27/10/2026. Onda F4:
`npx vitest run src/utils/productFiscalCompleteness.test.ts src/mocks/dev-api/handlers/productFiscalDemo.test.ts
src/components/ui/fiscalKitPieces.test.tsx` (44 testes) e `npx tsc --noEmit -p .`, verificados em 03/12/2026.

Conferido no navegador em 03/12/2026 (flag ligada): passos 5, 6, 7, 8, 11 e 12 e o bloco do detalhe. Não conferidos
no navegador: o passo 9 (Sim → Não), a criação de um produto novo pelo protótipo e o passo 13 (flag desligada, só pelo
código).

Tipo pelo grupo (04/12/2026): `npx vitest run src/mocks/dev-api/handlers/productGroupsDemo.test.ts
src/mocks/dev-api/handlers/productFiscalDemo.test.ts src/utils/productFiscalCompleteness.test.ts` e os simuladores
fiscais (21 arquivos, 225 testes), mais `npx tsc --noEmit -p .`, sem erros. Passos 14, 15 e 16 conferidos no navegador
(o histórico da Ureia, só pelo teste). Não conferidos: trocar o grupo na Identificação (PG-4) e a NF-e classificando o
produto.

Ficha com abas (07/12/2026): `npx tsc --noEmit -p .` sem erros; `npx vitest run src/mocks/dev-api/handlers
src/utils/productRecordRules.test.ts src/utils/productFiscalCompleteness.test.ts` (23 arquivos, 271 testes) e
`npx vitest run src/components/ui/RecordHeader.test.tsx src/components/ui/fiscalKitPieces.test.tsx
src/pages/CadastrosBase/Produtos` (4 arquivos, 46 testes), todos passando. **Não conferido no navegador** (os passos A
a G ficam para a conferência).

Abas conforme o tipo e criar produto num passo (07/12/2026):

H. Produtos › Novo: escolher o grupo "Serviços": ficam só Geral, Fornecedores, Fiscal, Operações e Histórico; a
   Geral mostra "Unidade de medida" e o cabeçalho também. Trocar para "Máquinas, equipamentos e veículos": volta
   Unidades, a aba de estoque se chama "Estoque" (sem lote, validade e fabricação). "Produção": sem Fornecedores.
I. Num insumo com fornecedor incompleto, trocar o grupo para "Produção" e Salvar: grava (a aba escondida não
   bloqueia); voltar o grupo: o fornecedor continua lá.
J. Em 1440×900, nenhuma aba passa de cerca de 1,5 tela (a Fiscal abre com a tributação recolhida).
K. Doc. Fiscal / Entrada › NF-e 8890 (AgroVale): limpar o produto do item › "Cadastrar produto": abre o modal com
   cabeçalho e abas, descrição e unidade do item; escolher o grupo › Salvar: "Produto cadastrado." e o item fica com
   o produto novo. Conferido no navegador em 07/12/2026: H (só com "Serviços"), J e K.

Editar pelo modal, imobilizado e abas sem vazio (07/12/2026):

L. Numa tela que abre o produto na hora (ex.: Orçamento, Contrato de venda), o lápis de um produto do cadastro da
   ficha abre o modal "Editar produto" com código, cabeçalho e abas (nunca o formulário em etapas); trocar o NCM e
   Salvar pede motivo. Produto de outro catálogo de demonstração mostra "Produto não encontrado no cadastro de
   produtos.".
M. Abrir a colheitadeira (000303): a aba se chama "Estoque" (sem lote); a nota de produção não pede lote para ela.
N. Abrir qualquer um dos 53 produtos: nenhuma aba visível vazia; Histórico com ao menos uma alteração.
O. (08/12/2026, catálogo único) Solicitação 0026 em edição → lápis do 1º item: abre a ficha "000701 · Filtro de óleo
   do motor" (sem "Produto não encontrado"). Produtos → 000701 → Editar → Fornecedores: a lista traz os fornecedores
   do cadastro (15, com o inativo); pôr o Posto Estrada Real como padrão e salvar muda o agrupamento da 0026 (roteiro
   25 de [cotacao-de-compra.md](cotacao-de-compra.md)) e o produto aparece em "Produtos fornecidos" na ficha do Posto.
   Testes: `npx vitest run src/mocks/dev-api/handlers/suppliersDemo.test.ts src/mocks/dev-api/handlers/productCatalogDemoTabs.test.ts`.
   A abertura da ficha pela Solicitação foi conferida no navegador em 08/12/2026; a troca do padrão, por teste.
P. (08/12/2026, embalagens em tabela e Fiscal compacta) Produtos → "Soja em grão" (000101): aba Unidades e embalagens
   mostra só a tabela (SC "1 SC = 60 KG", 60,15 / 60, Sem GTIN, Ativa; T "1 T = 1.000 KG"), sem campos nem ações. Aba
   Fiscal: campos de 38 px em 4 colunas, "Do grupo" ao lado do rótulo, NCM com reticências e o texto todo no tooltip,
   "Pronto para nota" no topo. Editar → Unidades: "Adicionar embalagem" com tudo vazio mostra "Informe este campo." na
   Embalagem e no GTIN e "Informe um número maior que zero." no Fator; lápis do SC devolve os valores aos campos, a
   linha fica "Em edição" e os botões viram "Cancelar" + "Salvar alteração". Repetir SC × 60 em outra linha acusa
   "Já existe uma linha igual.". A linha de campos não tem "Embalagem ativa"; o interruptor da linha T passa para
   "Inativa" sem abrir a edição e sem mudar a altura da linha; no detalhe a situação é etiqueta.

Q. (29/12/2026, códigos nos fornecedores) Produtos → 000510 → aba "Códigos nos fornecedores", depois da Fiscal: as
   colunas, o selo "Padrão" e o resumo do padrão. Editar: retirar o padrão e salvar grava sem padrão; excluir o último
   código do padrão avisa; pôr um código que já é de outro produto e salvar recusa na linha. Confirmar uma nota de
   entrada e abrir o produto: o código aparece com a última Operação e a data. Testes: `npx vitest run
   src/utils/productRecordRules.test.ts src/mocks/dev-api/handlers/productFiscalDemo.test.ts
   src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProductSupplierCodesSection.test.tsx`.

Automáticos (08/12/2026): `npx tsc --noEmit -p .` sem erros; pelo guarda, `npx vitest run src/pages/CadastrosBase/Produtos
src/utils/productRecordRules.test.ts src/mocks/dev-api/handlers/productCatalogDemoTabs.test.ts
src/components/ui/fiscalKitPieces.test.tsx` (5 arquivos, 61 testes), todos passando. Passo P conferido no navegador em
1440×900 (leitura das duas abas, erro do Adicionar, edição da linha e interruptor da situação); a repetição, pela regra
(`productRecordProblems`).

Automáticos (07/12/2026): `npx tsc --noEmit -p .` sem erros; `npx vitest run --pool=forks
--poolOptions.forks.maxForks=2 src/mocks/dev-api/handlers src/pages/CadastrosBase/Produtos
src/pages/Invoices/prototype` (25 arquivos, 251 testes) e `src/utils/productRecordRules.test.ts`, todos passando.
**Não conferido no navegador** (passos L, M e N ficam para a conferência).

Automáticos (07/12/2026): `npx tsc --noEmit -p .` sem erros; `npx vitest run --pool=forks
--poolOptions.forks.maxForks=2 src/utils/productRecordRules.test.ts src/utils/productFiscalCompleteness.test.ts
src/mocks/dev-api/handlers src/pages/CadastrosBase/Produtos src/components/ui/RecordHeader.test.tsx
src/pages/Fiscal/NfeEmitidas` (41 arquivos, 371 testes), todos passando; `productRecordRules.test.ts` ganhou 4
testes das abas por tipo.

## A fazer

- [ ] **Front (protótipo):** tributação padrão do grupo por regime de verdade (PIS, COFINS, IPI e alíquotas de ICMS e IPI
  em cada aba, como o oficial) quando o produto do protótipo passar a guardar a tributação por regime; alíquota de IPI.
- [ ] **Front (produção):** tirar `perc_pis`/`perc_cofins` do envio da etapa Fiscal quando a API deixar de aceitá-los.

- [ ] **Front (protótipo):** conferir no navegador os passos A a G e I da ficha com abas e o cabeçalho em 768 px; lista vazia com o estado vazio guiado.
- [x] **Front (protótipo):** editar produto pelo `ProductFormModal` com a flag usa a ficha em abas (feito em
  07/12/2026).
- [x] **Front (protótipo, 08/12/2026):** catálogo único — Solicitação, Cotação, Ordem de compra e nota de entrada
  leem o cadastro da ficha (mesmos uuids); editar o produto por lá abre a ficha. ~~Usam outro catálogo de produtos no
  simulador (`purchaseOrdersDemo.ts`, outros uuids) e mostram "Produto não encontrado no cadastro de produtos.".~~
- [ ] **Front (protótipo):** o Orçamento (`BudgetItemsEditor`) e os itens da NF-e leem a busca `GET /products/options`
  do cadastro, mas os documentos de exemplo já gravados nessas telas não foram conferidos no navegador depois da
  unificação.
- [ ] **Front (protótipo):** os exemplos de compra chamam 12 produtos por um nome curto (tabela de correspondência em
  `purchaseOrdersDemo.ts`); armazém, categoria e centro do rateio desses produtos seguem na tabela da compra.
- [ ] **Backend:** vínculo produto ↔ fornecedor (D-50) devolvido pelo cadastro de produtos e lido pela compra na
  hora (fornecedor padrão, código no fornecedor, embalagem e fator), e a visão inversa por fornecedor.
- [ ] **Front (protótipo):** dois formulários de produto de uma tela só (sem etapas e sem abas) seguem com a flag:
  `CreateProductFromXmlModal` na nota de produção (`/administrativo/doc-fiscal/:id`, `InvoiceItemsTab`) e
  `Operacional/Pedidos/dialogs/InlineProductModal.tsx` (Pedidos). Levar à ficha em abas pede devolver a unidade e o
  lote no formato que essas telas usam.
- [ ] **Front (protótipo):** a nota de entrada do protótipo (`EntryInvoicePage`) ainda não pede lote, validade nem
  fabricação por item; quando pedir, usar `effectiveTracking` (PR-13). Hoje a regra vale no `has_lot` que o simulador
  entrega às telas de produção.
- [ ] **Front (protótipo):** `CreateProductFromXmlModal` segue na nota de produção (`InvoiceItemsTab`, sem a flag);
  com a flag ele não é mais usado pela nota de entrada.
- [ ] **Front (protótipo):** teste de tela do modal `ProductRecordModal` e da troca de abas por tipo na ficha.
- [x] **Front (protótipo, 29/12/2026):** nota de entrada casar o item por fornecedor + código do fornecedor (D-50), pelos
  códigos da ficha e pela memória das notas; a nota confirmada grava o código na ficha.
- [ ] **Front (protótipo):** excluir o código na ficha não apaga a memória das notas no simulador: a nota seguinte ainda
  sugere o produto.
- [ ] **Front (navegador):** conferir o roteiro Q.
- [x] **Front (protótipo):** remover `prototype/ProdutoFormPrototype.tsx` (removido em 07/12/2026).
- [x] **Front (protótipo):** levar a ficha ao modal "Criar produto" a partir do XML (feito em 07/12/2026,
  `ProductRecordModal`).
- [ ] **Front (protótipo):** teste de tela da ficha (`ProdutoFicha`), hoje coberta pelas regras e pelo simulador.
- [ ] **Backend:** ficha do produto na API (embalagens com GTIN, rastreio, mínimos por fazenda, vínculos por
  fornecedor, dados agronômicos), tributação padrão no Grupo de produto com herança por campo e histórico de cada
  produto que segue o grupo, e os grupos-padrão (D-52) na carga inicial.
- [ ] **Especialista fiscal:** conferir a tributação padrão de cada grupo-padrão e os NCM novos (PR-10).

- [ ] O modal "Criar produto" (`ProductFormModal`) herda o stepper, mas manteve o rodapé antigo.
- [ ] Conferir o salvamento ponta a ponta.
- [ ] Conferir o modal "Criar produto" no navegador.
- [x] **Front (protótipo):** o modal "Criar produto" (a partir do XML) com a etapa Fiscal do protótipo (feito em
  07/12/2026: a ficha com abas no `ProductRecordModal`).
- [ ] **Front (protótipo):** conferir no navegador o Sim → Não com as duas escolhas e a criação de produto novo.
- [ ] **Backend:** classificação fiscal do produto na API (tipo de produto, códigos pelas listas oficiais, tributação
  do produto, reforma), recusa com as mesmas regras, histórico com motivo e vigência, filtro "incompletos para nota" e
  Operações que aceitam o tipo.
- [ ] **Especialista fiscal:** conferir os códigos ANP, de benefício e da reforma (PF4-4) e os modelos de tributação.
- [ ] **Backend:** campo do tipo de produto fiscal no Grupo de produto; no produto, o tipo vira exceção (vazio = segue o
  grupo); as consultas de Operações, NF-e e nota de entrada usam o tipo que vale; trocar o tipo do grupo com produtos
  que o seguem pede motivo e grava o histórico de cada produto.
- [ ] **Front (protótipo):** conferir no navegador a troca do grupo na Identificação (PG-4) e a classificação pela NF-e.

**Pendências de decisão:** os códigos nos fornecedores gravam com a ficha (hoje) ou linha a linha, como no oficial
(produto, 29/12/2026); PF4-2, PF4-3 e PR-10 (especialista); PF4-1, PF4-5, PF4-6, PF4-18 a PF4-20, PG-1 a PG-4 e
PR-1 a PR-9, PR-11 a PR-13 (produto, revisáveis); Q-16 (unidade fiscal por UF) segue fora. Grupo que mistura usos (ex.: combustível que é insumo numa fazenda
e uso e consumo em outra) usa a exceção no produto ou se divide em dois grupos.

## Registro de edições

| Data | Commit | O que mudou |
|---|---|---|
| 27/10/2026 | cd40283 | UX-produtos-001 · Formulário em etapas (Steps, `StepHeader`, `FormSection`, `StepFooter`) como no DS. |
| 27/10/2026 | 0f48ea1 | UX-produtos-002 · Seções `FormSection` nas etapas Estoque/Financeiro e Fiscal. |
| 26/11/2026 | — | Doc reorganizado na estrutura da lei 6 (sem mudança de conteúdo). |
| 03/12/2026 | (commit da onda F4 fiscal) | Protótipo fiscal da onda F4: etapa Fiscal nova (ESP-11), lista com a completude e o filtro "Incompletos para nota", bloco fiscal no detalhe, simulador de produtos e premissas PF4-1 a PF4-6 e PF4-18 a PF4-20 |
| 04/12/2026 | (este commit) | Decisão do dono: o tipo de produto fiscal vem do Grupo de produto e o produto guarda só a exceção; regra 3 substituída, PF4-19 ajustada, premissas PG-1 a PG-5, simulador e ficha dos grupos |
| 07/12/2026 | (branch `produto-abas`) | Decisões do dono D-50, D-51 e D-52: ficha do produto com cabeçalho fixo e abas (substitui, com a flag, o formulário em 3 etapas e o detalhe longo), embalagens com GTIN, rastreio e mínimos por fazenda, fornecedores, dados agronômicos, tributação padrão no grupo, grupos-padrão e 38 produtos de fazenda; kit `RecordHeader` e `RecordTabList`; PG-5 substituída; premissas PR-1 a PR-11 |
| 07/12/2026 | (branch `produto-abas`) | Pedido do dono "nem extenso nem em etapas": abas conforme o tipo de produto fiscal (`productRecordLayout`, premissa PR-12, PR-6 com a exceção do serviço), aba escondida não apaga nem bloqueia, aba Fiscal mais curta (tributação recolhida), miolo da ficha em `ProductRecordForm.tsx` e modal `ProductRecordModal` na nota de entrada e no `ProductFormModal` (criar, com a flag) |
| 07/12/2026 | (branch `produto-abas`) | Decisões do dono: editar pelo `ProductFormModal` também é a ficha em abas (regra anterior riscada), `ProdutoFormPrototype.tsx` removido; imobilizado sem rastreio na entrada (PR-13, `effectiveTracking`); nenhuma aba vazia nos 38 produtos de exemplo (dados completados e teste) |
| 07/12/2026 | (a commitar) | Decisão do dono: o cabeçalho da ficha não fica mais fixo ao rolar (regra riscada; `RecordHeader` com `sticky` desligado por padrão). Melhorias da análise do protótipo: lista vazia sem filtro com o estado vazio guiado (`GuidedEmptyState`, "Novo produto"; sem permissão, o motivo na dica); completude com o rótulo "Falta para emitir · N" (dois estados do kit); frase padrão do impacto e gravação sem "Vale a partir de" no diálogo (a classificação vale na hora) |
| 08/12/2026 | (branch `cotacao-por-proposta`, 2ª leva) | Decisão do dono: catálogo único de produtos e cadastro único de fornecedores no simulador; a compra lê o vínculo D-50 da ficha na hora (~~espelho PP-7~~); 15 produtos dos exemplos de compra entraram no cadastro (53 no total) com 3 categorias e 2 unidades novas; `GET /products/options` servido pelo cadastro; os fornecedores da aba vêm de `suppliersDemoStore.ts`; `demoCatalogProduct`, `demoCatalogProducts` e `demoProductsOfSupplier` em `productFiscalDemo.ts`; roteiro O |
| 08/12/2026 | (branch `produto-ajustes-visuais`, a commitar) | Decisões do dono: embalagens em "campos acima + tabela que acumula" (peça nova `EntryTable` do kit; ~~blocos `RepeaterList`~~), aba Fiscal do detalhe compacta (variante `field` aditiva do `DetailGrid`/`ViewField`; ~~cartões altos~~) e cabeçalho da ficha em uma linha (`RecordHeader`, alterado à parte); ajuste do mesmo dia: sem "Embalagem ativa" na linha de campos (nasce ativa) e situação por interruptor na linha da tabela (etiqueta no detalhe); Alçadas não migradas; passo C ajustado e roteiro P |
| 08/12/2026 | (branch `produto-ajustes-visuais`, a commitar) | Correção do dono: ações da ficha saem do cabeçalho para o rodapé fixo (`ActionFooter`): leitura Desativar (perigo) · Duplicar · Editar; edição Cancelar · Salvar; no modal, rodapé do diálogo. Regra em [rodape-e-botoes-de-acao.md](rodape-e-botoes-de-acao.md) |
| 22/12/2026 | (pacote P2, branch `feat/ajustes-fiscais-1812`) | Ajustes fiscais de 18–21/12/2026: sem alíquota de PIS/COFINS na etapa Fiscal sem a flag (`ProdutoFiscalTab.tsx`); Tributação padrão do Grupo em abas Regime normal e Simples Nacional (`CreateOrUpdateProductGroups.tsx`) |
| 22/12/2026 | (refino R1, a commitar) | Grupo de produto: situações de PIS, COFINS e IPI (comuns aos dois regimes) antes das abas, em 2 colunas; `SelectCombobox` (kit) com folga à direita para o "x" e a seta, e reticências no texto longo; subtítulo do `FormContainer` com até 2 linhas |
| 22/12/2026 | (varredura de interface, a commitar) | Etapa Fiscal (`prototype/ProductFiscalStep.tsx`): a seção da reforma perde o selo "Ainda não obrigatório para você"; fica a dica do título. |
| 29/12/2026 | (a commitar) | Como no front oficial: aba "Códigos nos fornecedores" depois da Fiscal (última Operação, data, padrão opcional, código de um produto só, exclusão com aviso), alimentada pela nota de entrada; nomes "Situação do ICMS (CST)" e "(CSOSN)"; roteiro Q |
