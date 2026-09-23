import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

const devHost = 'localhost'
const devPort = 5173

function devEnvDir(checkout: string) {
  if (existsSync(resolve(checkout, '.env.local'))) return checkout

  try {
    const worktrees = execFileSync('git', ['worktree', 'list', '--porcelain'], {
      cwd: checkout,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
    const primary = worktrees.split(/\r?\n/).find((line) => line.startsWith('worktree '))?.slice('worktree '.length)
    if (primary && existsSync(resolve(primary, '.env.local'))) return primary
  } catch {
    // A standalone checkout can still use its own environment or fail with the guidance below.
  }

  return checkout
}

export default defineConfig(({ command }) => ({
  envDir: command === 'serve' ? devEnvDir(process.cwd()) : process.cwd(),
  plugins: [react(), {
    name: 'dev-login-origin-guard',
    configResolved(config) {
      if (config.command !== 'serve' || config.mode === 'test') return

      const apiBase = loadEnv(config.mode, config.envDir, 'VITE_').VITE_API_BASE_URL
      if (!apiBase) {
        throw new Error('Local login needs VITE_API_BASE_URL. Set it in .env.local in this checkout or the primary Git worktree.')
      }

      let apiUrl: URL
      try {
        apiUrl = new URL(apiBase)
      } catch {
        throw new Error('VITE_API_BASE_URL must be an absolute HTTP(S) URL for local login.')
      }
      if (apiUrl.protocol !== 'http:' && apiUrl.protocol !== 'https:') {
        throw new Error('VITE_API_BASE_URL must be an absolute HTTP(S) URL for local login.')
      }
      const localApi = apiUrl.hostname === 'localhost' || apiUrl.hostname === '127.0.0.1'
      if (localApi && (apiUrl.hostname !== devHost || config.server.host !== devHost || config.server.port !== devPort)) {
        throw new Error(`Local login requires http://${devHost}:${devPort} and a localhost API URL. Do not use 127.0.0.1 or another port.`)
      }
    },
  }],
  server: { host: devHost, port: devPort, strictPort: true },
}))
