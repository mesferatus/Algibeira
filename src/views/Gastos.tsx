import { useMemo, useState } from 'react'
import type { Lancamento } from '../lib/types'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from '../components/editores'
import { Card, Empty, Icon, Page } from '../components/ui'
import { EscolheConta, emArvore } from '../components/campos'
import { Barra, LinhaLanc } from '../components/linhas'
import { doMes, entrouNoMes, gastoAte, mesDe, porCategoria, somaMes } from '../lib/contas'
import { MONTHS, WD, fmt, parse, today } from '../lib/date'
import { norm } from '../lib/mercado'

export default function Gastos() {
  const { data } = useStore(), { abrir } = useEditores(), brl = useBrl(), hoje = today()
  const [mes, setMes] = useState(mesDe(hoje)), [q, setQ] = useState(''), [conta, setConta] = useState(''), [cat, setCat] = useState('')
  const filtrados = useMemo(() => { const s = norm(q)
    return doMes(data, mes).filter(l => (!conta || l.contaId === conta || l.paraContaId === conta) && (!cat || l.categoriaId === cat || data.categorias.find(c => c.id === l.categoriaId)?.pai === cat) && (!s || norm(l.descricao).includes(s)))
      .sort((a, b) => b.data.localeCompare(a.data) || b.criadoEm.localeCompare(a.criadoEm)) }, [data, mes, q, conta, cat])
  const dias = [...new Set(filtrados.map(l => l.data))], entrou = entrouNoMes(data, mes), saiu = gastoAte(data, mes), cats = porCategoria(data, mes)
  const soma = (xs: Lancamento[]) => xs.reduce((s, l) => s + (l.tipo === 'gasto' ? l.valor : 0), 0), filtrando = !!(q || conta || cat)
  return <Page>
    <div className="head"><div><h1>Gastos</h1><p>Tudo que entrou e saiu</p></div>
      <div className="mes-nav"><button className="btn icon sm" aria-label="Mês anterior" onClick={() => setMes(somaMes(mes, -1))}><Icon n="left" /></button><b aria-live="polite">{MONTHS[Number(mes.slice(5)) - 1]} {mes.slice(0, 4)}</b><button className="btn icon sm" aria-label="Próximo mês" onClick={() => setMes(somaMes(mes, 1))}><Icon n="right" /></button></div></div>
    <div className="colunas"><div className="col-a">
      <div className="kpis tres-k"><Card className="kpi"><div className="l">Entrou</div><div className="v" style={{ color: 'var(--ok)' }}>{brl(entrou)}</div></Card><Card className="kpi"><div className="l">Saiu</div><div className="v">{brl(saiu)}</div></Card><Card className="kpi"><div className="l">Sobrou</div><div className="v" style={{ color: entrou - saiu < 0 ? 'var(--bad)' : undefined }}>{brl(entrou - saiu)}</div></Card></div>
      <div className="filtros"><input className="input" aria-label="Buscar lançamento" placeholder="Buscar…" value={q} onChange={e => setQ(e.target.value)} />
        <EscolheConta rotulo="Filtrar por conta" d={data} valor={conta} onChange={setConta} vazio="Todas as contas" />
        <select className="select" aria-label="Filtrar por categoria" value={cat} onChange={e => setCat(e.target.value)}><option value="">Todas as categorias</option>{(['gasto', 'entrada'] as const).flatMap(t => emArvore(data.categorias, t)).map(c => <option key={c.id} value={c.id}>{c.icone} {c.nome}</option>)}</select></div>
      {!dias.length ? <Card><Empty icon="recibo" text={filtrando ? 'Nada com esse filtro' : 'Nenhum lançamento neste mês'} action={filtrando ? undefined : 'Lançamento'} onAction={() => abrir({ k: 'lancar' })} /></Card>
        : <Card>{dias.map(d => { const xs = filtrados.filter(l => l.data === d), t = soma(xs); return <section key={d} className="dia" aria-label={fmt(d)}><div className="dia-h"><b>{d === hoje ? 'Hoje' : `${WD[parse(d).getDay()]}, ${fmt(d)}`}</b>{t > 0 && <span className="mono muted">{brl(t)}</span>}</div>{xs.map(l => <LinhaLanc key={l.id} l={l} d={data} />)}</section> })}</Card>}
    </div><div className="col-b"><Card title="Por categoria" sub={cats.length ? 'toque para filtrar' : undefined}>{cats.length ? <div className="pilha">{cats.map(c => <button key={c.id} className={`orc-l bt ${cat === c.id && cat ? 'on' : ''}`} aria-pressed={!!cat && cat === c.id} disabled={!c.id} onClick={() => setCat(cat === c.id ? '' : c.id)}><span className="row"><span>{c.cat ? `${c.cat.icone} ${c.cat.nome}` : '💸 Sem categoria'}</span><b>{brl(c.total)}</b></span><Barra pct={(c.total / cats[0].total) * 100} cor={c.cat?.cor ?? '#a8a29e'} /></button>)}</div> : <p className="muted">Ainda sem gastos.</p>}</Card></div></div>
  </Page>
}
