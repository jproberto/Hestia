# Cenários de Homologação — Pluto 13/14/15 (Ordenação do Orçamento e Visibilidade do Extrato)

Roteiro manual do portão de homologação (checkpoint 3). Cada cenário é executado por uma pessoa na interface do app. A verificação automatizada da suíte e da cobertura vive no relatório de testes desta pasta.

---

## Item 13 — Ordenação alfabética do Orçamento Anual

### Cenário 1: Receitas e despesas em ordem alfabética pela chave normalizada (CA1, edge 13)
**Dado** o Orçamento Anual com as categorias "Alimentação", "aluguel" e "Zebra" cadastradas (tanto em Receitas quanto em Despesas)
**Quando** a tela do Orçamento Anual renderizar
**Então** as duas listas aparecem na ordem Alimentação → aluguel → Zebra (caixa e acento ignorados na comparação; sem regra de português específica)

### Cenário 2: Desempate estável para nomes que normalizam igual (CA2, edge 12)
**Dado** duas linhas cujos nomes caem na mesma chave normalizada (ex.: "Alimentação" e "alimentacao")
**Quando** a lista ordenar
**Então** a ordem original de entrada entre elas é preservada (nenhuma troca arbitrária entre empates)

### Cenário 3: Ordenação na tela de Orçamento Anual + Saldo do Mês em Lançamentos (CA3, CA4, edge 14)
**Dado** o diff desta feature em revisão e as telas de Orçamento Anual e Lançamentos com suas listas de categorias
**Quando** comparar o Orçamento Anual com as demais telas, e visualizar o "Saldo do Mês" na tela de Lançamentos
**Então** só as listas de Receitas/Despesas do Orçamento Anual vêm em ordem alfabética; o repositório do orçamento permanece inalterado; nenhuma outra tela ganhou a nova ordenação de listas; porém o "Saldo do Mês" na tela de Lançamentos agora exibe as linhas (receitas/despesas) ordenadas alfabeticamente pelo nome da categoria, mantendo a regra de desempate estável por `created_at` (igual ao utilizado no repositório). A ordenação visual não altera o dado subjacente nem o repositório.

---

## Item 14 — Toggle do checklist de contas a pagar

### Cenário 4: Primeira visita nasce oculta (CA5, edge 1)
**Dado** um navegador que nunca abriu a tela de Lançamentos
**Quando** a página carregar
**Então** a lista do checklist está oculta e o botão "Mostrar ou ocultar lista do checklist" está visível — nada de itens nem de mensagem de vazio no card

### Cenário 5: Preferência lembrada e fallback de valor inválido (CA6, edge 2, edge 3)
**Dado** o checklist aberto pelo usuário e a página sendo reaberta em seguida
**Quando** a tela carregar de novo
**Então** a lista reabre (preferência gravada); **Dado** a chave da preferência com valor que não seja booleano puro ou corrompido, **Quando** a tela ler, **Então** a lista nasce oculta sem nenhum erro em tempo de execução; **Dado** um navegador/dispositivo novo, **Então** tudo nasce oculto

### Cenário 6: Alertas de estouro dentro da rolagem (CA7, edge 9)
**Dado** o checklist com pelo menos uma categoria em estouro (alerta de estouro renderizado)
**Quando** a lista for rolada
**Então** os alertas rolam junto com as linhas (estão dentro da área rolável); **Quando** o toggle ocultar a lista, **Então** linhas e alertas somem juntos do DOM; **Quando** reabrir, **Então** ambos voltam

### Cenário 7: Teto da área rolável do checklist (CA8)
**Dado** um mês com muitas linhas de checklist
**Quando** a lista visível ultrapassar ~10rem de altura
**Então** a área para de crescer (teto único) e passa a rolar com barra de rolagem

### Cenário 8: Checklist vazio com toggle visível (CA9, edge 5)
**Dado** um mês sem itens de checklist
**Quando** a tela abrir
**Então** o toggle está visível; com a lista oculta a mensagem "Nenhum item no checklist para este mês." não aparece; ao reabrir, a mensagem volta

### Cenário 9: Sem modal, foco no toggle e sem contador (CA17, CA18, CA20)
**Dado** o toggle do checklist em foco
**Quando** o usuário ocultar e reabrir a lista
**Então** a mudança é imediatamente no clique (nenhum modal de confirmação), o foco permanece no próprio botão (nunca salta para o body) e nenhum contador de itens aparece no cabeçalho do card

