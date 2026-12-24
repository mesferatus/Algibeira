import { comIcones } from '../lib/comIcones'
import { useMemo, useState } from 'react'
import type { Lancamento } from '../lib/types'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from '../components/editores'
import { Btn, Card, Empty, Icon, plural, useIsMobile } from '../components/ui'
import { CampoValor, EscolheCategoria, EscolheConta, emArvore } from '../components/campos'
import { Barra, LinhaLanc } from '../components/linhas'
import { entrouNoMes, gastoAte, mesDe, porCategoria, somaMes } from '../lib/contas'
import { remover } from '../lib/remover'
import { useLembrado } from '../lib/lembrar'
import { MONTHS, WD, fmt, parse, today } from '../lib/date'
import { norm } from '../lib/mercado'

const LIMPO = { tag: '', q: '', conta: '', cat: '', tipo: '', de: '', ate: '', min: 0, max: 0, todos: false }
export default function Gastos() {
  const { data, mudar } = useStore(), { abrir } = useEditores(), brl = useBrl(), hoje = today(), mob = useIsMobile()
  const [mes, setMes] = useLembrado('din.mes', mesDe(hoje)), [f, setF] = useLembrado('gastos.filtro', LIMPO), [mais, setMais] = useState(false), [sel, setSel] = useState<string[] | null>(null), [cabe, setCabe] = useState(150)
  const m = (x: Partial<typeof LIMPO>) => { setF(o => ({ ...o, ...x })); setCabe(150) }, periodo = f.todos || !!f.de || !!f.ate, filtrando = !!(f.q || f.conta || f.cat || f.tag || f.tipo || f.min || f.max || periodo)
  const filtrados = useMemo(() => { const s = norm(f.q), filhas = new Set(data.categorias.filter(c => c.id === f.cat || c.pai === f.cat).map(c => c.id))
    return data.lancamentos.filter(l => (periodo ? (!f.de || l.data >= f.de) && (!f.ate || l.data <= f.ate) : mesDe(l.data) === mes) && (!f.conta || l.contaId === f.conta || l.paraContaId === f.conta) && (!f.cat || filhas.has(l.categoriaId ?? '')) && (!f.tipo || l.tipo === f.tipo) && (!f.tag || !!l.tags?.includes(f.tag))
      && (!f.min || l.valor >= f.min) && (!f.max || l.valor <= f.max) && (!s || norm(`${l.descricao} ${l.obs ?? ''} ${l.tags?.map(t => `#${t}`).join(' ') ?? ''}`).includes(s)))
      .sort((a, b) => b.data.localeCompare(a.data) || b.criadoEm.localeCompare(a.criadoEm)) }, [data, mes, f, periodo])
  const soma = (xs: Lancamento[], t: Lancamento['tipo'] = 'gasto') => xs.reduce((s, l) => s + (l.tipo === t ? l.valor : 0), 0)
  const mostra = filtrados.slice(0, cabe), dias = [...new Set(mostra.map(l => l.data))], entrou = entrouNoMes(data, mes), saiu = gastoAte(data, mes), cats = porCategoria(data, mes), somaE = soma(filtrados, 'entrada'), somaS = soma(filtrados)
  const tags = useMemo(() => [...new Set([...data.lancamentos].reverse().flatMap(l => l.tags ?? []))].slice(0, 20), [data.lancamentos])
  const marcar = (id: string) => setSel(s => s!.includes(id) ? s!.filter(x => x !== id) : [...s!, id]), escolhidos = data.lancamentos.filter(l => sel?.includes(l.id))
  const emLote = (categoriaId: string) => { const c = data.categorias.find(x => x.id === categoriaId); mudar(d => ({ ...d, lancamentos: d.lancamentos.map(l => sel!.includes(l.id) && l.tipo === c?.tipo ? { ...l, categoriaId } : l) }), `Categoria trocada para ${c?.nome} ✓`); setSel(null) }
  const apagarLote = () => { mudar(d => sel!.reduce((x, id) => remover(x, 'lancamentos', id), d), `${plural(sel!.length, 'lançamento apagado', 'lançamentos apagados')}`); setSel(null) }
  return <>
    <div className="mes-nav"><button className="btn icon sm" aria-label="Mês anterior" onClick={() => { setMes(somaMes(mes, -1)); m({ todos: false, de: '', ate: '' }) }}><Icon n="left" /></button><b aria-live="polite">{MONTHS[Number(mes.slice(5)) - 1]} {mes.slice(0, 4)}</b><button className="btn icon sm" aria-label="Próximo mês" onClick={() => { setMes(somaMes(mes, 1)); m({ todos: false, de: '', ate: '' }) }}><Icon n="right" /></button></div>
    <div className="colunas"><div className="col-a">
      <div className="kpis tres-k"><Card className="kpi"><div className="l">Entrou</div><div className="v" style={{ color: 'var(--ok)' }}>{brl(entrou)}</div></Card><Card className="kpi"><div className="l">Saiu</div><div className="v">{brl(saiu)}</div></Card><Card className="kpi"><div className="l">Sobrou</div><div className="v" style={{ color: entrou - saiu < 0 ? 'var(--bad)' : undefined }}>{brl(entrou - saiu)}</div></Card></div>
      <div className="filtros"><input className="input" aria-label="Buscar lançamento" placeholder="Buscar…" value={f.q} onChange={e => m({ q: e.target.value })} />
        <EscolheConta rotulo="Filtrar por conta" d={data} valor={f.conta} onChange={conta => m({ conta })} vazio="Todas as contas" />
        <select className="select" aria-label="Filtrar por categoria" value={f.cat} onChange={e => m({ cat: e.target.value })}><option value="">Todas as categorias</option>{(['gasto', 'entrada'] as const).flatMap(t => emArvore(data.categorias, t)).map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></div>
      <div className="contas-rap" role="group" aria-label="Opções da lista"><button type="button" className={`chip ${f.todos ? 'on' : ''}`} aria-pressed={f.todos} onClick={() => m({ todos: !f.todos, de: '', ate: '' })}>Todos os meses</button><button type="button" className={`chip ${mais ? 'on' : ''}`} aria-expanded={mais} onClick={() => setMais(!mais)}>Mais filtros</button><button type="button" className="chip" onClick={() => abrir({ k: 'importar' })}>{comIcones('⬇ ')}Importar extrato</button>{!!data.lixeira?.length && <button type="button" className="chip" onClick={() => abrir({ k: 'lixeira' })}>{comIcones('🗑 ')}Lixeira</button>}
        {filtrados.length > 0 && <button type="button" className={`chip ${sel ? 'on' : ''}`} aria-pressed={!!sel} onClick={() => setSel(sel ? null : [])}>Selecionar</button>}{filtrando && <button type="button" className="chip" onClick={() => { setF(LIMPO); setMais(false) }}>Limpar filtros</button>}</div>
      {tags.length > 0 && <div className="contas-rap" role="group" aria-label="Etiquetas">{tags.map(t => <button key={t} type="button" className={`chip ${f.tag === t ? 'on' : ''}`} aria-pressed={f.tag === t} onClick={() => m({ tag: f.tag === t ? '' : t, todos: f.tag !== t })}>#{t}</button>)}</div>}
      {mais && <Card><div className="grid ajuste-grid filtros-m"><div className="field"><label htmlFor="g-tipo">Tipo</label><select id="g-tipo" className="select" value={f.tipo} onChange={e => m({ tipo: e.target.value })}><option value="">Tudo</option><option value="gasto">Gastos</option><option value="entrada">Entradas</option><option value="transferencia">Transferências</option></select></div>
        <div className="field"><label htmlFor="g-de">De</label><input id="g-de" type="date" className="input" value={f.de} onChange={e => m({ de: e.target.value })} /></div><div className="field"><label htmlFor="g-ate">Até</label><input id="g-ate" type="date" className="input" value={f.ate} onChange={e => m({ ate: e.target.value })} /></div>
        <div className="field"><label htmlFor="g-min">Valor a partir de</label><CampoValor id="g-min" valor={f.min} onChange={min => m({ min })} /></div><div className="field"><label htmlFor="g-max">Valor até</label><CampoValor id="g-max" valor={f.max} onChange={max => m({ max })} /></div></div></Card>}
      {filtrando && filtrados.length > 0 && <p className="soma-f" role="status">{plural(filtrados.length, 'lançamento', 'lançamentos')}{somaS > 0 && <> · saiu <b>{brl(somaS)}</b></>}{somaE > 0 && <> · entrou <b>{brl(somaE)}</b></>}</p>}
      {!dias.length ? <Card><Empty icon="recibo" text={filtrando ? 'Nada com esse filtro' : 'Nenhum lançamento neste mês'} action={filtrando ? undefined : 'Lançamento'} onAction={() => abrir({ k: 'lancar' })} /></Card>
        : <Card>{dias.map(d => { const xs = mostra.filter(l => l.data === d), t = soma(xs); return <section key={d} className="dia" aria-label={fmt(d)}><div className="dia-h"><b>{d === hoje ? 'Hoje' : `${WD[parse(d).getDay()]}, ${fmt(d)}${periodo ? `/${d.slice(2, 4)}` : ''}`}</b>{t > 0 && <span className="mono muted">{brl(t)}</span>}</div>
          {xs.map(l => sel ? <label key={l.id} className="sel-l"><input type="checkbox" aria-label={`Selecionar ${l.descricao}`} checked={sel.includes(l.id)} onChange={() => marcar(l.id)} /><div {...{ inert: '' }}><LinhaLanc l={l} d={data} /></div></label> : <LinhaLanc key={l.id} l={l} d={data} />)}</section> })}
          {filtrados.length > cabe && <button className="btn ghost sm" style={{ width: '100%', marginTop: 10 }} onClick={() => setCabe(cabe + 300)}>Mostrar mais ({filtrados.length - cabe})</button>}</Card>}
      {sel && <div className="total-barra"><span><small className="muted">{sel.length ? plural(sel.length, 'escolhido', 'escolhidos') : 'Toque nos lançamentos'}</small><b>{brl(soma(escolhidos))}</b></span>
        {sel.length > 0 && <><EscolheCategoria rotulo="Trocar a categoria" vazio="Trocar categoria…" d={data} tipo={escolhidos.every(l => l.tipo === 'entrada') ? 'entrada' : 'gasto'} onChange={v => v && emLote(v)} /><Btn variant="ghost" style={{ color: 'var(--bad)' }} onClick={apagarLote}>Apagar</Btn></>}</div>}
    </div>{!mob && <div className="col-b"><Card title="Por categoria" sub={cats.length ? 'toque para filtrar' : undefined}>{cats.length ? <div className="pilha">{cats.map(c => <button key={c.id} className={`orc-l bt ${f.cat === c.id && f.cat ? 'on' : ''}`} aria-pressed={!!f.cat && f.cat === c.id} disabled={!c.id} onClick={() => m({ cat: f.cat === c.id ? '' : c.id })}><span className="row"><span>{comIcones(c.cat ? `${c.cat.icone} ${c.cat.nome}` : '💸 Sem categoria')}</span><b>{brl(c.total)}</b></span><Barra pct={(c.total / cats[0].total) * 100} cor={c.cat?.cor ?? '#a8a29e'} /></button>)}</div> : <p className="muted">Ainda sem gastos.</p>}</Card></div>}</div>
  </>
}
