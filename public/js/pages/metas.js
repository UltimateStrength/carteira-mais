import { api } from '../api.js'
import { brl, pct, exibirData } from '../utils.js'
import { toast, abrirModal, fecharModal } from '../components/ui.js'

export async function renderMetas(el) {
  el.innerHTML = esqueleto()
  await carregar(el)
}

function esqueleto() {
  return `
    <div class="page-header">
      <h1 class="page-title"><span>Objetivos</span>Metas</h1>
      <button class="btn btn--amber" id="btn-nova">+ Nova meta</button>
    </div>
    <div class="cards-grid" id="cards-metas"></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem" id="grid-metas"></div>
  `
}

async function carregar(el) {
  try {
    const metas = await api.metas.list()
    renderCards(metas)
    renderGrid(metas)
    document.getElementById('btn-nova')?.addEventListener('click', () => abrirForm())
  } catch { toast('Erro ao carregar metas', 'erro') }
}

function renderCards(metas) {
  const total     = metas.reduce((a, m) => a + m.valor_atual, 0)
  const alvo      = metas.reduce((a, m) => a + m.valor_alvo, 0)
  const concluidas = metas.filter(m => m._progresso >= 100).length

  document.getElementById('cards-metas').innerHTML = `
    <div class="card card--amber">
      <div class="card__label">Acumulado</div>
      <div class="card__value card__value--amber">${brl(total)}</div>
    </div>
    <div class="card">
      <div class="card__label">Total em metas</div>
      <div class="card__value">${brl(alvo)}</div>
    </div>
    <div class="card">
      <div class="card__label">Metas ativas</div>
      <div class="card__value">${metas.length}</div>
    </div>
    <div class="card card--lime">
      <div class="card__label">Concluídas</div>
      <div class="card__value card__value--lime">${concluidas}</div>
    </div>
  `
}

