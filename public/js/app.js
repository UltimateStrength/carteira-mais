import { api }      from './api.js'
import { iniciais } from './utils.js'
import { toast }    from './components/ui.js'

import { renderDashboard }     from './pages/dashboard.js'
import { renderReceitas }      from './pages/receitas.js'
import { renderGastos }        from './pages/gastos.js'
import { renderInvestimentos } from './pages/investimentos.js'
import { renderMetas }         from './pages/metas.js'
import { renderRelatorios }    from './pages/relatorios.js'
import { renderMenu }          from './pages/menu.js'

const PAGES = {
  dashboard:     renderDashboard,
  receitas:      renderReceitas,
  gastos:        renderGastos,
  investimentos: renderInvestimentos,
  metas:         renderMetas,
  relatorios:    renderRelatorios,
  menu:          renderMenu,
}

let paginaAtual = 'dashboard'

export function navegar(pagina) {
  if (!PAGES[pagina]) return
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'))
  document.querySelectorAll('.bottom-nav__item').forEach(b => {
    b.classList.toggle('active', b.dataset.page === pagina)
  })
  const el = document.getElementById(`page-${pagina}`)
  el.classList.remove('hidden')
  paginaAtual = pagina
  PAGES[pagina](el)
  history.pushState({ pagina }, '', `#${pagina}`)
}

export async function carregarPerfil() {
  try {
    const p = await api.perfil.get()
    return p
  } catch { return null }
}

document.addEventListener('DOMContentLoaded', async () => {
  document.querySelectorAll('.bottom-nav__item').forEach(btn => {
    btn.addEventListener('click', () => navegar(btn.dataset.page))
  })

  document.getElementById('modal-close')?.addEventListener('click', () => {
    document.getElementById('modal-overlay').classList.add('hidden')
  })
  document.getElementById('modal-overlay')?.addEventListener('click', (e) => {
    if (e.target.id === 'modal-overlay')
      document.getElementById('modal-overlay').classList.add('hidden')
  })

  const hash = location.hash.slice(1)
  navegar(PAGES[hash] ? hash : 'dashboard')

  window.addEventListener('popstate', (e) => {
    if (e.state?.pagina) navegar(e.state.pagina)
  })
})

export { toast }