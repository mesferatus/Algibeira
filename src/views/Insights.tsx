import { comIcones } from '../lib/comIcones'
import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { useBrl, useStore } from '../lib/store'
import type { Lancamento } from '../lib/types'
import { clicavel } from '../lib/clicavel'
import { chaveLugar, mesAMes, periodo, previsao, variacao } from '../lib/analise'
import { liquidos, mais, mesDe, porCategoria, raiz, somaMes } from '../lib/contas'
import { MONTHS, WD, daysBetween, fmt, parse, today } from '../lib/date'
import { useLembrado } from '../lib/lembrar'
import { imprimirPainel } from '../lib/aparelho'
import { Barra, LinhaLanc } from '../components/linhas'
import { MapaDinheiro } from '../components/Relatorios'
import { useEditores } from '../components/editores'
import { Futuro, Mes, Simular } from '../components/Planos'
import { Dobra } from '../components/Dobra'
import { PARTE, type AbaInsights } from '../lib/nav'
import { Card, CountUp, Empty, Icon, Modal, Page, Seg, plural } from '../components/ui'

const NOMES = { kpis: 'Números', meses: 'Mês a mês', cats: 'Para onde foi', semana: 'Dias da semana', mapa: 'Mapa do dinheiro', lugares: 'Onde mais gasta', compara: 'Comparar meses' } as const
const nome = (mes: string) => MONTHS[Number(mes.slice(5)) - 1]
/** Os gastos de longe, como o mês fechou e o que vem pela frente. */
export default function Insights() {
  const [aba, setAba] = useLembrado<AbaInsights>(PARTE.insights, 'graficos')
  return <Page>
    <div className="head"><div><h1>Insights</h1><p>{aba === 'graficos' ? 'Para onde vai e em que ritmo' : aba === 'mes' ? 'Como o mês fechou e como o dinheiro está' : 'Os próximos 90 dias e simulações'}</p></div><div className="sp" />
      <Seg value={aba} onChange={setAba} options={[{ v: 'graficos', l: 'Gráficos' }, { v: 'mes', l: 'Mês' }, { v: 'futuro', l: 'Futuro' }]} /></div>
    {aba === 'graficos' ? <Graficos /> : <div className="estreita">{aba === 'mes' ? <Mes /> : <><Futuro /><Dobra id="simular" titulo="Simuladores" sub="guardar por mês, financiamento, CDB ou LCI"><div className="pilha"><Simular /></div></Dobra></>}</div>}</Page>
}
/** período contra período, mês a mês e previsão */
function Graficos() {
  const { data, setSettings, toast } = useStore(), brl = useBrl(), [dias, setDias] = useLembrado<'30' | '90' | '365' | 'livre'>('ins.dias', '30'), [escolher, setEscolher] = useState(false), hoje = today(), [de, setDe] = useLembrado('ins.de', `${mesDe(hoje)}-01`), [fimP, setFimP] = useLembrado('ins.ate', hoje), livre = dias === 'livre', ate = livre ? fimP : hoje, n = livre ? Math.max(1, daysBetween(de, fimP) + 1) : Number(dias), [ver, setVer] = useState<{ t: string; xs: Lancamento[] } | null>(null)
  const { abrir } = useEditores()
  const fora = data.settings.insightsOcultos ?? [], ve = (k: keyof typeof NOMES) => !fora.includes(k)
  const { r, a, meses, prev } = useMemo(() => ({ r: periodo(data, n, ate), a: periodo(data, n, mais(ate, -n)), meses: mesAMes(data, n >= 365 ? 12 : 6), prev: previsao(data) }), [data, n, ate])
  const topo = Math.max(1, ...meses.flatMap(m => [m.entrou, m.saiu])), maxS = Math.max(1, ...r.semana), pico = r.semana.indexOf(Math.max(...r.semana)), ordem = data.settings.weekStart ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6]
  const dl = (agora: number, antes: number, menosMelhor: boolean) => { const p = variacao(agora, antes); return p ? <span style={{ color: (menosMelhor ? p < 0 : p > 0) ? 'var(--ok)' : 'var(--warn)', fontWeight: 600 }}> · {p > 0 ? '▲' : '▼'} {Math.abs(p)}%</span> : null }
  const Fala = ({ t }: { t: () => string }) => <button className="link-btn" onClick={() => toast('💬 ' + t())}>{comIcones('💬 ')}Gibi explica</button>
  const kpis: { l: string; v: number; f?: (v: number) => string; s: React.ReactNode; c?: string }[] = [
    { l: 'Saiu', v: r.saiu, f: brl, s: <>{plural(r.n, 'gasto', 'gastos')}{dl(r.saiu, a.saiu, true)}</> }, { l: 'Entrou', v: r.entrou, f: brl, s: <>no período{dl(r.entrou, a.entrou, false)}</>, c: 'var(--ok)' },
    { l: 'Sobrou', v: r.sobrou, f: brl, s: r.guardou === null ? 'sem entradas no período' : `${r.guardou}% do que entrou`, c: r.sobrou < 0 ? 'var(--bad)' : undefined },
    { l: 'Por dia', v: r.porDia, f: brl, s: <>em média{dl(r.porDia, a.porDia, true)}</> }, { l: 'Sem gastar', v: r.semGasto, s: r.semGasto === 1 ? 'dia no período' : 'dias no período' },
  ]
  const nomeMes = (m: string) => `${nome(m)} de ${m.slice(0, 4)}`, noPeriodo = (l: Lancamento) => l.data >= r.de && l.data <= r.ate, abre = (t: string, f: (l: Lancamento) => boolean) => setVer({ t, xs: liquidos(data).filter(l => l.tipo === 'gasto' && f(l)).sort((x, y) => y.valor - x.valor) })
  const lista = [...new Set(data.lancamentos.map(l => mesDe(l.data)))].sort().reverse().slice(0, 36), [m1, setM1] = useState(somaMes(mesDe(hoje), -1)), [m2, setM2] = useState(mesDe(hoje))
  const comp = useMemo(() => { const x = new Map(porCategoria(data, m1).map(c => [c.id, c])), y = new Map(porCategoria(data, m2).map(c => [c.id, c])); return [...new Set([...x.keys(), ...y.keys()])].map(id => ({ id, cat: (x.get(id) ?? y.get(id))!.cat, a: x.get(id)?.total ?? 0, b: y.get(id)?.total ?? 0 })).sort((p, q) => Math.abs(q.b - q.a) - Math.abs(p.b - p.a)) }, [data, m1, m2])
  const escolheMes = (r: string, v: string, f: (m: string) => void) => <select className="select" aria-label={r} value={v} onChange={e => f(e.target.value)}>{[...new Set([v, ...lista])].map(m => <option key={m} value={m}>{nome(m).slice(0, 3)}/{m.slice(2, 4)}</option>)}</select>
  return <>
    <Modal open={!!ver} onClose={() => setVer(null)} title={ver?.t ?? ''}>{ver && <><p className="muted" style={{ margin: 0 }}>{plural(ver.xs.length, 'gasto', 'gastos')} · <b>{brl(ver.xs.reduce((s, l) => s + l.valor, 0))}</b></p><div>{ver.xs.slice(0, 100).map(l => <LinhaLanc key={l.id} l={data.lancamentos.find(x => x.id === l.id) ?? l} d={data} comData />)}</div></>}</Modal>
    <div className="sub-head">
      <Seg value={dias} onChange={setDias} options={[{ v: '30', l: '30 dias' }, { v: '90', l: '90 dias' }, { v: '365', l: '12 meses' }, { v: 'livre', l: 'Período' }]} />
      <button className="btn icon no-print" aria-expanded={escolher} aria-label="Escolher gráficos" title="Escolher gráficos" onClick={() => setEscolher(v => !v)}><Icon n="gear" /></button>
      <button className="btn soft no-print" onClick={() => abrir({ k: 'relatorios' })}>{comIcones('📤 ')}Relatórios</button></div>
    {escolher && <div className="row wrap" style={{ gap: 6, marginBottom: 8 }}><button className="chip" onClick={() => imprimirPainel('Algibeira insights')}>{comIcones('⬇ ')}Salvar em PDF</button>{(Object.keys(NOMES) as (keyof typeof NOMES)[]).map(k => <button key={k} className={`chip ${ve(k) ? 'on' : ''}`} aria-pressed={ve(k)} onClick={() => setSettings({ insightsOcultos: ve(k) ? [...fora, k] : fora.filter(x => x !== k) })}>{comIcones(ve(k) ? '✓ ' : '')}{NOMES[k]}</button>)}</div>}
    {livre && <div className="row wrap" style={{ gap: 8, marginBottom: 10 }}><label className="row" style={{ gap: 6 }}>De <input type="date" className="input sm" style={{ width: 'auto' }} max={fimP} value={de} onChange={e => e.target.value && setDe(e.target.value)} /></label><label className="row" style={{ gap: 6 }}>até <input type="date" className="input sm" style={{ width: 'auto' }} min={de} value={fimP} onChange={e => e.target.value && setFimP(e.target.value)} /></label></div>}
    <div className="ins">
      {ve('kpis') && <div className="kpis ins-k">{kpis.map((k, i) => <Card key={k.l} className="kpi" delay={i * .04}><div className="l">{k.l}</div><div className="v" style={{ color: k.c }}><CountUp value={k.v} fmt={k.f} /></div><div className="s">{k.s}</div></Card>)}</div>}
      {ve('meses') && <Card title="Mês a mês" sub={<Fala t={() => { const m = meses.slice(0, -1).filter(x => x.saiu); if (!m.length) return 'Com um mês inteiro anotado eu já comparo um com o outro.'; const media = Math.round(m.reduce((s, x) => s + x.saiu, 0) / m.length), p = [...m].sort((x, y) => y.saiu - x.saiu)[0]; return `Você gasta em média ${brl(media)} por mês. O mais pesado foi ${nome(p.mes).toLowerCase()}, com ${brl(p.saiu)}.` }} />} delay={.1}>
        <div className="ins-weeks">{meses.map((m, i) => <div key={m.mes} className="ins-w" {...clicavel(() => abre(nomeMes(m.mes), l => mesDe(l.data) === m.mes))} title={`${nome(m.mes)}: entrou ${brl(m.entrou)}, saiu ${brl(m.saiu)}`}><div className="ins-bars">
          <motion.i style={{ background: 'var(--ok)' }} initial={{ height: 0 }} animate={{ height: `${m.entrou / topo * 100}%` }} transition={{ delay: i * .03, type: 'spring', stiffness: 180, damping: 22 }} /><motion.i style={{ background: 'var(--accent)' }} initial={{ height: 0 }} animate={{ height: `${m.saiu / topo * 100}%` }} transition={{ delay: i * .03 + .05, type: 'spring', stiffness: 180, damping: 22 }} /></div><span className="mono muted">{nome(m.mes).slice(0, 3).toLowerCase()}</span></div>)}</div>
        <div className="row wrap" style={{ gap: 14, fontSize: 12, marginTop: 8 }}><span className="row" style={{ gap: 6 }}><span className="dot" style={{ background: 'var(--ok)' }} />entrou</span><span className="row" style={{ gap: 6 }}><span className="dot" style={{ background: 'var(--accent)' }} />saiu</span><span style={{ marginLeft: 'auto' }}>{nome(hoje.slice(0, 7))} deve fechar em <b>{brl(prev.total)}</b></span></div></Card>}
      {ve('cats') && <Card title="Para onde foi" sub={<Fala t={() => { const c = r.cats[0]; if (!c) return 'Ainda não tem gasto neste período.'; const sub = r.cats.map(x => ({ x, d: x.total - (a.cats.find(y => y.id === x.id)?.total ?? 0) })).sort((x, y) => y.d - x.d)[0]; return `${c.cat?.nome ?? 'Sem categoria'} levou ${Math.round(c.total / r.saiu * 100)}% do que saiu.${a.saiu && sub.d > 0 ? ` O que mais cresceu foi ${sub.x.cat?.nome ?? 'sem categoria'}, ${brl(sub.d)} a mais.` : ''}` }} />} delay={.14}>
        <div className="scroll pilha" tabIndex={0} role="region" aria-label="Gastos por categoria" style={{ height: '100%' }}>{!r.cats.length && <Empty icon="recibo" text="Nenhum gasto no período" />}{r.cats.map(c => <div key={c.id} className="ins-p" {...clicavel(() => abre(c.cat?.nome ?? 'Sem categoria', l => noPeriodo(l) && (raiz(data.categorias, l.categoriaId)?.id ?? '') === c.id))}><div className="row" style={{ fontSize: 14 }}><span>{comIcones(c.cat?.icone ?? '💸')}</span><b style={{ fontWeight: 600, flex: 1 }}>{c.cat?.nome ?? 'Sem categoria'}</b><small>{dl(c.total, a.cats.find(y => y.id === c.id)?.total ?? 0, true)}</small><b className="num">{brl(c.total)}</b></div><div style={{ marginTop: 6 }}><Barra pct={c.total / r.cats[0].total * 100} cor={c.cat?.cor ?? '#a8a29e'} /></div></div>)}</div></Card>}
      {ve('mapa') && <Card title="Mapa do dinheiro" sub="de onde veio e para onde foi" delay={.16}><MapaDinheiro de={r.de} ate={r.ate} /></Card>}
      {ve('semana') && <Card title="Dias da semana" sub={<Fala t={() => r.saiu ? `${WD[pico]} é o dia em que mais sai dinheiro: ${brl(r.semana[pico])} no período.` : 'Ainda não tem gasto neste período.'} />} delay={.18}><div className="ins-wd">{ordem.map((d, i) => <div key={d} title={`${WD[d]}: ${brl(r.semana[d])}`} {...clicavel(() => abre(WD[d], l => noPeriodo(l) && parse(l.data).getDay() === d))}><motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: .2 + i * .04 }} style={{ background: `color-mix(in srgb, var(--accent) ${15 + r.semana[d] / maxS * 85}%, var(--hover))`, color: r.semana[d] / maxS > .5 ? 'var(--accent-ink)' : 'var(--text)' }}>{r.saiu ? Math.round(r.semana[d] / r.saiu * 100) : 0}%</motion.span><small>{WD[d]}</small></div>)}</div></Card>}
      {ve('lugares') && <Card title="Onde mais gasta" sub={r.maior ? `maior: ${r.maior.descricao}, ${fmt(r.maior.data)}` : undefined} delay={.22}><div className="scroll" tabIndex={0} role="region" aria-label="Onde mais gasta" style={{ height: '100%' }}>{r.lugares.length ? r.lugares.map(l => <div key={l.nome} className="list-row" {...clicavel(() => abre(l.nome, x => noPeriodo(x) && chaveLugar(x.descricao) === chaveLugar(l.nome)))}><span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.nome}</span><span className="chip">{l.n}×</span><b className="num">{brl(l.total)}</b></div>) : <Empty icon="recibo" text="Nenhum gasto no período" />}</div></Card>}
      {ve('compara') && lista.length > 1 && <Card title="Comparar dois meses" delay={.26}><div className="duas">{escolheMes('Primeiro mês', m1, setM1)}{escolheMes('Segundo mês', m2, setM2)}</div><div className="scroll" tabIndex={0} role="region" aria-label="Comparação por categoria">{comp.map(c => <div key={c.id} className="list-row"><span style={{ flex: 1, minWidth: 0 }}>{comIcones(c.cat?.icone ?? '💸')} {c.cat?.nome ?? 'Sem categoria'}<br /><small className="muted">{brl(c.a)} e depois {brl(c.b)}</small></span><b className="num" style={{ color: c.b > c.a ? 'var(--warn)' : c.b < c.a ? 'var(--ok)' : undefined }}>{c.b > c.a ? '+' : c.b < c.a ? '−' : ''}{brl(Math.abs(c.b - c.a))}</b></div>)}</div></Card>}
    </div></>
}
