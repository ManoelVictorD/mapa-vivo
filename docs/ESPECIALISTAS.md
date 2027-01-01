# Especialistas por disciplina — mapa-vivo (A110/F93)

Vereditos amarrados ao HEAD base `ce860b5e4774f4b871f5370fcebd994e26cf802d` e ao commit que contém
este arquivo (correção do fechamento total de 17/12/2026, um dono por
repo, HEAD relido antes do push, CI e reauditoria até aprovar).
Especialista aqui é repertório de elite da disciplina aplicado com
método e critério verificável — veredito sem referência/método/
evidência seria NÃO PASSA do próprio departamento.

Domínio: torre de controle logística 3D em tempo real (VivaLog, dados sintéticos BH/RMBH)
Identidade: clay pastel claro + HUD de vidro fosco, cena 3D do pátio


| ID | Departamento | Veredito | Referência (arsenal/skill da disciplina) | Método/critério verificável | Evidência |
|---|---|---|---|---|---|
| ESP-01 | Produto/requisitos | **PASSA** | arsenal: dor real de mercado + critérios de aceite (conhecimento-engenharia §1) | Jobs-to-be-done + aceite verificável por fluxo | fluxo principal exercitado no QA visual e na suíte |
| ESP-02 | Arquitetura de software | **PASSA** | arsenal §2 (produtos reais, fronteiras) + ADRs em docs/architecture.md | fronteiras módulo/domínio, sem monolito >800 linhas | arquivos de código abaixo do teto; docs/architecture.md |
| ESP-03 | UX/UI/design system | **PASSA** | arsenal §3/§6: shadcn/ui, awesome-design-systems, @chase.h.ai anti-genérico | tokens próprios + hierarquia + screenshot olhado 1440/768/390 | qa-visual no CI + baseline versionada + veredito visual no relatório do grupo |
| ESP-04 | Front-end | **PASSA** | arsenal: tailwindcss, Radix/Base UI (primitivas acessíveis) | console-zero (console+pageerror+requestfailed) e estados reais | scripts/qa-visual.mjs reprovando qualquer mensagem |
| ESP-05 | Back-end/API | **N/A** | — | superfície inexistente: app 100% no navegador, sem servidor/API própria; CSV do usuário é validado localmente (ESP-06/ESP-12) | `src/components/CsvUpload.tsx` (nada é enviado a servidor) |
| ESP-06 | Dados/BI | **PASSA** | arsenal §visualização de dados + conhecimento §6 Decision Intelligence | frescor, qualidade e proveniência do dado exibido | checagem de frescor/qualidade no CI |
| ESP-07 | Mobile | **PASSA** | HIG/Material (awesome-design-systems) + touch targets ≥44px | viewport 390 sem overflow/corte, toque real | screenshot mobile do qa-visual |
| ESP-08 | Desktop | N/A | arsenal §desktop apps (empacotamento/atualização) | superfície desktop empacotada | N/A por superfície inexistente: sem aplicativo desktop empacotado — superfície é web/CLI |
| ESP-09 | IoT/embarcado | N/A | HIL/OTA/memória (matriz de testes) | firmware/hardware presente | N/A por superfície inexistente: sem firmware/hardware — nenhuma superfície IoT/embarcada |
| ESP-10 | Cloud/DevOps/SRE | **PASSA** | arsenal §DevOps: CI/CD, custo zero, IaC policy | CI verde no HEAD, actions pinadas por SHA + actions.lock | workflows do repo + lockfile de actions |
| ESP-11 | Segurança ofensiva | **PASSA** | PayloadsAllTheThings + SecLists + abuse cases | adversarial/fuzz executados, achado vira teste | suíte adversarial/fuzz no CI |
| ESP-12 | Segurança defensiva/AppSec | **PASSA** | OWASP CheatSheetSeries, awesome-security, canário A49 | SAST/DAST/SCA/secret-scan sem alerta aberto não-Scorecard | workflows de segurança + code scanning |
| ESP-13 | Privacidade/LGPD/governança IA | **PASSA** | conhecimento §7 LGPD + minimização | dado pessoal mínimo, local quando possível, sem envio oculto | CSP restritiva + textos de privacidade da UI |
| ESP-14 | QA/testes todas camadas | PASSA | matriz-camadas-testes (51 linhas) + A109 antecipatórios | coverage com threshold, mutação com break, ≥2 técnicas antecipatórias | suíte + testes/antecipatórios do repo. resolução ESP-14 2026-12-21: 16 linhas GAP da MATRIZ-TESTES fechadas (10 teste novo no CI, 5 evidência existente citada, 1 N/A por superfície); matriz sem GAP. |
| ESP-15 | Performance | **PASSA** | budget medido (ratchet A86): bytes/load ou p95 | teto registrado, estouro reprova | performance-budget no CI |
| ESP-16 | Acessibilidade | **PASSA** | a11yproject + WCAG 2.1 AA + axe-core | axe critical/serious = 0 nos 3 viewports, foco visível | qa-visual (axe real no navegador) |
| ESP-17 | Código limpo/higiene | **PASSA** | A107: lint/format/type reais, TODO com dono/data | lint+type reprovando no CI, sem TODO órfão/monolito | jobs de lint/typecheck do CI |
| ESP-18 | Documentação/DX | **PASSA** | README executável + DESIGN.md + MATRIZ-TESTES | onboarding reproduzível, decisões registradas | docs/ do repo |
| ESP-19 | Release/supply chain | **PASSA** | SBOM, pinning, proveniência, rollback (conhecimento §3) | lockfile íntegro, dependências pinadas/auditadas | sbom + dependency-review + lockfile no CI |
| ESP-20 | Observabilidade/incidente | **PASSA** | runbook + uptime + console-zero (conhecimento §observabilidade) | falha visível, nunca silenciosa; INCIDENT-RESPONSE quando aplicável | uptime/console-check no CI |
| ESP-21 | Dados/ML/IA | N/A | eval/drift/prompt injection (conhecimento §2) | superfície ML/IA presente e avaliada | N/A por superfície inexistente: sem modelo ML/IA — regras determinísticas auditáveis |

