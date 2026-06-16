import { api }      from '../api.js'
import { iniciais } from '../utils.js'
import { toast }    from '../components/ui.js'
import { navegar }  from '../app.js'

export async function renderMenu(el) {
  const perfil = await api.perfil.get().catch(() => ({ nome: 'Usuário', cargo: '' }))

  el.innerHTML = `
    <div class="menu-perfil">
      <div class="menu-perfil__avatar">${iniciais(perfil.nome)}</div>
      <div>
        <div class="menu-perfil__nome">${perfil.nome || 'Usuário'}</div>
        <div class="menu-perfil__cargo">${perfil.cargo || '—'}</div>
      </div>
      <div class="menu-perfil__versao">v1.0.0<br>Carteira+</div>
    </div>

    <div class="menu-grid" id="menu-grid">
      <div class="menu-card" data-sub="perfil">
        <svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
        <span class="menu-card__label">Perfil</span>
      </div>
      <div class="menu-card" data-sub="calculadoras">
        <svg viewBox="0 0 24 24"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="16" y2="10"/><line x1="8" y1="14" x2="12" y2="14"/></svg>
        <span class="menu-card__label">Calculadoras</span>
      </div>
      <div class="menu-card" data-sub="backup">
        <svg viewBox="0 0 24 24"><polyline points="8 17 12 21 16 17"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.88 18.09A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.29"/></svg>
        <span class="menu-card__label">Backup</span>
      </div>
      <div class="menu-card" data-sub="categorias">
        <svg viewBox="0 0 24 24"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>
        <span class="menu-card__label">Categorias</span>
      </div>
      <div class="menu-card" data-nav="relatorios">
        <svg viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
        <span class="menu-card__label">Relatórios</span>
      </div>
      <div class="menu-card" data-sub="regra">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        <span class="menu-card__label">Regra de Gastos</span>
      </div>
    </div>

    <div id="submenu-area" class="submenu-area"></div>
  `

  el.querySelectorAll('[data-nav]').forEach(card => {
    card.addEventListener('click', () => navegar(card.dataset.nav))
  })

  el.querySelectorAll('[data-sub]').forEach(card => {
    card.addEventListener('click', () => {
      const grid = document.getElementById('menu-grid')
      const area = document.getElementById('submenu-area')
      grid.classList.add('hidden')
      area.innerHTML = ''
      const subs = { perfil: subPerfil, calculadoras: subCalculadoras, backup: subBackup, categorias: subCategorias, regra: subRegra }
      if (subs[card.dataset.sub]) subs[card.dataset.sub](area, grid)
    })
  })
}

function btnVoltar(area, grid) {
  const btn = document.createElement('button')
  btn.className = 'submenu-back'
  btn.innerHTML = '← Voltar'
  btn.addEventListener('click', () => {
    area.innerHTML = ''
    grid.classList.remove('hidden')
  })
  area.appendChild(btn)
}

async function subPerfil(area, grid) {
  const p = await api.perfil.get().catch(() => ({ nome: '', cargo: '' }))
  const wrap = document.createElement('div')
  wrap.innerHTML = `
    <div class="section-title">Perfil</div>
    <div style="display:flex;flex-direction:column;gap:1rem;max-width:480px">
      <div class="input-group">
        <label class="input-label">Nome</label>
        <input class="input" id="p-nome" value="${p.nome ?? ''}" />
      </div>
      <div class="input-group">
        <label class="input-label">Cargo</label>
        <input class="input" id="p-cargo" value="${p.cargo ?? ''}" />
      </div>
      <button class="btn btn--lime" id="btn-salvar-perfil">Salvar</button>
    </div>
  `
  area.appendChild(wrap)
  btnVoltar(area, grid)

  document.getElementById('btn-salvar-perfil').addEventListener('click', async () => {
    const body = { nome: document.getElementById('p-nome').value.trim(), cargo: document.getElementById('p-cargo').value.trim() }
    try { await api.perfil.update(body); toast('Perfil salvo', 'ok') }
    catch (e) { toast(e.message, 'erro') }
  })
}

