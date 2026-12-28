# Privacidade — VivaLog (mapa-vivo) — Torre de controle logística 3D em tempo real

- **Telemetria de terceiros: nenhuma.** Sem analytics, pixel ou fonte
  externa rastreável na demonstração.
- **Dado local fica local.** O que a interface guarda no navegador
  (localStorage/IndexedDB, quando usa) serve só ao funcionamento no
  próprio dispositivo, com expiração e caminho de apagar/exportar na
  própria interface quando há dado do usuário.
- **Minimização:** só o campo necessário à tarefa; nada de CPF, senha
  ou dado sensível em log, URL ou armazenamento em claro.
- **Base legal e finalidade:** execução da tarefa pedida pelo usuário;
  nenhum compartilhamento com terceiros além do serviço que o próprio
  usuário configurar explicitamente.
- **Direitos:** apagar os dados locais do navegador encerra o
  tratamento local; dúvidas pelo canal do SECURITY.md.

## Encarregado pelo tratamento, artigo 41 da LGPD, registro de 2026-12-28

O fluxo real desta página é torre de controle local: o dado de exemplo publicado é sintético, e o CSV que quem usa importa, que pode trazer placa, rota e horário reais da operação, é lido e desenhado só no navegador, sem envio a servidor do projeto e sem telemetria.

Encarregado indicado para este repositório: o mantenedor do projeto, conta ManoelVictorD no GitHub, no papel de canal de comunicação com titulares e com a ANPD para este produto. Canal real já existente: issue pelos templates do repositório, conforme o SUPPORT.md, sem CSV real, sem placa e sem nome de motorista. Falha de segurança segue o canal privado do SECURITY.md.

Fechar a página e apagar os dados locais encerra o tratamento; o encarregado não recebe cópia da operação e não tem o que entregar ou excluir.
