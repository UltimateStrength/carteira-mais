import { api } from '../api.js'
import { brl, exibirMes, mesAtual, navegarMes, exibirData } from '../utils.js'
import { toast, abrirModal, fecharModal } from '../components/ui.js'
import { autocomplete } from '../components/autocomplete.js'

let mesAtivo = mesAtual()

export async function renderReceitas(el) {
  el.innerHTML = esqueleto()
  bindMes(el)
  bindNova()
  await carregar(el)
}

function esqueleto() {
  return `
    <div class="page-header">
      <div>
        <h1 class="page-title"><span>Entradas</span>Receitas</h1>
      </div>
      <div style="display:flex;gap:0.75rem;align-items:center;flex-wrap:wrap">
        <div class="mes-selector">
          <button id="rec-mes-prev">◀</button>
          <span class="mes-selector__label" id="rec-mes-label"></span>
          <button id="rec-mes-next">▶</button>
        </div>
        <button class="btn btn--lime" id="btn-nova">+ Nova receita</button>
      </div>
    </div>
    <div class="cards-grid" id="cards-receita"></div>
    <div class="table-wrap" id="tabela-wrap"></div>
  `
}

function renderCards(receitas) {
  const totalMensal = receitas
    .filter(r => r.recorrente)
    .reduce((a, r) => a + r.valor, 0)

  const totalMes = receitas.reduce((a, r) => {
    const h = r.historico.find(h => h.mes === mesAtivo)
    if (r.recorrente) return a + (h ? (h.recebido ? h.valor : 0) : r.valor)
    return a + (h?.recebido ? h.valor : 0)
  }, 0)

  document.getElementById('cards-receita').innerHTML = `
    <div class="card card--lime">
      <div class="card__label">Total no mês</div>
      <div class="card__value card__value--lime">${brl(totalMes)}</div>
    </div>
    <div class="card">
      <div class="card__label">Recorrente mensal</div>
      <div class="card__value">${brl(totalMensal)}</div>
    </div>
    <div class="card">
      <div class="card__label">Fontes ativas</div>
      <div class="card__value">${receitas.length}</div>
    </div>
  `
}

