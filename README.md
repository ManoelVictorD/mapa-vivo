# VivaLog (mapa-vivo) — Torre de controle logística 3D em tempo real

[![CI](https://github.com/ManoelVictorD/mapa-vivo/actions/workflows/ci.yml/badge.svg)](https://github.com/ManoelVictorD/mapa-vivo/actions/workflows/ci.yml)
[![Deploy GitHub Pages](https://github.com/ManoelVictorD/mapa-vivo/actions/workflows/pages.yml/badge.svg)](https://github.com/ManoelVictorD/mapa-vivo/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-teal.svg)](LICENSE)

**Ao vivo:** https://manoelvictord.github.io/mapa-vivo/

Uma torre de controle logística em tempo real, no navegador: a peça central é
uma **cena 3D estilo jogo de estratégia** — armazéns, caminhões, docas e
empilhadeiras como objetos clicáveis, com a simulação correndo ao vivo
(um caminhão sai → a carga e o estoque atualizam na hora). Ao lado, o
**mapa vivo** mostra cada entrega como um arco animado e a densidade como
hexágonos 3D, com um controle de tempo para rebobinar o dia inteiro.
A marca é **VivaLog** — nome fictício, criado para esta reconstrução.

> **Inspiração de design:** o WareTrack — projeto privado de
> [Enricho Alkalas](https://enrichoalkalas.my.id/portfolio/warehouse-3d),
> divulgado por [Valter Perez](https://www.linkedin.com/posts/valter-perez-50283b253_inteligenciaartificial-transformacaodigital-ugcPost-7531355722434080768-8ccu/)
> no LinkedIn. Não há código-fonte público do WareTrack para copiar: o
> visual (tema claro pastel "clay", azul `#2f5bea`, HUD de vidro fosco) foi
> reconstruído a partir do que é visível/documentado — o vídeo e o post do
> LinkedIn e a página de portfólio do autor (arquitetura: tick 10 Hz com
> FSMs, store única, geometria instanciada) — com nome fictício de empresa.
> Os tokens exatos vivem em `src/lib/theme.ts` e são cobertos por testes.

## A dor (validada — 6 perguntas)

1. **Quem sofre?** Pequenas empresas de logística, entregas e e-commerces
   no Brasil.
2. **O que dói?** Não enxergam a operação geograficamente em tempo real —
   recebem planilhas e relatórios estáticos.
3. **Quando dói?** Todo dia, o dia inteiro — e o gargalo só aparece quando
   o cliente reclama.
4. **Quanto custa?** Atraso descoberto tarde = reentrega, multa, cliente
   perdido e CD sobrecarregado sem ninguém ver.
5. **O que existe hoje?** BI plano e estático (o mapa do Power BI não tem
   arcos 3D, hexbin 3D nem scrubber de tempo) e TMS caros, fora do alcance
   da pequena operação.
6. **Por que o nosso ganha?** Mapa 3D vivo, gratuito e aberto: você voa
   sobre a operação, clica no objeto e vê o status — e carrega o seu
   próprio CSV.

## O que a v1 faz

- **Pátio 3D (React Three Fiber):** 4 CDs de BH/RMBH, 12 caminhões, docas e
  empilhadeiras — tudo clicável, com painel de status por objeto. A altura
  do armazém é o estoque. Caminhões saem, rodam, descarregam e voltam; a
  cena e as cargas atualizam ao vivo. Visual "clay" claro: paredes brancas,
  telhado azul, vias periwinkle, empilhadeiras amarelas, sombras suaves
  (FOV 28, NeutralToneMapping 1.2 — como o WareTrack).
- **Mapa vivo (deck.gl):** arcos animados origem → destino
  (azul na origem, âmbar no prazo, vermelho atrasado) + hexbin 3D (a altura é o volume),
  sobre basemap claro Esri Light Gray Canvas (sem chave).
- **HUD de vidro fosco:** topbar 66px (marca, visão, controle de tempo,
  Live, saúde, dados), cartões de KPI, painel de detalhes (336px), tracker
  de entrega (5 passos), painel de frota (caminhões/regiões/docas) e
  controles do mapa — tudo sobre a cena em tela cheia.
- **Controle de tempo:** reproduz, pausa, acelera (1×/4×/16×) e rebobina o
  dia (06:00–22:00). Rebobinar reconstrói o estado do zero — determinístico.
- **KPIs por região:** prazo médio, atraso, custo, % no prazo — com status
  OK / Atenção / Crítico. Responde: *estamos bem? o que mudou? onde eu ajo?*
- **Gráficos ECharts:** entregas por hora + no prazo por região, com tabela
  alternativa em texto.
- **Seu CSV:** carregue suas entregas (formato em `public/data/deliveries.csv`
  ou baixe o exemplo no app). Tudo processado no navegador — nada é enviado.
- **Acessibilidade (WCAG 2.2):** tabela de dados alternativa para todo o 3D,
  foco visível, `prefers-reduced-motion`, `lang="pt-BR"`.

## Como rodar em 5 minutos

```bash
git clone https://github.com/ManoelVictorD/mapa-vivo.git
cd mapa-vivo
npm ci
npm test     # testes (Vitest)
npm run dev  # http://localhost:5173
npm run build
```

Requisitos: Node 24.24.0 ou mais novo.

## Dados

- **Exemplo:** 96 entregas sintéticas de BH/RMBH, geradas por semente
  determinística (`src/lib/data.ts`) — nenhum dado real de empresa, cliente
  ou pessoa. Arquivos em `public/data/` (`deliveries.csv`,
  `warehouses.geojson`).
- **Seu CSV:** colunas `id,origem,regiao,partida_prevista,chegada_prevista,
  carga_unidades,custo_brl`; horários `HH:MM`; região `centro | norte |
  sul | leste | oeste`; origem `cd-central | cd-norte | cd-sul | cd-oeste`.
  Limite: 5.000 linhas, 2 MB.

## Stack

React 19 + TypeScript + Vite · React Three Fiber + drei + Three.js ·
deck.gl (TileLayer com base Esri Light Gray Canvas, sem chave) · Apache ECharts ·
Vitest · GitHub Pages (deploy estático, custo zero).

## Testes

```bash
npm test
```

Testes versionados em `tests/`: simulação em tempo real (saída → estoque,
chegada → contadores, determinismo do replay), KPIs por região, hexbin,
tempo, importação de CSV, integridade dos dados sintéticos e o tema
VivaLog/WareTrack (`theme.test.ts` — hex exatos da paleta, tokens de UI e
cores de status).

## Segurança

Ver [`SECURITY.md`](SECURITY.md). Resumo: sem segredos, sem backend, sem
analytics; CSV processado só no navegador, com validação e higienização;
Dependabot semanal; Gitleaks no histórico completo no CI.

- **Canary token (A49):** tripwire de detecção — https://canarytokens.com/articles/images/q029myze3lpqunjxl1k7zrfw6/payments.js — se alguém acessar essa URL, um alerta vai para o e-mail de monitoramento do mantenedor.

## Arquitetura

Ver [`docs/architecture.md`](docs/architecture.md) — método em 4 passos,
decisões, trade-offs e roadmap (v2: dados ao vivo, alertas, rotas reais,
multi-dia, exportação, WebXR).

## Próximos passos / Roadmap

A v1 é a versão recomendada; as expansões abaixo já estão definidas e documentadas (sem promessa de prazo):

- **v2 — dados ao vivo** — conector para planilha/Google Sheets e webhook de rastreador GPS (posição real dos caminhões em vez de simulação).
- **v2 — alertas** — regras de alerta (região crítica, CD sobrecarregado) com notificação no navegador e registro de eventos.
- **v2 — rotas reais** — roteamento por vias (OSRM/Valhalla) em vez de interpolação reta entre origem e destino.
- **v2 — multi-dia** — comparar dias (ontem vs. hoje) e tendência semanal.
- **v2 — exportação** — exportar o relatório do dia (PDF/CSV) e o recorte por região.
- **v2 — WebXR** — entrar na cena 3D com headset.

Detalhes em [`docs/architecture.md`](docs/architecture.md).

## Licença

MIT — ver [`LICENSE`](LICENSE).




Matriz de camadas de testes (baseline A65): [docs/MATRIZ-TESTES.md](docs/MATRIZ-TESTES.md).

## Como usar

```bash
npm ci --ignore-scripts
npm run dev
```

Testes: rode a suíte do repositório antes de qualquer mudança (comando no `package.json`/CI). Contribuição: veja `CONTRIBUTING.md`.
