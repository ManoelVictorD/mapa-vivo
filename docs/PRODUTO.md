# Produto — VivaLog (mapa-vivo) — Torre de controle logística 3D em tempo real

Mapa 3D vivo de operações logísticas em tempo real — entregas, rotas, centros de distribuição e cargas atualizando no navegador.

## Persona
Quem sente a dor que este projeto resolve, no contexto de uso real
descrito no README. Sem persona inventada além do uso documentado.

## Métrica de sucesso
A tarefa principal conclui sem erro e sem vazamento: suíte verde,
console limpo, demonstração abrindo e fluxo principal executável de
ponta a ponta por um usuário novo seguindo o "Como usar".

## Critérios de aceite
- Fluxo principal funciona como documentado, com estados de erro claros.
- Nenhum dado sai do dispositivo/serviço sem necessidade declarada
  (ver PRIVACY.md quando aplicável).
- Acessível por teclado, com foco visível e movimento reduzido.
- Regressão coberta por teste automatizado no CI.

## ESP-01 Produto: práticas de 19 a 25/12/2026 (passada de 25/12/2026)

Registro de produto sem número inventado: hipótese aparece como hipótese, sem amostra, usuário ou métrica afirmada. Medição é local quando existir, sem telemetria de terceiros.

### Feature toggles com ciclo de vida

Fonte: Hodgson e Fowler, Feature Toggles. Todo toggle admitido tem tipo, dono, prazo ou condição de remoção e teste nos dois estados; experimento só liga com hipótese e métrica de guarda registradas antes.

| Toggle | Tipo | Dono | Remoção | Teste nos dois estados |
|---|---|---|---|---|
| camada 3D do pátio | ops kill switch | mantenedor | sem remoção, é a cena principal com tabela equivalente | 3D ligado mostra cena e desligado mantém mapa e tabela |
| dados sintéticos de demonstração | release | mantenedor | remover o padrão quando houver fonte real consentida | exemplo rotulado e CSV próprio substituindo, teste nos dois estados |

### Árvore de oportunidade e solução (OST)

North Star (definição registrada, sem telemetria afirmada): operações logísticas lidas em tempo real no mapa e no pátio 3D, com atraso e custo por região entendidos sem planilha solta. Definição registrada sem telemetria coletada hoje; medição local, sem inventar dado.

Oportunidades a partir da dor real:
- entrega atrasada só aparece quando o cliente reclama
- planilha não mostra onde o atraso mora por região
- dado sintético de demonstração pode ser lido como operação real
- 3D bonito sem tabela exclui quem usa leitor de tela

Soluções comparadas:

| Solução | Decisão | Motivo |
|---|---|---|
| torre com pátio 3D, mapa de arcos, KPIs por região, gráficos e CSV próprio | adotada | junta lugar, tempo e indicador na mesma tela |
| planilha com filtro por região | descartada | não mostra fluxo nem gargalo no espaço |
| mapa estático com pinos | descartada | não mostra movimento nem atraso evoluindo |
| coleta de GPS real sem consentimento do motorista | descartada | vigilância não é requisito da torre |

Hipótese e teste de suposição com limiar antes de construir: KPI por região ao lado do mapa faz o operador apontar a região crítica sem exportar dado. Teste: cenário sintético com atraso plantado em uma região; limiar hipotético de nomear a região e o indicador sem ajuda. Sem amostra coletada.

### Kano (hipótese, sem amostra)

Classificação hipotética nas classes obrigatória, desempenho, atrativa, indiferente e reversa, sem questionário aplicado e sem coeficiente inventado. Regra de decisão: obrigatória incompleta reprova lançamento; indiferente e reversa só permanecem ou são recusadas com a justificativa registrada.

