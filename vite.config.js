import { defineConfig } from 'vite'
import { marketHandler } from './scripts/market.mjs'
import { presence } from './scripts/presence.mjs'
import { leaders } from './scripts/leaderboard.mjs'
function configure({ middlewares }) {
  middlewares.use('/market', marketHandler)
  middlewares.use('/presence', presence)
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
  server: { proxy, fs: { deny: ['**/.local/**', '**/.env*', '**/*.{crt,pem,seed,key}', '**/.git/**'] } },
  preview: { proxy },
  build: { chunkSizeWarningLimit: 1250 },
})
