import { api } from '../api.js'
import { brl, exibirMes, mesAtual, navegarMes, exibirData } from '../utils.js'
import { toast, abrirModal, fecharModal } from '../components/ui.js'
import { autocomplete } from '../components/autocomplete.js'

let mesAtivo = mesAtual()
let categorias = []

export async function renderGastos(el) {
  el.innerHTML = esqueleto()
  categorias = await api.categorias.list()
  bindMes(el)
  bindBotoes()
  await carregar(el)
}

function esqueleto() {
  return `
    <div class="page-header">
      <h1 class="page-title"><span>Saídas</span>Gastos</h1>
      <div style="display:flex;gap:0.75rem;align-items:center;flex-wrap:wrap">
        <div class="mes-selector">
          <button id="gas-mes-prev">◀</button>
          <span class="mes-selector__label" id="gas-mes-label"></span>
          <button id="gas-mes-next">▶</button>
        </div>
        <button class="btn btn--ghost btn--sm" id="btn-categoria">+ Categoria</button>
        <button class="btn btn--pink" id="btn-novo">+ Novo gasto</button>
      </div>
    </div>
    <div class="cards-grid" id="cards-gasto"></div>
    <div class="table-wrap" id="tabela-wrap"></div>
  `
}

function renderCards(gastos) {
  const total = gastos.reduce((a, g) => a + g.valor, 0)
  const porCat = {}
  categorias.forEach(c => { porCat[c.id] = { nome: c.nome, cor: c.cor, total: 0 } })
  gastos.forEach(g => { if (porCat[g.categoria_id]) porCat[g.categoria_id].total += g.valor })

  const catCards = Object.values(porCat)
    .filter(c => c.total > 0)
    .map(c => `
      <div class="card">
        <div class="card__label" style="color:${c.cor}">${c.nome}</div>
        <div class="card__value" style="color:${c.cor}">${brl(c.total)}</div>
      </div>`).join('')

  document.getElementById('cards-gasto').innerHTML = `
    <div class="card card--pink">
      <div class="card__label">Total no mês</div>
      <div class="card__value card__value--pink">${brl(total)}</div>
    </div>
    <div class="card">
      <div class="card__label">Lançamentos</div>
      <div class="card__value">${gastos.length}</div>
    </div>
    ${catCards}
  `
}

function renderTabela(gastos) {
  const wrap = document.getElementById('tabela-wrap')
  if (!gastos.length) {
    wrap.innerHTML = `
      <div class="empty-state">
        <span class="empty-state__icon">🧾</span>
        <p class="empty-state__title">Nenhum gasto no mês</p>
        <p class="empty-state__desc">Clique em "Novo gasto" para registrar.</p>
      </div>`
    return
  }

  const catMap = {}
  categorias.forEach(c => catMap[c.id] = c)

  const linhas = gastos.map(g => {
    const cat = catMap[g.categoria_id]
    return `
      <tr>
        <td><strong>${g.titulo}</strong></td>
        <td class="text-muted" style="font-size:0.8rem">${g.descricao || '—'}</td>
        <td>
          ${cat ? `<span class="badge" style="color:${cat.cor};border-color:${cat.cor}">${cat.nome}</span>` : '—'}
        </td>
        <td>${exibirData(g.data)}</td>
        <td class="text-mono text-pink">${brl(g.valor)}</td>
        <td>
          ${g.lista?.length ? `<span class="badge badge--muted">${g.lista.length} itens</span>` : ''}
          ${g.recorrente ? `<span class="badge badge--cyan">Fixo</span>` : ''}
        </td>
        <td>
          <div style="display:flex;gap:0.5rem">
            <button class="btn btn--ghost btn--sm" data-action="editar" data-id="${g.id}">Editar</button>
            <button class="btn btn--ghost btn--sm text-pink" data-action="apagar" data-id="${g.id}">Apagar</button>
          </div>
        </td>
      </tr>`
  }).join('')

  wrap.innerHTML = `
    <table>
      <thead>
        <tr><th>Título</th><th>Descrição</th><th>Categoria</th><th>Data</th><th>Valor</th><th>Tags</th><th>Ações</th></tr>
      </thead>
      <tbody>${linhas}</tbody>
    </table>`

  wrap.querySelectorAll('[data-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      const { action, id } = btn.dataset
      if (action === 'editar') abrirFormGasto(id)
      if (action === 'apagar') confirmarApagar(id)
    })
  })
}

function bindBotoes() {
  document.getElementById('btn-novo')?.addEventListener('click', () => abrirFormGasto())
  document.getElementById('btn-categoria')?.addEventListener('click', () => abrirFormCategoria())
}