| Funcionalidade | Classe Kano | Justificativa |
|---|---|---|
| dado sintético rotulado como exemplo de BH e RMBH | obrigatória | demonstração não pode virar operação real |
| tabela de dados alternativa para todo o 3D | obrigatória | acessibilidade não é enfeite |
| KPIs por região com prazo, atraso, custo e percentual no prazo | desempenho | indicador mais fresco decide mais rápido |
| controle de tempo reproduzir, pausar, acelerar e rebobinar | desempenho | rever o pico explica o atraso |
| pátio 3D com CDs, caminhões e docas | atrativa | o gargalo aparece como cena, não como número solto |
| CSV próprio carregado no navegador | atrativa | operação real entra sem enviar dado |
| exportação do relatório do dia em PDF e CSV | indiferente | guardar ajuda pouco; mantida no roteiro por custo baixo |
| WebXR com headset | indiferente | não decide operação; justificativa registrada |
| ranking público de motorista por atraso | reversa | expõe pessoa sem necessidade; recusado |
| alerta sonoro contínuo em região crítica | reversa | vira ruído e é desligado; recusado |

### CD3: custo de atraso dividido pela duração

Custo de atraso por semana em ordem de grandeza declarada como estimativa de produto, unidade relativa de 1 a 10, sem dado financeiro medido. Duração até resultado utilizável em semanas. Fila ordenada da maior para a menor razão; dependência obrigatória e item de data fixa não são substituídos pela razão.

| Item candidato | Custo de atraso por semana (estimativa) | Duração até utilizável (semanas) | CD3 |
|---|---:|---:|---:|
| exportação do recorte por região em CSV | 7 | 1 | 7,00 |
| alertas por região crítica e CD sobrecarregado com registro | 9 | 2 | 4,50 |
| rotas reais por vias com OSRM ou Valhalla | 8 | 3 | 2,67 |
| comparação multi-dia com tendência semanal | 6 | 3 | 2,00 |
| conector de planilha e webhook de rastreador com consentimento | 8 | 4 | 2,00 |

### Pré-mortem

Premissa: daqui a um ano o produto fracassou de forma espetacular e pública. Causas plausíveis específicas, cada uma convertida em mitigação, sinal de alerta precoce ou decisão registrada, com dono:

- Causa: dado sintético é citado como operação real de empresa. Resposta: mitigação: rótulo de exemplo junto aos números; dono: mantenedor.
- Causa: CSV próprio com coluna errada quebra a torre em silêncio. Resposta: sinal precoce: erro de formato nomeado na tela; decisão: formato documentado em public/data/deliveries.csv; dono: mantenedor.
- Causa: 3D pesado trava em aparelho fraco e a torre some. Resposta: mitigação: tabela alternativa e orçamento de performance; dono: mantenedor.
- Causa: KPI por região esconde um CD sobrecarregado. Resposta: sinal precoce: doca cheia no pátio 3D; decisão: alerta por CD no roteiro; dono: mantenedor.
- Causa: arco reto entre origem e destino é lido como rota real. Resposta: mitigação: declarar interpolação e rotear por vias no roteiro; dono: mantenedor.

### Mapeamento de suposições

Cada crença classificada em desejabilidade, viabilidade ou factibilidade e posicionada por importância e evidência observável. O quadrante importante e sem evidência é testado primeiro; opinião sem observação conta como ausência de evidência.

| Suposição | Tipo | Importância | Evidência | Teste do quadrante importante sem evidência | Decisão registrada |
|---|---|---|---|---|---|
| operador quer ver atraso por região no mapa, não em planilha | desejabilidade | alta | baixa | cenário sintético com atraso plantado e leitura guiada | perseverar se a região crítica for nomeada |
| CSV próprio basta para a primeira operação real | viabilidade | média | média | carregar CSV de exemplo alterado e conferir KPIs | conector só depois do CSV provado |
| 3D e mapa convivem sem travar aparelho comum | factibilidade | alta | média | matriz de larguras com rolagem até o fim | reduzir cena se travar, sem cortar tabela |
| controle de tempo ajuda a explicar o pico | desejabilidade | média | baixa | rebobinar até o pico plantado | perseverar se o pico for achado |
| KPI por região não esconde gargalo de CD | viabilidade | alta | baixa | CD sobrecarregado plantado nos dados sintéticos | alerta por CD se o KPI esconder |
| manutenção dos gráficos cabe em passada curta | factibilidade | média | média | trocar um gráfico com tabela equivalente | perseverar se tabela acompanhar |

