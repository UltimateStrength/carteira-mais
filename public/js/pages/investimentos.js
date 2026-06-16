import { api } from '../api.js'
import { brl, pct, corPerfil } from '../utils.js'
import { toast, abrirModal, fecharModal } from '../components/ui.js'

let chartAtivo = null

export async function renderInvestimentos(el) {
  el.innerHTML = esqueleto()
  await carregar(el)
}

function esqueleto() {
  return `
    <div class="page-header">
      <h1 class="page-title"><span>Patrimônio</span>Investimentos</h1>
      <button class="btn btn--cyan btn--sm" id="btn-novo">+ Novo</button>
    </div>
    <div class="cards-grid" id="cards-inv"></div>

    <div class="chart-wrap" style="margin-bottom:1rem">
      <div class="section-title">Por perfil de risco</div>
      <canvas id="chart-perfil"></canvas>
      <div id="perfil-legenda" style="margin-top:0.75rem;display:flex;flex-direction:column;gap:0.4rem"></div>
    </div>

    <div id="lista-inv"></div>
  `
}

async function carregar(el) {
  try {
    const lista = await api.investimentos.list()
    renderCards(lista)
    renderGrafico(lista)
    renderLista(lista)
    document.getElementById('btn-novo')?.addEventListener('click', () => abrirFormInvestimento(null, lista))
  } catch { toast('Erro ao carregar investimentos', 'erro') }
}

function renderCards(lista) {
  const totalAtual      = lista.reduce((a, i) => a + i.valor_atual, 0)
  const totalInvestido  = lista.reduce((a, i) => a + i._totais.investidoLiquido, 0)
  const totalRendimento = totalAtual - totalInvestido

  document.getElementById('cards-inv').innerHTML = `
    <div class="card card--cyan">
      <div class="card__label">Patrimônio atual</div>
      <div class="card__value card__value--cyan">${brl(totalAtual)}</div>
    </div>
    <div class="card">
      <div class="card__label">Total investido</div>
      <div class="card__value">${brl(totalInvestido)}</div>
    </div>
    <div class="card ${totalRendimento >= 0 ? 'card--lime' : 'card--pink'}">
      <div class="card__label">Rendimento</div>
      <div class="card__value ${totalRendimento >= 0 ? 'card__value--lime' : 'card__value--pink'}">${brl(totalRendimento)}</div>
    </div>
    <div class="card">
      <div class="card__label">Investimentos</div>
      <div class="card__value">${lista.length}</div>
    </div>
  `
}