async function abrirFormGasto(id) {
  let gasto = null
  if (id) {
    const lista = await api.gastos.list()
    gasto = lista.find(g => g.id === id)
  }

  const usarLista = gasto?.lista?.length > 0

  const corpo = document.createElement('div')
  corpo.style.cssText = 'display:flex;flex-direction:column;gap:1rem'
  corpo.innerHTML = `
    <div class="input-group">
      <label class="input-label">Título</label>
      <input class="input" id="f-titulo" value="${gasto?.titulo ?? ''}" placeholder="Ex: Mercado, Netflix..." />
    </div>
    <div class="input-group">
      <label class="input-label">Categoria</label>
      <select class="input" id="f-categoria">
        ${categorias.map(c => `<option value="${c.id}" ${gasto?.categoria_id === c.id ? 'selected' : ''}>${c.nome}</option>`).join('')}
      </select>
    </div>
    <div class="input-group">
      <label class="input-label">Data</label>
      <input class="input" id="f-data" type="date" value="${gasto?.data ?? new Date().toISOString().split('T')[0]}" />
    </div>
    <label class="toggle">
      <input type="checkbox" id="f-usar-lista" ${usarLista ? 'checked' : ''}>
      <span class="toggle__box"></span>
      <span>Modo lista (somar itens)</span>
    </label>
    <div id="area-valor">
      ${usarLista ? '' : `
        <div class="input-group">
          <label class="input-label">Valor (R$)</label>
          <input class="input" id="f-valor" type="number" min="0" step="0.01" value="${gasto?.valor ?? ''}" />
        </div>`}
    </div>
    <div id="area-lista" style="${usarLista ? '' : 'display:none'}">
      <div class="section-title">Itens</div>
      <div id="lista-itens"></div>
      <button class="btn btn--ghost btn--sm" id="btn-add-item" style="margin-top:0.5rem">+ Item</button>
      <div style="margin-top:0.5rem;font-size:0.8rem" class="text-muted">Total: <span class="text-mono text-lime" id="total-lista">R$ 0,00</span></div>
    </div>
    <div class="input-group">
      <label class="input-label">Descrição (opcional)</label>
      <input class="input" id="f-desc" value="${gasto?.descricao ?? ''}" placeholder="Detalhes..." />
    </div>
    <label class="toggle">
      <input type="checkbox" id="f-recorrente" ${gasto?.recorrente ? 'checked' : ''}>
      <span class="toggle__box"></span>
      <span>Gasto fixo mensal</span>
    </label>
  `

  autocomplete(corpo.querySelector('#f-titulo'), api.gastos.titulos)

  if (usarLista && gasto?.lista?.length) {
    renderItens(corpo, gasto.lista)
  }

  corpo.querySelector('#f-usar-lista').addEventListener('change', (e) => {
    corpo.querySelector('#area-valor').style.display = e.target.checked ? 'none' : ''
    corpo.querySelector('#area-lista').style.display = e.target.checked ? '' : 'none'
    if (e.target.checked && !corpo.querySelector('.item-linha')) adicionarItem(corpo)
  })

  corpo.querySelector('#btn-add-item')?.addEventListener('click', () => adicionarItem(corpo))

  const rodape = document.createElement('div')
  rodape.style.cssText = 'display:flex;gap:0.75rem;justify-content:flex-end'
  rodape.innerHTML = `
    <button class="btn btn--ghost" id="m-cancelar">Cancelar</button>
    <button class="btn btn--pink" id="m-salvar">Salvar</button>
  `

  abrirModal({ titulo: id ? 'Editar gasto' : 'Novo gasto', corpo, rodape })

  document.getElementById('m-cancelar').addEventListener('click', fecharModal)
  document.getElementById('m-salvar').addEventListener('click', async () => {
    const usaLista = document.getElementById('f-usar-lista').checked
    const listaItens = usaLista ? coletarItens() : []

    const body = {
      titulo:      document.getElementById('f-titulo').value.trim(),
      categoria_id: document.getElementById('f-categoria').value,
      data:        document.getElementById('f-data').value,
      descricao:   document.getElementById('f-desc').value.trim(),
      recorrente:  document.getElementById('f-recorrente').checked,
      lista:       listaItens,
      valor:       usaLista ? 0 : parseFloat(document.getElementById('f-valor')?.value ?? 0),
    }

    if (!body.titulo || !body.data) return toast('Preencha título e data', 'info')
    if (!usaLista && (!body.valor || isNaN(body.valor))) return toast('Informe o valor', 'info')
    if (usaLista && !listaItens.length) return toast('Adicione ao menos um item', 'info')

    try {
      id ? await api.gastos.update(id, body) : await api.gastos.create(body)
      fecharModal()
      toast(id ? 'Gasto atualizado' : 'Gasto registrado', 'ok')
      await carregar(document.getElementById('page-gastos'))
    } catch (e) { toast(e.message, 'erro') }
  })
}

function renderItens(corpo, itens) {
  itens.forEach(item => adicionarItem(corpo, item))
}