### Mapa de impacto

Objetivo mensurável no centro, atores que podem ajudar ou bloquear, impacto como mudança de comportamento observável, entregável ligado a impacto nomeado e suposição testável, sem entrega órfã. Fonte: Gojko Adzic, Impact Mapping. Replanejamento registrado quando o impacto for atingido ou a entrega não mover o comportamento.

Objetivo: operações logísticas lidas em tempo real no mapa e no pátio 3D, com atraso e custo por região entendidos sem planilha solta.

| Ator | Impacto (comportamento observável) | Entregável | Suposição testável |
|---|---|---|---|
| operador de torre | age na região crítica antes da reclamação | KPI por região e alerta registrado | indicador visível muda a ordem de ação |
| gestor | compara dias em vez de julgar um dia só | comparação multi-dia no roteiro | tendência semanal é lida sem planilha |
| quem usa leitor de tela | lê a mesma operação na tabela | tabela alternativa para todo o 3D | tabela cobre o que a cena mostra |
| mantenedor | reproduz defeito com dado sintético semeado | 96 entregas sintéticas por semente | semente fixa reproduz o cenário |

## Teste de porta falsa e sensibilidade de preço, 28/12/2026

### Teste de porta falsa

Funcionalidade candidata, ainda sem demanda provada: replay do dia anterior com comparação lado a lado entre dois dias de operação. Ponto de entrada real, no lugar onde a necessidade aparece: controle de tempo da demonstração pública, onde o operador já rebobina o dia, sugerindo disponibilidade sem afirmar que já existe. Hipótese declarada antes de qualquer exposição: quem opera a torre quer comparar hoje com ontem sem exportar planilha. Limiar de decisão definido antes da exposição: construir só se, numa janela de 14 dias, os pedidos de aviso forem pelo menos 15 e superarem metade dos cliques registrados, com expostos, cliques e pedidos de aviso contados na janela e anotados nesta seção antes de decidir. O clique leva a aviso honesto de que ainda não existe, com pedido de aviso opcional, sem cobrar por algo inexistente e sem coletar dado além do pedido. Registro do resultado: não executado até 28/12/2026, nenhum número de expostos, cliques ou pedidos é afirmado; quando a janela rodar, hipótese, limiar, contagens e decisão tomada entram nesta seção. Retirada: a porta sai do lugar de exposição ao fim da janela, construída ou não a funcionalidade, e não fica no ar como promessa.

### Sensibilidade de preço de Van Westendorp

Decisão de preço ainda sem faixa provada. Conceito precificado, declarado antes da coleta: versão hospedada da torre de controle, com os dados reais da operação e suporte em horário comercial. Unidade de cobrança: reais por mês, por centro de distribuição conectado. Perfil de quem responde: gestor de operação logística com frota própria ou terceirizada. Tamanho da amostra planejado: estimativa de planejamento: 25 respostas válidas antes de ler qualquer faixa. As quatro perguntas abertas, nesta ordem de leitura: a que preço seria barato demais, a ponto de duvidar da qualidade; a que preço seria barato; a que preço seria caro; a que preço seria caro demais para considerar. Resposta fora da ordem crescente entre as quatro é contada como inválida, registrada com o motivo e fora das curvas, pelo critério declarado aqui antes da coleta. Com as respostas válidas, as curvas acumuladas das quatro respostas definem a faixa aceitável entre o ponto de barateza marginal e o ponto de encarecimento marginal; o ponto de indiferença e o ponto ótimo entram só como referência de percepção, nunca como demanda provada. A decisão final cruza a faixa com custo, margem e teste real de compra antes de qualquer preço publicado. Registro: coleta não executada até 28/12/2026; conceito, unidade, perfil e amostra planejada ficam registrados aqui, e respostas inválidas, curvas, os quatro pontos e a decisão tomada entram nesta seção quando a coleta rodar. Nenhum preço, demanda ou resultado é afirmado sem essa prova.

