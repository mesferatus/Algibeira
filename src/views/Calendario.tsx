import { comIcones } from '../lib/comIcones'
import { useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from '../components/editores'
import { Btn, Card, Empty, Icon, Page, Seg, useIsMobile } from '../components/ui'
import { LinhaLanc, LinhaVenc } from '../components/linhas'
import { agenda, liquidos, mesDe, type Vencimento } from '../lib/contas'
import type { Lancamento } from '../lib/types'
import { useLembrado } from '../lib/lembrar'
import { feriado } from '../lib/feriados'
import { daCasa } from '../lib/rotina'
import { proximos } from '../lib/fichas'
import { MONTHS, WD, addDays, fmt, iso, monthGrid, parse, today } from '../lib/date'
import { Ic } from '../components/Ic'

interface Outro { id: string; icone: string; nome: string; f: () => void }
type Ver = 'tudo' | 'contas' | 'gastos'
type Modo = 'mes' | 'semana' | 'lista' | 'ano'
interface NoDia { vs: Vencimento[]; ls: Lancamento[]; os: Outro[]; saiu: number }
/** o que acontece em cada dia entre `a` e `b` */
function useDias(a: string, b: string, ver: Ver): Map<string, NoDia> {
  const { data } = useStore(), { abrir } = useEditores(), hoje = today()
  return useMemo(() => {
    const m = new Map<string, NoDia>(), em = (ds: string) => { let x = m.get(ds); if (!x) m.set(ds, x = { vs: [], ls: [], os: [], saiu: 0 }); return x }
    if (ver !== 'gastos') for (const v of agenda(data, a, b)) em(v.ref).vs.push(v)
    // o que pagou uma conta já aparece como conta
    if (ver !== 'contas') for (const l of data.lancamentos) if (l.data >= a && l.data <= b && l.tipo !== 'transferencia' && (ver === 'gastos' || !l.compromissoId)) { const x = em(l.data); x.ls.push(l) }
    if (ver !== 'contas') for (const l of liquidos(data)) if (l.tipo === 'gasto' && l.data >= a && l.data <= b && (ver === 'gastos' || !l.compromissoId)) em(l.data).saiu += l.valor
    // casa, compras com prazo e títulos da carteira que vencem
    if (ver === 'tudo') {
      for (const { c, quando } of daCasa(data, hoje)) if (quando >= a && quando <= b) em(quando < hoje ? hoje : quando).os.push({ id: c.id, icone: c.icone, nome: c.nome, f: () => abrir({ k: 'cuidado', c }) })
      for (const i of data.itens) if (i.prazo && !i.feito && i.prazo >= a && i.prazo <= b) em(i.prazo).os.push({ id: i.id, icone: '🛍️', nome: i.nome, f: () => abrir({ k: 'item', lista: i.lista, i }) })
      for (const p of proximos(data, hoje)) { const q = p.data < hoje ? hoje : p.data; if (q >= a && q <= b) em(q).os.push({ id: p.chave, icone: p.icone, nome: p.nome, f: () => abrir({ k: 'ficha', tipo: p.f.tipo, x: p.f }) }) }
      for (const i of data.investimentos) if (i.vencimento && i.vencimento >= a && i.vencimento <= b) em(i.vencimento).os.push({ id: i.id, icone: '📈', nome: `${i.nome} vence`, f: () => abrir({ k: 'invest', i }) })
    }
    return m
  }, [data, a, b, ver, hoje, abrir])
}

/** Tudo que tem data: o que vence, o que entra, o que saiu e os cuidados. Por mês, semana, lista ou ano. */
export default function Calendario() {
  const [modo, setModo] = useState<Modo>(() => { try { return (localStorage.getItem('algibeira:cal') as Modo) || 'mes' } catch { return 'mes' } }), por = (m: Modo) => { setModo(m); try { localStorage.setItem('algibeira:cal', m) } catch { /* sem acesso */ } }
  const [cur, setCur] = useLembrado('cal.mes', () => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() } })
  const troca = <Seg value={modo} onChange={por} options={[{ v: 'mes', l: 'Mês' }, { v: 'semana', l: 'Semana' }, { v: 'lista', l: 'Lista' }, { v: 'ano', l: 'Ano' }]} />
  if (modo === 'semana') return <Semana troca={troca} />
  if (modo === 'lista') return <Lista troca={troca} />
  if (modo === 'ano') return <Ano troca={troca} abrirMes={(y, m) => { setCur({ y, m }); por('mes') }} />
  return <Mes troca={troca} cur={cur} setCur={setCur} />
}
const Setas = ({ antes, depois, hoje, nome, rotuloHoje = 'Hoje' }: { antes: () => void; depois: () => void; hoje?: () => void; nome: [string, string]; rotuloHoje?: string }) => <div className="row cal-setas" style={{ gap: 6 }}><Btn variant="icon" onClick={antes} aria-label={nome[0]}><Icon n="left" /></Btn>{hoje && <Btn onClick={hoje}>{rotuloHoje}</Btn>}<Btn variant="icon" onClick={depois} aria-label={nome[1]}><Icon n="right" /></Btn></div>

