import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import svgr from 'vite-plugin-svgr'

const ENV_PREFIX = 'REACT_APP_'

// Check .env file completeness
const REQUIRED_VARS = [
  'REACT_APP_API_URL',
  'REACT_APP_API_KEY',
  'REACT_APP_RECAPTCHA_SITE_KEY',
  'REACT_APP_GOOGLE_MAPS_API_KEY',
]

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ENV_PREFIX)
  const missingVars = REQUIRED_VARS.filter(
    (varName) => env[varName] === undefined,
  )

  if (missingVars.length > 0) {
    throw new Error(
      `Build failed: Missing required environment variables:\n${missingVars
        .map((v) => `  - ${v}`)
        .join('\n')}`,
    )
  }

  return {
    plugins: [react(), svgr()],
    envPrefix: ENV_PREFIX,
    server: {
      port: Number(process.env.PORT) || 3000,
      host: true,
    },
    preview: {
      port: Number(process.env.PORT) || 3000,
    },
    build: {
      outDir: 'build',
    },
  }
})
