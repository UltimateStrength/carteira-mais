import { api } from '../api.js'
import { brl, pct, exibirMes, mesAtual, navegarMes } from '../utils.js'
import { toast } from '../components/ui.js'

let mesAtivo = mesAtual()
const charts = {}

export async function renderRelatorios(el) {
  mesAtivo = mesAtual()
  el.innerHTML = esqueleto()
  bindMes(el)
  await carregar(el)
}

function esqueleto() {
  return `
    <div class="page-header">
      <h1 class="page-title"><span>Análise</span>Relatórios</h1>
      <div class="mes-selector">
        <button id="rel-mes-prev">◀</button>
        <span class="mes-selector__label" id="rel-mes-label"></span>
        <button id="rel-mes-next">▶</button>
      </div>
    </div>
    <div class="cards-grid" id="cards-rel"></div>
    <div style="display:flex;flex-direction:column;gap:1rem;margin-bottom:1rem">
      <div class="chart-wrap">
        <div class="section-title">Receitas vs Gastos — 12 meses</div>
        <canvas id="chart-linha"></canvas>
      </div>
      <div class="chart-wrap">
        <div class="section-title">Gastos por categoria</div>
        <canvas id="chart-pizza"></canvas>
        <div id="pizza-legenda" style="margin-top:0.75rem;display:flex;flex-direction:column;gap:0.4rem"></div>
      </div>
      <div class="chart-wrap">
        <div class="section-title">Saldo acumulado</div>
        <canvas id="chart-saldo"></canvas>
      </div>
      <div class="chart-wrap">
        <div class="section-title">Receitas e Gastos por mês</div>
        <canvas id="chart-barras"></canvas>
      </div>
    </div>
    <div class="card">
      <div class="section-title">Histórico</div>
      <div id="tabela-wrap" style="overflow-x:auto"></div>
    </div>
  `
}

async function carregar(el) {
  const label = document.getElementById('rel-mes-label')
  if (label) label.textContent = exibirMes(mesAtivo)

  try {
    const d = await api.dashboard(mesAtivo)
    renderCards(d)
    aguardarChart(() => {
      renderLinha(d.historico12)
      renderPizza(d.porCategoria)
      renderSaldo(d.historico12)
      renderBarras(d.historico12)
    })
    renderTabela(d.historico12)
  } catch (e) {
    console.error(e)
    toast('Erro ao carregar relatórios', 'erro')
  }
}

function aguardarChart(fn) {
  if (typeof Chart !== 'undefined') { fn() }
  else { setTimeout(() => aguardarChart(fn), 100) }
}

function renderCards(d) {
  const mesesComGasto = d.historico12.filter(h => h.gastos > 0)
  const media = mesesComGasto.length
    ? mesesComGasto.reduce((a, h) => a + h.gastos, 0) / mesesComGasto.length : 0
  const melhor = d.historico12.reduce((b, h) => {
    const s = h.receitas - h.gastos
    return s > (b.saldo ?? -Infinity) ? { ...h, saldo: s } : b
  }, {})

  document.getElementById('cards-rel').innerHTML = `
    <div class="card card--lime">
      <div class="card__label">Receitas</div>
      <div class="card__value card__value--lime">${brl(d.receitas)}</div>
    </div>
    <div class="card card--pink">
      <div class="card__label">Gastos</div>
      <div class="card__value card__value--pink">${brl(d.gastos)}</div>
    </div>
    <div class="card">
      <div class="card__label">Média gastos/mês</div>
      <div class="card__value">${brl(media)}</div>
    </div>
    <div class="card">
      <div class="card__label">Melhor mês</div>
      <div class="card__value card__value--lime" style="font-size:1rem">${melhor.mes ? exibirMes(melhor.mes) : '—'}</div>
    </div>
  `
}

function destroyChart(key) {
  if (charts[key]) { charts[key].destroy(); delete charts[key] }
}

const opcs = () => ({
  responsive: true,
  plugins: {
    legend: { labels: { color: '#888', font: { family: 'Space Grotesk', size: 11 } } },
    tooltip: { backgroundColor: '#1C1C1C', borderColor: '#333', borderWidth: 1, titleColor: '#F5F5F5', bodyColor: '#888' }
  },
  scales: {
    x: { ticks: { color: '#888', font: { size: 10 } }, grid: { color: '#1C1C1C' } },
    y: { ticks: { color: '#888', font: { size: 10 }, callback: v => `R$${v}` }, grid: { color: '#1C1C1C' } }
  }
})

