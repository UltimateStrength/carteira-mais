import { api }        from '../api.js'
import { brl, pct, exibirMes, mesAtual, navegarMes } from '../utils.js'
import { toast }      from '../components/ui.js'
import { navegar }    from '../app.js'

let mesAtivo = mesAtual()
let chartsAtivos = {}

export async function renderDashboard(el) {
  el.innerHTML = esqueleto()
  bindMes(el)
  await carregarDados(el)
}

function esqueleto() {
  return `
    <div class="page-header">
      <h1 class="page-title"><span>Visão geral</span>Início</h1>
      <div class="mes-selector">
        <button id="mes-prev">◀</button>
        <span class="mes-selector__label" id="mes-label"></span>
        <button id="mes-next">▶</button>
      </div>
    </div>

    <div class="cards-grid" id="cards-resumo"></div>

    <div style="display:flex;flex-direction:column;gap:1rem;margin-bottom:1rem">
      <div class="chart-wrap" id="chart-wrap-rosca" title="Ver relatórios">
        <div class="section-title">Distribuição de gastos</div>
        <canvas id="chart-rosca"></canvas>
        <div id="rosca-legenda" style="margin-top:0.75rem;display:flex;flex-direction:column;gap:0.4rem"></div>
      </div>
    </div>

    <div class="card" id="card-regra" style="margin-bottom:1rem;display:none">
      <div class="section-title">Regra de gastos</div>
      <div id="regra-barras" style="display:flex;flex-direction:column;gap:1rem"></div>
    </div>

    <div id="metas-rapidas"></div>
  `
}

async function carregarDados(el) {
  document.getElementById('mes-label').textContent = exibirMes(mesAtivo)
  try {
    const d = await api.dashboard(mesAtivo)
    renderCards(d)
    aguardarChart(() => renderGraficoRosca(d.porCategoria))
    await renderRegra(d)
    renderMetas(d.metas)
    bindCliqueGrafico()
  } catch (e) {
    console.error(e)
    toast('Erro ao carregar dashboard', 'erro')
  }
}

function bindCliqueGrafico() {
  document.getElementById('chart-wrap-rosca')?.addEventListener('click', () => navegar('relatorios'))
}

function renderCards(d) {
  const ok = d.saldo >= 0
  document.getElementById('cards-resumo').innerHTML = `
    <div class="card card--lime">
      <div class="card__label">Receitas</div>
      <div class="card__value card__value--lime">${brl(d.receitas)}</div>
    </div>
    <div class="card card--pink">
      <div class="card__label">Gastos</div>
      <div class="card__value card__value--pink">${brl(d.gastos)}</div>
    </div>
    <div class="card ${ok ? 'card--lime' : 'card--pink'}">
      <div class="card__label">Saldo</div>
      <div class="card__value ${ok ? 'card__value--lime' : 'card__value--pink'}">${brl(d.saldo)}</div>
    </div>
    <div class="card">
      <div class="card__label">% gasto</div>
      <div class="card__value ${d.percentGasto > 80 ? 'card__value--pink' : 'card__value--lime'}">${pct(d.percentGasto)}</div>
    </div>
    <div class="card card--cyan">
      <div class="card__label">Patrimônio investido</div>
      <div class="card__value card__value--cyan">${brl(d.patrimonioInvestido)}</div>
    </div>
  `
}

function renderGraficoRosca(porCategoria) {
  if (chartsAtivos['rosca']) { chartsAtivos['rosca'].destroy(); delete chartsAtivos['rosca'] }
  const ctx = document.getElementById('chart-rosca')
  if (!ctx) return

  const cats   = Object.entries(porCategoria).filter(([, v]) => v.valor > 0)
  const labels = cats.map(([k]) => k)
  const values = cats.map(([, v]) => v.valor)
  const cores  = cats.map(([, v]) => v.cor)

  if (!values.length) {
    ctx.parentElement.querySelector('#rosca-legenda').innerHTML =
      '<p class="text-muted" style="font-size:0.8rem;text-align:center">Nenhum gasto no mês</p>'
    return
  }

  chartsAtivos['rosca'] = new Chart(ctx, {
    type: 'doughnut',
    data: { labels, datasets: [{ data: values, backgroundColor: cores, borderWidth: 2, borderColor: '#141414' }] },
    options: {
      cutout: '65%',
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: c => ` ${brl(c.raw)}` } }
      }
    }
  })

  const legenda = document.getElementById('rosca-legenda')
  if (legenda) {
    legenda.innerHTML = cats.map(([nome, v], i) => `
      <div style="display:flex;align-items:center;gap:0.5rem;font-size:0.8rem">
        <span style="width:10px;height:10px;background:${cores[i]};flex-shrink:0;display:inline-block"></span>
        <span class="text-muted">${nome}</span>
        <span style="margin-left:auto;font-family:var(--font-mono)">${brl(v.valor)}</span>
      </div>`).join('')
  }
}