/** um dia por cartão, com a data grande à esquerda */
function Dias({ dias, x, vazios }: { dias: string[]; x: Map<string, NoDia>; vazios?: boolean }) {
  const { data } = useStore(), { abrir } = useEditores(), brl = useBrl(), hoje = today(), xs = vazios ? dias : dias.filter(ds => x.has(ds))
  if (!xs.length) return <Empty icon="cal" text="Nada marcado nos próximos 30 dias" />
  return <>{xs.map(ds => { const d = parse(ds), y = x.get(ds), f = feriado(ds); return <section key={ds} className={`cl-dia ${ds === hoje ? 'hoje' : ''}`} aria-label={fmt(ds)}>
    <div className="cl-data"><b>{d.getDate()}</b><span>{ds === hoje ? 'Hoje' : WD[d.getDay()]}</span><small>{MONTHS[d.getMonth()].slice(0, 3)}</small></div>
    <div className="cl-itens">{f && <small className="muted"><Ic n="party-popper" /> {f}</small>}
      {y?.vs.map(v => <button key={v.c.id} className="cl-it" style={{ borderColor: v.c.direcao === 'receber' ? 'var(--ok)' : v.pago ? 'var(--muted)' : 'var(--accent)' }} onClick={() => v.pago ? abrir({ k: 'lancar', lanc: v.pago }) : abrir({ k: 'pagar', v })}><span className="mono">{brl(v.pago?.valor ?? v.valor)}</span><b>{v.c.nome}</b><small className="muted">{v.pago ? 'pago' : v.c.direcao === 'receber' ? 'entra' : 'vence'}</small></button>)}
      {y?.ls.map(l => <button key={l.id} className="cl-it" style={{ borderColor: l.tipo === 'entrada' ? 'var(--ok)' : data.categorias.find(c => c.id === l.categoriaId)?.cor ?? 'var(--muted)' }} onClick={() => abrir({ k: 'lancar', lanc: l })}><span className="mono">{l.tipo === 'entrada' ? '+' : '−'}{brl(l.valor)}</span><b>{l.descricao}</b></button>)}
      {y?.os.map(o => <button key={o.id} className="cl-it" style={{ borderColor: 'var(--c3)' }} onClick={o.f}><span className="mono">{comIcones(o.icone)}</span><b>{o.nome}</b></button>)}
      {!y && !f && <button className="cl-it vazio" onClick={() => ds > hoje ? abrir({ k: 'compromisso', pre: { inicio: ds } }) : abrir({ k: 'lancar', pre: { data: ds } })} aria-label={`Criar em ${fmt(ds)}`}><Icon n="plus" s={14} /> criar</button>}</div></section> })}</>
}
function Semana({ troca }: { troca: ReactNode }) {
  const { data } = useStore(), brl = useBrl(), inicio = () => { const d = new Date(); return addDays(d, -((d.getDay() - data.settings.weekStart + 7) % 7)) }, [ini, setIni] = useState(inicio)
  const dias = Array.from({ length: 7 }, (_, i) => iso(addDays(ini, i))), x = useDias(dias[0], dias[6], 'tudo'), saiu = dias.reduce((s, ds) => s + (x.get(ds)?.saiu ?? 0), 0), a = parse(dias[0]), b = parse(dias[6])
  return <Page><div className="head cal-head"><div><h1>{a.getDate()} a {b.getDate()} <span className="muted fino">{MONTHS[b.getMonth()].toLowerCase()}</span></h1><p>{saiu ? `Saíram ${brl(saiu)} nesta semana` : 'A semana, dia por dia'}</p></div><div className="sp" />{troca}<Setas nome={['Semana anterior', 'Próxima semana']} antes={() => setIni(addDays(ini, -7))} depois={() => setIni(addDays(ini, 7))} hoje={() => setIni(inicio())} /></div>
    <div className="cal-lista"><Dias dias={dias} x={x} vazios /></div></Page>
}
function Lista({ troca }: { troca: ReactNode }) {
  const dias = Array.from({ length: 31 }, (_, i) => iso(addDays(new Date(), i))), x = useDias(dias[0], dias[30], 'tudo')
  return <Page><div className="head cal-head"><div><h1>Próximos dias</h1><p>Tudo o que vem pela frente, em ordem</p></div><div className="sp" />{troca}</div><div className="cal-lista"><Dias dias={dias} x={x} /></div></Page>
}
/** 12 meses: quanto mais forte o dia, mais dinheiro saiu ou vai sair */
function Ano({ troca, abrirMes }: { troca: ReactNode; abrirMes: (y: number, m: number) => void }) {
  const { data } = useStore(), brl = useBrl(), hoje = today(), [y, setY] = useState(() => new Date().getFullYear()), x = useDias(`${y}-01-01`, `${y}-12-31`, 'tudo')
  const sai = (ds: string) => { const d = x.get(ds); return d ? d.saiu + d.vs.reduce((s, v) => s + (v.c.direcao === 'pagar' ? v.pago?.valor ?? v.valor : 0), 0) : 0 }, vals = [...x.keys()].map(sai).filter(Boolean).sort((a, b) => a - b), topo = Math.max(1, vals[Math.floor(vals.length * .9)] ?? 1)
  return <Page><div className="head cal-head"><div><h1>{y}</h1><p>Quanto mais forte o dia, mais dinheiro sai · toque num mês para abrir</p></div><div className="sp" />{troca}<Setas nome={['Ano anterior', 'Próximo ano']} antes={() => setY(y - 1)} depois={() => setY(y + 1)} hoje={() => setY(new Date().getFullYear())} rotuloHoje="Este ano" /></div>
    <div className="ano">{MONTHS.map((nome, m) => { const dias = Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => iso(new Date(y, m, i + 1))), total = dias.reduce((s, ds) => s + sai(ds), 0)
      return <motion.button key={m} className="ano-mes" onClick={() => abrirMes(y, m)} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: m * .02 }}><div className="ano-h"><b>{nome}</b><small className="muted">{total ? brl(total).replace(/,\d\d$/, '') : ''}</small></div>
        <div className="ano-g" aria-hidden>{Array.from({ length: (new Date(y, m, 1).getDay() - data.settings.weekStart + 7) % 7 }, (_, i) => <i key={`v${i}`} />)}{dias.map((ds, i) => { const n = sai(ds); return <i key={ds} className={`${ds === hoje ? 'hoje' : ''} ${feriado(ds) ? 'fer' : ''}`} style={n ? { background: `color-mix(in srgb, var(--accent) ${18 + Math.min(1, n / topo) * 50}%, transparent)`, color: 'var(--text)' } : undefined}>{i + 1}</i> })}</div></motion.button> })}</div></Page>
}

