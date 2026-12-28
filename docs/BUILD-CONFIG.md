# Configuração aprovada de construção: VivaLog, mapa-vivo

Registro de 2026-12-28, prática PW.6 do NIST SSDF, para a torre de controle logística 3D publicada como página estática.

## Configuração aprovada

- Node maior ou igual a 24.24.0, Vite com plugin React, TypeScript em modo de conferência por projeto, dependências travadas no package-lock.json.
- Vitest com cobertura sobre src/lib e pisos declarados no vitest.config.ts; tipos e tema ficam fora da cobertura por não terem lógica.
- ESLint sobre o repositório com regras de hooks do React, fuzz do parser de CSV com configuração própria e checagem visual com Playwright.
- CI com Gitleaks, Trivy, Semgrep, CodeQL, npm audit, Socket, Zizmor, SBOM, Scorecard e ZAP sobre a página; Actions fixadas por SHA completo e lockfile conferido.
- Deck.gl, Three.js e ECharts entram pelo lockfile; dado de entrega de exemplo vive em public/data e é atualizado por workflow próprio com frescor conferido.
- Artefato aprovado é o site estático do GitHub Pages; importação de CSV de quem usa acontece só no navegador.

## Achados triados nesta passada

- Achado: o CSV importado pode trazer placa e rota reais da operação de quem usa. Decisão: continua sem sair do navegador, e nenhum exemplo real entra no repositório.
- Achado: a cena 3D depende de baseline visual, não de cobertura de linha. Decisão: compensação registrada com qa-visual e teste de qualidade de GPU.
- Achado: nenhuma biblioteca de mapa foi atualizada nesta passada; troca de Deck.gl exige rever baseline visual e desempenho em celular.
