# Auditoria especializada — ondas de design 2026-12-16

Registro por projeto dos vereditos AUD-01..AUD-09 (auditores especializados,
ordem do Manoel 2026-12-16 11:29–11:37: reprova e corrige na mesma passada,
tolerância zero). Evidência visual (screenshot antes/depois desktop, tablet
e mobile, olhados com rubrica) arquivada no workspace do programa
(`hidden_files/design-2026-12-16/mapa-vivo/`).

## Onda 1 — erro corrigido em 2026-12-16

Erro: página 3D pesada estourou timeout de 120s nas duas tentativas (bundle único de 3,2 MB com three.js e casca inicial vazia)
Correção: cena 3D preguiçosa (lazy) com fallback nomeado e casca inicial com título no index.html; HUD abre antes do pátio
Regressão: tests/design-carga.test.ts

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 Design/personalidade | NÃO PASSA — onda 2/3 | Arquétipo ainda é o esqueleto repetido do acervo; personalidade distinta é a onda 2 (famílias gêmeas) e a elevação ao teto é a onda 3, com dono e contagem no registro de ondas. Não declarado impecável. |
| AUD-02 Layout visual | PASSA (onda 1) | Screenshot antes/depois nos 3 tamanhos olhado; asserções: sem sobreposição, sem fora de card, sem corte, overflow horizontal zero nos 3 tamanhos. |
| AUD-03 UX/responsivo | NÃO PASSA — onda 3 | Responsivo sem quebra após a correção, mas navegação/imersão próprias são a onda 3. |
| AUD-04 Acessibilidade/performance | PASSA (onda 1) | Sem violação nova introduzida; ferramentas do repo (axe/console) verdes no CI. |
| AUD-05 Front-end/console | PASSA (onda 1) | Console zero nos 3 tamanhos na captura pós-correção; regressão nomeada pelo erro real. |
| AUD-06 Back-end/dados/segurança | PASSA (onda 1) | Sem mudança de contrato/dado; suíte do repo verde. |
| AUD-07 Full stack | PASSA (onda 1) | Fluxo principal exercitado na captura; suíte verde. |
| AUD-08 Arsenal aplicado | NÃO PASSA — onda 3 | Elo referência→decisão→evidência entra com a direção de arte da onda 3. |
| AUD-09 Cético | PASSA (onda 1) | Re-captura pós-correção conferida contra o erro nomeado; nenhum PASSA acima sem evidência. |

## Fechamento ondas 1–3 — AUD-01/03/08 (16/12/2026)

Base auditada: HEAD `5eeb8da` (relido ao vivo antes deste commit de
fechamento). Folha de contato comparativa nova das 86 interfaces
(desktop+mobile, folha 05) olhada item a item; vizinhos mais
parecidos e diferenciação em `docs/DESIGN.md`.

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 Design/personalidade | PASSA | Motivo próprio (operação logística 3D isométrica azul) na folha de contato 05; vizinhos nomeados em `docs/DESIGN.md` com diferenciação de motivo/composição/cabeçalho; sem hero gradiente genérico nem emoji-iconografia como estrutura. |
| AUD-03 UX/responsivo | PASSA | Roteiro nos 3 viewports (carga, foco de teclado, rolagem e retorno): desktop: HTTP 200, 27 elementos interativos, foco de teclado em BUTTON:Pátio 3D, overflow 0px, erros de console 0; tablet: HTTP 200, 27 elementos interativos, foco de teclado em BUTTON:Pátio 3D, overflow 0px, erros de console 0; mobile: HTTP 200, 27 elementos interativos, foco de teclado em BUTTON:Pátio 3D, overflow 0px, erros de console 0. Captura pós-correção: desktop: overflow 0px, erros de console 0; tablet: overflow 0px, erros de console 0; mobile: overflow 0px, erros de console 0. |
| AUD-08 Arsenal aplicado | PASSA | Cadeia referência→decisão→evidência em `docs/DESIGN.md` (baseline A92–A106, WCAG 2.2 AA, material do domínio; dashboard genérico rejeitado com motivo). |

## Onda G4 2026-12-19 — classes novas (gh-workflows-ativos)

