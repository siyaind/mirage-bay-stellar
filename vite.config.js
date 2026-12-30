import { defineConfig } from 'vite'
import { marketHandler } from './scripts/market.mjs'
import { socialHandler, presence as relay } from './scripts/presence.mjs'
import { openSocial } from './scripts/social-store.mjs'
import { leaders } from './scripts/leaderboard.mjs'
function configure({ middlewares, httpServer }) {
  const store = process.env.MIRAGE_SOCIAL_URL ? null : openSocial()
  if (store) httpServer?.once('close', () => store.close())
  const presence = store ? socialHandler(store.dispatch) : relay
  middlewares.use('/market', marketHandler)
  middlewares.use('/presence', presence)
  middlewares.use('/social', presence)
  middlewares.use('/leaders', leaders)
}
const proxy = {
  '/rpc': { target: 'https://soroban-testnet.stellar.org', changeOrigin: true, rewrite: () => '/' },
  '/friendbot': {
    target: 'https://friendbot.stellar.org',
    changeOrigin: true,
    rewrite: (p) => p.replace('/friendbot', '/'),
  },
}
export default defineConfig({
  plugins: [{ name: 'resort-room', configureServer: configure, configurePreviewServer: configure }],
  server: {
    proxy,
    watch: { ignored: ['**/target/**', '**/.local/**'] },
    fs: { deny: ['**/.local/**', '**/.env*', '**/*.{crt,pem,seed,key}', '**/.git/**'] },
  },
  preview: { proxy },
  build: { chunkSizeWarningLimit: 1250 },
})