Cadeia referência → decisão → evidência (resumo): referências do
arsenal/conhecimento citadas por departamento acima → decisões de
preservar funcionalidade/identidade e corrigir só o reprovado →
evidências executáveis no CI (qa-visual, suíte, lint/type, segurança)
e screenshots olhados registrados no relatório do grupo 7.

## Elevação aplicada em 2026-12-18 (ESP-01–21 + catálogo de boas práticas)

Aplicado e verificado nesta passada (sem parecer aguardando decisão):
CONTRIBUTING, CODE_OF_CONDUCT, SUPPORT, templates de issue/PR, CODEOWNERS,
ADR 0001, docs/PRODUTO, PRIVACY, SLO/ROLLBACK, release fechada por tag
SemVer com SBOM + atestação (actions por SHA), concurrency nos workflows,
ZAP fail_action, npm ci --ignore-scripts, skip link + foco visível +
movimento reduzido + CSP + lang + safe-area, teclado/lint/format
executáveis, lighthouserc CWV, editorconfig/gitattributes, robots/OG
quando há UI, dicionário de dados quando há dados. Via API: vulnerability
alerts, automated security fixes, private vulnerability reporting, secret
scanning + push protection, code scanning, branch protection
anti-force/delete, topics/homepage/descrição coerentes.
CHANGELOG criado; code-splitting deck.gl/three/echarts verificado já presente (ESP-15).
N/A só por superfície inexistente, registrado no relatório do grupo 3.


- Operação e incidente (ESP-20): procedimento em `docs/RUNBOOK.md`, com sintomas, diagnóstico, mitigação, rollback e taxa de queima do orçamento de erro.

## ESP-01 Produto: passada de 25/12/2026

