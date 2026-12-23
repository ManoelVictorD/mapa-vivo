# Runbook de operação: VivaLog (mapa-vivo)

Superfície: torre de controle logística 3D em tempo real no navegador, Vite e TypeScript, publicada no GitHub Pages. Sem servidor próprio e sem dado enviado a lugar nenhum; o dado de demonstração e o CSV importado ficam no navegador.

Este runbook é o procedimento de incidente deste projeto (ESP-20,
observabilidade e incidente), derivado do README, dos workflows, de
`docs/SLO.md`, de `docs/ROLLBACK.md` e da resposta a incidente do
próprio repositório. O objetivo de disponibilidade e o orçamento de
erro estão em `docs/SLO.md`. Canário A49: nunca acessar.

## Sintomas e primeiros sinais

- Demo fora do ar, mapa 3D em branco ou cena travada no carregamento.
- CSV importado recusado sem motivo ou KPI divergente do arquivo.
- Erro no console, queda de desempenho ou controle sem resposta ao teclado.

## Onde olhar: logs, métricas e health

- Actions: `uptime.yml` diario as 07:00 BRT, `pages.yml`, `ci.yml`, `atualiza-dados.yml` e `zap.yml`.
- Local: `npm ci`, `npm test`, `npm run dev` em http://localhost:5173 e `npm run build`.
- Console e rede do navegador na pagina publicada, comparando com o ultimo `pages.yml` verde.
- Alerta nunca fecha por silêncio: só fecha com a recuperação
  verificada ao vivo, do mesmo jeito que quem usa veria.

## Diagnóstico passo a passo

1. Abra a demo em janela anônima e confira cena, KPIs e um CSV conhecido importado à mão.
2. Se o KPI erra, isole parser e cálculo nos testes em `tests/` com o mesmo arquivo.
3. Se a cena não abre, confira console e WebGL do aparelho antes de culpar o dado.
4. Registre HEAD publicado, navegador, arquivo e sintoma exato.

## Mitigação

- Publicação quebrada: rollback para a última versão boa e investigação com a demo de pé.
- Dado de demonstração errado: corrija a fonte, rode `atualiza-dados.yml` quando aplicavel e registre no `CHANGELOG.md`.
- Nunca afrouxe CSP ou trava de importação para fazer o arquivo entrar.
- Contenha antes de corrigir a causa: serviço de pé com a última
  versão boa vale mais que diagnóstico rápido com o serviço fora.

## Rollback

O procedimento completo está em `docs/ROLLBACK.md`. Resumo de
incidente: identifique a última release ou tag boa, restaure o
artefato dela sem tocar dado de usuário, verifique a superfície ao
vivo e a suíte verde, e só entao investigue a versão quebrada fora
do ar. Rollback não é correção: a causa volta como item rastreado
com teste de regressão antes de republicar.

## Alerta por taxa de queima do orçamento de erro

O orçamento de erro mensal é o de `docs/SLO.md`. Taxa de queima de
14,4x em janela de 1 h com confirmação de 5 min é página imediata:
o orçamento do mês acaba em cerca de 2 dias nesse ritmo. Taxa de
6x em janela de 6 h com confirmação de 30 min é alerta no mesmo
dia: o orçamento acaba em cerca de 5 dias. Queima lenta abaixo
disso entra como item rastreado com dono e prazo, nunca como ruído
ignorado.

## Escalação

Mantenedor Manoel Victor Duarte. Bug por issue com template; segurança nunca em issue pública, pelo contato em `SECURITY.md`.

## Pós-incidente

Registre linha do tempo, causa raiz, impacto e a correção com teste
de regressão que reprova sem ela. Atualize `CHANGELOG.md` quando o
comportamento publicado mudou e este runbook quando o procedimento
aprendido for diferente do escrito. Feche só com a recuperação
verificada ao vivo e a suíte verde no HEAD final.