function adicionarItem(corpo, item = null) {
  const container = corpo.querySelector('#lista-itens')
  const div = document.createElement('div')
  div.className = 'item-linha'
  div.style.cssText = 'display:flex;gap:0.5rem;margin-bottom:0.5rem;align-items:center'
  div.innerHTML = `
    <input class="input item-nome" placeholder="Nome" value="${item?.nome ?? ''}" style="flex:2" />
    <input class="input item-valor" type="number" placeholder="R$" value="${item?.valor ?? ''}" min="0" step="0.01" style="flex:1" />
    <button class="btn btn--ghost btn--sm text-pink" style="padding:0.5rem">✕</button>
  `
  div.querySelector('button').addEventListener('click', () => {
    div.remove()
    atualizarTotal(corpo)
  })
  div.querySelector('.item-valor').addEventListener('input', () => atualizarTotal(corpo))
  container.appendChild(div)
}

function atualizarTotal(corpo) {
  const total = [...corpo.querySelectorAll('.item-valor')]
    .reduce((a, i) => a + (parseFloat(i.value) || 0), 0)
  const el = corpo.querySelector('#total-lista')
  if (el) el.textContent = brl(total)
}

function coletarItens() {
  return [...document.querySelectorAll('.item-linha')].map(row => ({
    nome:  row.querySelector('.item-nome').value.trim(),
    valor: parseFloat(row.querySelector('.item-valor').value) || 0
  })).filter(i => i.nome && i.valor > 0)
}

async function abrirFormCategoria() {
  const corpo = document.createElement('div')
  corpo.style.cssText = 'display:flex;flex-direction:column;gap:1rem'
  corpo.innerHTML = `
    <div class="input-group">
      <label class="input-label">Nome</label>
      <input class="input" id="f-cat-nome" placeholder="Ex: Saúde, Transporte..." />
    </div>
    <div class="input-group">
      <label class="input-label">Cor</label>
      <input class="input" id="f-cat-cor" type="color" value="#C8FF00" style="height:44px;padding:0.25rem" />
    </div>
    <div class="input-group">
      <label class="input-label">Tipo</label>
      <select class="input" id="f-cat-tipo">
        <option value="essencial">Essencial</option>
        <option value="lazer">Lazer</option>
        <option value="futilidade">Futilidade</option>
      </select>
    </div>
    <div class="section-title">Categorias existentes</div>
    <div style="display:flex;flex-direction:column;gap:0.5rem">
      ${categorias.map(c => `
        <div style="display:flex;align-items:center;justify-content:space-between">
          <span class="badge" style="color:${c.cor};border-color:${c.cor}">${c.nome}</span>
          <button class="btn btn--ghost btn--sm text-pink" data-del="${c.id}">Apagar</button>
        </div>`).join('')}
    </div>
  `

  corpo.querySelectorAll('[data-del]').forEach(btn => {
    btn.addEventListener('click', async () => {
      try {
        await api.categorias.remove(btn.dataset.del)
        categorias = await api.categorias.list()
        fecharModal()
        toast('Categoria removida', 'ok')
      } catch (e) { toast(e.message, 'erro') }
    })
  })

  const rodape = document.createElement('div')
  rodape.style.cssText = 'display:flex;gap:0.75rem;justify-content:flex-end'
  rodape.innerHTML = `
    <button class="btn btn--ghost" id="m-cancelar">Cancelar</button>
    <button class="btn btn--lime" id="m-salvar">Criar</button>
  `

  abrirModal({ titulo: 'Categorias', corpo, rodape })

  document.getElementById('m-cancelar').addEventListener('click', fecharModal)
  document.getElementById('m-salvar').addEventListener('click', async () => {
    const body = {
      nome: document.getElementById('f-cat-nome').value.trim(),
      cor:  document.getElementById('f-cat-cor').value,
      tipo: document.getElementById('f-cat-tipo').value,
    }
    if (!body.nome) return toast('Informe o nome', 'info')
    try {
      await api.categorias.create(body)
      categorias = await api.categorias.list()
      fecharModal()
      toast('Categoria criada', 'ok')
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
  abrirModal({ titulo: 'Apagar gasto', corpo: '<p>Confirma exclusão deste gasto?</p>', rodape })
  document.getElementById('m-cancelar').addEventListener('click', fecharModal)
  document.getElementById('m-apagar').addEventListener('click', async () => {
    try {
      await api.gastos.remove(id)
      fecharModal()
      toast('Gasto removido', 'ok')
      await carregar(document.getElementById('page-gastos'))
    } catch (e) { toast(e.message, 'erro') }
  })
}

function bindMes(el) {
  el.addEventListener('click', async (e) => {
    if (e.target.id === 'gas-mes-prev') mesAtivo = navegarMes(mesAtivo, -1)
    if (e.target.id === 'gas-mes-next') mesAtivo = navegarMes(mesAtivo, +1)
    if (['gas-mes-prev','gas-mes-next'].includes(e.target.id)) await carregar(el)
  })
}

async function carregar(el) {
  const label = document.getElementById('gas-mes-label')
  if (label) label.textContent = exibirMes(mesAtivo)
  try {
    const gastos = await api.gastos.list({ mes: mesAtivo })
    renderCards(gastos)
    renderTabela(gastos)
  } catch { toast('Erro ao carregar gastos', 'erro') }
}