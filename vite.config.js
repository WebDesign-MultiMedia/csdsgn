import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// In development, serve /api/<name> from api/<name>.js (on Vercel they run as serverless functions)
function devApi() {
  return {
    name: 'dev-api',
    configureServer(server) {
      Object.assign(process.env, loadEnv('development', process.cwd(), ''))
      server.middlewares.use('/api', async (req, res, next) => {
        const name = (req.url || '').split(/[?/]/)[1]
        if (!/^(admin|vcard)$/.test(name)) return next()
        try {
          const mod = await server.ssrLoadModule(`/api/${name}.js`)
          const chunks = []
          for await (const c of req) chunks.push(c)
          const body = chunks.length ? Buffer.concat(chunks) : undefined
          const url = `http://${req.headers.host}${req.originalUrl}`
          const request = new Request(url, { method: req.method, headers: req.headers, body: req.method === 'GET' ? undefined : body })
          const response = await (req.method === 'POST' ? mod.POST : mod.GET)(request)
          res.statusCode = response.status
          response.headers.forEach((v, k) => res.setHeader(k, v))
          res.end(Buffer.from(await response.arrayBuffer()))
        } catch (err) {
          console.error(err)
          res.statusCode = 500
          res.end('dev api error')
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), devApi()],
})