## Análise conjunta de escolha, 30/12/2026
Para desenhar a versão hospedada da torre de controle logística sem adivinhar se o gestor paga pela cena 3D, pelos dados reais ou pela comparação entre dias, fica registrado o desenho da análise conjunta de escolha: perfis completos combinados a partir dos atributos abaixo, apresentados lado a lado para escolha, com a opção de não escolher nenhum.
Quem escolhe: gestor de operação logística com frota própria ou terceirizada e centro de distribuição para acompanhar. Só entra na amostra quem vive a situação descrita, e a triagem é registrada junto das respostas.
Atributos e níveis, todos tirados do produto real e das candidatas já registradas neste documento:
- dados na torre: dados reais da operação conectados; ou simulação com os números da própria operação digitados; ou só a demonstração pública com dados de exemplo.
- forma de acompanhar a operação: cena 3D com armazéns, caminhões, docas e empilhadeiras clicáveis; ou painéis e tabelas sem cena; ou cena 3D resumida com poucos objetos.
- comparação entre dias: repetição do dia anterior lado a lado com hoje; ou só o dia atual ao vivo; ou exportação para comparar fora da torre.
- suporte da versão hospedada: em horário comercial com pessoa da operação; ou só documentação e exemplos; ou suporte só na implantação.
- preço por centro de distribuição conectado: menor, intermediário ou maior dentro da faixa que a coleta de sensibilidade de preço vier a indicar, sem valor fechado antes dela.
Proibição declarada antes de montar os perfis: nenhum perfil mistura dado real da operação com dado de demonstração na mesma tela sem rótulo visível, porque a torre serve para decidir e número de exemplo lido como real quebra a confiança no painel inteiro. Combinação proibida não entra em perfil nenhum, nem para testar limite.
Desenho da tarefa: perfis completos em conjuntos pequenos, escolha de um ou de nenhum, estimativa de planejamento: 9 tarefas por pessoa, posição dos perfis variando entre pessoas e tarefa de conferência repetida para separar resposta apressada de preferência firme.
Hipótese declarada antes da coleta: dados reais conectados pesam mais que a cena 3D, e a comparação entre dias só vira diferencial para quem já opera com a torre aberta o dia inteiro. Hipótese é aposta registrada, não resultado.
Amostra alvo: estimativa de planejamento: 25 pessoas válidas do perfil acima, antes de ler qualquer utilidade. É estimativa de planejamento declarada como estimativa, não contagem de gente já ouvida.
Leitura, só depois da coleta: utilidades parciais por nível de cada atributo e importância relativa de cada atributo calculadas das escolhas, com a incerteza declarada ao lado. Simulação de perfil novo só dentro dos níveis testados, nunca extrapolando nível que ninguém escolheu. A decisão final cruza utilidade e importância com custo de construir e manter cada nível e com teste real de compra, porque escolha declarada em tarefa não é compra.
Registro: análise NÃO executada até 30/12/2026, sem coleta, sem respondente e sem utilidade calculada. Nenhum número de demanda, preferência ou preço é afirmado aqui. Quando a coleta rodar, amostra real, tarefas aplicadas, utilidades parciais, importância relativa, simulações dentro dos níveis testados e a decisão tomada entram nesta seção, e a hipótese acima é conferida contra o resultado.

## Priorização MoSCoW por prazo fixo, 31/12/2026

Prazo fechado nomeado: a torre de controle logística demonstrável de ponta a ponta no navegador, com cena 3D e mapa vivo rodando a simulação do dia, fechada em cinco semanas contadas da abertura do ciclo de entrega. A data desse marco não se move quando o trabalho aperta; quem cede é o escopo, rebaixando ou cortando requisito pelas categorias abaixo. Nenhuma data de cliente, demanda, usuário, métrica ou preço é afirmada aqui como fato: o marco é a entrega do próprio produto, e a classificação vale para esse prazo.