function renderTabela(receitas) {
  if (!receitas.length) {
    document.getElementById('tabela-wrap').innerHTML = `
      <div class="empty-state">
        <span class="empty-state__icon">💸</span>
        <p class="empty-state__title">Nenhuma receita cadastrada</p>
        <p class="empty-state__desc">Clique em "Nova receita" para começar.</p>
      </div>`
    return
  }

  const linhas = receitas.map(r => {
    const h = r.historico.find(h => h.mes === mesAtivo)
    const recebido = r.recorrente
      ? (h ? h.recebido : true)
      : (h?.recebido ?? false)
    const valorMes = r.recorrente
      ? (h ? h.valor : r.valor)
      : (h?.valor ?? r.valor)

    return `
      <tr>
        <td><strong>${r.titulo}</strong></td>
        <td class="text-muted" style="font-size:0.8rem">${r.descricao || '—'}</td>
        <td><span class="badge ${r.recorrente ? 'badge--lime' : 'badge--muted'}">${r.recorrente ? 'Mensal' : 'Pontual'}</span></td>
        <td class="text-mono">${brl(valorMes)}</td>
        <td>
          <label class="toggle">
            <input type="checkbox" data-id="${r.id}" data-tipo="recebido" ${recebido ? 'checked' : ''}>
            <span class="toggle__box"></span>
            <span>${recebido ? 'Recebido' : 'Pendente'}</span>
          </label>
        </td>
        <td>
          <div style="display:flex;gap:0.5rem">
            <button class="btn btn--ghost btn--sm" data-action="editar" data-id="${r.id}">Editar</button>
            <button class="btn btn--ghost btn--sm text-pink" data-action="apagar" data-id="${r.id}">Apagar</button>
          </div>
        </td>
      </tr>`
  }).join('')

  document.getElementById('tabela-wrap').innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Título</th><th>Descrição</th><th>Tipo</th>
          <th>Valor</th><th>Status</th><th>Ações</th>
        </tr>
      </thead>
      <tbody>${linhas}</tbody>
    </table>`

  document.querySelectorAll('[data-tipo="recebido"]').forEach(cb => {
    cb.addEventListener('change', async (e) => {
      try {
        await api.receitas.historico(e.target.dataset.id, {
          mes: mesAtivo, recebido: e.target.checked
        })
        toast(e.target.checked ? 'Marcado como recebido' : 'Desmarcado', 'ok')
      } catch { toast('Erro ao atualizar', 'erro') }
    })
  })

  document.querySelectorAll('[data-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      const { action, id } = btn.dataset
      if (action === 'editar') abrirFormReceita(id)
      if (action === 'apagar') confirmarApagar(id)
    })
  })
}

function bindNova() {
  document.getElementById('btn-nova')?.addEventListener('click', () => abrirFormReceita())
}

async function abrirFormReceita(id) {
  let receita = null
  if (id) {
    const lista = await api.receitas.list()
    receita = lista.find(r => r.id === id)
  }

  const corpo = document.createElement('div')
  corpo.style.cssText = 'display:flex;flex-direction:column;gap:1rem'
  corpo.innerHTML = `
    <div class="input-group autocomplete-wrap">
      <label class="input-label">Título</label>
      <input class="input" id="f-titulo" value="${receita?.titulo ?? ''}" placeholder="Ex: Salário, Freelance..." />
    </div>
    <div class="input-group">
      <label class="input-label">Valor padrão (R$)</label>
      <input class="input" id="f-valor" type="number" min="0" step="0.01" value="${receita?.valor ?? ''}" />
    </div>
    <div class="input-group">
      <label class="input-label">Descrição (opcional)</label>
      <input class="input" id="f-desc" value="${receita?.descricao ?? ''}" placeholder="Detalhes..." />
    </div>
    <label class="toggle">
      <input type="checkbox" id="f-recorrente" ${receita?.recorrente ? 'checked' : ''}>
      <span class="toggle__box"></span>
      <span>Receita mensal recorrente</span>
    </label>
  `

  autocomplete(corpo.querySelector('#f-titulo'), api.receitas.titulos)

  const rodape = document.createElement('div')
  rodape.style.cssText = 'display:flex;gap:0.75rem;justify-content:flex-end'
  rodape.innerHTML = `
    <button class="btn btn--ghost" id="m-cancelar">Cancelar</button>
    <button class="btn btn--lime" id="m-salvar">Salvar</button>
  `

  abrirModal({ titulo: id ? 'Editar receita' : 'Nova receita', corpo, rodape })

  document.getElementById('m-cancelar').addEventListener('click', fecharModal)
  document.getElementById('m-salvar').addEventListener('click', async () => {
    const body = {
      titulo:     document.getElementById('f-titulo').value.trim(),
      valor:      parseFloat(document.getElementById('f-valor').value),
      descricao:  document.getElementById('f-desc').value.trim(),
      recorrente: document.getElementById('f-recorrente').checked,
    }
    if (!body.titulo || isNaN(body.valor)) return toast('Preencha título e valor', 'info')
    try {
      id ? await api.receitas.update(id, body) : await api.receitas.create(body)
      fecharModal()
      toast(id ? 'Receita atualizada' : 'Receita criada', 'ok')
      await carregar(document.getElementById('page-receitas'))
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
  abrirModal({
    titulo: 'Apagar receita',
    corpo: '<p>Tem certeza? O histórico mensal será perdido.</p>',
    rodape
  })
  document.getElementById('m-cancelar').addEventListener('click', fecharModal)
  document.getElementById('m-apagar').addEventListener('click', async () => {
    try {
      await api.receitas.remove(id)
      fecharModal()
      toast('Receita removida', 'ok')
      await carregar(document.getElementById('page-receitas'))
    } catch (e) { toast(e.message, 'erro') }
  })
}

function bindMes(el) {
  el.addEventListener('click', async (e) => {
    if (e.target.id === 'rec-mes-prev') mesAtivo = navegarMes(mesAtivo, -1)
    if (e.target.id === 'rec-mes-next') mesAtivo = navegarMes(mesAtivo, +1)
    if (['rec-mes-prev','rec-mes-next'].includes(e.target.id)) await carregar(el)
  })
}

async function carregar(el) {
  const label = document.getElementById('rec-mes-label')
  if (label) label.textContent = exibirMes(mesAtivo)
  try {
    const receitas = await api.receitas.list()
    renderCards(receitas)
    renderTabela(receitas)
  } catch { toast('Erro ao carregar receitas', 'erro') }
}