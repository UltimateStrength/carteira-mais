// routes/receitas.js
import { Router } from 'express'
import { v4 as uuid } from 'uuid'
import { readDB, writeDB, getCollection } from '../data/db.js'

const router = Router()

// GET /api/receitas
router.get('/', (req, res) => {
  const [, receitas] = getCollection('receitas')
  res.json(receitas)
})

// POST /api/receitas — cria nova receita
router.post('/', (req, res) => {
  const { titulo, valor, recorrente = false, descricao = '' } = req.body

  if (!titulo || valor == null) {
    return res.status(400).json({ erro: 'titulo e valor são obrigatórios' })
  }

  const db = readDB()
  const nova = {
    id: uuid(),
    titulo: titulo.trim(),
    valor: Number(valor),
    recorrente,
    descricao,
    historico: []
  }

  db.receitas.push(nova)
  writeDB(db)
  res.status(201).json(nova)
})

// PUT /api/receitas/:id — edita receita
router.put('/:id', (req, res) => {
  const db = readDB()
  const idx = db.receitas.findIndex(r => r.id === req.params.id)

  if (idx === -1) return res.status(404).json({ erro: 'Receita não encontrada' })

  db.receitas[idx] = { ...db.receitas[idx], ...req.body, id: req.params.id }
  writeDB(db)
  res.json(db.receitas[idx])
})

// DELETE /api/receitas/:id
router.delete('/:id', (req, res) => {
  const db = readDB()
  const idx = db.receitas.findIndex(r => r.id === req.params.id)

  if (idx === -1) return res.status(404).json({ erro: 'Receita não encontrada' })

  db.receitas.splice(idx, 1)
  writeDB(db)
  res.json({ ok: true })
})

// POST /api/receitas/:id/historico — marca/desmarca mês
// body: { mes: "2025-01", recebido: true, valor: 3000 }
router.post('/:id/historico', (req, res) => {
  const { mes, recebido, valor } = req.body

  if (!mes) return res.status(400).json({ erro: 'mes é obrigatório (YYYY-MM)' })

  const db = readDB()
  const receita = db.receitas.find(r => r.id === req.params.id)

  if (!receita) return res.status(404).json({ erro: 'Receita não encontrada' })

  const existente = receita.historico.find(h => h.mes === mes)

  if (existente) {
    existente.recebido = recebido ?? existente.recebido
    existente.valor    = valor    ?? existente.valor
  } else {
    receita.historico.push({ mes, recebido: recebido ?? true, valor: Number(valor ?? receita.valor) })
  }

  writeDB(db)
  res.json(receita)
})

export default router