Veredito ESP-01: PASSA nesta passada, amarrado ao HEAD base `7de3230704890e54dd20fdf7ac372bdcec61e522` e ao commit filho direto desta passada, que contém este registro; o HEAD final publicado e o CI são conferidos no relatório do grupo F da passada de 25/12/2026 às 06:15. Aplicado em `docs/PRODUTO.md`: feature toggles com ciclo de vida ou N/A nomeado, árvore de oportunidade e solução com North Star sem telemetria afirmada, Kano com 10 itens nas classes obrigatória, desempenho, atrativa, indiferente e reversa, CD3 com 5 candidatos ordenados, pré-mortem com 5 causas com mitigação, sinal ou decisão e dono, mapeamento de suposições em desejabilidade, viabilidade e factibilidade e mapa de impacto de Gojko Adzic com ator, impacto, entregável e suposição testável. Nenhum número, usuário, métrica ou amostra inventado; hipótese registrada como hipótese. Vereditos existentes das demais disciplinas preservados sem alteração.

## ESP-01 Produto, passada de 28/12/2026

Base relida no remoto antes da edição: `ead4055978f0` (`ead4055978f0bf5fe4ff7d2f219f2e6bd678a16e`). Aplicado em `docs/PRODUTO.md`, preservando tudo o que existia: teste de porta falsa com funcionalidade candidata específica deste produto, ponto de entrada honesto, hipótese e limiar de decisão definidos antes da exposição, registro do resultado declarado como não executado até a janela rodar e retirada da porta ao fim da janela; e sensibilidade de preço de Van Westendorp com conceito precificado e unidade de cobrança declarados antes da coleta, as quatro perguntas abertas, critério para resposta inválida, curvas acumuladas e faixa aceitável entre o ponto de barateza marginal e o ponto de encarecimento marginal, com ponto de indiferença e ponto ótimo só como referência de percepção e decisão cruzada com custo, margem e teste real de compra. Nenhum número, usuário, métrica, amostra ou preço inventado como fato; estimativa declarada como estimativa e coleta não executada registrada como tal. Vereditos existentes das demais disciplinas preservados sem alteração.

## Semanal 28/12/2026, frente C: botoes fora do viewport

Decisao com prova visual: em 320, 390, 430 e 768px controles
essenciais da barra superior, como pausar, velocidade e Dados,
ficavam fora da tela num aplicativo sem rolagem de pagina, portanto
inalcancaveis. Nao era artefato de metodo. Correcao: a barra
superior quebra em linhas ate 1180px, com alvo de toque de 44px nos
controles ate 900px e marca compacta ate 560px, preservando a
identidade. Reverificado em 320, 390, 430, 768, 1024 e 1280px e nas
paisagens de celular e tablet, sem rolagem horizontal e com todos
os controles visiveis.

## Frente B em 2026-12-28: vereditos ESP-08 a ESP-14 da torre de controle

HEAD base `9f882f48e83e8faccf1b8f2b6412e4a47de05d0c`, relido no remoto antes de editar. Aplicado neste repo: construção aprovada da torre 3D registrada com achados triados (ESP-12), encarregado do artigo 41 indicado pelo fluxo do CSV que só vive no navegador (ESP-13) e lista de verificação executável da importação de entregas, linha a linha (ESP-14). Nomeado como não aplicável: Electron, porque o docs/DESKTOP.md é molde e não produto (ESP-08); firmware, porque não há aparelho, só dado de exemplo e CSV local (ESP-09); drenagem de servidor, porque a página é estática, com a decisão e o gatilho de revisão em docs/SLO.md (ESP-10); redirecionamento por parâmetro, ausente na busca, restando o frame-buster para a própria página (ESP-11).

## ESP-15 a ESP-21 (2026-12-29)

| Prática | Veredito | Registro |
|---|---|---|
| ESP-15 imagem responsiva | N/A | Pátio 3D e mapa em canvas, sem imagem |
| ESP-16 título por vista | PASSA | Título por vista e por aba da frota |
| ESP-17 exceção não ignorada | PASSA | Navegação da QA registra a falha |
| ESP-18 ambiente documentado | PASSA | .env.example novo, .gitignore já protegia |
| ESP-19 revisão de dependência | PASSA | Severidade alta acrescentada ao job |
| ESP-20 alerta acionável | PASSA | Critério próprio no docs/SLO.md |
| ESP-21 esquema de dados de modelo | N/A | Simulação determinística, sem modelo |

