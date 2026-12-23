import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { federation } from '@module-federation/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), federation({
    name: 'payments',
    filename: 'remoteEntry.js',
    exposes: {
      './App': './src/App.tsx',
    },
    shared: {
      'react': { singleton: true },
      'react-dom': { singleton: true },
    'react-router-dom': { singleton: true },
    }
  })],
  build: {
    target: 'esnext'},
    server: {
      port: 5003,
      strictPort: true,
      origin: 'http://localhost:5003',
    },
  
})
