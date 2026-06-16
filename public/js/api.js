// js/api.js — wrapper centralizado para o backend
// Todas as chamadas passam por aqui. Nunca chame fetch() diretamente nas pages.

const BASE = '/api'

async function req(method, path, body) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' }
  }
  if (body !== undefined) opts.body = JSON.stringify(body)

  const res = await fetch(BASE + path, opts)
  const data = await res.json()

  if (!res.ok) throw new Error(data.erro ?? `Erro ${res.status}`)
  return data
}

export const api = {
  // ── Dashboard ──────────────────────────────────────────────
  dashboard: (mes) => req('GET', `/dashboard${mes ? `?mes=${mes}` : ''}`),

  // ── Receitas ───────────────────────────────────────────────
  receitas: {
    list:       ()        => req('GET',    '/receitas'),
    create:     (body)    => req('POST',   '/receitas', body),
    update:     (id, body)=> req('PUT',    `/receitas/${id}`, body),
    remove:     (id)      => req('DELETE', `/receitas/${id}`),
    historico:  (id, body)=> req('POST',   `/receitas/${id}/historico`, body),
    titulos:    ()        => req('GET',    '/receitas/titulos'),
  },

  // ── Gastos ─────────────────────────────────────────────────
  gastos: {
    list:       (params)  => req('GET',    `/gastos${toQuery(params)}`),
    create:     (body)    => req('POST',   '/gastos', body),
    update:     (id, body)=> req('PUT',    `/gastos/${id}`, body),
    remove:     (id)      => req('DELETE', `/gastos/${id}`),
    titulos:    ()        => req('GET',    '/gastos/titulos'),
  },

  // ── Categorias ─────────────────────────────────────────────
  categorias: {
    list:       ()        => req('GET',    '/gastos/categorias'),
    create:     (body)    => req('POST',   '/gastos/categorias', body),
    update:     (id, body)=> req('PUT',    `/gastos/categorias/${id}`, body),
    remove:     (id)      => req('DELETE', `/gastos/categorias/${id}`),
  },

  // ── Investimentos ──────────────────────────────────────────
  investimentos: {
    list:       ()        => req('GET',    '/investimentos'),
    create:     (body)    => req('POST',   '/investimentos', body),
    update:     (id, body)=> req('PUT',    `/investimentos/${id}`, body),
    remove:     (id)      => req('DELETE', `/investimentos/${id}`),
    aporte:     (id, body)=> req('POST',   `/investimentos/${id}/aporte`, body),
  },

  // ── Metas ──────────────────────────────────────────────────
  metas: {
    list:       ()        => req('GET',    '/metas'),
    create:     (body)    => req('POST',   '/metas', body),
    update:     (id, body)=> req('PUT',    `/metas/${id}`, body),
    remove:     (id)      => req('DELETE', `/metas/${id}`),
  },

  // ── Config / Perfil ────────────────────────────────────────
  config: {
    get:        ()        => req('GET',    '/config'),
    update:     (body)    => req('PUT',    '/config', body),
  },
  perfil: {
    get:        ()        => req('GET',    '/config/perfil'),
    update:     (body)    => req('PUT',    '/config/perfil', body),
  },

  // ── Backup ─────────────────────────────────────────────────
  backup: {
    export: () => window.open('/api/config/backup/export', '_blank'),
    import: (file) => {
      const fd = new FormData()
      fd.append('backup', file)
      return fetch(BASE + '/config/backup/import', { method: 'POST', body: fd })
        .then(r => r.json())
    }
  }
}

// Helper: { mes: '2025-01', categoria_id: 'x' } → '?mes=2025-01&categoria_id=x'
function toQuery(params) {
  if (!params) return ''
  const q = new URLSearchParams(params).toString()
  return q ? `?${q}` : ''
}
