// routes/dashboard.js
import { Router } from 'express'
import { readDB } from '../data/db.js'

const router = Router()

// GET /api/dashboard?mes=2025-01
// Retorna tudo que o dashboard precisa em uma única chamada
router.get('/', (req, res) => {
  const db  = readDB()
  const mes = req.query.mes ?? mesAtual()

  // ── Receitas do mês ──────────────────────────────────────────
  let totalReceitas = 0

  for (const receita of db.receitas) {
    if (receita.recorrente) {
      // Verifica se foi marcada como recebida no mês
      const entrada = receita.historico.find(h => h.mes === mes)
      if (entrada) {
        if (entrada.recebido) totalReceitas += entrada.valor
      } else {
        // Recorrente sem entrada no mês = considera recebida no valor padrão
        totalReceitas += receita.valor
      }
    } else {
      // Pontual: só conta se tiver entrada marcada como recebida
      const entrada = receita.historico.find(h => h.mes === mes && h.recebido)
      if (entrada) totalReceitas += entrada.valor
    }
  }

  // ── Gastos do mês ────────────────────────────────────────────
  const gastosMes = db.gastos.filter(g => g.data?.startsWith(mes))
  const totalGastos = gastosMes.reduce((acc, g) => acc + g.valor, 0)

  // Gastos por categoria (para gráfico)
  const porCategoria = {}
  for (const cat of db.categorias_gasto) {
    const soma = gastosMes
      .filter(g => g.categoria_id === cat.id)
      .reduce((acc, g) => acc + g.valor, 0)
    porCategoria[cat.nome] = { valor: soma, cor: cat.cor, tipo: cat.tipo }
  }

  // Distribuição 50/30/20 — real vs meta
  const regra = db.config.regra
  const distribuicaoReal = {
    essencial:  totalGastos > 0 ? ((porCategoria['Essencial']?.valor ?? 0) / totalGastos * 100).toFixed(1) : 0,
    lazer:      totalGastos > 0 ? ((porCategoria['Lazer']?.valor ?? 0)     / totalGastos * 100).toFixed(1) : 0,
    futilidade: totalGastos > 0 ? ((porCategoria['Futilidade']?.valor ?? 0) / totalGastos * 100).toFixed(1) : 0
  }

  // ── Investimentos ────────────────────────────────────────────
  let patrimonioInvestido = 0
  const porPerfil = { conservador: 0, moderado: 0, arrojado: 0 }

  for (const inv of db.investimentos) {
    patrimonioInvestido += inv.valor_atual
    porPerfil[inv.perfil] = (porPerfil[inv.perfil] ?? 0) + inv.valor_atual
  }

  // ── Metas (progresso rápido) ─────────────────────────────────
  const metasResumo = db.metas.map(m => ({
    id:          m.id,
    nome:        m.nome,
    valor_alvo:  m.valor_alvo,
    valor_atual: m.valor_atual,
    progresso:   m.valor_alvo > 0 ? Math.min(m.valor_atual / m.valor_alvo * 100, 100).toFixed(1) : 0,
    tipo:        m.tipo
  }))

  // ── Histórico 12 meses (para gráfico de linha) ───────────────
  const historico12 = ultimos12Meses().map(m => {
    const gastosM = db.gastos.filter(g => g.data?.startsWith(m))
    const gastosTotal = gastosM.reduce((acc, g) => acc + g.valor, 0)

    let receitasTotal = 0
    for (const r of db.receitas) {
      if (r.recorrente) {
        const h = r.historico.find(h => h.mes === m)
        receitasTotal += h ? (h.recebido ? h.valor : 0) : r.valor
      } else {
        const h = r.historico.find(h => h.mes === m && h.recebido)
        if (h) receitasTotal += h.valor
      }
    }

    return { mes: m, receitas: receitasTotal, gastos: gastosTotal }
  })

  res.json({
    mes,
    receitas:          totalReceitas,
    gastos:            totalGastos,
    saldo:             totalReceitas - totalGastos,
    economia:          totalReceitas - totalGastos,
    percentGasto:      totalReceitas > 0 ? ((totalGastos / totalReceitas) * 100).toFixed(1) : 0,
    porCategoria,
    distribuicaoReal,
    regra,
    patrimonioInvestido,
    porPerfil,
    metas:             metasResumo,
    historico12
  })
})

// ── Helpers ───────────────────────────────────────────────────

function mesAtual() {
  return new Date().toISOString().slice(0, 7)
}

function ultimos12Meses() {
  const meses = []
  const hoje  = new Date()
  for (let i = 11; i >= 0; i--) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1)
    meses.push(d.toISOString().slice(0, 7))
  }
  return meses
}

export default router
