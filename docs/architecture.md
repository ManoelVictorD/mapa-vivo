# Arquitetura — mapa-vivo

## Método em 4 passos (system-design-primer)

1. **Esclarecer o problema.** Uma pequena operação de logística não enxerga
   a operação geograficamente em tempo real: planilha e relatório estático
   mostram o gargalo só depois da reclamação do cliente. O usuário precisa
   responder em segundos: *estamos bem? o que mudou? onde eu ajo?*
2. **Definir o modelo.** A operação é um conjunto de entregas com origem
   (CD), destino (região), partida/chegada planejadas e carga. O estado em
   qualquer instante `t` é uma função pura e determinística das entregas —
   isso permite rebobinar o dia sem estado fantasma. Caminhões, docas e
   empilhadeiras são derivados desse estado, não fontes de verdade próprias.
3. **Desenhar os componentes.**
   - `src/lib/data.ts` — dados sintéticos (semente determinística), CDs e regiões.
   - `src/lib/simulation.ts` — motor puro: `stateAtTime(deliveries, t)`.
   - `src/lib/kpis.ts` — KPIs por região e resumo geral.
   - `src/lib/hexbin.ts` — agregação para o HexagonLayer.
   - `src/lib/theme.ts` — sistema de design VivaLog/WareTrack (paleta 3D,
     tokens de UI, cores de status e do mapa — única fonte de verdade).
   - `src/lib/csv.ts` — parser validado do CSV do usuário.
   - `src/App.tsx` — HUD: topbar 66px + cena em tela cheia + cartões de
     vidro fosco (KPIs, detalhe, tracker de entrega, frota, drawer de dados);
     o controle de tempo vive na topbar.
   - `src/components/Scene3D.tsx` — React Three Fiber: pátio 3D clicável
     (tema claro "clay": FOV 28, NeutralToneMapping 1.2, hemi 1.3 + sol 2.6).
   - `src/components/MapView.tsx` — deck.gl (TileLayer + ArcLayer + HexagonLayer),
     basemap Esri Light Gray Canvas.
   - `src/components/KpiPanel.tsx` — Apache ECharts + tabela alternativa.
   - `src/components/DataTable.tsx` — tabela acessível (WCAG 2.2).
   - `src/components/CsvUpload.tsx` — importa o CSV, só no navegador.
4. **Identificar gargalos e trade-offs.**
   - O estado é reconstruído do zero a cada instante renderizado
     (`useMemo` sobre `timeMin`): O(n) por frame de simulação, trivial para
     96 entregas e até 5.000 linhas de CSV. Acima disso, o parser recusa.
   - A cena 3D usa Three.js/WebGL; o mapa usa deck.gl/WebGL; os painéis,
     ECharts/Canvas. Renderização por volume: SVG não é usado para dado
     denso; o volume aqui é pequeno e WebGL sobra.
   - O mapa base (Esri Light Gray Canvas) exige rede; sem ela, a vista "Pátio 3D" funciona
     offline. O app não tem backend: custo zero, deploy estático.

## Decisões

- **React + React Three Fiber** (a abordagem do WareTrack): cena 3D
  declarativa, objetos clicáveis, sem Unity.
- **deck.gl (TileLayer)**: mapa base open source, sem chave de API.
- **Simulação determinística por semente**: mesmos dados em todo lugar —
  testes, CI e navegador veem a mesma operação.
- **Dados sintéticos documentados**: nenhum dado real; o CSV do usuário
  nunca sai do navegador.
- **Design VivaLog (reconstrução do WareTrack).** O WareTrack é um projeto
  privado de Enricho Alkalas, sem código-fonte público; o visual foi
  reconstruído do que é visível/documentado (vídeo/post do LinkedIn e a
  página de portfólio do autor), com marca fictícia (VivaLog) e os dados
  próprios do mapa-vivo. Tokens em `src/lib/theme.ts`, cobertos por
  `tests/theme.test.ts`. O que ficou diferente do WareTrack, de propósito:
  4 CDs (não 5 sites — preserva o modelo de dados, a semente determinística
  e os testes, e mantém a geografia real de BH/RMBH); a aba "Mapa vivo"
  (hexbins/arcos) não existe no WareTrack e foi mantida por decisão do
  projeto; não há editor de layout, cutaway de interior nem busca global
  (fora do escopo da v1); caminhões não têm letreiro de transportadora em
  canvas (a marca é VivaLog, única).
- **Acessibilidade**: todo 3D tem tabela alternativa; foco visível;
  `prefers-reduced-motion` respeitado; `lang="pt-BR"`.

## Segurança

Ver `SECURITY.md`. Resumo: sem segredos, sem backend, sem analytics;
parser de CSV com validação e higienização; Dependabot + Gitleaks no CI.

## Próximos passos / Roadmap

- **v2 — dados ao vivo:** conector para planilha/Google Sheets e webhook de
  rastreador GPS (posição real dos caminhões em vez de simulação).
- **v2 — alertas:** regras de alerta (região crítica, CD sobrecarregado)
  com notificação no navegador e registro de eventos.
- **v2 — rotas reais:** roteamento por vias (OSRM/Valhalla) em vez de
  interpolação reta entre origem e destino.
- **v2 — multi-dia:** comparar dias (ontem vs. hoje) e tendência semanal.
- **v2 — exportação:** exportar o relatório do dia (PDF/CSV) e o recorte
  por região.
- **v2 — WebXR:** entrar na cena 3D com headset (o caminho do 3D Tech
  Stack Visualizer).