function renderLinha(h) {
  destroyChart('linha')
  const ctx = document.getElementById('chart-linha')
  if (!ctx) return
  charts['linha'] = new Chart(ctx, {
    type: 'line',
    data: {
      labels: h.map(x => x.mes.slice(5)),
      datasets: [
        { label: 'Receitas', data: h.map(x => x.receitas), borderColor: '#C8FF00', backgroundColor: 'rgba(200,255,0,0.08)', tension: 0.3, fill: true, pointBackgroundColor: '#C8FF00', pointRadius: 3 },
        { label: 'Gastos',   data: h.map(x => x.gastos),   borderColor: '#FF3CAC', backgroundColor: 'rgba(255,60,172,0.08)', tension: 0.3, fill: true, pointBackgroundColor: '#FF3CAC', pointRadius: 3 },
      ]
    },
    options: opcs()
  })
}

function renderPizza(porCategoria) {
  destroyChart('pizza')
  const ctx = document.getElementById('chart-pizza')
  if (!ctx) return
  const cats = Object.entries(porCategoria).filter(([, v]) => v.valor > 0)
  if (!cats.length) { ctx.parentElement.innerHTML += '<p class="text-muted" style="font-size:0.8rem;text-align:center;margin-top:0.5rem">Nenhum gasto no mês</p>'; return }
  const labels = cats.map(([k]) => k)
  const values = cats.map(([, v]) => v.valor)
  const cores  = cats.map(([, v]) => v.cor)
  charts['pizza'] = new Chart(ctx, {
    type: 'doughnut',
    data: { labels, datasets: [{ data: values, backgroundColor: cores, borderWidth: 2, borderColor: '#141414' }] },
    options: { cutout: '60%', plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ` ${brl(c.raw)}` } } } }
  })
  const legenda = document.getElementById('pizza-legenda')
  if (legenda) {
    legenda.innerHTML = cats.map(([nome, v], i) => `
      <div style="display:flex;align-items:center;gap:0.5rem;font-size:0.8rem">
        <span style="width:10px;height:10px;background:${cores[i]};flex-shrink:0;display:inline-block"></span>
        <span class="text-muted">${nome}</span>
        <span style="margin-left:auto;font-family:var(--font-mono)">${brl(v.valor)}</span>
      </div>`).join('')
  }
}

function renderSaldo(h) {
  destroyChart('saldo')
  const ctx = document.getElementById('chart-saldo')
  if (!ctx) return
  let acc = 0
  charts['saldo'] = new Chart(ctx, {
    type: 'line',
    data: {
      labels: h.map(x => x.mes.slice(5)),
      datasets: [{ label: 'Saldo acumulado', data: h.map(x => { acc += x.receitas - x.gastos; return acc }), borderColor: '#00E5FF', backgroundColor: 'rgba(0,229,255,0.08)', tension: 0.3, fill: true, pointBackgroundColor: '#00E5FF', pointRadius: 3 }]
    },
    options: opcs()
  })
}

function renderBarras(h) {
  destroyChart('barras')
  const ctx = document.getElementById('chart-barras')
  if (!ctx) return
  charts['barras'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: h.map(x => x.mes.slice(5)),
      datasets: [
        { label: 'Receitas', data: h.map(x => x.receitas), backgroundColor: 'rgba(200,255,0,0.7)', borderColor: '#C8FF00', borderWidth: 1 },
        { label: 'Gastos',   data: h.map(x => x.gastos),   backgroundColor: 'rgba(255,60,172,0.7)', borderColor: '#FF3CAC', borderWidth: 1 },
      ]
    },
    options: opcs()
  })
}

function renderTabela(h) {
  document.getElementById('tabela-wrap').innerHTML = `
    <table>
      <thead><tr><th>Mês</th><th>Receitas</th><th>Gastos</th><th>Saldo</th><th>%</th></tr></thead>
      <tbody>
        ${[...h].reverse().map(x => {
          const s = x.receitas - x.gastos
          return `<tr>
            <td class="text-mono">${exibirMes(x.mes)}</td>
            <td class="text-mono text-lime">${brl(x.receitas)}</td>
            <td class="text-mono text-pink">${brl(x.gastos)}</td>
            <td class="text-mono ${s >= 0 ? 'text-lime' : 'text-pink'}">${brl(s)}</td>
            <td class="text-muted">${x.receitas > 0 ? pct(x.gastos / x.receitas * 100) : '—'}</td>
          </tr>`
        }).join('')}
      </tbody>
    </table>`
}

function bindMes(el) {
  el.addEventListener('click', async (e) => {
    if (e.target.id === 'rel-mes-prev') mesAtivo = navegarMes(mesAtivo, -1)
    if (e.target.id === 'rel-mes-next') mesAtivo = navegarMes(mesAtivo, +1)
    if (['rel-mes-prev','rel-mes-next'].includes(e.target.id)) await carregar(el)
  })
}