import { resolve } from 'node:path'
import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  dialect: 'postgresql',
  schema: resolve(import.meta.dirname, '../web/src/db/schema/index.ts'),
  out: resolve(import.meta.dirname, './drizzle'),
  dbCredentials: {
    url:
      process.env.DATABASE_URL ??
      'postgresql://postgres:postgres@127.0.0.1:54329/kanalabs',
  },
  strict: true,
  verbose: true,
})
