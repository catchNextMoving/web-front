import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import test from 'node:test'
import { loadConfigFromFile } from 'vite'

test('local dev server uses the login-compatible origin and rejects incompatible overrides', async () => {
  const previousApiBase = process.env.VITE_API_BASE_URL
  process.env.VITE_API_BASE_URL = 'http://localhost:8080'

  try {
    const loaded = await loadConfigFromFile(
      { command: 'serve', mode: 'development' },
      resolve('vite.config.ts'),
      process.cwd(),
    )
    assert.ok(loaded)
    assert.deepEqual(loaded.config.server, { host: 'localhost', port: 5173, strictPort: true })

    const guard = loaded.config.plugins.find((plugin) => plugin.name === 'dev-login-origin-guard')
    assert.ok(guard)
    const config = {
      command: 'serve',
      mode: 'development',
      envDir: loaded.config.envDir,
      server: { host: 'localhost', port: 5173 },
    }
    assert.doesNotThrow(() => guard.configResolved(config))
    assert.throws(() => guard.configResolved({
      ...config, server: { host: '127.0.0.1', port: 5173 },
    }), /Do not use 127\.0\.0\.1/)
    assert.throws(() => guard.configResolved({
      ...config, server: { host: 'localhost', port: 5174 },
    }), /another port/)

    process.env.VITE_API_BASE_URL = 'not-a-url'
    assert.throws(() => guard.configResolved(config), /absolute HTTP\(S\) URL/)
    assert.doesNotThrow(() => guard.configResolved({ ...config, mode: 'test' }))
  } finally {
    if (previousApiBase === undefined) delete process.env.VITE_API_BASE_URL
    else process.env.VITE_API_BASE_URL = previousApiBase
  }
})