function renderGrafico(lista) {
  if (chartAtivo) { chartAtivo.destroy(); chartAtivo = null }
  const ctx = document.getElementById('chart-perfil')
  if (!ctx || typeof Chart === 'undefined') return

  const perfis = { conservador: 0, moderado: 0, arrojado: 0 }
  lista.forEach(i => { perfis[i.perfil] = (perfis[i.perfil] ?? 0) + i.valor_atual })

  const labels = Object.keys(perfis).filter(p => perfis[p] > 0)
  const values = labels.map(p => perfis[p])
  const cores  = labels.map(p => corPerfil(p))

  if (!values.length) return

  chartAtivo = new Chart(ctx, {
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

  const legenda = document.getElementById('perfil-legenda')
  if (legenda) {
    legenda.innerHTML = labels.map((p, i) => `
      <div style="display:flex;align-items:center;gap:0.5rem;font-size:0.8rem">
        <span style="width:10px;height:10px;background:${cores[i]};flex-shrink:0;display:inline-block"></span>
        <span class="text-muted" style="text-transform:capitalize">${p}</span>
        <span style="margin-left:auto;font-family:var(--font-mono)">${brl(values[i])}</span>
      </div>`).join('')
  }
}

function renderLista(lista) {
  const el = document.getElementById('lista-inv')
  if (!lista.length) {
    el.innerHTML = `
      <div class="empty-state">
        <span class="empty-state__icon">📈</span>
        <p class="empty-state__title">Nenhum investimento</p>
        <p class="empty-state__desc">Clique em "+ Novo" para começar.</p>
      </div>`
    return
  }

  el.innerHTML = `
    <div class="section-title">Seus investimentos</div>
    <div style="display:flex;flex-direction:column;gap:0.75rem">
      ${lista.map(inv => {
        const cor = corPerfil(inv.perfil)
        const t   = inv._totais
        return `
          <div class="card" style="box-shadow:4px 4px 0 ${cor}">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:0.75rem;gap:0.5rem;flex-wrap:wrap">
              <div>
                <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;color:${cor};margin-bottom:0.25rem">${inv.perfil}</div>
                <div style="font-size:1.1rem;font-weight:700">${inv.nome}</div>
              </div>
              <div style="display:flex;gap:0.4rem;flex-wrap:wrap">
                <button class="btn btn--ghost btn--sm" data-action="aporte" data-id="${inv.id}">+ Aporte</button>
                <button class="btn btn--ghost btn--sm" data-action="editar" data-id="${inv.id}">Editar</button>
                <button class="btn btn--ghost btn--sm text-pink" data-action="apagar" data-id="${inv.id}">✕</button>
              </div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.75rem">
              <div>
                <div style="font-size:10px;color:var(--text-muted);font-weight:700;text-transform:uppercase;margin-bottom:0.25rem">Investido</div>
                <div class="text-mono" style="font-weight:700;font-size:0.95rem">${brl(t.investidoLiquido)}</div>
              </div>
              <div>
                <div style="font-size:10px;color:var(--text-muted);font-weight:700;text-transform:uppercase;margin-bottom:0.25rem">Valor atual</div>
                <div class="text-mono" style="font-weight:700;font-size:0.95rem;color:${cor}">${brl(inv.valor_atual)}</div>
              </div>
              <div>
                <div style="font-size:10px;color:var(--text-muted);font-weight:700;text-transform:uppercase;margin-bottom:0.25rem">Rendimento</div>
                <div class="text-mono" style="font-weight:700;font-size:0.95rem;color:${t.rendimento >= 0 ? 'var(--lime)' : 'var(--pink)'}">${brl(t.rendimento)}</div>
              </div>
              <div>
                <div style="font-size:10px;color:var(--text-muted);font-weight:700;text-transform:uppercase;margin-bottom:0.25rem">Rentabilidade</div>
                <div class="text-mono" style="font-weight:700;font-size:0.95rem;color:${t.percentRendimento >= 0 ? 'var(--lime)' : 'var(--pink)'}">${pct(t.percentRendimento)}</div>
              </div>
            </div>
          </div>`
      }).join('')}
    </div>
  `

  el.querySelectorAll('[data-action]').forEach(btn => {
    const { action, id } = btn.dataset
    btn.addEventListener('click', () => {
      if (action === 'aporte') abrirFormAporte(id, lista)
      if (action === 'editar') abrirFormInvestimento(id, lista)
      if (action === 'apagar') confirmarApagar(id)
    })
  })
}

async function abrirFormInvestimento(id, lista) {
  const inv = id ? lista.find(i => i.id === id) : null
  const corpo = document.createElement('div')
  corpo.style.cssText = 'display:flex;flex-direction:column;gap:1rem'
  corpo.innerHTML = `
    <div class="input-group">
      <label class="input-label">Nome</label>
      <input class="input" id="f-nome" value="${inv?.nome ?? ''}" placeholder="Ex: Tesouro Direto, PETR4..." />
    </div>
    <div class="input-group">
      <label class="input-label">Perfil de risco</label>
      <select class="input" id="f-perfil">
        <option value="conservador" ${inv?.perfil === 'conservador' ? 'selected' : ''}>🟢 Conservador</option>
        <option value="moderado"    ${inv?.perfil === 'moderado'    ? 'selected' : ''}>🟡 Moderado</option>
        <option value="arrojado"    ${inv?.perfil === 'arrojado'    ? 'selected' : ''}>🔴 Arrojado</option>
      </select>
    </div>
    ${inv ? `
    <div class="input-group">
      <label class="input-label">Valor atual (R$)</label>
      <input class="input" id="f-valor-atual" type="number" min="0" step="0.01" value="${inv.valor_atual}" />
    </div>` : ''}
  `
  const rodape = document.createElement('div')
  rodape.style.cssText = 'display:flex;gap:0.75rem;justify-content:flex-end'
  rodape.innerHTML = `
    <button class="btn btn--ghost" id="m-cancelar">Cancelar</button>
    <button class="btn btn--cyan" id="m-salvar">Salvar</button>
  `
  abrirModal({ titulo: id ? 'Editar investimento' : 'Novo investimento', corpo, rodape })
  document.getElementById('m-cancelar').addEventListener('click', fecharModal)
  document.getElementById('m-salvar').addEventListener('click', async () => {
    const body = {
      nome:   document.getElementById('f-nome').value.trim(),
      perfil: document.getElementById('f-perfil').value,
    }
    if (id) body.valor_atual = parseFloat(document.getElementById('f-valor-atual').value) || 0
    if (!body.nome) return toast('Informe o nome', 'info')
    try {
      id ? await api.investimentos.update(id, body) : await api.investimentos.create(body)
      fecharModal()
      toast('Salvo', 'ok')
      await carregar(document.getElementById('page-investimentos'))
    } catch (e) { toast(e.message, 'erro') }
  })
}

async function abrirFormAporte(id, lista) {
  const inv = lista.find(i => i.id === id)
  const corpo = document.createElement('div')
  corpo.style.cssText = 'display:flex;flex-direction:column;gap:1rem'
  corpo.innerHTML = `
    <p class="text-muted" style="font-size:0.875rem">Investimento: <strong style="color:var(--cyan)">${inv?.nome}</strong></p>
    <div class="input-group">
      <label class="input-label">Tipo</label>
      <select class="input" id="f-tipo">
        <option value="entrada">Aporte (entrada)</option>
        <option value="saida">Retirada (saída)</option>
      </select>
    </div>
    <div class="input-group">
      <label class="input-label">Valor da operação (R$)</label>
      <input class="input" id="f-valor" type="number" min="0" step="0.01" placeholder="0,00" />
    </div>
    <div class="input-group">
      <label class="input-label">Valor atual após operação (R$)</label>
      <input class="input" id="f-valor-atual" type="number" min="0" step="0.01" value="${inv?.valor_atual ?? 0}" />
    </div>
    <div class="input-group">
      <label class="input-label">Data</label>
      <input class="input" id="f-data" type="date" value="${new Date().toISOString().split('T')[0]}" />
    </div>
  `
  const rodape = document.createElement('div')
  rodape.style.cssText = 'display:flex;gap:0.75rem;justify-content:flex-end'
  rodape.innerHTML = `
    <button class="btn btn--ghost" id="m-cancelar">Cancelar</button>
    <button class="btn btn--cyan" id="m-salvar">Registrar</button>
  `
  abrirModal({ titulo: 'Registrar aporte / retirada', corpo, rodape })
  document.getElementById('m-cancelar').addEventListener('click', fecharModal)
  document.getElementById('m-salvar').addEventListener('click', async () => {
    const valor = parseFloat(document.getElementById('f-valor').value)
    const valorAtual = parseFloat(document.getElementById('f-valor-atual').value)
    if (!valor || isNaN(valor)) return toast('Informe o valor', 'info')
    try {
      await api.investimentos.aporte(id, {
        valor,
        tipo: document.getElementById('f-tipo').value,
        data: document.getElementById('f-data').value,
      })
      await api.investimentos.update(id, { valor_atual: valorAtual })
      fecharModal()
      toast('Registrado', 'ok')
      await carregar(document.getElementById('page-investimentos'))
    } catch (e) { toast(e.message, 'erro') }
  })
}

async function confirmarApagar(id) {
  const rodape = document.createElement('div')
  rodape.style.cssText = 'display:flex;gap:0.75rem;justify-content:flex-end'
  rodape.innerHTML = `
    <button class="btn btn--ghost" id="m-cancelar">Cancelar</button>
    <button class="btn btn--pink" id="m-apagar">Apagar</button>
  `
  abrirModal({ titulo: 'Apagar investimento', corpo: '<p>Todo o histórico de aportes será perdido.</p>', rodape })
  document.getElementById('m-cancelar').addEventListener('click', fecharModal)
  document.getElementById('m-apagar').addEventListener('click', async () => {
    try {
      await api.investimentos.remove(id)
      fecharModal()
      toast('Removido', 'ok')
      await carregar(document.getElementById('page-investimentos'))
    } catch (e) { toast(e.message, 'erro') }
  })
}