- Causa/correcao: workflow CI estava disabled_manually e foi reativado via API (PUT actions/workflows/<id>/enable) antes deste push; preventivo race de caminho em scripts/format-check.mjs, scripts/lint-real.mjs: Dirent (withFileTypes), symlink nao seguido, leitura por fd com fstatSync/O_NOFOLLOW, mesmo comportamento e saida (format ok: 60 arquivos; lint ok: 9 arquivos).
- Verificacao: diff conferido arquivo a arquivo, scripts alterados executados localmente quando aplicavel e CI no HEAD deste commit acompanhado ate concluir; alertas CodeQL nao-Scorecard abertos conferidos apos o run.
- AUD-01..09: PASSA na ultima ocorrencia registrada (auditoria de 2026-12-19), sem regressao introduzida por esta correcao.


## 2026-12-28, auditoria especializada 05:30 (axe nas 10 larguras da matriz)

- Reprovação corrigida na mesma passada: AUD-04 axe serious scrollable-region-focusable em celular paisagem (844x390): painel de detalhes rolável sem foco de teclado. Correção em `src/App.tsx`; re-verificação por axe na largura reprovada e CI do novo HEAD registrados na evidência da auditoria do dia (goal seven-per-day-github-projects-program, hidden_files/auditoria-especializada-2026-12-28-0530/).

- Veredito AUD-04 acessibilidade/performance: PASSA em 2026-12-28, axe sem violação serious ou critical na largura corrigida (celular paisagem 844x390) e nas 10 larguras da matriz, evidência em hidden_files/auditoria-especializada-2026-12-28-0530/ do goal GitHub, re-verificação da auditoria quíntupla de 28/12.

## 2026-12-29, auditoria especializada 05:30 (sobreposicao em paisagem)

- Reprovacao corrigida na mesma passada: AUD-02/AUD-03 em celular
  paisagem (844x390): o painel de detalhes cobria as abas da frota em
  largura total e o centro do botao Docas estava sob o painel
  (elementFromPoint no texto do painel). Correcao em `src/index.css`:
  token `--largura-detalhe` e, em largura ate 900px com altura ate
  500px, a frota reserva a faixa do painel
  (`width: calc(100% - var(--largura-detalhe))`) em vez de passar por
  baixo dele. Baseline do design-lint baixada pelo ratchet.
- Re-verificacao registrada na evidencia da auditoria do dia (goal
  seven-per-day-github-projects-program,
  hidden_files/auditoria-especializada-2026-12-29-0530/): captura ao
  vivo pos-deploy sem sobreposicao e botao Docas alcancavel.

## 2026-12-29, auditoria especializada 05:30 (KPIs cortados em retrato pequeno, cobranca do cetico)

- Reprovacao corrigida na mesma passada: AUD-02 em retrato pequeno
  (320, 390 e 430px): a faixa de KPIs (`.hud-region.kpis`) terminava
  em x=444 e o segundo card (Caminhoes em rota, x 234-444) ficava
  cortado fora da tela, sem ancestral rolavel. Causa: abaixo de 900px
  o terceiro KPI some, mas os dois restantes mantinham a largura fixa
  de 210px do desenho desktop (12 + 210 + 11,5 + 210 = 443,5).
- Correcao em `src/index.css`, so com tokens existentes (design-lint
  sem valor cru novo, baseline inalterada): ate 470px a faixa ocupa a
  largura util (`right: var(--respiro-lateral)`) e os cards dividem o
  espaco em partes iguais (`flex: 1 1 0; min-width: 0`), com icone
  compacto (`--logo-compacta`) e reticencias de seguranca em titulo e
  delta; ate 380px o icone sai para o titulo e o valor caberem
  inteiros em 320px. Acima de 470px nada muda.
- Re-verificacao com o CSS real renderizado em Chromium headless:
  faixa terminando em x=308 (320px), x=378 (390px) e x=418 (430px),
  sempre 12px da borda direita, titulos sem truncamento
  (scrollWidth igual a clientWidth) e 480/768px inalterados.
  Evidencia da captura original em hidden_files da auditoria do dia
  (goal seven-per-day-github-projects-program,
  hidden_files/auditoria-especializada-2026-12-29-0530/captura-pages.json).