Repartição do esforço do prazo: Must Have com 52 por cento, abaixo do teto de sessenta por cento; Should Have com 28 por cento; Could Have com 20 por cento, em torno de vinte por cento como contingência que absorve atraso sem tocar no núcleo. Must Have só entra quando, sem o item, a entrega perde o sentido ou fica ilegal, insegura ou inviável.

### Must Have, sem o qual a entrega não sai neste prazo

- cena 3D com armazéns, caminhões, docas e empilhadeiras clicáveis refletindo a simulação ao vivo: é a peça central da promessa; sem ela sobra painel plano igual ao relatório estático que o produto critica.
- mapa vivo com cada entrega como arco animado e densidade em hexágonos, atualizado junto da cena: sem o recorte geográfico o gestor não enxerga onde a operação aperta, e a torre perde o sentido.
- rótulo visível separando dado de demonstração de qualquer dado real conectado: número de exemplo lido como operação real induz decisão errada, e confiança quebrada inviabiliza a entrega.

### Should Have, importante e cortável se o prazo apertar

- controle de tempo para rebobinar o dia inteiro da operação: ajuda a investigar o gargalo depois do fato, mas a visão ao vivo já entrega o acompanhamento.
- painel lateral com estoque e carga atualizando quando o caminhão sai: completa a leitura da doca, sem ser condição para a cena e o mapa funcionarem.

### Could Have, contingência em torno de vinte por cento do esforço

- comparação do dia atual com o dia anterior lado a lado: útil para rotina de gestão e candidata natural à folga de contingência do ciclo.
- filtro por centro de distribuição e por transportadora na cena: refina a leitura em operação grande, mas a visão completa já serve à demonstração.

### Won't Have this time, exclusão registrada para este prazo

- integração com sistema real de gestão de transporte de cliente nomeado: exclusão registrada para este prazo: nenhum cliente nem contrato sustenta essa integração agora, e inventar integração seria promessa sem base.
- roteirização automática de entregas com otimização de rota: exclusão registrada para este prazo: a torre enxerga a operação, não decide a rota, e misturar os dois estoura o ciclo fechado.

Se a cena 3D consumir mais tempo que o previsto, saem filtros e comparações antes de qualquer corte no núcleo, porque o escopo cede e o prazo do marco fica. Mudança de categoria só vale com registro datado nesta seção, e o que foi excluído não retorna por pedido informal no meio do ciclo.

## Pontuação RICE e OKR, 01/01/2027

### Pontuação RICE das iniciativas candidatas (A198)

A torre de controle só ganha do relatório estático quando o gestor enxerga onde a operação aperta antes do prazo estourar. As candidatas de evolução foram pontuadas por esse ganho de leitura, e não pelo brilho visual da cena 3D.

Período nomeado: trimestre. Alcance em sessões de gestão estimadas no cenário de planejamento: número declarado como estimativa de planejamento para comparar candidatas, nunca métrica de usuário, demanda ou receita afirmada como fato, porque não há medição de uso registrada neste documento. Impacto por pessoa na escala fixa de 3 maciço, 2 alto, 1 médio, 0,5 baixo e 0,25 mínimo. Confiança em 100, 80 ou 50 por cento conforme a evidência da estimativa. Esforço total de produto, design e engenharia em pessoas-mês, com mínimo de meio mês. Fórmula refeita em cada linha: pontuação igual a alcance vezes impacto vezes confiança, dividido pelo esforço.

| Iniciativa candidata | Alcance estimado | Impacto | Confiança | Esforço em pessoas-mês | Pontuação RICE |
|---|---|---|---|---|---|
| exportação do relatório do dia em PDF e CSV com o recorte por região | 460 | 1 | 80 por cento | 0,5 | 736 |
| alertas de região crítica e centro de distribuição sobrecarregado com registro do evento | 420 | 2 | 80 por cento | 1,5 | 448 |
| dados ao vivo por planilha e webhook de rastreador, substituindo a simulação com rótulo de origem | 500 | 3 | 50 por cento | 3 | 250 |
| comparação de vários dias com tendência semanal de prazo e atraso | 300 | 1 | 80 por cento | 1 | 240 |
| rotas reais por vias com OSRM ou Valhalla em vez de interpolação reta | 380 | 2 | 50 por cento | 2,5 | 152 |

