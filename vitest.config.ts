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
      // Piso ~2 pontos abaixo da cobertura medida em dez/2026 (linhas 89,6%,
      // branches 80,6%, funções 96,8%). Falha o CI se a cobertura cair de verdade,
      // sem quebrar por oscilação pequena. Suba os números quando ela subir.
      thresholds: {
        statements: 87,
        branches: 78,
        functions: 94,
        lines: 87,
      },
    },
  },
})
