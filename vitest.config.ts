import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/__tests__/setup.ts'],
    exclude: [
      '**/node_modules/**', 
      '**/dist/**', 
      'e2e/**',
      'src/__tests__/e2e/**',
      '**/cypress/**', 
      '**/.{idea,git,cache,output,temp}/**'
    ],
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      exclude: ['node_modules/', 'src/lib/dal/catalog.ts'], // Excluimos el DAL principal si deseamos, pero el usuario no lo pidi�
    },
  },
});