### Cenário 10: Carregando e erro com controles inertes (primeira carga) (CA19, edge 7, edge 8)
**Dado** a página de Lançamentos em seu primeiro carregamento (ou falhando a primeira carga com banner de erro na tela)
**Quando** ela renderizar nesse estado
**Então** o toggle do checklist está visível e inerte (clique não altera nada); o cabeçalho "Contas e Cartões" e o controle global de lançamentos estão montados e inertes; nenhum bloco de conta existe na tela; em erro, a mensagem "Nenhuma conta ou cartão cadastrado ainda." e o botão "Cadastrar Primeira Conta ou Cartão" não aparecem, a mensagem de erro da página permanece intacta e a comparação "📈 Receitas" não é montada

### Cenário 11: Troca de mês/ano mantém a preferência (edge 4)
**Dado** o checklist com a preferência "visível" gravada (e o extrato com algumas listas abertas)
**Quando** o usuário trocar de mês e/ano na tela
**Então** as preferências permanecem (as chaves de preferência não têm dimensão de mês/ano) — mesma regra para o controle global e para os blocos

---

## Item 15 — Dois níveis de visibilidade do extrato (contas e cartões)

### Cenário 12: Controle global oculta e reabre tudo (CA10)
**Dado** o extrato com contas e cartões e listas visíveis
**Quando** o usuário acionar "Mostrar ou ocultar lançamentos de todas as contas e cartões" no cabeçalho "Contas e Cartões"
**Então** todos os lançamentos de todas as contas e cartões são ocultados (cabeçalhos com nome e total por bloco continuam visíveis); ao acionar de novo, a visibilidade geral volta

### Cenário 13: Reabrir o global devolve exatamente o que estava aberto (CA11, edge 15)
**Dado** o global aberto com dois blocos abertos e três fechados
**Quando** o usuário fecha o global e reabre
**Então** os mesmos dois blocos voltam a exibir lista e os três continuam ocultos (preferências individuais preservadas, nunca sobrescritas)

### Cenário 14: Clique individual com global fechado (CA12, edge 11)
**Dado** o controle global fechado
**Quando** o usuário clicar no toggle individual de um bloco
**Então** a lista do bloco permanece oculta pela regra geral (nenhum efeito visível imediato) e o estado individual é gravado para valer quando o global reabrir — o global nunca é sobrescrito

### Cenário 15: Primeira visita do extrato nasce tudo fechado (CA13, edge 1, edge 3)
**Dado** um navegador sem nenhuma preferência gravada, com contas e cartões carregados
**Quando** a tela de Lançamentos abrir
**Então** o controle global e todos os toggles individuais nascem fechados; nenhuma linha nem mensagem de bloco está no DOM, enquanto cabeçalhos com totais por bloco, saldo do mês, comparação orçada × real e CTAs seguem visíveis e processados

### Cenário 16: Fechar um bloco muda só a chave daquele bloco (CA14, edge 2)
**Dado** o extrato com global, checklist e demais blocos em estado conhecido
**Quando** o usuário fecha somente um bloco
**Então** apenas a preferência daquele bloco muda — global, checklist e demais blocos permanecem como estavam; valor ausente ou inválido em qualquer chave → oculto; dispositivo novo → tudo oculto

### Cenário 17: Teto da área rolável de cada bloco (CA15)
**Dado** um bloco com muitos lançamentos e lista visível
**Quando** a área ultrapassar ~10rem
**Então** ela para de crescer (mesmo teto do checklist) e rola com barra de rolagem; o cabeçalho com total e o rodapé "+ Nova Transação" permanecem fora da área

### Cenário 18: Bloco sem lançamentos no mês (CA16, edge 6)
**Dado** uma conta ou cartão sem lançamentos no mês
**Quando** a tela abrir
**Então** o toggle individual do bloco está visível; com ele oculto a mensagem "Nenhum lançamento nesta conta no mês…" não aparece; ao reabrir, ela volta

### Cenário 19: Sem contas cadastradas (extrato vazio) (edge 7)
**Dado** nenhum cartão/conta cadastrado
**Quando** a página carregar com o mês aberto
**Então** o cabeçalho "Contas e Cartões" e o controle global continuam visíveis (inerte durante o carregamento), não existe nenhum toggle individual (nenhum é inventado para bloco inexistente) e o CTA "Cadastrar Primeira Conta ou Cartão" permanece intacto

### Cenário 20: Alertas sem estouro permanecem ausentes (edge 10)
**Dado** o checklist sem nenhuma categoria em estouro
**Quando** a tela renderizar com a lista aberta
**Então** nenhum alerta de estouro aparece (comportamento do alerta inalterado)

