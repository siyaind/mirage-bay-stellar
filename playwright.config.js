import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.js',
  workers: 1,
  use: {
    launchOptions: {
      args: [
        '--enable-unsafe-swiftshader',
        '--enable-gpu',
        ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []),
      ],
    },
  },
})
