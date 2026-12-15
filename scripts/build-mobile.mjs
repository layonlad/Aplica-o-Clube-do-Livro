import { spawnSync } from 'node:child_process'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'

const local = process.argv.includes('--local')
const env = { ...process.env }
const { projects } = JSON.parse(readFileSync('.firebaserc', 'utf8'))
const productionHosts = new Set([
  'clube-livro-api-34owu4acjq-uc.a.run.app',
  ...Object.values(projects).flatMap((id) => [id + '.web.app', id + '.firebaseapp.com']),
])

if (local) {
  const settings = {
    VITE_FIREBASE_PROJECT_ID: 'demo-clube-do-livro-staging',
    VITE_FIREBASE_API_KEY: 'demo-key',
    VITE_FIREBASE_AUTH_DOMAIN: 'localhost',
    VITE_API_URL: 'http://localhost:3002',
    VITE_FIREBASE_AUTH_EMULATOR_URL: 'http://127.0.0.1:9199',
    VITE_NATIVE_LINK_ORIGIN: 'http://localhost:5174',
  }
  for (const [key, value] of Object.entries(settings)) {
    if (env[key] && env[key] !== value) throw Error('Valor incompatível com Staging local: ' + key)
    env[key] = value
  }
  Object.assign(env, { NODE_ENV: 'development', VITE_APP_ENVIRONMENT: 'staging', VITE_CLUB_CHAT_ENABLED: 'true' })
} else {
  const project = env.VITE_FIREBASE_PROJECT_ID
  if (!project || Object.values(projects).includes(project) || project.startsWith('demo-') ||
      !env.VITE_FIREBASE_API_KEY || env.VITE_FIREBASE_AUTH_DOMAIN !== project + '.firebaseapp.com' ||
      env.VITE_FIREBASE_AUTH_EMULATOR_URL) {
    throw new Error('Informe o projeto Firebase exclusivo de staging em .env.mobile.local.')
  }

  for (const key of ['VITE_API_URL', 'VITE_NATIVE_LINK_ORIGIN']) {
    const address = new URL(env[key] ?? 'http://invalid.invalid')
    if (address.protocol !== 'https:' || address.username || address.password || productionHosts.has(address.hostname) ||
        address.href !== address.origin + '/') {
      throw new Error(`Informe uma origem HTTPS de staging em ${key}.`)
    }
  }
}
Object.assign(env, { VITE_APP_MODE: 'connected', VITE_APP_NATIVE: '1' })
const { version } = JSON.parse(readFileSync('release.json', 'utf8'))
writeFileSync('ios/version.xcconfig', 'MARKETING_VERSION = ' + version + '\n')
for (const [command, args] of [
  ['tsc', ['-b']],
  ['vite', ['build', '--outDir', 'dist-mobile', '--mode', local ? 'development' : 'production']],
  ['node', ['scripts/collect-asset-licenses.mjs', 'dist-mobile']],
]) {
  const result = spawnSync(command, args, { stdio: 'inherit', env })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}
for (const file of ['sw.js', 'push-sw.js', 'manifest.webmanifest']) rmSync('dist-mobile/' + file, { force: true })
