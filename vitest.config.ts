// Config do Vitest em arquivo separado: o Vite 8 removeu a chave 'test' do
// UserConfig, e o defineConfig do vitest/config (Vitest 3, Vite 6 aninhado)
// conflita em tipos com os plugins do Vite 8 (Rolldown). Com o arquivo
// separado, cada ferramenta usa seus próprios tipos — sem conflito.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "json-summary"],
      include: ['src/lib/**/*.ts'],
      exclude: ['src/lib/types.ts', 'src/lib/theme.ts'],
      thresholds: { lines: 91, statements: 90, functions: 97, branches: 76 },
    },
  },
});
