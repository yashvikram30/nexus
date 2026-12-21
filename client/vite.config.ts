import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Expose BACKEND_URL (not just VITE_-prefixed variables) to the client build
  envPrefix: ['VITE_', 'BACKEND_URL'],
})
