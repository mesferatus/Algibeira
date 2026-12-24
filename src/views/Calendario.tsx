import { useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from '../components/editores'
import { Btn, Card, Empty, Icon, Page, Seg, useIsMobile } from '../components/ui'
import { LinhaLanc, LinhaVenc } from '../components/linhas'
import { agenda, mesDe, type Vencimento } from '../lib/contas'
import type { Lancamento } from '../lib/types'
import { useLembrado } from '../lib/lembrar'
import { feriado } from '../lib/feriados'
import { daCasa } from '../lib/rotina'
import { proximos } from '../lib/fichas'
import { MONTHS, WD, fmt, iso, monthGrid, parse, today } from '../lib/date'

interface Outro { id: string; icone: string; nome: string; f: () => void }
type Ver = 'tudo' | 'contas' | 'gastos'
/** Mês inteiro: o que vence, o que entra e o que saiu. */
export default function Calendario() {
  const { data } = useStore(), { abrir } = useEditores(), brl = useBrl(), mob = useIsMobile(), hoje = today(), ws = data.settings.weekStart
  const [cur, setCur] = useLembrado('cal.mes', () => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() } }), [ver, setVer] = useLembrado<Ver>('cal.ver', 'tudo'), [sel, setSel] = useState(hoje), [dir, setDir] = useState(0)
  const go = (n: number) => { setDir(n); setCur(c => { const d = new Date(c.y, c.m + n, 1); return { y: d.getFullYear(), m: d.getMonth() } }) }
  const grid = useMemo(() => monthGrid(cur.y, cur.m, ws).map(d => ({ d, ds: iso(d) })), [cur, ws]), ordem = ws === 1 ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6]
  const porDia = useMemo(() => {
    const m = new Map<string, { vs: Vencimento[]; ls: Lancamento[]; os: Outro[]; saiu: number }>(), a = grid[0].ds, b = grid[41].ds, em = (ds: string) => { let x = m.get(ds); if (!x) m.set(ds, x = { vs: [], ls: [], os: [], saiu: 0 }); return x }
    if (ver !== 'gastos') for (const v of agenda(data, a, b)) em(v.ref).vs.push(v)
    // o que pagou uma conta já aparece como conta
    if (ver !== 'contas') for (const l of data.lancamentos) if (l.data >= a && l.data <= b && l.tipo !== 'transferencia' && (ver === 'gastos' || !l.compromissoId)) { const x = em(l.data); x.ls.push(l); if (l.tipo === 'gasto') x.saiu += l.valor }
    // casa, compras com prazo e títulos da carteira que vencem
    if (ver === 'tudo') {
      for (const { c, quando } of daCasa(data, hoje)) if (quando >= a && quando <= b) em(quando < hoje ? hoje : quando).os.push({ id: c.id, icone: c.icone, nome: c.nome, f: () => abrir({ k: 'cuidado', c }) })
      for (const i of data.itens) if (i.prazo && !i.feito && i.prazo >= a && i.prazo <= b) em(i.prazo).os.push({ id: i.id, icone: '🛍️', nome: i.nome, f: () => abrir({ k: 'item', lista: i.lista, i }) })
      for (const p of proximos(data, hoje)) { const q = p.data < hoje ? hoje : p.data; if (q >= a && q <= b) em(q).os.push({ id: p.chave, icone: p.icone, nome: p.nome, f: () => abrir({ k: 'ficha', tipo: p.f.tipo, x: p.f }) }) }
      for (const i of data.investimentos) if (i.vencimento && i.vencimento >= a && i.vencimento <= b) em(i.vencimento).os.push({ id: i.id, icone: '📈', nome: `${i.nome} vence`, f: () => abrir({ k: 'invest', i }) })
    }
    return m
  }, [data, grid, ver, hoje, abrir])
  const mes = mesDe(iso(new Date(cur.y, cur.m, 1))), vsMes = [...porDia].filter(([ds]) => mesDe(ds) === mes).flatMap(([, x]) => x.vs), aPagar = vsMes.filter(v => v.c.direcao === 'pagar' && !v.pago).reduce((s, v) => s + v.valor, 0)
  const toque = useRef<{ x: number; y: number } | null>(null), duplo = useRef({ ds: '', t: 0 }), nova = (ds: string) => ds > hoje ? abrir({ k: 'compromisso', pre: { inicio: ds } }) : abrir({ k: 'lancar', pre: { data: ds } })
  const gesto = { onTouchStart: (e: React.TouchEvent) => { toque.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }, onTouchEnd: (e: React.TouchEvent) => { const a = toque.current; if (!a) return; const dx = e.changedTouches[0].clientX - a.x, dy = e.changedTouches[0].clientY - a.y; if (Math.abs(dx) > 60 && Math.abs(dy) < Math.abs(dx) * .6) go(dx < 0 ? 1 : -1) } }
  const seg = <Seg value={ver} onChange={setVer} options={[{ v: 'tudo', l: 'Tudo' }, { v: 'contas', l: 'Contas' }, { v: 'gastos', l: 'Gastos' }]} />
  const setas = <div className={mob ? 'mes-nav' : 'row'} style={{ gap: 6 }}><Btn variant="icon" onClick={() => go(-1)} aria-label="Mês anterior"><Icon n="left" /></Btn>{mob && <b aria-live="polite">{MONTHS[cur.m]} {cur.y}</b>}{!mob && <Btn onClick={() => { setDir(0); const d = new Date(); setCur({ y: d.getFullYear(), m: d.getMonth() }); setSel(hoje) }}>Hoje</Btn>}<Btn variant="icon" onClick={() => go(1)} aria-label="Próximo mês"><Icon n="right" /></Btn></div>
  const cab = <div className="head cal-head"><div><h1>Calendário</h1><p aria-live="polite"><b>{MONTHS[cur.m]} {cur.y}</b>{aPagar > 0 && ver !== 'gastos' ? ` · ${brl(aPagar)} a pagar` : ''}</p></div><div className="sp" />{mob ? <>{setas}{seg}</> : <>{seg}{setas}</>}</div>
  const x = porDia.get(sel)
  const corDe = (l: Lancamento) => l.tipo === 'entrada' ? 'var(--ok)' : data.categorias.find(c => c.id === l.categoriaId)?.cor ?? 'var(--muted)'
  if (mob) return <Page>{cab}
    <div className="card mcal noswipe" {...gesto}><div className="mcal-h">{ordem.map(i => <span key={i}>{WD[i][0]}</span>)}</div>
      <motion.div key={`${cur.y}-${cur.m}`} className="mcal-g" initial={{ opacity: 0, x: dir * 20 }} animate={{ opacity: 1, x: 0 }}>{grid.map(({ d, ds }) => { const y = porDia.get(ds), dev = y?.vs.some(v => v.c.direcao === 'pagar' && !v.pago), rec = y?.vs.some(v => v.c.direcao === 'receber')
        return <motion.button whileTap={{ scale: .9 }} key={ds} className={`mday ${d.getMonth() !== cur.m ? 'out' : ''} ${ds === hoje ? 'today' : ''} ${ds === sel ? 'sel' : ''} ${feriado(ds) ? 'feriado' : ''}`} aria-pressed={ds === sel} aria-label={`${fmt(ds)}${feriado(ds) ? `, ${feriado(ds)}` : ''}${y?.vs.length ? `, ${y.vs.length} ${y.vs.length === 1 ? 'conta' : 'contas'}` : ''}${y?.saiu ? `, gastou ${brl(y.saiu)}` : ''}`}
          onClick={() => { const a = duplo.current; duplo.current = { ds, t: Date.now() }; if (a.ds === ds && Date.now() - a.t < 380) { duplo.current = { ds: '', t: 0 }; nova(ds) } else setSel(ds) }}><span>{d.getDate()}</span><i>{dev && <b style={{ background: ds < hoje ? 'var(--bad)' : 'var(--accent)' }} />}{rec && <b style={{ background: 'var(--ok)' }} />}{!!y?.ls.length && <b style={{ background: 'var(--c4)' }} />}{!!y?.os.length && <b style={{ background: 'var(--c3)' }} />}</i></motion.button> })}</motion.div></div>
    <div className="cal-leg muted"><span><i style={{ background: 'var(--accent)' }} />vence</span><span><i style={{ background: 'var(--ok)' }} />entra</span><span><i style={{ background: 'var(--c4)' }} />gastou</span><span><i style={{ background: 'var(--c3)' }} />outros</span></div>
    <div className="mday-list"><div className="qa-sec" style={{ margin: '14px 4px 8px' }}>{WD[parse(sel).getDay()]}, {parse(sel).getDate()} de {MONTHS[parse(sel).getMonth()].toLowerCase()}{x?.saiu ? ` · gastou ${brl(x.saiu)}` : ''}{feriado(sel) ? ` · 🎉 ${feriado(sel)}` : ''}</div>
      {x ? <Card>{x.vs.map(v => <LinhaVenc key={v.c.id + v.ref} v={v} />)}{x.ls.map(l => <LinhaLanc key={l.id} l={l} d={data} />)}{x.os.map(o => <button key={o.id} type="button" className="ext-l" onClick={o.f}><span>{o.icone} {o.nome}</span></button>)}<button className="btn sm soft" style={{ marginTop: 10 }} onClick={() => nova(sel)}>+ {sel > hoje ? 'Conta' : 'Lançamento'}</button></Card>
        : <Empty icon="cal" text="Nada neste dia" action={sel > hoje ? 'Conta' : 'Lançamento'} onAction={() => nova(sel)} />}</div></Page>
  return <Page>{cab}
    <div className="card planner-card" style={{ overflow: 'hidden' }}><AnimatePresence mode="popLayout" initial={false} custom={dir}><motion.table key={`${cur.y}-${cur.m}`} className="xl" initial={{ opacity: 0, x: dir * 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -30 }} transition={{ duration: .25, ease: [.2, .8, .2, 1] }}>
      <thead><tr>{ordem.map(i => <th key={i}>{WD[i]}</th>)}</tr></thead>
      <tbody>{Array.from({ length: 6 }, (_, w) => <tr key={w}>{grid.slice(w * 7, w * 7 + 7).map(({ d, ds }) => { const y = porDia.get(ds), n = (y?.vs.length ?? 0) + (y?.ls.length ?? 0) + (y?.os.length ?? 0), cabe = n > 3 ? 2 : 3, vs = (y?.vs ?? []).slice(0, cabe), os = (y?.os ?? []).slice(0, cabe - vs.length), ls = (y?.ls ?? []).slice(0, cabe - vs.length - os.length)
        return <td key={ds} className={`${d.getMonth() !== cur.m ? 'out' : ''} ${d.getDay() % 6 ? '' : 'we'}`} onDoubleClick={() => nova(ds)}><div className="cellwrap">
          <div className="n"><span className={ds === hoje ? 'today' : ''} title={feriado(ds)}>{d.getDate()}</span>{feriado(ds) && <small className="cel-fer" title={feriado(ds)}>{feriado(ds)}</small>}{!!y?.saiu && <small className="cel-saiu">−{brl(y.saiu)}</small>}<span className="row" style={{ gap: 2 }}><button className="cellbtn" title="Nova conta neste dia" aria-label={`Nova conta em ${fmt(ds)}`} onClick={() => abrir({ k: 'compromisso', pre: { inicio: ds } })}>◆</button><button className="cellbtn" title="Novo lançamento neste dia" aria-label={`Novo lançamento em ${fmt(ds)}`} onClick={() => abrir({ k: 'lancar', pre: { data: ds } })}>+</button></span></div>
          {vs.map(v => <button key={v.c.id} className="it" title={`${v.c.nome} · ${brl(v.pago?.valor ?? v.valor)}`} style={{ borderColor: v.c.direcao === 'receber' ? 'var(--ok)' : 'var(--accent)', textDecoration: v.pago ? 'line-through' : undefined, color: !v.pago && ds < hoje && v.c.direcao === 'pagar' ? 'var(--bad)' : undefined }} onClick={() => v.pago ? abrir({ k: 'lancar', lanc: v.pago }) : abrir({ k: 'pagar', v })}>{v.pago ? '✓' : v.c.direcao === 'receber' ? '+' : '◆'} {v.c.nome}</button>)}
          {os.map(o => <button key={o.id} className="it" title={o.nome} style={{ borderColor: 'var(--c3)' }} onClick={o.f}>{o.icone} {o.nome}</button>)}
          {ls.map(l => <button key={l.id} className="it" title={`${l.descricao} · ${brl(l.valor)}`} style={{ borderColor: corDe(l) }} onClick={() => abrir({ k: 'lancar', lanc: l })}>{l.descricao}</button>)}
          {n > cabe && <div className="muted cel-mais">+{n - cabe} mais</div>}</div></td> })}</tr>)}</tbody></motion.table></AnimatePresence></div></Page>
}
