import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // served from https://<user>.github.io/task-manager/
  base: process.env.GITHUB_PAGES ? '/task-manager/' : '/',
  test: {
    environment: 'jsdom',
    setupFiles: './src/setupTests.js',
  },
})
