import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    globals: false,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'text-summary'],
      // Mede o código de produção inteiro. Antes a lista era só de alguns
      // módulos (auth, users, audit, middlewares), e produtos, estoque,
      // categorias, fornecedores e dashboard ficavam fora da porcentagem.
      include: ['src/**/*.ts'],
      exclude: [
        // Ponto de entrada: só chama app.listen(); os testes sobem o app via createApp().
        'src/server.ts',
        // Arquivos que só reexportam (barrels): não têm lógica para testar.
        'src/**/index.ts',
      ],
      // Piso ~2 pontos abaixo da cobertura medida em dez/2026 (linhas 84%,
      // branches 70%, funções 91%). Falha o CI se a cobertura cair de verdade,
      // sem quebrar por oscilação pequena. Suba os números quando ela subir.
      thresholds: {
        statements: 82,
        branches: 68,
        functions: 89,
        lines: 82,
      },
    },
  },
})
