// js/utils.js

// ── Formatação de moeda ────────────────────────────────────────
export function brl(valor) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency', currency: 'BRL'
  }).format(valor ?? 0)
}

// ── Formatação de porcentagem ──────────────────────────────────
export function pct(valor, decimais = 1) {
  return `${Number(valor).toFixed(decimais)}%`
}

// ── Mês atual no formato YYYY-MM ───────────────────────────────
export function mesAtual() {
  return new Date().toISOString().slice(0, 7)
}

// ── Navegar meses ──────────────────────────────────────────────
export function navegarMes(mes, delta) {
  const [ano, m] = mes.split('-').map(Number)
  const d = new Date(ano, m - 1 + delta, 1)
  return d.toISOString().slice(0, 7)
}

// ── Formatar YYYY-MM para exibição ────────────────────────────
export function exibirMes(mes) {
  const [ano, m] = mes.split('-')
  const nomes = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']
  return `${nomes[parseInt(m) - 1]} ${ano}`
}

// ── Formatar data YYYY-MM-DD para exibição ────────────────────
export function exibirData(data) {
  if (!data) return '—'
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano}`
}

// ── Iniciais para avatar ───────────────────────────────────────
export function iniciais(nome) {
  if (!nome) return '?'
  return nome.trim().split(' ').slice(0, 2).map(p => p[0]).join('').toUpperCase()
}

// ── Cor do investimento por perfil ────────────────────────────
export function corPerfil(perfil) {
  return { conservador: '#C8FF00', moderado: '#FFB800', arrojado: '#FF3CAC' }[perfil] ?? '#888'
}

// ── Classe de cor pelo valor (positivo/negativo) ──────────────
export function classeValor(valor) {
  if (valor > 0) return 'text-lime'
  if (valor < 0) return 'text-pink'
  return 'text-muted'
}

// ── Debounce ──────────────────────────────────────────────────
export function debounce(fn, ms = 300) {
  let t
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms) }
}

// ── Gerar ID único simples (para uso no front, sem backend) ──
export function uid() {
  return Math.random().toString(36).slice(2, 9)
}
