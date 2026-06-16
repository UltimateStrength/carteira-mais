// routes/investimentos.js
import { Router } from 'express'
import { v4 as uuid } from 'uuid'
import { readDB, writeDB, getCollection } from '../data/db.js'

const router = Router()

// GET /api/investimentos
router.get('/', (req, res) => {
  const [, investimentos] = getCollection('investimentos')

  // Enriquece cada investimento com totais calculados
  const enriquecidos = investimentos.map(calcularTotais)
  res.json(enriquecidos)
})

// POST /api/investimentos — cria investimento
// body: { nome, perfil: "conservador"|"moderado"|"arrojado" }
router.post('/', (req, res) => {
  const { nome, perfil } = req.body

  if (!nome || !perfil) return res.status(400).json({ erro: 'nome e perfil são obrigatórios' })

  const perfisValidos = ['conservador', 'moderado', 'arrojado']
  if (!perfisValidos.includes(perfil)) {
    return res.status(400).json({ erro: `perfil deve ser: ${perfisValidos.join(', ')}` })
  }

  const db = readDB()
  const novo = {
    id: uuid(),
    nome: nome.trim(),
    perfil,
    aportes: [],
    valor_atual: 0   // atualizado manualmente pelo usuário
  }

  db.investimentos.push(novo)
  writeDB(db)
  res.status(201).json(calcularTotais(novo))
})

// PUT /api/investimentos/:id — edita nome, perfil ou valor_atual
router.put('/:id', (req, res) => {
  const db = readDB()
  const idx = db.investimentos.findIndex(i => i.id === req.params.id)

  if (idx === -1) return res.status(404).json({ erro: 'Investimento não encontrado' })

  db.investimentos[idx] = { ...db.investimentos[idx], ...req.body, id: req.params.id }
  writeDB(db)
  res.json(calcularTotais(db.investimentos[idx]))
})

// DELETE /api/investimentos/:id
router.delete('/:id', (req, res) => {
  const db = readDB()
  const idx = db.investimentos.findIndex(i => i.id === req.params.id)

  if (idx === -1) return res.status(404).json({ erro: 'Investimento não encontrado' })

  db.investimentos.splice(idx, 1)
  writeDB(db)
  res.json({ ok: true })
})

// POST /api/investimentos/:id/aporte
// body: { valor, tipo: "entrada"|"saida", data? }
router.post('/:id/aporte', (req, res) => {
  const { valor, tipo = 'entrada', data } = req.body

  if (!valor || !['entrada', 'saida'].includes(tipo)) {
    return res.status(400).json({ erro: 'valor e tipo (entrada|saida) são obrigatórios' })
  }

  const db = readDB()
  const inv = db.investimentos.find(i => i.id === req.params.id)

  if (!inv) return res.status(404).json({ erro: 'Investimento não encontrado' })

  inv.aportes.push({
    id: uuid(),
    valor: Number(valor),
    tipo,
    data: data ?? new Date().toISOString().split('T')[0]
  })

  writeDB(db)
  res.json(calcularTotais(inv))
})

// ── Helper interno ────────────────────────────────────────────

function calcularTotais(inv) {
  const totalInvestido = inv.aportes
    .filter(a => a.tipo === 'entrada')
    .reduce((acc, a) => acc + a.valor, 0)

  const totalRetirado = inv.aportes
    .filter(a => a.tipo === 'saida')
    .reduce((acc, a) => acc + a.valor, 0)

  const investidoLiquido = totalInvestido - totalRetirado
  const rendimento       = inv.valor_atual - investidoLiquido
  const percentRendimento = investidoLiquido > 0
    ? ((rendimento / investidoLiquido) * 100).toFixed(2)
    : '0.00'

  return {
    ...inv,
    _totais: {
      totalInvestido,
      totalRetirado,
      investidoLiquido,
      rendimento,
      percentRendimento: Number(percentRendimento)
    }
  }
}

export default router
