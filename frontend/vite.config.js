import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
    plugins: [react()],
    server: {
        port: 3000,
        proxy: {
            // In dev mode, proxy directly to each service (bypass gateway)
            // Each service has its own JWT auth middleware
            '/api/users': {
                target: 'http://localhost:4001',
                changeOrigin: true,
            },
            '/api/tickets': {
                target: 'http://localhost:4002',
                changeOrigin: true,
            },
            '/api/notifications': {
                target: 'http://localhost:4003',
                changeOrigin: true,
            },
        },
    },
})
