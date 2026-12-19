import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { federation } from '@module-federation/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), federation({
    name: 'shell',
    remotes: {
  courses: {
    type: 'module',
    name: 'courses',
    entry: 'http://localhost:5001/remoteEntry.js',
  },
  grades: {
    type: 'module',
    name: 'grades',
    entry: 'http://localhost:5002/remoteEntry.js',
  },
  payments: {
    type: 'module',
    name: 'payments',
    entry: 'http://localhost:5003/remoteEntry.js',
  },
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
      port: 5000,
      strictPort: true,  },

})
