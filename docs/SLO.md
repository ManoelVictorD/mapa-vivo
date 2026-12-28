# SLO e recuperação — VivaLog (mapa-vivo) — Torre de controle logística 3D em tempo real

- **Objetivo:** demonstração/serviço disponível e íntegro; orçamento
  de erro mensal de 1% das verificações de uptime (quando há uptime).
- **Detecção:** workflow de uptime/console do CI; falha abre alerta e
  só fecha com recuperação verificada, nunca por silêncio.
- **Recuperação:** rollback pela release anterior (docs/ROLLBACK.md);
  dado local do usuário não é tocado pela recuperação.
- **Revisão:** SLO e orçamento revistos a cada rotação de especialistas.

## Encerramento gracioso, decisão de 2026-12-28, ESP-10

Não há processo servidor neste produto: a torre de controle roda no navegador, o artefato é página estática no GitHub Pages e o dado de exemplo é arquivo público. Não existe sinal de término nem conexão de usuário para drenar, e a célula é N/A nomeado com esta decisão registrada.

Números próprios: zero requisição atendida pelo projeto, importação de CSV limitada a 5000 linhas tratada na própria página e nenhum estado de operação fora do navegador. Gatilho de revisão: se a torre ganhar alimentação ao vivo por API própria, o encerramento gracioso com drenagem entra antes dessa publicação, com prazo declarado aqui.
