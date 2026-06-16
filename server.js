import express           from 'express'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

import rotasDashboard     from './routes/dashboard.js'
import rotasReceitas      from './routes/receitas.js'
import rotasGastos        from './routes/gastos.js'
import rotasInvestimentos from './routes/investimentos.js'
import rotasMetas         from './routes/metas.js'
import rotasConfig        from './routes/config.js'
import { readDB }         from './data/db.js'

const __dir = dirname(fileURLToPath(import.meta.url))
const app   = express()
const PORT  = process.env.PORT ?? 3000

app.use((req, res, next) => {
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-eval' cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' fonts.googleapis.com; font-src fonts.gstatic.com; img-src 'self' data:; connect-src 'self' cdn.jsdelivr.net"
  )
  next()
})

app.use(express.json())
app.use(express.static(join(__dir, 'public')))

app.get('/api/receitas/titulos', (req, res) => {
  const db = readDB()
  const titulos = [...new Set(db.receitas.map(r => r.titulo))].sort()
  res.json(titulos)
})

app.use('/api/dashboard',     rotasDashboard)
app.use('/api/receitas',      rotasReceitas)
app.use('/api/gastos',        rotasGastos)
app.use('/api/investimentos', rotasInvestimentos)
app.use('/api/metas',         rotasMetas)
app.use('/api/config',        rotasConfig)

app.get('*', (req, res) => {
  if (!req.path.startsWith('/api')) {
    res.sendFile(join(__dir, 'public', 'index.html'))
  }
})

app.listen(PORT, () => {
  console.log(`\n🟢 Carteira+ rodando em http://localhost:${PORT}\n`)
})