async function renderRegra(d) {
  const cardRegra = document.getElementById('card-regra')
  const el = document.getElementById('regra-barras')
  if (!cardRegra || !el) return

  const cfg = await api.config.get().catch(() => ({ regraAtiva: false }))
  if (!cfg.regraAtiva) { cardRegra.style.display = 'none'; return }
  cardRegra.style.display = ''

  const { porCategoria, gastos: totalGastos } = d
  const regra = cfg.regra ?? { essencial: 50, lazer: 30, reserva: 20 }

  const itens = [
    { label: 'Essencial',  meta: regra.essencial, cor: 'var(--lime)', cat: 'Essencial'  },
    { label: 'Lazer',      meta: regra.lazer,      cor: 'var(--cyan)', cat: 'Lazer'      },
    { label: 'Futilidade', meta: 100 - regra.essencial - regra.lazer, cor: 'var(--pink)', cat: 'Futilidade' },
  ]

  el.innerHTML = itens.map(item => {
    const valor = porCategoria[item.cat]?.valor ?? 0
    const real  = totalGastos > 0 ? (valor / totalGastos * 100) : 0
    const ok    = real <= item.meta
    return `
      <div>
        <div style="display:flex;justify-content:space-between;font-size:0.8rem;margin-bottom:0.35rem;flex-wrap:wrap;gap:0.25rem">
          <span style="font-weight:700">${item.label}</span>
          <span style="color:${ok ? 'var(--lime)' : 'var(--pink)'}">${pct(real)}</span>
          <span class="text-muted">/ meta ${pct(item.meta)} · ${brl(valor)}</span>
        </div>
        <div class="progress-bar">
          <div class="progress-bar__fill" style="width:${Math.min(real,100)}%;background:${ok ? item.cor : 'var(--pink)'}"></div>
        </div>
      </div>`
  }).join('')
}

function renderMetas(metas) {
  const el = document.getElementById('metas-rapidas')
  if (!el || !metas.length) return
  el.innerHTML = `
    <div class="section-title">Metas</div>
    <div style="display:flex;flex-direction:column;gap:0.75rem">
      ${metas.map(m => `
        <div class="card" style="cursor:pointer" onclick="window.location.hash='metas'">
          <div style="display:flex;justify-content:space-between;margin-bottom:0.5rem">
            <span style="font-weight:700;font-size:0.9rem">${m.nome}</span>
            <span class="text-mono text-lime" style="font-size:0.9rem">${pct(m.progresso)}</span>
          </div>
          <div class="progress-bar">
            <div class="progress-bar__fill" style="width:${m.progresso}%"></div>
          </div>
          <div style="display:flex;justify-content:space-between;margin-top:0.4rem;font-size:0.8rem">
            <span class="text-muted">${brl(m.valor_atual)}</span>
            <span class="text-muted">de ${brl(m.valor_alvo)}</span>
          </div>
        </div>`).join('')}
    </div>
  `
}

function aguardarChart(fn) {
  if (typeof Chart !== 'undefined') { fn() }
  else { setTimeout(() => aguardarChart(fn), 100) }
}

function bindMes(el) {
  el.addEventListener('click', async (e) => {
    if (e.target.id === 'mes-prev') mesAtivo = navegarMes(mesAtivo, -1)
    if (e.target.id === 'mes-next') mesAtivo = navegarMes(mesAtivo, +1)
    if (['mes-prev','mes-next'].includes(e.target.id)) {
      document.getElementById('mes-label').textContent = exibirMes(mesAtivo)
      await carregarDados(el)
    }
  })
}