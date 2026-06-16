export function toast(msg, tipo = 'ok', duracao = 3000) {
  const container = document.getElementById('toast-container')
  if (!container) return
  const el = document.createElement('div')
  el.className = `toast toast--${tipo}`
  el.textContent = msg
  container.appendChild(el)
  setTimeout(() => el.remove(), duracao)
}

export function abrirModal({ titulo, corpo, rodape }) {
  const overlay  = document.getElementById('modal-overlay')
  const titleEl  = document.getElementById('modal-title')
  const bodyEl   = document.getElementById('modal-body')
  const footerEl = document.getElementById('modal-footer')

  if (!overlay) return

  titleEl.textContent = titulo ?? ''
  bodyEl.innerHTML = ''
  footerEl.innerHTML = ''

  if (typeof corpo === 'string') bodyEl.innerHTML = corpo
  else if (corpo instanceof HTMLElement) bodyEl.appendChild(corpo)

  if (typeof rodape === 'string') footerEl.innerHTML = rodape
  else if (rodape instanceof HTMLElement) footerEl.appendChild(rodape)

  overlay.classList.remove('hidden')
}

export function fecharModal() {
  const overlay = document.getElementById('modal-overlay')
  if (overlay) overlay.classList.add('hidden')
  const bodyEl   = document.getElementById('modal-body')
  const footerEl = document.getElementById('modal-footer')
  if (bodyEl)   bodyEl.innerHTML = ''
  if (footerEl) footerEl.innerHTML = ''
}