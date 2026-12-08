import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest: {
    name: 'QuickTerms',
    description: 'Pre-audit readiness helper for Terms of Service and dark patterns.',
    permissions: ['activeTab', 'storage'],
  },
});+