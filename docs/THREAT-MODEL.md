HTTP 200 — file docs/THREAT-MODEL.md (12402 bytes, sha 395b2d6a74a953df9bd27383adec6c6709da609a):
# Modelo de ameaça — mapa-vivo

> Método: ativos → atacantes → controles. Revisar a cada mudança de escopo.

## Ativos (o que precisa de proteção)

| Ativo | Valor | Onde vive |
|---|---|---|
| CSV do usuário (entregas, origens, destinos, cargas) | Alto — são dados operacionais da empresa dele | Só no navegador (memória); nunca sai do aparelho |
| Integridade da simulação (estado em `t`, KPIs por região, hexbin) | Alto — estado errado mostra a operação errada | `src/lib/simulation.ts`, `kpis.ts`, `hexbin.ts` (funções puras, testadas) |
| Código e pipeline (repo, CI, Pages) | Médio — adulteração no deploy atinge todos os visitantes | GitHub (repo, Actions, Pages) |
| Disponibilidade da vista de mapa | Médio — o mapa base (Esri Dark Gray Canvas) exige rede; sem ela, só o pátio 3D funciona | Tiles públicos Esri Dark Gray Canvas (sem chave) |

## O que NÃO existe aqui (e por quê isso é um controle)

Não há servidor, conta, login, senha, pagamento, nem persistência em nuvem.
Não há segredo no código, no log ou no histórico. O CSV do usuário nunca é
enviado a lugar nenhum. Essa ausência é deliberada: a maior parte das
superfícies de ataque de um SaaS comum simplesmente não existe neste projeto.

## Atacantes e cenários

| Atacante / cenário | Como atacaria | Probabilidade | Impacto |
|---|---|---|---|
| CSV malicioso (importação) | Arquivo CSV com linhas gigantes, campos com HTML/script, ou 100 mil linhas para travar o navegador | Média (é a principal entrada de dados) | Médio–alto (XSS local ou negação de uso) |
| XSS via conteúdo do CSV | Texto do CSV renderizado como HTML sem escapar | Baixa (React escapa por padrão; `sanitizeText` remove `<>\"'&`) | Alto |
| Simulação confundida com operação real (não é ataque) | Tratar os dados sintéticos (96 entregas, semente fixa) como se fossem a operação real da empresa | Média | Alto (decisão baseada em dado fictício) |
| Dependência comprometida (supply chain) | Código malicioso num pacote npm (deck.gl, three, echarts são pacotes grandes) | Baixa–média | Alto |
| Tiles Esri (terceiro) | Indisponibilidade do serviço ou tile malicioso (o mapa base vem de `server.arcgisonline.com`) | Baixa | Médio (mapa sem base; o pátio 3D continua) |
| Adulteração do deploy (Pages/Actions) | Commit malicioso ou Action comprometida | Baixa | Alto |
| Perda do CSV importado | Recarregar a página apaga o CSV (só vive em memória) | Alta | Baixo (o arquivo original continua com o usuário) |

## Controles

| Camada | Controle |
|---|---|
| Cálculo | Estado é função pura e determinística das entregas (`stateAtTime`); 42 testes automatizados, incluindo o CSV de exemplo, a integridade dos dados sintéticos e o tema VivaLog/WareTrack (`tests/theme.test.ts`) |
| Entrada | Parser de CSV validado e limitado (máx. 5.000 linhas; acima disso, recusa); `sanitizeText` remove `<>\"'&` e limita a 80 caracteres; nada do arquivo é executado; sem `eval`, sem `dangerouslySetInnerHTML` |
| Navegador | CSP via `<meta>`; React escapa texto por padrão; sem script/fonte de terceiros em runtime (fontes auto-hospedadas); tiles Esri são só imagens (sem script) |
| Dependências | Lockfile versionado; Dependabot (npm + Actions); `npm audit` no CI; Trivy (HIGH/CRITICAL) no CI; Semgrep (SAST) no CI; ESLint + typecheck no CI |
| Segredos | Nenhum segredo existe no projeto (o mapa base não usa chave de API); Gitleaks com varredura de histórico completo no CI (bloqueante) |
| Pipeline | CI com checkout de profundidade total (para o Gitleaks); deploy do Pages só via workflow com permissão mínima; branch `main` protegida (status checks obrigatórios do CI — testes+build, Gitleaks, Trivy, Semgrep, CodeQL — sem exigência de PR; force-push e deleção bloqueados) |
| Privacidade | Sem analytics, sem rastreador; o CSV do usuário nunca sai do navegador; requisições de tiles vão para a Esri (IP + viewport, como qualquer mapa) — documentado aqui |
| Dados | Dados sintéticos documentados (semente determinística, mesmos dados em testes, CI e navegador); o CSV do usuário é rotulado como importado; a v2 (dados ao vivo) vai exigir conector explícito |
| Acessibilidade | Todo 3D tem tabela alternativa; foco visível; `prefers-reduced-motion` respeitado; `lang="pt-BR"` |

### Sondagem silenciosa do repositório — canary token (A49)

