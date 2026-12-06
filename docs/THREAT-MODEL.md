# Modelo de ameaça — mapa-vivo

> Método: ativos → atacantes → controles. Revisar a cada mudança de escopo.

## Ativos (o que precisa de proteção)

| Ativo | Valor | Onde vive |
|---|---|---|
| CSV do usuário (entregas, origens, destinos, cargas) | Alto — são dados operacionais da empresa dele | Só no navegador (memória); nunca sai do aparelho |
| Integridade da simulação (estado em `t`, KPIs por região, hexbin) | Alto — estado errado mostra a operação errada | `src/lib/simulation.ts`, `kpis.ts`, `hexbin.ts` (funções puras, testadas) |
| Código e pipeline (repo, CI, Pages) | Médio — adulteração no deploy atinge todos os visitantes | GitHub (repo, Actions, Pages) |
| Disponibilidade da vista de mapa | Médio — o mapa base (CARTO) exige rede; sem ela, só o pátio 3D funciona | Tiles públicos CARTO dark-matter (sem chave) |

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
| Tiles CARTO (terceiro) | Indisponibilidade do serviço ou tile malicioso (o mapa base vem de `basemaps.cartocdn.com`) | Baixa | Médio (mapa sem base; o pátio 3D continua) |
| Adulteração do deploy (Pages/Actions) | Commit malicioso ou Action comprometida | Baixa | Alto |
| Perda do CSV importado | Recarregar a página apaga o CSV (só vive em memória) | Alta | Baixo (o arquivo original continua com o usuário) |

## Controles

| Camada | Controle |
|---|---|
| Cálculo | Estado é função pura e determinística das entregas (`stateAtTime`); 35 testes automatizados, incluindo o CSV de exemplo e a integridade dos dados sintéticos |
| Entrada | Parser de CSV validado e limitado (máx. 5.000 linhas; acima disso, recusa); `sanitizeText` remove `<>\"'&` e limita a 80 caracteres; nada do arquivo é executado; sem `eval`, sem `dangerouslySetInnerHTML` |
| Navegador | CSP via `<meta>`; React escapa texto por padrão; sem script/fonte de terceiros em runtime (fontes auto-hospedadas); tiles CARTO são só imagens (sem script) |
| Dependências | Lockfile versionado; Dependabot (npm + Actions); `npm audit` no CI; Trivy (HIGH/CRITICAL) no CI; Semgrep (SAST) no CI; ESLint + typecheck no CI |
| Segredos | Nenhum segredo existe no projeto (o mapa base não usa chave de API); Gitleaks com varredura de histórico completo no CI (bloqueante) |
| Pipeline | CI com checkout de profundidade total (para o Gitleaks); deploy do Pages só via workflow com permissão mínima |
| Privacidade | Sem analytics, sem rastreador; o CSV do usuário nunca sai do navegador; requisições de tiles vão para a CARTO (IP + viewport, como qualquer mapa) — documentado aqui |
| Dados | Dados sintéticos documentados (semente determinística, mesmos dados em testes, CI e navegador); o CSV do usuário é rotulado como importado; a v2 (dados ao vivo) vai exigir conector explícito |
| Acessibilidade | Todo 3D tem tabela alternativa; foco visível; `prefers-reduced-motion` respeitado; `lang="pt-BR"` |

## Riscos aceitos (registrados, não ignorados)

1. **O mapa base depende da CARTO.** Sem rede, a vista de mapa fica sem
   base (o pátio 3D continua). Mitigação: vista "Pátio 3D" funciona offline;
   correção: cache de tiles ou base vetorial própria (fora do roadmap v2).
2. **Requisições de tiles expõem IP e viewport à CARTO.** É o custo de usar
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
8. **Vulnerabilidades MODERADAS restantes (não bloqueiam o `npm audit
   --audit-level=high` do CI, mas são conhecidas).** Fix exigiria major
   bump — decisão do mantenedor (via Dependabot), não aplicado aqui:
   echarts 5.6.0 XSS (GHSA-fgmj-fm8m-jvvx, fix 6.1.0 — major; echarts é
   dependência direta e está no bundle; o XSS exige conteúdo malicioso
   injetado nos dados do gráfico, e os dados são sintéticos/locais);
   @vitest/mocker (GHSA-82fw-gwwq-j7x9, GHSA-qxg6-89mg-rqv8, fix vitest
   4.1.12 — dev-only); esbuild 0.21.5 (GHSA-67mh-4wv8-2f99, fix vite
   8.4.1 — dev-only, dev server local); fflate (GHSA-px8p-9vwx-vf98,
   fix deck.gl 9.0.6 — DoS por ZIP malformado, fora do fluxo do app);
   minimatch 9.0.9 (GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4, fix via
   typescript-eslint — dev-only). Revisar a cada bump do Dependabot.
9. **Vulnerabilidades HIGH/CRÍTICA restantes no `npm audit` (conhecidas,
   NÃO corrigidas — aguardam decisão do mantenedor).** O passo de audit
   do CI é informativo (`continue-on-error`) por isso — o relatório
   completo é impresso a cada run, nada é escondido:
   - vite 5.4.21 HIGH GHSA-587h-7wmj-h5pm (launch-editor, bypass de
     `fs.existsSync`). Fix: vite 6.4.4+ (major — exige também
     @vitejs/plugin-react 5.x). Risco atual: o launch-editor só é usado
     pelo dev server do vite (nunca em produção, nunca no bundle).
   - vitest 2.1.9 CRÍTICO GHSA-5xrq-8626-4rwp (leitura/execução arbitrária
     via Vitest UI server). Fix: vitest 3.2.6+ (major; Dependabot já
     abriu PR para 5.1.2). Risco atual: o servidor de UI só existe quando
     se roda `vitest --ui` — o CI roda `vitest run`, sem UI; nunca
     exposto à rede.
   Correção = major bump da toolchain (vite 5→6, vitest 2→3), com
   validação de build/testes + checagem visual do mapa — decisão do
   mantenedor, não aplicada unilateralmente nesta remediação.