Motivo de cada estimativa, na mesma ordem da tabela:

- exportação do relatório do dia em PDF e CSV com o recorte por região: leva a leitura da torre para a reunião e para o arquivo sem captura de tela.
- alertas de região crítica e centro de distribuição sobrecarregado com registro do evento: avisa onde apertou em vez de esperar o gestor procurar na cena.
- dados ao vivo por planilha e webhook de rastreador, substituindo a simulação com rótulo de origem: é o salto de demonstração para operação, e também o esforço maior da lista.
- comparação de vários dias com tendência semanal de prazo e atraso: separa dia ruim de problema crônico da região.
- rotas reais por vias com OSRM ou Valhalla em vez de interpolação reta: aproxima o arco do caminho de verdade, com custo alto de integração.

Ordenação resultante: 1º exportação do relatório do dia em PDF e CSV com o recorte por região (736); 2º alertas de região crítica e centro de distribuição sobrecarregado com registro do evento (448); 3º dados ao vivo por planilha e webhook de rastreador, substituindo a simulação com rótulo de origem (250); 4º comparação de vários dias com tendência semanal de prazo e atraso (240); 5º rotas reais por vias com OSRM ou Valhalla em vez de interpolação reta (152). Limiar de corte deste ciclo: pontuação de 245 ou mais entra no próximo ciclo, o que seleciona 3 de 5 candidatas; abaixo do limiar, a iniciativa fica na fila e só sobe com estimativa nova registrada. A ordem não é regra rígida diante de dependência obrigatória ou item indispensável: item fora da ordem exige motivo escrito e datado nesta seção, e a tabela é reavaliada quando qualquer estimativa mudar.

### OKR do ciclo (A202)

O objetivo do ciclo é leitura confiável sob pressão: gargalo visível num relance e nenhuma confusão entre entrega sintética e operação real. Cena bonita que induz decisão errada é fracasso, não sucesso parcial.

Ciclo declarado: primeiro trimestre de 2027. Objetivo qualitativo: gestor enxerga o gargalo da operação num relance, sem confundir dado de demonstração com dado real.

Resultados-chave mensuráveis, cada um com valor de partida verificável no estado atual do produto, meta do ciclo e evidência fácil de conferir. Nenhum cliente, demanda ou métrica de uso é inventado como fato: partida é o que o repositório mostra hoje, e meta é compromisso de produto, não promessa a terceiro.

- Resultado-chave 1: visões com origem do dado rotulada quando o CSV próprio substitui a demonstração. Partida: 96 entregas sintéticas de BH e região metropolitana, 4 centros e 12 caminhões na cena. Meta: 100 por cento das visões rotuladas com a origem após carregar CSV próprio. Evidência: conferência visual e teste da troca de fonte de dados.
- Resultado-chave 2: controles de tempo operáveis por teclado com pausa e rebobinagem do dia. Partida: velocidades de 1, 4 e 16 vezes existentes no controle de tempo. Meta: 3 velocidades, pausa e rebobinagem provadas só com teclado. Evidência: teste de teclado registrado e captura conferida como espectador.
- Resultado-chave 3: indicadores por região com tabela equivalente acessível ao lado do gráfico. Partida: 4 indicadores existentes: prazo médio, atraso, custo e percentual no prazo. Meta: 4 de 4 indicadores com tabela equivalente conferida. Evidência: auditoria de acessibilidade e leitura da tabela sem a cena 3D.

Conferência ao longo do ciclo registrada e datada nesta seção, sem transformar a lista em lista de tarefas: resultado-chave descreve resultado, não atividade. Ao fim do ciclo, nota de 0 a 1 por resultado a partir da evidência, com média em torno de 0,6 a 0,7 tratada como sinal de ambição saudável e nota cheia repetida tratada como meta pouco ambiciosa para o ciclo seguinte. A nota nunca avalia pessoa.
