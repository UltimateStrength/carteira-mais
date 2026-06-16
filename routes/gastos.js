// routes/gastos.js
import { Router } from 'express'
import { v4 as uuid } from 'uuid'
import { readDB, writeDB, getCollection } from '../data/db.js'

const router = Router()

// ── CATEGORIAS ──────────────────────────────────────────────

// GET /api/gastos/categorias
router.get('/categorias', (req, res) => {
  const [, cats] = getCollection('categorias_gasto')
  res.json(cats)
})

// POST /api/gastos/categorias
router.post('/categorias', (req, res) => {
  const { nome, cor = '#888888', tipo = 'lazer' } = req.body

  if (!nome) return res.status(400).json({ erro: 'nome é obrigatório' })

  const db = readDB()
  const nova = { id: uuid(), nome: nome.trim(), cor, tipo }
  db.categorias_gasto.push(nova)
  writeDB(db)
  res.status(201).json(nova)
})

// PUT /api/gastos/categorias/:id
router.put('/categorias/:id', (req, res) => {
  const db = readDB()
  const idx = db.categorias_gasto.findIndex(c => c.id === req.params.id)

  if (idx === -1) return res.status(404).json({ erro: 'Categoria não encontrada' })

  db.categorias_gasto[idx] = { ...db.categorias_gasto[idx], ...req.body, id: req.params.id }
  writeDB(db)
  res.json(db.categorias_gasto[idx])
})

// DELETE /api/gastos/categorias/:id
router.delete('/categorias/:id', (req, res) => {
  const db = readDB()
  const idx = db.categorias_gasto.findIndex(c => c.id === req.params.id)

  if (idx === -1) return res.status(404).json({ erro: 'Categoria não encontrada' })

  // Proteção: não apaga se tiver gastos vinculados
  const emUso = db.gastos.some(g => g.categoria_id === req.params.id)
  if (emUso) return res.status(409).json({ erro: 'Categoria em uso por gastos existentes' })

  db.categorias_gasto.splice(idx, 1)
  writeDB(db)
  res.json({ ok: true })
})

// ── GASTOS ───────────────────────────────────────────────────

// GET /api/gastos?mes=2025-01&categoria_id=xxx
router.get('/', (req, res) => {
  const [, gastos] = getCollection('gastos')
  let resultado = gastos

  if (req.query.mes) {
    resultado = resultado.filter(g => g.data?.startsWith(req.query.mes))
  }
  if (req.query.categoria_id) {
    resultado = resultado.filter(g => g.categoria_id === req.query.categoria_id)
  }

  res.json(resultado)
})

// POST /api/gastos
// body: { titulo, valor, categoria_id, data, descricao?, recorrente?, lista? }
// lista: [{ nome, valor }] — modo lista de itens
router.post('/', (req, res) => {
  const {
    titulo, valor, categoria_id, data,
    descricao = '', recorrente = false, lista = []
  } = req.body

  if (!titulo || !categoria_id || !data) {
    return res.status(400).json({ erro: 'titulo, categoria_id e data são obrigatórios' })
  }

  // Se tem lista de itens, valor final é a soma deles
  const valorFinal = lista.length > 0
    ? lista.reduce((acc, item) => acc + Number(item.valor), 0)
    : Number(valor)

  if (isNaN(valorFinal) || valorFinal <= 0) {
    return res.status(400).json({ erro: 'valor inválido' })
  }

  const db = readDB()
  const novo = {
    id: uuid(),
    titulo: titulo.trim(),
    valor: valorFinal,
    categoria_id,
    data,           // "YYYY-MM-DD"
    descricao,
    recorrente,
    lista           // [] se não usar modo lista
  }

  db.gastos.push(novo)
  writeDB(db)
  res.status(201).json(novo)
})

// PUT /api/gastos/:id
router.put('/:id', (req, res) => {
  const db = readDB()
  const idx = db.gastos.findIndex(g => g.id === req.params.id)

  if (idx === -1) return res.status(404).json({ erro: 'Gasto não encontrado' })

  // Recalcula valor se vier lista nova
  const lista = req.body.lista ?? db.gastos[idx].lista
  if (lista.length > 0) {
    req.body.valor = lista.reduce((acc, item) => acc + Number(item.valor), 0)
  }

  db.gastos[idx] = { ...db.gastos[idx], ...req.body, id: req.params.id }
  writeDB(db)
  res.json(db.gastos[idx])
})

// DELETE /api/gastos/:id
router.delete('/:id', (req, res) => {
  const db = readDB()
  const idx = db.gastos.findIndex(g => g.id === req.params.id)

  if (idx === -1) return res.status(404).json({ erro: 'Gasto não encontrado' })

  db.gastos.splice(idx, 1)
  writeDB(db)
  res.json({ ok: true })
})

// GET /api/gastos/titulos — autocomplete
// Retorna lista de títulos únicos já cadastrados
router.get('/titulos', (req, res) => {
  const [, gastos] = getCollection('gastos')
  const titulos = [...new Set(gastos.map(g => g.titulo))].sort()
  res.json(titulos)
})

export default router
