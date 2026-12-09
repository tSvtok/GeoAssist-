import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,          // listen on 0.0.0.0 so Docker can expose the port
    port: 5173,
    watch: { usePolling: true }, // reliable hot reload with Docker bind mounts (Windows/macOS)
  },
})
