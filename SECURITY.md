# Política de segurança — mapa-vivo

## Reportar uma vulnerabilidade

Não abra uma issue pública com detalhes da falha. Envie um e-mail para
victorduarterabelo@gmail.com com o assunto `[mapa-vivo] segurança` e:

1. o que acontece e onde (arquivo/rota, se souber);
2. passos para reproduzir;
3. o impacto que você estima.

Resposta em até 5 dias úteis. Se confirmada, a correção sai em até 30 dias
e você será creditado (se quiser).

## O que este projeto garante

- **Nenhum segredo no código ou no histórico.** Não há chaves, tokens ou
  credenciais — o app é 100% estático e não chama nenhuma API autenticada.
- **Dados sintéticos.** As entregas de exemplo são geradas por semente
  determinística; nenhum dado real de empresa, cliente ou pessoa.
- **CSV do usuário fica no navegador.** O arquivo carregado é processado
  localmente (FileReader) e nunca enviado a servidor. O parser valida
  cabeçalho, tipos e limites (máx. 5.000 linhas, 2 MB) e higieniza texto
  antes de exibir (sem `innerHTML` com dados do arquivo).
- **Dependências monitoradas.** Dependabot semanal (npm + GitHub Actions) e
  CI com Gitleaks sobre o histórico completo.
- **Sem rastreamento.** Nenhum analytics, nenhum cookie, nenhuma chamada a
  serviço de terceiros além do mapa base Esri Light Gray Canvas
  (`server.arcgisonline.com`, tiles públicos, sem autenticação).

## O que este projeto NÃO é

- Não é um sistema de gestão real: não integra ERP, TMS ou rastreador GPS.
  A simulação é um modelo de demonstração com dados sintéticos.
- O mapa base Esri Light Gray Canvas é carregado de
  `server.arcgisonline.com` (tiles públicos, sem autenticação). Sem rede, a
  vista "Mapa vivo" não carrega o fundo — a vista "Pátio 3D" funciona offline.
