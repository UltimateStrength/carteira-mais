// routes/config.js
import { Router } from 'express'
import { readDB, writeDB } from '../data/db.js'
import { createWriteStream } from 'fs'
import multer from 'multer'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dir  = dirname(fileURLToPath(import.meta.url))
const router = Router()
const upload = multer({ storage: multer.memoryStorage() })

// ── PERFIL ────────────────────────────────────────────────────

router.get('/perfil', (req, res) => {
  res.json(readDB().perfil)
})

router.put('/perfil', (req, res) => {
  const db = readDB()
  db.perfil = { ...db.perfil, ...req.body }
  writeDB(db)
  res.json(db.perfil)
})

// ── CONFIG ────────────────────────────────────────────────────

router.get('/', (req, res) => {
  res.json(readDB().config)
})

router.put('/', (req, res) => {
  const db = readDB()

  // Valida que a regra some 100
  if (req.body.regra) {
    const { essencial, lazer, reserva } = req.body.regra
    const soma = Number(essencial) + Number(lazer) + Number(reserva)
    if (soma !== 100) {
      return res.status(400).json({ erro: `A regra deve somar 100 (atual: ${soma})` })
    }
  }

  db.config = { ...db.config, ...req.body }
  writeDB(db)
  res.json(db.config)
})

// ── BACKUP ────────────────────────────────────────────────────

// GET /api/config/backup/export — baixa o db.json
router.get('/backup/export', (req, res) => {
  const db = readDB()
  const filename = `carteira-plus-backup-${new Date().toISOString().split('T')[0]}.json`
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
  res.setHeader('Content-Type', 'application/json')
  res.send(JSON.stringify(db, null, 2))
})

// POST /api/config/backup/import — restaura um db.json
router.post('/backup/import', upload.single('backup'), (req, res) => {
  if (!req.file) return res.status(400).json({ erro: 'Nenhum arquivo enviado' })

  try {
    const importado = JSON.parse(req.file.buffer.toString('utf-8'))

    // Validação mínima de estrutura
    const camposEsperados = ['perfil', 'receitas', 'gastos', 'investimentos', 'metas', 'config']
    for (const campo of camposEsperados) {
      if (!(campo in importado)) {
        return res.status(400).json({ erro: `Backup inválido: falta o campo "${campo}"` })
      }
    }

    writeDB(importado)
    res.json({ ok: true, mensagem: 'Backup restaurado com sucesso' })
  } catch (e) {
    res.status(400).json({ erro: 'Arquivo JSON inválido' })
  }
})

export default router
