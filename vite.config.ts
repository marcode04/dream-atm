import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/dream-atm/',
  plugins: [react()],
  test: {
    environment: 'node',
  },
});