async function subRegra(area, grid) {
  const cfg = await api.config.get().catch(() => ({ regra: { essencial: 50, lazer: 30, reserva: 20 }, regraAtiva: false }))
  const wrap = document.createElement('div')
  wrap.innerHTML = `
    <div class="section-title">Regra de Gastos</div>
    <div style="display:flex;flex-direction:column;gap:1rem;max-width:480px">
      <label class="toggle">
        <input type="checkbox" id="regra-ativa" ${cfg.regraAtiva ? 'checked' : ''}>
        <span class="toggle__box"></span>
        <span>Mostrar regra no dashboard</span>
      </label>
      <div id="regra-campos" style="display:flex;flex-direction:column;gap:1rem;${cfg.regraAtiva ? '' : 'opacity:0.4;pointer-events:none'}">
        <div class="input-group">
          <label class="input-label">Essencial (%)</label>
          <input class="input" id="r-essencial" type="number" value="${cfg.regra.essencial}" />
        </div>
        <div class="input-group">
          <label class="input-label">Lazer (%)</label>
          <input class="input" id="r-lazer" type="number" value="${cfg.regra.lazer}" />
        </div>
        <div class="input-group">
          <label class="input-label">Reserva (%)</label>
          <input class="input" id="r-reserva" type="number" value="${cfg.regra.reserva}" />
        </div>
        <div style="font-size:0.8rem">Total: <span id="r-total" class="text-mono text-lime">100%</span></div>
      </div>
      <button class="btn btn--lime" id="btn-salvar-regra">Salvar</button>
    </div>
  `
  area.appendChild(wrap)
  btnVoltar(area, grid)

  const toggle = document.getElementById('regra-ativa')
  const campos = document.getElementById('regra-campos')
  toggle.addEventListener('change', () => {
    campos.style.opacity = toggle.checked ? '1' : '0.4'
    campos.style.pointerEvents = toggle.checked ? '' : 'none'
  })

  const atualizarTotal = () => {
    const soma = ['r-essencial','r-lazer','r-reserva'].reduce((a, id) => a + (parseFloat(document.getElementById(id)?.value) || 0), 0)
    const el = document.getElementById('r-total')
    if (el) { el.textContent = `${soma}%`; el.className = `text-mono ${soma === 100 ? 'text-lime' : 'text-pink'}` }
  }
  ['r-essencial','r-lazer','r-reserva'].forEach(id => document.getElementById(id)?.addEventListener('input', atualizarTotal))
  atualizarTotal()

  document.getElementById('btn-salvar-regra').addEventListener('click', async () => {
    const regra = {
      essencial: parseFloat(document.getElementById('r-essencial').value) || 0,
      lazer:     parseFloat(document.getElementById('r-lazer').value) || 0,
      reserva:   parseFloat(document.getElementById('r-reserva').value) || 0,
    }
    try {
      await api.config.update({ regra, regraAtiva: document.getElementById('regra-ativa').checked })
      toast('Regra salva', 'ok')
    } catch (e) { toast(e.message, 'erro') }
  })
}

