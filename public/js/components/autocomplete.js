// js/components/autocomplete.js
// Uso: autocomplete(inputEl, () => fetchTitulos())

export function autocomplete(input, getFn) {
  const wrap = input.parentElement
  wrap.classList.add('autocomplete-wrap')

  const list = document.createElement('div')
  list.className = 'autocomplete-list hidden'
  wrap.appendChild(list)

  let itens = []
  let ativo = -1

  // Carrega sugestões ao focar
  input.addEventListener('focus', async () => {
    itens = await getFn()
    renderizar(itens)
  })

  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase()
    const filtrado = q ? itens.filter(t => t.toLowerCase().includes(q)) : itens
    ativo = -1
    renderizar(filtrado)
  })

  // Navegação por teclado
  input.addEventListener('keydown', (e) => {
    const items = list.querySelectorAll('.autocomplete-item')
    if (!items.length) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      ativo = Math.min(ativo + 1, items.length - 1)
      atualizar(items)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      ativo = Math.max(ativo - 1, 0)
      atualizar(items)
    } else if (e.key === 'Enter' && ativo >= 0) {
      e.preventDefault()
      selecionar(items[ativo].textContent)
    } else if (e.key === 'Escape') {
      esconder()
    }
  })

  document.addEventListener('click', (e) => {
    if (!wrap.contains(e.target)) esconder()
  })

  function renderizar(arr) {
    list.innerHTML = ''
    if (!arr.length) { esconder(); return }

    arr.forEach(texto => {
      const item = document.createElement('div')
      item.className = 'autocomplete-item'
      item.textContent = texto
      item.addEventListener('mousedown', (e) => {
        e.preventDefault()
        selecionar(texto)
      })
      list.appendChild(item)
    })

    list.classList.remove('hidden')
  }

  function atualizar(items) {
    items.forEach((el, i) => el.classList.toggle('active', i === ativo))
  }

  function selecionar(valor) {
    input.value = valor
    input.dispatchEvent(new Event('input'))
    esconder()
  }

  function esconder() {
    list.classList.add('hidden')
    ativo = -1
  }
}