type Cur = { y: number; m: number }
function Mes({ troca, cur, setCur }: { troca: ReactNode; cur: Cur; setCur: (f: Cur | ((c: Cur) => Cur)) => void }) {
  const { data } = useStore(), { abrir } = useEditores(), brl = useBrl(), mob = useIsMobile(), hoje = today(), ws = data.settings.weekStart
  const [verPC, setVer] = useLembrado<Ver>('cal.ver', 'tudo'), ver = mob ? 'tudo' : verPC, [sel, setSel] = useState(hoje), [dir, setDir] = useState(0)
  const go = (n: number) => { setDir(n); setCur(c => { const d = new Date(c.y, c.m + n, 1); return { y: d.getFullYear(), m: d.getMonth() } }) }
  const grid = useMemo(() => monthGrid(cur.y, cur.m, ws).map(d => ({ d, ds: iso(d) })), [cur, ws]), ordem = ws === 1 ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6]
  const porDia = useDias(grid[0].ds, grid[41].ds, ver)
  const mes = mesDe(iso(new Date(cur.y, cur.m, 1))), vsMes = [...porDia].filter(([ds]) => mesDe(ds) === mes).flatMap(([, x]) => x.vs), aPagar = vsMes.filter(v => v.c.direcao === 'pagar' && !v.pago).reduce((s, v) => s + v.valor, 0)
  const toque = useRef<{ x: number; y: number } | null>(null), duplo = useRef({ ds: '', t: 0 }), nova = (ds: string) => ds > hoje ? abrir({ k: 'compromisso', pre: { inicio: ds } }) : abrir({ k: 'lancar', pre: { data: ds } })
  const gesto = { onTouchStart: (e: React.TouchEvent) => { toque.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }, onTouchEnd: (e: React.TouchEvent) => { const a = toque.current; if (!a) return; const dx = e.changedTouches[0].clientX - a.x, dy = e.changedTouches[0].clientY - a.y; if (Math.abs(dx) > 60 && Math.abs(dy) < Math.abs(dx) * .6) go(dx < 0 ? 1 : -1) } }
  const cab = <div className="head cal-head"><div><h1 aria-live="polite">{MONTHS[cur.m]} <span className="muted fino">{cur.y}</span></h1><p>{aPagar > 0 && ver !== 'gastos' ? `${brl(aPagar)} a pagar · ` : ''}duplo clique num dia para criar</p></div><div className="sp" />{troca}
    {!mob && <Seg value={ver} onChange={setVer} options={[{ v: 'tudo', l: 'Tudo' }, { v: 'contas', l: 'Contas' }, { v: 'gastos', l: 'Gastos' }]} />}
    <Setas nome={['Mês anterior', 'Próximo mês']} antes={() => go(-1)} depois={() => go(1)} hoje={mob && cur.m === new Date().getMonth() && cur.y === new Date().getFullYear() ? undefined : () => { setDir(0); const d = new Date(); setCur({ y: d.getFullYear(), m: d.getMonth() }); setSel(hoje) }} /></div>
  const x = porDia.get(sel)
  const corDe = (l: Lancamento) => l.tipo === 'entrada' ? 'var(--ok)' : data.categorias.find(c => c.id === l.categoriaId)?.cor ?? 'var(--muted)'
  if (mob) return <Page>{cab}
    <div className="card mcal noswipe" {...gesto}><div className="mcal-h">{ordem.map(i => <span key={i}>{WD[i][0]}</span>)}</div>
      <motion.div key={`${cur.y}-${cur.m}`} className="mcal-g" initial={{ opacity: 0, x: dir * 20 }} animate={{ opacity: 1, x: 0 }}>{grid.map(({ d, ds }) => { const y = porDia.get(ds), dev = y?.vs.some(v => v.c.direcao === 'pagar' && !v.pago), rec = y?.vs.some(v => v.c.direcao === 'receber')
        return <motion.button whileTap={{ scale: .9 }} key={ds} className={`mday ${d.getMonth() !== cur.m ? 'out' : ''} ${ds === hoje ? 'today' : ''} ${ds === sel ? 'sel' : ''} ${feriado(ds) ? 'feriado' : ''}`} aria-pressed={ds === sel} aria-label={`${fmt(ds)}${feriado(ds) ? `, ${feriado(ds)}` : ''}${y?.vs.length ? `, ${y.vs.length} ${y.vs.length === 1 ? 'conta' : 'contas'}` : ''}${y?.saiu ? `, gastou ${brl(y.saiu)}` : ''}`}
          onClick={() => { const a = duplo.current; duplo.current = { ds, t: Date.now() }; if (a.ds === ds && Date.now() - a.t < 380) { duplo.current = { ds: '', t: 0 }; nova(ds) } else setSel(ds) }}><span>{d.getDate()}</span><i>{dev && <b style={{ background: ds < hoje ? 'var(--bad)' : 'var(--accent)' }} />}{rec && <b style={{ background: 'var(--ok)' }} />}{!!y?.ls.length && <b style={{ background: 'var(--c4)' }} />}{!!y?.os.length && <b style={{ background: 'var(--c3)' }} />}</i></motion.button> })}</motion.div></div>
    <div className="mday-list"><div className="qa-sec" style={{ margin: '14px 4px 8px' }}>{WD[parse(sel).getDay()]}, {parse(sel).getDate()} de {MONTHS[parse(sel).getMonth()].toLowerCase()}{x?.saiu ? ` · gastou ${brl(x.saiu)}` : ''}{feriado(sel) && <> · <Ic n="party-popper" /> {feriado(sel)}</>}</div>
      {x ? <Card>{x.vs.map(v => <LinhaVenc key={v.c.id + v.ref} v={v} />)}{x.ls.map(l => <LinhaLanc key={l.id} l={l} d={data} />)}{x.os.map(o => <button key={o.id} type="button" className="ext-l" onClick={o.f}><span>{comIcones(o.icone)} {o.nome}</span></button>)}<button className="btn sm soft" style={{ marginTop: 10 }} onClick={() => nova(sel)}>+ {sel > hoje ? 'Conta' : 'Lançamento'}</button></Card>
        : <Empty icon="cal" text="Nada neste dia" action={sel > hoje ? 'Conta' : 'Lançamento'} onAction={() => nova(sel)} />}</div></Page>
  return <Page>{cab}
    <div className="card planner-card" style={{ overflow: 'hidden' }}><AnimatePresence mode="popLayout" initial={false} custom={dir}><motion.table key={`${cur.y}-${cur.m}`} className="xl" initial={{ opacity: 0, x: dir * 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -30 }} transition={{ duration: .25, ease: [.2, .8, .2, 1] }}>
      <thead><tr>{ordem.map(i => <th key={i}>{WD[i]}</th>)}</tr></thead>
      <tbody>{Array.from({ length: 6 }, (_, w) => <tr key={w}>{grid.slice(w * 7, w * 7 + 7).map(({ d, ds }) => { const y = porDia.get(ds), n = (y?.vs.length ?? 0) + (y?.ls.length ?? 0) + (y?.os.length ?? 0), cabe = n > 3 ? 2 : 3, vs = (y?.vs ?? []).slice(0, cabe), os = (y?.os ?? []).slice(0, cabe - vs.length), ls = (y?.ls ?? []).slice(0, cabe - vs.length - os.length)
        return <td key={ds} className={`${d.getMonth() !== cur.m ? 'out' : ''} ${d.getDay() % 6 ? '' : 'we'}`} onDoubleClick={() => nova(ds)}><div className="cellwrap">
          <div className="n"><span className={ds === hoje ? 'today' : ''} title={feriado(ds)}>{d.getDate()}</span>{feriado(ds) && <small className="cel-fer" title={feriado(ds)}>{feriado(ds)}</small>}{!!y?.saiu && <small className="cel-saiu">−{brl(y.saiu)}</small>}<span className="row" style={{ gap: 2 }}><button className="cellbtn" title="Nova conta neste dia" aria-label={`Nova conta em ${fmt(ds)}`} onClick={() => abrir({ k: 'compromisso', pre: { inicio: ds } })}>◆</button><button className="cellbtn" title="Novo lançamento neste dia" aria-label={`Novo lançamento em ${fmt(ds)}`} onClick={() => abrir({ k: 'lancar', pre: { data: ds } })}>+</button></span></div>
          {vs.map(v => <button key={v.c.id} className="it" title={`${v.c.nome} · ${brl(v.pago?.valor ?? v.valor)}`} style={{ borderColor: v.c.direcao === 'receber' ? 'var(--ok)' : 'var(--accent)', textDecoration: v.pago ? 'line-through' : undefined, color: !v.pago && ds < hoje && v.c.direcao === 'pagar' ? 'var(--bad)' : undefined }} onClick={() => v.pago ? abrir({ k: 'lancar', lanc: v.pago }) : abrir({ k: 'pagar', v })}>{v.pago ? '✓' : v.c.direcao === 'receber' ? '+' : '◆'} {v.c.nome}</button>)}
          {os.map(o => <button key={o.id} className="it" title={o.nome} style={{ borderColor: 'var(--c3)' }} onClick={o.f}>{comIcones(o.icone)} {o.nome}</button>)}
          {ls.map(l => <button key={l.id} className="it" title={`${l.descricao} · ${brl(l.valor)}`} style={{ borderColor: corDe(l) }} onClick={() => abrir({ k: 'lancar', lanc: l })}>{l.descricao}</button>)}
          {n > cabe && <div className="muted cel-mais">+{n - cabe} mais</div>}</div></td> })}</tr>)}</tbody></motion.table></AnimatePresence></div></Page>
}