async function subCategorias(area, grid) {
  const renderLista = async () => {
    const cats = await api.categorias.list()
    const wrap = area.querySelector('#cats-wrap') ?? (() => { const d = document.createElement('div'); d.id = 'cats-wrap'; area.prepend(d); return d })()
    wrap.innerHTML = `
      <div class="section-title">Categorias</div>
      <div style="display:flex;flex-direction:column;gap:0.5rem;margin-bottom:1rem;max-width:480px">
        ${cats.map(c => `
          <div style="display:flex;align-items:center;justify-content:space-between;padding:0.75rem;border:1px solid var(--border-dim)">
            <span class="badge" style="color:${c.cor};border-color:${c.cor}">${c.nome}</span>
            <span class="text-muted" style="font-size:0.8rem;text-transform:capitalize">${c.tipo}</span>
            <button class="btn btn--ghost btn--sm text-pink" data-del="${c.id}">✕</button>
          </div>`).join('')}
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr 80px 44px;gap:0.75rem;align-items:end;max-width:480px">
        <div class="input-group">
          <label class="input-label">Nome</label>
          <input class="input" id="c-nome" placeholder="Nova categoria" />
        </div>
        <div class="input-group">
          <label class="input-label">Tipo</label>
          <select class="input" id="c-tipo">
            <option value="essencial">Essencial</option>
            <option value="lazer">Lazer</option>
            <option value="futilidade">Futilidade</option>
          </select>
        </div>
        <div class="input-group">
          <label class="input-label">Cor</label>
          <input class="input" id="c-cor" type="color" value="#C8FF00" style="height:44px;padding:0.25rem" />
        </div>
        <button class="btn btn--lime" id="btn-add-cat" style="height:44px">+</button>
      </div>
    `

    wrap.querySelectorAll('[data-del]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try { await api.categorias.remove(btn.dataset.del); toast('Removida', 'ok'); await renderLista() }
        catch (e) { toast(e.message, 'erro') }
      })
    })

    document.getElementById('btn-add-cat').addEventListener('click', async () => {
      const body = { nome: document.getElementById('c-nome').value.trim(), tipo: document.getElementById('c-tipo').value, cor: document.getElementById('c-cor').value }
      if (!body.nome) return toast('Informe o nome', 'info')
      try { await api.categorias.create(body); toast('Criada', 'ok'); await renderLista() }
      catch (e) { toast(e.message, 'erro') }
    })
  }

  await renderLista()
  btnVoltar(area, grid)
}

function subBackup(area, grid) {
  const wrap = document.createElement('div')
  wrap.innerHTML = `
    <div class="section-title">Backup</div>
    <div style="display:flex;gap:1rem;flex-wrap:wrap;margin-bottom:0.75rem">
      <button class="btn btn--cyan" id="btn-export">⬇ Exportar JSON</button>
      <label class="btn btn--ghost" style="cursor:pointer">
        ⬆ Importar JSON
        <input type="file" id="input-import" accept=".json" style="display:none" />
      </label>
    </div>
    <p class="text-muted" style="font-size:0.8rem;max-width:480px">O import substitui todos os dados. Faça export antes.</p>
  `
  area.appendChild(wrap)
  btnVoltar(area, grid)

  document.getElementById('btn-export').addEventListener('click', () => api.backup.export())
  document.getElementById('input-import').addEventListener('change', async (e) => {
    const file = e.target.files[0]
    if (!file) return
    try {
      const res = await api.backup.import(file)
      if (res.ok) toast('Restaurado! Recarregue a página.', 'ok')
      else toast(res.erro ?? 'Erro', 'erro')
    } catch { toast('Erro ao importar', 'erro') }
  })
}

function subCalculadoras(area, grid) {
  const wrap = document.createElement('div')
  wrap.innerHTML = `
    <div class="section-title">Calculadoras</div>
    <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-bottom:1.5rem">
      ${['50/30/20','Juros Simples','Juros Compostos','Parcelamento','Reserva de Emergência','Projeção','Porcentagem','Regra de 3'].map((c, i) =>
        `<button class="btn btn--ghost btn--sm" data-calc="${i}">${c}</button>`
      ).join('')}
    </div>
    <div id="calc-area"></div>
  `
  area.appendChild(wrap)
  btnVoltar(area, grid)

  area.querySelectorAll('[data-calc]').forEach(btn => {
    btn.addEventListener('click', () => {
      const calcs = [calc503020,calcJS,calcJC,calcParc,calcRes,calcProj,calcPct,calcR3]
      const a = document.getElementById('calc-area')
      if (a && calcs[+btn.dataset.calc]) calcs[+btn.dataset.calc](a)
    })
  })
}

