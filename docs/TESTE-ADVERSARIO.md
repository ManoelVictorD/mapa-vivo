# Teste adversário — mapa-vivo (baseline A21)

Vetores tentados contra a importação de CSV (`src/lib/csv.ts`), as
utilidades de tempo (`src/lib/time.ts`), a simulação
(`src/lib/simulation.ts`) e os KPIs (`src/lib/kpis.ts`). Executados de
verdade em `tests/adversario.test.ts` (`npm test`).

## Resultado

**15 vetores, 15 passam.** 4 deles só passam depois das correções de
2026-12-07 (falhavam no código original — verificado por sondas antes
da correção: `advanceTo(Infinity)` travava o processo; `minutesToClock(NaN)`
devolvia `"NaN:NaN"`; `dayProgress(NaN)` devolvia NaN;
`formatDuration(NaN)` devolvia `"NaN h NaN min"`).

## Vetores e resultados

| # | Vetor | Resultado |
|---|---|---|
| 1 | HTML no id do CSV (`<script>alert(1)</script>`) | **TRATADO** — `sanitizeText` remove `< > " ' &`; a linha entra higienizada, sem marcação |
| 2 | HTML na origem | **REJEITADO** — após higienizar, a origem não está na lista de CDs |
| 3 | Id `__proto__` (duas linhas) | **TRATADO** — vira id normal; o segundo é rejeitado como duplicado; sem poluição de protótipo |
| 4 | Texto gigante no id | **TRATADO** — cortado em 80 caracteres |
| 5 | Carga/custo 0, negativo, acima do teto, `1e999`, texto | **REJEITADO** — linha descartada com erro |
| 6 | Horários `25:99`, `7:30`, `07:30:00`, `abc`, `24:00`; chegada ≤ partida | **REJEITADO** — `clockToMinutes` exige `HH:MM` estrito (`00:00`–`23:59`) |
| 7 | Região/origem desconhecidas; `CENTRO` maiúsculo | **REJEITADO / ACEITO** — desconhecidas rejeitadas; maiúsculo é normalizado e aceito |
| 8 | Separador `;`, arquivo vazio, cabeçalho incompleto, coluna `__proto__` | **TRATADO / REJEITADO** — `;` funciona; vazio e cabeçalho incompleto rejeitados |
| 9 | 5.001 linhas | **REJEITADO** — arquivo inteiro descartado, nenhuma entrega entra |
| 10 | `advanceTo(Infinity)` | **BLOQUEADO (corrigido)** — antes travava a aba para sempre (loop infinito); agora o avanço é travado em um dia operacional inteiro e retorna |
| 11 | `stateAtTime(NaN/Infinity/−100)` | **TRATADO** — estado finito, nunca antes das 06:00 |
| 12 | `minutesToClock`/`dayProgress`/`formatDuration` com NaN/Infinity | **BLOQUEADO (corrigido)** — antes devolviam `"NaN:NaN"`/NaN/`"NaN h NaN min"` para a tela; agora devolvem `00:00`/`0`/`0 min` |
| 13 | Atraso planejado de id `__proto__` | **TRATADO** — finito e determinístico (0) |
| 14 | KPIs com zero entregas | **TRATADO** — `onTimePct` 100, médias 0, nenhum NaN |
| 15 | CSV válido → simulação → KPIs | **ACEITO** — fluxo completo sem NaN |

## Notas

- Não há exportação de CSV no app (só o download do CSV de exemplo,
  fixo) — injeção de fórmula (`=`, `+`, `-`, `@` no id) não tem
  sumidouro aqui; o id fica como dado e é exibido pelo React (que
  escapa texto). Por isso o vetor de fórmula não é um achado.
- Não há `innerHTML` nem `dangerouslySetInnerHTML` no `src/` — toda
  renderização passa pelo React/DOM com escape.
- `warehouseById` e `regionById` lançam exceção para id desconhecido
  (falha fechada, não dado errado) — os ids que chegam lá vêm de listas
  fixas ou do CSV já validado.