- **A49 (canary tokens):** PLANTADA 11/12 — URL: https://canarytokens.com/articles/images/q029myze3lpqunjxl1k7zrfw6/payments.js, alerta para victorduarterabelo@gmail.com (tipo URL, nunca credencial). Se a URL for acessada, um alerta vai para o e-mail de monitoramento.

## Riscos aceitos (registrados, não ignorados)

1. **O mapa base depende da Esri.** Sem rede, a vista de mapa fica sem
   base (o pátio 3D continua). Mitigação: vista "Pátio 3D" funciona offline;
   correção: cache de tiles ou base vetorial própria (fora do roadmap v2).
2. **Requisições de tiles expõem IP e viewport à Esri.** É o custo de usar
   tiles públicos gratuitos. Mitigação: documentado aqui e no README;
   correção: hospedar os próprios tiles (fora do escopo).
3. **Dados sintéticos podem ser confundidos com reais.** Mitigação: os dados
   são documentados como sintéticos no README e na arquitetura; a v2
   (dados ao vivo) deixa explícito o que é simulado e o que é real.
4. **Trivy/Semgrep só cobrem vulnerabilidades conhecidas.** Zero-day em
   dependência não é detectado. Mitigação: Dependabot contínuo; deck.gl e
   three são dependências grandes e auditadas pela comunidade.
5. **tinypool 1.1.1 (via vitest) tinha 2 RCEs críticos (GHSA-5gmw-xhrv-c9v3,
   GHSA-85c8-ppgw-ccpr).** CORRIGIDO, não aceito: `overrides` no
   `package.json` fixa tinypool em 2.2.0 (primeira versão com o fix das
   duas). É dependência dev-only (runner de testes, nunca vai para o
   bundle nem é exposta à rede). Verificado: 35/35 testes, lint, typecheck
   e build passam com o override. Se o vitest for atualizado para 4.x/5.x
   no futuro, o override pode ser removido.
6. **maplibre-gl 4.7.1 tinha XSS crítico (GHSA-jrc7-96c5-q579).** CORRIGIDO:
   `overrides` fixa maplibre-gl em 5.24.1 (primeira versão com o fix).
   O deck.gl aceita `^4.5.1 || ^5.0.0 || ^6.0.0`, então 5.24.1 é
   compatível por declaração do próprio deck.gl. Verificado: testes, lint,
   typecheck e build passam.
7. **image-size 0.7.4 tinha DoS alto (GHSA-w3rx-r6r6-pgpr).** CORRIGIDO:
   `overrides` fixa image-size em 2.0.3 (primeira versão com o fix). O
   único consumidor é o CLI do texture-compressor (`getImageSize(path)`,
   ferramenta offline — não vai para o bundle do navegador e não é
   invocado por nenhum script do projeto); a chamada `imageSize(path)` é
   compatível com a 2.x. Verificado: testes, lint, typecheck e build
   passam; o bundle não contém image-size.
8. **Vulnerabilidades MODERADAS — REVISADO em 06/12/2026 (pente fino
   final).** O item acima estava desatualizado; estado atual (lockfile):
   - echarts 5.6.0 XSS (GHSA-fgmj-fm8m-jvvx) — **CORRIGIDO**: echarts 6.1.0.
   - @vitest/mocker (GHSA-82fw-gwwq-j7x9, GHSA-qxg6-89mg-rqv8) — **CORRIGIDO**:
     vitest 5.1.2.
   - esbuild 0.21.5 (GHSA-67mh-4wv8-2f99) — **CORRIGIDO**: vite 8.4.1
     (esbuild 0.25.12).
   - minimatch 9.0.9 (GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4) — **CORRIGIDO**:
     minimatch 11.0.10.
   - fflate (GHSA-px8p-9vwx-vf98, MEDIUM, DoS por ZIP64 malformado) —
     **CORRIGIDO no pente fino**: override direcionado em
     `@loaders.gl/compression` fixa fflate em 0.7.5 (primeira versão com o
     fix; o deck.gl 9.0.35 ainda puxava 0.7.4). O three-stdlib mantém seu
     fflate 0.6.11 aninhado (fora da faixa vulnerável >= 0.7.0 < 0.7.5).
     Exposição em runtime: nula — o app não descompacta ZIP (o CSV do usuário
     é texto); o fflate vive no bundle via loaders.gl. Verificado: alerta #2
     do Dependabot fecha após o push do lockfile; CI verde.
   Nenhum advisory MEDIUM/LOW aberto restante. Revisar a cada bump do Dependabot.
