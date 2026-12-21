import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const carpetaBackend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../backend')

// Enciende el backend junto con el frontend (solo con "npm run dev")
function iniciarBackend() {
  return {
    name: 'iniciar-backend',
    apply: 'serve',
    configureServer() {
      // Evita abrir el backend dos veces cuando Vite se reinicia
      if (globalThis.__backendDulceSelva && globalThis.__backendDulceSelva.exitCode === null) return
      console.log('\n  [Dulce Selva] Iniciando backend en http://localhost:3000 ...')
      const proceso = spawn(process.execPath, ['src/index.js'], {
        cwd: carpetaBackend,
        stdio: 'inherit',
      })
      globalThis.__backendDulceSelva = proceso
      proceso.on('exit', (code) => {
        if (code) console.log(`  [Dulce Selva] El backend se detuvo (codigo ${code}). Si ya estaba abierto en otra ventana, no pasa nada.`)
      })
      const cerrar = () => proceso.kill()
      process.on('exit', cerrar)
      process.on('SIGINT', () => { cerrar(); process.exit() })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), iniciarBackend()],
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:3000',
    },
  },
})
