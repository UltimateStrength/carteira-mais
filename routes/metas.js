// routes/metas.js
import { Router } from 'express'
import { v4 as uuid } from 'uuid'
import { readDB, writeDB, getCollection } from '../data/db.js'

const router = Router()

// GET /api/metas
router.get('/', (req, res) => {
  const [, metas] = getCollection('metas')
  res.json(metas.map(enriquecerMeta))
})

// POST /api/metas
// body: { nome, valor_alvo, valor_atual?, tipo: "meta"|"reserva", prazo? }
router.post('/', (req, res) => {
  const { nome, valor_alvo, valor_atual = 0, tipo = 'meta', prazo = null } = req.body

  if (!nome || !valor_alvo) {
    return res.status(400).json({ erro: 'nome e valor_alvo são obrigatórios' })
  }

  const db = readDB()
  const nova = {
    id: uuid(),
    nome: nome.trim(),
    valor_alvo: Number(valor_alvo),
    valor_atual: Number(valor_atual),
    tipo,
    prazo,
    criada_em: new Date().toISOString().split('T')[0]
  }

  db.metas.push(nova)
  writeDB(db)
  res.status(201).json(enriquecerMeta(nova))
})

// PUT /api/metas/:id — edita ou atualiza progresso
router.put('/:id', (req, res) => {
  const db = readDB()
  const idx = db.metas.findIndex(m => m.id === req.params.id)

  if (idx === -1) return res.status(404).json({ erro: 'Meta não encontrada' })

  db.metas[idx] = { ...db.metas[idx], ...req.body, id: req.params.id }
  writeDB(db)
  res.json(enriquecerMeta(db.metas[idx]))
})

// DELETE /api/metas/:id
router.delete('/:id', (req, res) => {
  const db = readDB()
  const idx = db.metas.findIndex(m => m.id === req.params.id)

  if (idx === -1) return res.status(404).json({ erro: 'Meta não encontrada' })

  db.metas.splice(idx, 1)
  writeDB(db)
  res.json({ ok: true })
})

// ── Helper ────────────────────────────────────────────────────

function enriquecerMeta(meta) {
  const progresso = meta.valor_alvo > 0
    ? Math.min((meta.valor_atual / meta.valor_alvo) * 100, 100)
    : 0

  const falta = Math.max(meta.valor_alvo - meta.valor_atual, 0)

  return { ...meta, _progresso: Number(progresso.toFixed(1)), _falta: falta }
}

export default router
