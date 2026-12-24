import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { useBrl, useStore } from '../lib/store'
import { mesAMes, periodo, previsao, variacao } from '../lib/analise'
import { mais } from '../lib/contas'
import { MONTHS, WD, fmt, today } from '../lib/date'
import { nativo } from '../lib/nativo'
import { Barra } from '../components/linhas'
import { Card, CountUp, Empty, Page, Seg, plural } from '../components/ui'

const NOMES = { kpis: 'Números', meses: 'Mês a mês', cats: 'Para onde foi', semana: 'Dias da semana', lugares: 'Onde mais gasta' } as const
const nome = (mes: string) => MONTHS[Number(mes.slice(5)) - 1]
/** Os gastos vistos de longe: período contra período, mês a mês e previsão. */
export default function Insights() {
  const { data, setSettings, toast } = useStore(), brl = useBrl(), [dias, setDias] = useState<'30' | '90' | '365'>('30'), [escolher, setEscolher] = useState(false), hoje = today(), n = Number(dias)
  const fora = data.settings.insightsOcultos ?? [], ve = (k: keyof typeof NOMES) => !fora.includes(k)
  const { r, a, meses, prev } = useMemo(() => ({ r: periodo(data, n), a: periodo(data, n, mais(hoje, -n)), meses: mesAMes(data, n === 365 ? 12 : 6), prev: previsao(data) }), [data, n, hoje])
  const topo = Math.max(1, ...meses.flatMap(m => [m.entrou, m.saiu])), maxS = Math.max(1, ...r.semana), pico = r.semana.indexOf(Math.max(...r.semana)), ordem = data.settings.weekStart ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6]
  const dl = (agora: number, antes: number, menosMelhor: boolean) => { const p = variacao(agora, antes); return p ? <span style={{ color: (menosMelhor ? p < 0 : p > 0) ? 'var(--ok)' : 'var(--warn)', fontWeight: 600 }}> · {p > 0 ? '▲' : '▼'} {Math.abs(p)}%</span> : null }
  const Fala = ({ t }: { t: () => string }) => <button className="link-btn" onClick={() => toast('💬 ' + t())}>💬 Gibi explica</button>
  const kpis: { l: string; v: number; f?: (v: number) => string; s: React.ReactNode; c?: string }[] = [
    { l: 'Saiu', v: r.saiu, f: brl, s: <>{plural(r.n, 'gasto', 'gastos')}{dl(r.saiu, a.saiu, true)}</> }, { l: 'Entrou', v: r.entrou, f: brl, s: <>no período{dl(r.entrou, a.entrou, false)}</>, c: 'var(--ok)' },
    { l: 'Sobrou', v: r.sobrou, f: brl, s: r.guardou === null ? 'sem entradas no período' : `${r.guardou}% do que entrou`, c: r.sobrou < 0 ? 'var(--bad)' : undefined },
    { l: 'Por dia', v: r.porDia, f: brl, s: <>em média{dl(r.porDia, a.porDia, true)}</> }, { l: 'Sem gastar', v: r.semGasto, s: r.semGasto === 1 ? 'dia no período' : 'dias no período' },
  ]
  return <Page>
    <div className="head"><div><h1>Insights</h1><p>Para onde vai, em que ritmo e como o mês deve fechar</p></div><div className="sp" />
      <Seg value={dias} onChange={setDias} options={[{ v: '30', l: '30 dias' }, { v: '90', l: '90 dias' }, { v: '365', l: '12 meses' }]} />
      <button className="btn sm ghost no-print" aria-expanded={escolher} onClick={() => setEscolher(v => !v)}>⚙︎ Gráficos</button>
      {!nativo && <button className="btn sm ghost no-print desk-only" onClick={() => { document.documentElement.classList.add('print-panel'); setTimeout(() => { window.print(); document.documentElement.classList.remove('print-panel') }, 80) }}>⬇ PDF</button>}</div>
    {escolher && <div className="row wrap" style={{ gap: 6, marginBottom: 8 }}>{(Object.keys(NOMES) as (keyof typeof NOMES)[]).map(k => <button key={k} className={`chip ${ve(k) ? 'on' : ''}`} aria-pressed={ve(k)} onClick={() => setSettings({ insightsOcultos: ve(k) ? [...fora, k] : fora.filter(x => x !== k) })}>{ve(k) ? '✓ ' : ''}{NOMES[k]}</button>)}</div>}
    <div className="ins">
      {ve('kpis') && <div className="kpis ins-k">{kpis.map((k, i) => <Card key={k.l} className="kpi" delay={i * .04}><div className="l">{k.l}</div><div className="v" style={{ color: k.c }}><CountUp value={k.v} fmt={k.f} /></div><div className="s">{k.s}</div></Card>)}</div>}
      {ve('meses') && <Card title="Mês a mês" sub={<Fala t={() => { const m = meses.slice(0, -1).filter(x => x.saiu); if (!m.length) return 'Com um mês inteiro anotado eu já comparo um com o outro.'; const media = Math.round(m.reduce((s, x) => s + x.saiu, 0) / m.length), p = [...m].sort((x, y) => y.saiu - x.saiu)[0]; return `Você gasta em média ${brl(media)} por mês. O mais pesado foi ${nome(p.mes).toLowerCase()}, com ${brl(p.saiu)}.` }} />} delay={.1}>
        <div className="ins-weeks">{meses.map((m, i) => <div key={m.mes} className="ins-w" title={`${nome(m.mes)}: entrou ${brl(m.entrou)}, saiu ${brl(m.saiu)}`}><div className="ins-bars">
          <motion.i style={{ background: 'var(--ok)' }} initial={{ height: 0 }} animate={{ height: `${m.entrou / topo * 100}%` }} transition={{ delay: i * .03, type: 'spring', stiffness: 180, damping: 22 }} /><motion.i style={{ background: 'var(--accent)' }} initial={{ height: 0 }} animate={{ height: `${m.saiu / topo * 100}%` }} transition={{ delay: i * .03 + .05, type: 'spring', stiffness: 180, damping: 22 }} /></div><span className="mono muted">{nome(m.mes).slice(0, 3).toLowerCase()}</span></div>)}</div>
        <div className="row wrap" style={{ gap: 14, fontSize: 12, marginTop: 8 }}><span className="row" style={{ gap: 6 }}><span className="dot" style={{ background: 'var(--ok)' }} />entrou</span><span className="row" style={{ gap: 6 }}><span className="dot" style={{ background: 'var(--accent)' }} />saiu</span><span style={{ marginLeft: 'auto' }}>{nome(hoje.slice(0, 7))} deve fechar em <b>{brl(prev.total)}</b></span></div></Card>}
      {ve('cats') && <Card title="Para onde foi" sub={<Fala t={() => { const c = r.cats[0]; if (!c) return 'Ainda não tem gasto neste período.'; const sub = r.cats.map(x => ({ x, d: x.total - (a.cats.find(y => y.id === x.id)?.total ?? 0) })).sort((x, y) => y.d - x.d)[0]; return `${c.cat?.nome ?? 'Sem categoria'} levou ${Math.round(c.total / r.saiu * 100)}% do que saiu.${a.saiu && sub.d > 0 ? ` O que mais cresceu foi ${sub.x.cat?.nome ?? 'sem categoria'}, ${brl(sub.d)} a mais.` : ''}` }} />} delay={.14}>
        <div className="scroll pilha" tabIndex={0} role="region" aria-label="Gastos por categoria" style={{ height: '100%' }}>{!r.cats.length && <Empty icon="recibo" text="Nenhum gasto no período" />}{r.cats.map(c => <div key={c.id} className="ins-p"><div className="row" style={{ fontSize: 14 }}><span>{c.cat?.icone ?? '💸'}</span><b style={{ fontWeight: 600, flex: 1 }}>{c.cat?.nome ?? 'Sem categoria'}</b><small>{dl(c.total, a.cats.find(y => y.id === c.id)?.total ?? 0, true)}</small><b className="num">{brl(c.total)}</b></div><div style={{ marginTop: 6 }}><Barra pct={c.total / r.cats[0].total * 100} cor={c.cat?.cor ?? '#a8a29e'} /></div></div>)}</div></Card>}
      {ve('semana') && <Card title="Dias da semana" sub={<Fala t={() => r.saiu ? `${WD[pico]} é o dia em que mais sai dinheiro: ${brl(r.semana[pico])} no período.` : 'Ainda não tem gasto neste período.'} />} delay={.18}><div className="ins-wd">{ordem.map((d, i) => <div key={d} title={`${WD[d]}: ${brl(r.semana[d])}`}><motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: .2 + i * .04 }} style={{ background: `color-mix(in srgb, var(--accent) ${15 + r.semana[d] / maxS * 85}%, var(--hover))`, color: r.semana[d] / maxS > .5 ? 'var(--accent-ink)' : 'var(--text)' }}>{r.saiu ? Math.round(r.semana[d] / r.saiu * 100) : 0}%</motion.span><small>{WD[d]}</small></div>)}</div></Card>}
      {ve('lugares') && <Card title="Onde mais gasta" sub={r.maior ? `maior: ${r.maior.descricao}, ${fmt(r.maior.data)}` : undefined} delay={.22}><div className="scroll" tabIndex={0} role="region" aria-label="Onde mais gasta" style={{ height: '100%' }}>{r.lugares.length ? r.lugares.map(l => <div key={l.nome} className="list-row"><span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.nome}</span><span className="chip">{l.n}×</span><b className="num">{brl(l.total)}</b></div>) : <Empty icon="recibo" text="Nenhum gasto no período" />}</div></Card>}
    </div></Page>
}
