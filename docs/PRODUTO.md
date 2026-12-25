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