O pátio 3D e o mapa vivo são canvas e vetor, e os painéis são
tabelas: a busca por imagem de conteúdo na página voltou vazia, sem
superfície para srcset e sizes (ESP-15). A torre ganhou título
descritivo que acompanha a vista, pátio ou mapa, e a aba da frota,
caminhões, regiões ou docas (ESP-16). A navegação inicial da QA
visual que devolvia nulo em silêncio agora registra aviso nomeado e
segue devolvendo nulo para o fluxo de espera (ESP-17). Nasceu o
.env.example com as variáveis de QA e de captura, sem valor real, e
a proteção do .gitignore já existia com a exceção do exemplo
(ESP-18). O job de revisão de dependência ganhou o bloqueio em
severidade alta que faltava, mantendo pull request apenas e ação
fixada por SHA completo (ESP-19). O critério de chamado do SLO trata
do estado trocado da frota na tela publicada (ESP-20). A operação é
simulação determinística derivada do instante, sem treino nem
inferência, portanto sem esquema de dados de modelo (ESP-21).

## ESP-01 Produto, passada de 30/12/2026

Base relida no remoto antes da edição: `f6090b7e20b8` (`f6090b7e20b8e377d907cdad31615d0db0de4f93`). Aplicado em `docs/PRODUTO.md`, preservando tudo o que existia: análise conjunta de escolha com atributos e níveis reais deste produto, perfis completos combinados, proibição declarada antes de montar os perfis, tarefa de escolha com opção de não escolher nenhum, hipótese registrada antes da coleta, amostra alvo declarada como estimativa, utilidades parciais e importância relativa só após a coleta, simulação só dentro dos níveis testados e decisão cruzada com custo e teste real de compra. Registro declarado NÃO executado e sem coleta até rodar; nenhum número, demanda, preferência ou preço inventado como fato. Vereditos existentes das demais disciplinas preservados sem alteração.

## ESP-01 Produto, passada de 31/12/2026

Base relida no remoto antes da edição: `fa2c1a9832fb` (`fa2c1a9832fb23d1fc9cb42b18e94d5844709b62`). Aplicado em `docs/PRODUTO.md`, preservando tudo o que existia: priorização MoSCoW por prazo fixo (A194) com o marco de entrega deste produto nomeado e fechado, Must Have limitado a cena 3D com armazéns, caminhões, docas e empilhadeiras clicáveis refletindo a simulação ao vivo; mapa vivo com cada entrega como arco animado e densidade em hexágonos, atualizado junto da cena; rótulo visível separando dado de demonstração de qualquer dado real conectado, esforço de Must Have em 52 por cento do prazo, abaixo do teto de sessenta por cento, Could Have em 20 por cento como contingência, e Won't Have this time com exclusão registrada para integração com sistema real de gestão de transporte de cliente nomeado; roteirização automática de entregas com otimização de rota. Escopo cede e prazo não, reclassificação só com registro datado, e nenhum número de demanda, usuário ou preço afirmado como fato. Vereditos existentes das demais disciplinas preservados sem alteração.

## ESP-01 Produto, passada de 01/01/2027

Base relida no remoto antes da edição: `3fceb39f397e` (`3fceb39f397e8e01749dc151b9f8e8aadbb52d98`). Aplicado em `docs/PRODUTO.md`, preservando tudo o que existia: pontuação RICE (A198) das iniciativas candidatas deste produto com alcance declarado como estimativa de planejamento, impacto na escala fixa, confiança por evidência, esforço em pessoas-mês, fórmula refeita, ordenação resultante com exportação do relatório do dia em PDF e CSV com o recorte por região no topo e limiar de corte de 245 pontos, e OKR (A202) do ciclo primeiro trimestre de 2027 com objetivo de gestor enxerga o gargalo da operação num relance, sem confundir dado de demonstração com dado real, três resultados-chave com partida verificável no estado atual, meta e evidência, nota de 0 a 1 ao fim do ciclo e nenhum número de cliente, demanda ou uso afirmado como fato. Com RICE e OKR, as 13 práticas ESP-01 ficam registradas neste produto. Vereditos existentes das demais disciplinas preservados sem alteração.