function renderGrid(metas) {
  const el = document.getElementById('grid-metas')
  if (!metas.length) {
    el.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <span class="empty-state__icon">🎯</span>
        <p class="empty-state__title">Nenhuma meta cadastrada</p>
        <p class="empty-state__desc">Defina um objetivo financeiro para acompanhar o progresso.</p>
      </div>`
    return
  }

  el.innerHTML = metas.map(m => {
    const concluida = m._progresso >= 100
    const cor = m.tipo === 'reserva' ? 'var(--cyan)' : 'var(--amber)'
    return `
      <div class="card" style="box-shadow:4px 4px 0 ${cor}">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:1rem">
          <div>
            <div class="card__label" style="color:${cor}">${m.tipo === 'reserva' ? '🛡️ Reserva' : '🎯 Meta'}</div>
            <div style="font-size:1.25rem;font-weight:700">${m.nome}</div>
            ${m.prazo ? `<div class="text-muted" style="font-size:0.8rem;margin-top:0.25rem">Prazo: ${exibirData(m.prazo)}</div>` : ''}
          </div>
          <div style="display:flex;gap:0.5rem">
            ${concluida ? `<span class="badge badge--lime">✓ Concluída</span>` : ''}
            <button class="btn btn--ghost btn--sm" data-action="atualizar" data-id="${m.id}">+ Valor</button>
            <button class="btn btn--ghost btn--sm" data-action="editar" data-id="${m.id}">Editar</button>
            <button class="btn btn--ghost btn--sm text-pink" data-action="apagar" data-id="${m.id}">✕</button>
          </div>
        </div>

        <div class="progress-bar" style="margin-bottom:0.75rem;height:12px">
          <div class="progress-bar__fill"
            style="width:${m._progresso}%;background:${concluida ? 'var(--lime)' : cor}">
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;font-size:0.875rem">
          <span class="text-mono" style="color:${cor};font-weight:700">${brl(m.valor_atual)}</span>
          <span class="text-muted">de ${brl(m.valor_alvo)}</span>
          <span class="text-mono" style="font-weight:700;color:${concluida ? 'var(--lime)' : 'var(--text)'}">${pct(m._progresso)}</span>
        </div>
        ${m._falta > 0 ? `<div class="text-muted" style="font-size:0.8rem;margin-top:0.5rem">Faltam ${brl(m._falta)}</div>` : ''}
      </div>`
  }).join('')

  el.querySelectorAll('[data-action]').forEach(btn => {
    const { action, id } = btn.dataset
    btn.addEventListener('click', () => {
      if (action === 'editar')    abrirForm(id, metas)
      if (action === 'atualizar') abrirAtualizarValor(id, metas)
      if (action === 'apagar')    confirmarApagar(id)
    })
  })
}

async function abrirForm(id, metas) {
  const meta = id ? metas.find(m => m.id === id) : null

  const corpo = document.createElement('div')
  corpo.style.cssText = 'display:flex;flex-direction:column;gap:1rem'
  corpo.innerHTML = `
    <div class="input-group">
      <label class="input-label">Nome</label>
      <input class="input" id="f-nome" value="${meta?.nome ?? ''}" placeholder="Ex: Reserva de emergência, Viagem..." />
    </div>
    <div class="input-group">
      <label class="input-label">Tipo</label>
      <select class="input" id="f-tipo">
        <option value="meta"    ${meta?.tipo === 'meta'    ? 'selected' : ''}>🎯 Meta</option>
        <option value="reserva" ${meta?.tipo === 'reserva' ? 'selected' : ''}>🛡️ Reserva</option>
      </select>
    </div>
    <div class="input-group">
      <label class="input-label">Valor alvo (R$)</label>
      <input class="input" id="f-alvo" type="number" min="0" step="0.01" value="${meta?.valor_alvo ?? ''}" />
    </div>
    <div class="input-group">
      <label class="input-label">Valor atual (R$)</label>
      <input class="input" id="f-atual" type="number" min="0" step="0.01" value="${meta?.valor_atual ?? 0}" />
    </div>
    <div class="input-group">
      <label class="input-label">Prazo (opcional)</label>
      <input class="input" id="f-prazo" type="date" value="${meta?.prazo ?? ''}" />
    </div>
  `

  const rodape = document.createElement('div')
  rodape.style.cssText = 'display:flex;gap:0.75rem;justify-content:flex-end'
  rodape.innerHTML = `
    <button class="btn btn--ghost" id="m-cancelar">Cancelar</button>
    <button class="btn btn--amber" id="m-salvar">Salvar</button>
  `

  abrirModal({ titulo: id ? 'Editar meta' : 'Nova meta', corpo, rodape })

  document.getElementById('m-cancelar').addEventListener('click', fecharModal)
  document.getElementById('m-salvar').addEventListener('click', async () => {
    const body = {
      nome:        document.getElementById('f-nome').value.trim(),
      tipo:        document.getElementById('f-tipo').value,
      valor_alvo:  parseFloat(document.getElementById('f-alvo').value),
      valor_atual: parseFloat(document.getElementById('f-atual').value) || 0,
      prazo:       document.getElementById('f-prazo').value || null,
    }
    if (!body.nome || isNaN(body.valor_alvo)) return toast('Preencha nome e valor alvo', 'info')
    try {
      id ? await api.metas.update(id, body) : await api.metas.create(body)
      fecharModal()
      toast(id ? 'Meta atualizada' : 'Meta criada', 'ok')
      await carregar(document.getElementById('page-metas'))
    } catch (e) { toast(e.message, 'erro') }
  })
}

async function abrirAtualizarValor(id, metas) {
  const meta = metas.find(m => m.id === id)
  const corpo = document.createElement('div')
  corpo.style.cssText = 'display:flex;flex-direction:column;gap:1rem'
  corpo.innerHTML = `
    <p class="text-muted" style="font-size:0.875rem">Meta: <strong>${meta?.nome}</strong></p>
    <div class="input-group">
      <label class="input-label">Novo valor atual (R$)</label>
      <input class="input" id="f-valor" type="number" min="0" step="0.01" value="${meta?.valor_atual ?? 0}" />
    </div>
  `

  const rodape = document.createElement('div')
  rodape.style.cssText = 'display:flex;gap:0.75rem;justify-content:flex-end'
  rodape.innerHTML = `
    <button class="btn btn--ghost" id="m-cancelar">Cancelar</button>
    <button class="btn btn--amber" id="m-salvar">Atualizar</button>
  `

  abrirModal({ titulo: 'Atualizar progresso', corpo, rodape })
  document.getElementById('m-cancelar').addEventListener('click', fecharModal)
  document.getElementById('m-salvar').addEventListener('click', async () => {
    const valor_atual = parseFloat(document.getElementById('f-valor').value)
    if (isNaN(valor_atual)) return toast('Informe o valor', 'info')
    try {
      await api.metas.update(id, { valor_atual })
      fecharModal()
      toast('Progresso atualizado', 'ok')
      await carregar(document.getElementById('page-metas'))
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
  abrirModal({ titulo: 'Apagar meta', corpo: '<p>Confirma exclusão desta meta?</p>', rodape })
  document.getElementById('m-cancelar').addEventListener('click', fecharModal)
  document.getElementById('m-apagar').addEventListener('click', async () => {
    try {
      await api.metas.remove(id)
      fecharModal()
      toast('Meta removida', 'ok')
      await carregar(document.getElementById('page-metas'))
    } catch (e) { toast(e.message, 'erro') }
  })
}