### Cenário 21: Toggles sem contador e sem diálogo (CA17, CA20)
**Dado** qualquer cabeçalho (checklist, "Contas e Cartões", bloco de conta/cartão)
**Quando** a feature for usada
**Então** nenhum contador de itens aparece e nenhuma ocultação/reabertura abre modal de confirmação

---

## Transversais aos itens 14 e 15

### Cenário 22: Persistência só de booleanos de UI (CA21)
**Dado** o navegador após usar todos os toggles (checklist, global e individuais)
**Quando** o armazenamento local for inspecionado
**Então** só existem chaves de preferência de visibilidade com valores booleanos — nenhum lançamento, valor, descrição ou qualquer dado de conteúdo armazenado

### Cenário 23: Ocultar é puramente visual (invariante) (CA22)
**Dado** listas do checklist e do extrato com itens, totais, saldo e estouros calculados
**Quando** o usuário ocultar e reabrir qualquer lista
**Então** todos os lançamentos, itens, totais por bloco, saldo do mês e alertas permanecem exatamente como estavam — nada apagado, alterado ou deixado de processar durante a ocultação

### Cenário 24: Preferência de dispositivo novo / navegador limpo (CA6, edge 3)
**Dado** um navegador ou dispositivo que nunca gravou as preferências
**Quando** a tela de Lançamentos carregar
**Então** checklist oculto, global fechado e todos os blocos ocultos — padrão único, sem misto

---

## Escopo e gates de revisão

### Cenário 25: Escopo fechado (sem derivas) (CA23)
**Dado** o diff desta feature em revisão
**Quando** comparar com o plano e a especificação
**Então** itens fora de escopo (agregação de contas, comparação orçada × real, repositórios de orçamento, demais telas) permanecem sem alteração e nenhum arquivo de migração novo foi criado (o inteiro de migração seguinte segue livre)

### Cenário 26: Gates de TESTING registrados (CA24)
**Dado** o relatório de testes desta pasta
**Quando** a revisão de fase for feita
**Então** a suíte completa está registrada sem nenhuma falha e a cobertura medida está em 80% ou acima; a especificação permanece em texto natural sem blocos de código

---

## Rodada 2 — Linha do título, cabeçalho do checklist e semântica nova do extrato (CA25–CA38, edges 16–18)

### Cenário 27: Seletores de Ano e Mês na linha do título de Lançamentos (CA25)
**Dado** a aba Lançamentos com anos e meses disponíveis
**Quando** a tela renderizar
**Então** os seletores de Ano e Mês aparecem na mesma linha do título "Lançamentos" (alinhados à direita) e não existe mais uma linha separada de seletores no topo do conteúdo; o subtítulo permanece abaixo do título

### Cenário 28: Seletores na linha do título das demais abas e raiz neutra (CA26)
**Dado** as abas Orçamento Anual e Meses e Períodos
**Quando** cada uma renderizar
**Então** seus seletores (Ajuste + Ano; Ano) aparecem na mesma linha do respectivo título, sem linha separada de seletores no conteúdo; **Dado** a raiz /pluto, **Então** continua sendo redirect neutro sem título nem seletores

### Cenário 29: Cabeçalho do checklist só com título e controle em ícone (CA27)
**Dado** o card do checklist em qualquer largura
**Quando** a tela renderizar
**Então** o cabeçalho contém apenas o bloco de título (título + subtítulo) e o controle de visibilidade em ícone — sem espreitamento — e o botão "Adicionar Item" não está no cabeçalho (está dentro do painel)

### Cenário 30: Toggles em ícone de olho com rótulo acessível e tooltip (CA28)
**Dado** o toggle do checklist ou qualquer toggle individual do extrato
**Quando** a tela renderizar
**Então** o controle é um ícone de olho (lista visível) ou de olho riscado (lista oculta) com aria-label e tooltip iguais ao rótulo acessível fixo, aria-expanded da própria preferência, sem texto rotulador visível e sem contador

### Cenário 31: Alertas de estouro acima da lista, dentro da rolagem (CA29)
**Dado** o checklist com estouro e o painel visível
**Quando** a tela renderizar
**Então** os alertas de extrapolação aparecem acima da lista de itens, dentro da área rolável; **Dado** o toggle ocultando, **Então** alertas e lista somem juntos do DOM