const campo = (id, label, tipo='number') => `<div class="input-group"><label class="input-label">${label}</label><input class="input" id="${id}" type="${tipo}" /></div>`
const brlFmt = v => new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(v||0)
const res = rows => `<div class="card card--lime" style="margin-top:1rem">${rows.map(([l,v,d])=>`<div style="display:flex;justify-content:space-between;margin-bottom:0.5rem;font-size:0.9rem"><span class="text-muted">${l}</span><span class="text-mono ${d?'text-lime':''}" style="font-weight:700">${v}</span></div>`).join('')}</div>`
const g = id => +document.getElementById(id)?.value||0

function calcBase(area, campos, fn) {
  area.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:0.75rem">${campos}</div><button class="btn btn--lime" id="c-calc" style="margin-top:0.75rem">Calcular</button><div id="c-res"></div>`
  document.getElementById('c-calc').addEventListener('click', () => { document.getElementById('c-res').innerHTML = fn() })
}

function calc503020(a){calcBase(a,campo('c-r','Renda (R$)')+campo('c-e','Essencial (%)')+campo('c-l','Lazer (%)'),()=>{const r=g('c-r'),e=g('c-e')||50,l=g('c-l')||30,rv=100-e-l;return res([['Essencial',brlFmt(r*e/100)],['Lazer',brlFmt(r*l/100)],['Reserva',brlFmt(r*rv/100),true]])})}
function calcJS(a){calcBase(a,campo('c-c','Capital (R$)')+campo('c-t','Taxa % a.m.')+campo('c-p','Meses'),()=>{const C=g('c-c'),i=g('c-t')/100,n=g('c-p'),j=C*i*n;return res([['Juros',brlFmt(j)],['Montante',brlFmt(C+j),true]])})}
function calcJC(a){calcBase(a,campo('c-c','Capital (R$)')+campo('c-t','Taxa % a.m.')+campo('c-p','Meses'),()=>{const C=g('c-c'),i=g('c-t')/100,n=g('c-p'),m=C*Math.pow(1+i,n);return res([['Juros',brlFmt(m-C)],['Montante',brlFmt(m),true]])})}
function calcParc(a){calcBase(a,campo('c-v','Valor à vista')+campo('c-n','Parcelas')+campo('c-t','Taxa % a.m.'),()=>{const PV=g('c-v'),n=g('c-n')||1,i=g('c-t')/100,p=i===0?PV/n:PV*(i*Math.pow(1+i,n))/(Math.pow(1+i,n)-1);return res([[`${n}x de`,brlFmt(p),true],['Total',brlFmt(p*n)],['Custo crédito',brlFmt(p*n-PV)]])})}
function calcRes(a){calcBase(a,campo('c-g','Gasto mensal')+campo('c-m','Meses cobertura'),()=>{const g2=g('c-g'),m=g('c-m')||6;return res([['Reserva necessária',brlFmt(g2*m),true]])})}
function calcProj(a){calcBase(a,campo('c-i','Inicial (R$)')+campo('c-a','Aporte mensal')+campo('c-t','Taxa % a.m.')+campo('c-p','Meses'),()=>{const PV=g('c-i'),A=g('c-a'),i=g('c-t')/100,n=g('c-p'),m=PV*Math.pow(1+i,n)+(i>0?A*(Math.pow(1+i,n)-1)/i:A*n);return res([['Investido',brlFmt(PV+A*n)],['Rendimento',brlFmt(m-(PV+A*n))],['Final',brlFmt(m),true]])})}
function calcPct(a){calcBase(a,campo('c-v','Valor (R$)')+campo('c-p','Porcentagem (%)'),()=>{const v=g('c-v'),p=g('c-p'),r=v*p/100;return res([[`${p}% de`,brlFmt(r),true],['Com acréscimo',brlFmt(v+r)],['Com desconto',brlFmt(v-r)]])})}
function calcR3(a){calcBase(a,campo('c-a','A')+campo('c-b','B')+campo('c-c','C'),()=>{const A=g('c-a'),B=g('c-b'),C=g('c-c'),D=A?B*C/A:0;return res([['Resultado',D.toFixed(4),true]])})}