9. **Vulnerabilidades HIGH/CRÍTICA — CORRIGIDAS em 06/12/2026 (major bump).** Correção de texto (pente fino 2026-12-06): a frase anterior dizia que o passo de audit do CI era "informativo (`continue-on-error`)" — **incorreta**. O `ci.yml` atual roda `npm audit --audit-level=high` como passo bloqueante, sem `continue-on-error` (verificado por leitura do workflow em 06/12/2026); `npm audit --audit-level=high` no CI: exit 0 (zero high/critical). O relatório completo do audit aparece no log de cada run.
   - vite 5.4.21 HIGH GHSA-587h-7wmj-h5pm (launch-editor, bypass de
     `fs.existsSync`). **CORRIGIDO:** vite 6.4.6 (commit d9219a0, CI run 47650394136 verde).
   - vitest 2.1.9 CRÍTICO GHSA-5xrq-8626-4rwp (leitura/execução arbitrária
     via Vitest UI server). **CORRIGIDO:** vitest 3.2.7 (commit d9219a0, CI run 47650394136 verde).
   Também atualizado: @vitejs/plugin-react 4.7.0 → 5.2.0; esbuild 0.21.5 → 0.25.12 (via vite 6); tinypool 2.2.0 (override mantido). Nenhuma mudança de código ou config foi necessária; build, lint, typecheck e 35/35 testes passam. `npm audit --audit-level=high` no CI: exit 0 (zero high/critical). O PR do Dependabot para vitest 5.1.2 (versão errada) não foi usado.

## Conformidade — baseline v2.1 (pente fino final 2026-12-06)

Verificação item a item (A1–A28 + §3) em 2026-12-06. Itens com
ressalva documentada abaixo; o restante passa sem ressalva.

- **Scorecard (A18):** workflow verde; checks abaixo de 10 em 06/12/2026:
  - Maintained 0 — repositório criado há menos de 90 dias; resolve sozinho com o tempo.
  - CodeReview 0 — 0 changesets aprovados por revisão; por decisão (A15: sem exigência de PR, para não quebrar push via API/bot).
  - Fuzzing 0 — N/A: site estático, sem alvo fuzzável (sem servidor nem parser de rede).
  - CIIBestPractices 0 — selo OpenSSF Best Practices não solicitado (P2, processo externo; avaliar depois).
  - PinnedDependencies 8 — `pip install semgrep` sem hash (o Scorecard exige hash); todas as Actions estão fixadas por SHA (A17). Melhoria P2: avaliar instalação do Semgrep com hash.
  - SAST 9 — 15 de 19 commits cobertos por SAST (commits anteriores à entrada do SAST); sobe sozinho com novos commits.
  - Vulnerabilities 9 — 1 advisory MEDIUM (fflate, item 8 acima — corrigido no pente fino); sobe quando o alerta fechar.
- **SBOM (A25):** desde 2026-12-07 o CI tem o job `sbom` (CycloneDX,
  artefato `sbom-cyclonedx`, retenção de 90 dias) a cada push/PR no
  `main`. Sem releases no GitHub — o deploy é o build do Pages a
  partir do lockfile versionado. O SBOM do artefato publicado é o do
  job de CI, não um anexo de release.
- **Plano de incidente (A26):** `docs/INCIDENT-RESPONSE.md` (criado em
  2026-12-07, correção da auditoria baseline v2.3). A seção "Resposta a
  incidente" do `SECURITY.md` continua existindo.
- **Domínio (A27):** N/A — o projeto não tem domínio próprio (publicado
  no subdomínio padrão do GitHub Pages).
- **Monitoramento (A28):** workflow `.github/workflows/uptime.yml`
  (diário, 07:00 BRT) verifica HTTP 200 do site publicado; falha do run
  notifica o dono do repositório. Alertas do GitHub (Dependabot, code
  scanning, secret scanning) ativos.
- **Padrões não-provedor + validity checks (A5):** tentativa de habilitar
  via API em 06/12/2026 retornou HTTP 200 sem alterar os status
  (continuam `disabled`) — não há padrão customizado definido, então não
  há o que verificar; reavaliar via interface do GitHub se um padrão
  customizado for criado.

## Correções 2026-12-07 (auditoria baseline v2.3)

- **A34 (`actions.lock`):** lockfile gerado + job `lockfile` no CI
  (`gh actions-lock --verify`).
- **A21 (teste adversário):** `docs/TESTE-ADVERSARIO.md` + suíte
  `tests/adversario.test.ts` (15 vetores). Achados reais e corrigidos:
  `advanceTo(state, Infinity)` travava a aba para sempre (teto de um
  dia operacional inteiro em `src/lib/simulation.ts`);
  `minutesToClock`/`dayProgress`/`formatDuration` com NaN/Infinity
  devolviam `"NaN:NaN"`/NaN para a tela (guardas de valor finito em
  `src/lib/time.ts`).
- **zizmor:** `zizmor .github/workflows/` limpo em 2026-12-07 (job
  `zizmor` no CI); corrigidos `artipacked` (`persist-credentials: false`
  em todos os checkouts) e `excessive-permissions` do `pages.yml`
  (escritas movidas para o job `deploy`).
- **Scorecard — SASTID (detecção desatualizada):** o check fica
  abaixo de 10, mas Semgrep e CodeQL rodam com SARIF no CI e estão
  verdes — a detecção do Scorecard não reconhece o setup atual.
- **Dependabot:** 0 alertas abertos (verificado 2026-12-07).