### Cenário 32: "Adicionar Item" dentro do painel (CA30)
**Dado** o mês aberto e o painel do checklist visível
**Quando** a tela renderizar
**Então** o botão "Adicionar Item" está dentro do painel, abaixo da área rolável; **Dado** o painel oculto, **Então** o botão não está no DOM; ao reabrir o painel ele volta; **Dado** o mês fechado, **Então** o botão não existe

### Cenário 33: "+ Nova Transação" dentro do painel do bloco (CA31)
**Dado** um bloco do extrato com o painel visível
**Quando** a tela renderizar
**Então** o botão "+ Nova Transação" está dentro do painel do bloco, abaixo da área rolável (não há mais rodapé fora do ocultável); **Dado** o painel oculto, **Então** o botão não está no DOM; ao reabrir o painel, ele volta

### Cenário 34: Rótulo derivado do controle geral (CA32)
**Dado** o extrato com blocos renderizados
**Quando** pelo menos um bloco estiver oculto, **Então** o controle geral oferece "Mostrar todos"; **Dado** todos os blocos visíveis, **Então** ele oferece "Ocultar todos"; **Dado** o rótulo "Mostrar todos", **Quando** o usuário acionar, **Então** todos os blocos ficam visíveis e o rótulo passa a "Ocultar todos"

### Cenário 35: Ação em massa grava só as chaves dos blocos renderizados (CA33)
**Dado** o controle geral acionado
**Quando** a ação em massa executar
**Então** cada chave individual dos blocos renderizados é gravada com o estado-alvo (visível em "Mostrar todos"; oculta em "Ocultar todos") e nenhuma chave geral é lida ou gravada — a busca pela chave antiga do controle geral em app, components e lib retorna zero em código vivo

### Cenário 36: Independência após a massa (CA34)
**Dado** todos os blocos visíveis após acionar "Mostrar todos"
**Quando** o usuário ocultar um bloco pelo toggle individual
**Então** só aquele bloco some, os demais permanecem visíveis, nenhuma ação em massa é disparada e o rótulo do geral volta a "Mostrar todos"

### Cenário 37: Primeira visita com blocos nasce tudo fechado (CA35)
**Dado** um navegador sem chaves gravadas e o extrato carregado
**Quando** a tela renderizar
**Então** todos os blocos estão ocultos e o controle geral exibe "Mostrar todos" (primeira visita: tudo fechado)

### Cenário 38: Sem blocos o rótulo fixo permanece visível e inerte (CA36)
**Dado** o extrato sem blocos renderizados (primeira carga, erro sem blocos ou nenhuma conta cadastrada)
**Quando** a tela renderizar
**Então** o controle geral permanece visível e inerte com o rótulo fixo "Mostrar ou ocultar lançamentos de todas as contas e cartões" — nenhum rótulo derivado é exibido sem blocos

### Cenário 39: Hidratação idêntica e troca aceita pós-mount (CA37, edge 16)
**Dado** a página de Lançamentos renderizada no servidor e no primeiro render do cliente (antes do efeito de montagem), com revisitante que tem todas as preferências salvas como visíveis
**Quando** comparar os dois renders
**Então** eles são idênticos e o rótulo do controle geral deriva do padrão oculto ("Mostrar todos" quando há blocos; rótulo fixo quando não há); **Quando** o efeito de montagem aplicar as preferências, **Então** o rótulo passa a "Ocultar todos" — troca pós-mount aceita, sem divergência de hidratação

### Cenário 40: Armazenamento só com chaves booleanas de preferência (CA38)
**Dado** o armazenamento local após usar todos os controles do checklist e do extrato
**Quando** o conteúdo for inspecionado
**Então** existem apenas as chaves booleanas do checklist e as individuais por bloco (leitura estrita preservada: ausente ou inválido → oculto), nenhuma chave do controle geral e nenhum valor de dado financeiro

### Cenário 41: Chave legada do controle geral é ignorada (edge 17)
**Dado** um navegador que tenha gravado a chave antiga do controle geral (pluto.visibility.statement.global)
**Quando** a tela carregar
**Então** o valor é ignorado — nenhum efeito, nenhum erro em tempo de execução e nenhuma migração; o comportamento deriva exclusivamente das chaves individuais

### Cenário 42: Recarga ao trocar de mês ou ano (edge 18)
**Dado** o extrato com blocos visíveis e o usuário trocando de mês ou ano
**Durante** o carregamento, os blocos saem do ar (ramo de loading)
**Então** o controle geral fica visível e inerte com rótulo fixo; **Quando** a carga termina, **Então** os blocos voltam, os individuais reaparecem com as preferências salvas (sem dimensão de mês/ano) e o rótulo do geral é recalculado
