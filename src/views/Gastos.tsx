import { comIcones } from '../lib/comIcones'
import { useMemo, useState } from 'react'
import type { Lancamento } from '../lib/types'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from '../components/editores'
import { Btn, Card, Empty, Icon, plural, useIsMobile } from '../components/ui'
import { CampoValor, EscolheCategoria, EscolheConta, emArvore } from '../components/campos'
import { Barra, LinhaLanc } from '../components/linhas'
import { entrouNoMes, gastoAte, liquidos, mesDe, porCategoria, somaMes } from '../lib/contas'
import { remover } from '../lib/remover'
import { caixinha } from '../lib/investeBanco'
import { irPara } from '../lib/nav'
import { useLembrado } from '../lib/lembrar'
import { MONTHS, WD, fmt, parse, today } from '../lib/date'
import { norm } from '../lib/mercado'

const LIMPO = { tag: '', q: '', conta: '', cat: '', tipo: '', de: '', ate: '', min: 0, max: 0, todos: false }
export default function Gastos() {
  const { data, mudar } = useStore(), { abrir } = useEditores(), brl = useBrl(), hoje = today(), mob = useIsMobile()
  const [mes, setMes] = useLembrado('din.mes', mesDe(hoje)), [f, setF] = useLembrado('gastos.filtro', LIMPO), [painel, setPainel] = useLembrado('gastos.painel', false), [mais, setMais] = useState(false), [sel, setSel] = useState<string[] | null>(null), [cabe, setCabe] = useState(60)
  const m = (x: Partial<typeof LIMPO>) => { setF(o => ({ ...o, ...x })); setCabe(150) }, periodo = f.todos || !!f.de || !!f.ate, filtrando = !!(f.q || f.conta || f.cat || f.tag || f.tipo || f.min || f.max || periodo)
  const conta = useMemo(() => new Map(liquidos(data).map(l => [l.id, l])), [data])
  /** o que compõe o "Entrou" ou o "Saiu", e o que a pessoa (ou o banco) deixou de fora dele */
  const soma1 = (l: Lancamento, t: string) => { const c = conta.get(l.id), q = t === 'entrou' ? 'entrada' : 'gasto'; return c ? c.tipo === q : !!l.fora && l.tipo === q }
  const filtrados = useMemo(() => { const s = norm(f.q), filhas = new Set(data.categorias.filter(c => c.id === f.cat || c.pai === f.cat).map(c => c.id))
    return data.lancamentos.filter(l => (periodo ? (!f.de || l.data >= f.de) && (!f.ate || l.data <= f.ate) : mesDe(l.data) === mes) && (!f.conta || l.contaId === f.conta || l.paraContaId === f.conta) && (!f.cat || filhas.has(l.categoriaId ?? '')) && (!f.tipo || (f.tipo === 'entrou' || f.tipo === 'saiu' ? soma1(l, f.tipo) : l.tipo === f.tipo)) && (!f.tag || !!l.tags?.includes(f.tag))
      && (!f.min || l.valor >= f.min) && (!f.max || l.valor <= f.max) && (!s || norm(`${l.descricao} ${l.obs ?? ''} ${l.tags?.map(t => `#${t}`).join(' ') ?? ''}`).includes(s)))
      .sort((a, b) => b.data.localeCompare(a.data) || b.criadoEm.localeCompare(a.criadoEm)) }, [data, mes, f, periodo, conta]) // eslint-disable-line react-hooks/exhaustive-deps
  const soma = (xs: Lancamento[], t: Lancamento['tipo'] = 'gasto') => xs.reduce((s, l) => { const c = conta.get(l.id); return s + (c?.tipo === t ? c.valor : 0) }, 0)
  const mostra = filtrados.slice(0, cabe), dias = [...new Set(mostra.map(l => l.data))], entrou = entrouNoMes(data, mes), saiu = gastoAte(data, mes), cats = porCategoria(data, mes), caixa = useMemo(() => caixinha(data, mes), [data, mes]), somaE = soma(filtrados, 'entrada'), somaS = soma(filtrados)
  const tags = useMemo(() => [...new Set([...data.lancamentos].reverse().flatMap(l => l.tags ?? []))].slice(0, 20), [data.lancamentos])
  const marcar = (id: string) => setSel(s => s!.includes(id) ? s!.filter(x => x !== id) : [...s!, id]), escolhidos = data.lancamentos.filter(l => sel?.includes(l.id))
  const emLote = (categoriaId: string) => { const c = data.categorias.find(x => x.id === categoriaId); mudar(d => ({ ...d, lancamentos: d.lancamentos.map(l => sel!.includes(l.id) && l.tipo === c?.tipo ? { ...l, categoriaId } : l) }), `Categoria trocada para ${c?.nome} ✓`); setSel(null) }
  const contarOuNao = (l: Lancamento) => mudar(d => ({ ...d, lancamentos: d.lancamentos.map(x => x.id === l.id ? { ...x, fora: !l.fora } : x) }), l.fora ? `"${l.descricao}" voltou a contar ✓` : `"${l.descricao}" não conta mais ✓`)
  const verSoma = (t: 'entrou' | 'saiu') => m({ ...LIMPO, tipo: f.tipo === t ? '' : t })
  const apagarLote = () => { mudar(d => sel!.reduce((x, id) => remover(x, 'lancamentos', id), d), `${plural(sel!.length, 'lançamento apagado', 'lançamentos apagados')}`); setSel(null) }
  return <>
    <div className="mes-nav"><button className="btn icon sm" aria-label="Mês anterior" onClick={() => { setMes(somaMes(mes, -1)); m({ todos: false, de: '', ate: '' }) }}><Icon n="left" /></button><b aria-live="polite">{MONTHS[Number(mes.slice(5)) - 1]} {mes.slice(0, 4)}</b><button className="btn icon sm" aria-label="Próximo mês" onClick={() => { setMes(somaMes(mes, 1)); m({ todos: false, de: '', ate: '' }) }}><Icon n="right" /></button><button className={`btn icon sm lupa ${filtrando ? 'on' : ''}`} aria-label="Buscar e filtrar" aria-expanded={painel} onClick={() => setPainel(!painel)}><Icon n="search" /></button></div>
    <div className="colunas"><div className="col-a">
      <div className="hero"><button type="button" className="hero-bt" aria-pressed={f.tipo === 'saiu'} aria-label={`Ver o que saiu, ${brl(saiu)}`} onClick={() => verSoma('saiu')}><span className="k">Saiu em {MONTHS[Number(mes.slice(5)) - 1].toLowerCase()} ›</span><span className="big">{brl(saiu)}</span></button><div className="split"><button type="button" className="hero-bt" aria-pressed={f.tipo === 'entrou'} aria-label={`Ver o que entrou, ${brl(entrou)}`} onClick={() => verSoma('entrou')}><span className="k">Entrou ›</span><b>{brl(entrou)}</b></button><div><span className="k">{entrou - saiu < 0 ? 'Faltou' : 'Sobrou'}</span><b style={{ color: entrou - saiu < 0 ? 'var(--gasto-ruim)' : undefined }}>{brl(Math.abs(entrou - saiu))}</b></div></div>
        {(caixa.total > 0 || caixa.guardou + caixa.tirou > 0) && <button type="button" className="hero-bt hero-inv" onClick={() => irPara('carteira')}><span className="k">Investimentos ›</span><b>{brl(caixa.total)}</b>{caixa.guardou + caixa.tirou > 0 && <small>no mês: {[caixa.guardou && `guardei ${brl(caixa.guardou)}`, caixa.tirou && `tirei ${brl(caixa.tirou)}`].filter(Boolean).join(', ')}</small>}</button>}</div>
      {painel && <Card className="g-painel"><div className="pilha"><input className="input" type="search" autoFocus={!mob} aria-label="Buscar lançamento" placeholder="Buscar pelo nome" value={f.q} onChange={e => m({ q: e.target.value })} />
        <div className="field"><label htmlFor="g-conta">Conta</label><EscolheConta id="g-conta" d={data} valor={f.conta} onChange={conta => m({ conta })} vazio="Todas" /></div>
        <div className="field"><label htmlFor="g-cat">Categoria</label><select id="g-cat" className="select" value={f.cat} onChange={e => m({ cat: e.target.value })}><option value="">Todas</option>{(['gasto', 'entrada'] as const).flatMap(t => emArvore(data.categorias, t)).map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></div>
        {tags.length > 0 && <div className="row wrap" role="group" aria-label="Etiquetas">{tags.map(t => <button key={t} type="button" className={`chip ${f.tag === t ? 'on' : ''}`} aria-pressed={f.tag === t} onClick={() => m({ tag: f.tag === t ? '' : t, todos: f.tag !== t })}>#{t}</button>)}</div>}
        <label className="marca"><input type="checkbox" checked={f.todos} onChange={() => m({ todos: !f.todos, de: '', ate: '' })} /> Procurar em todos os meses</label>
        <button type="button" className="btn ghost sm" aria-expanded={mais} onClick={() => setMais(!mais)}>{mais ? 'Menos filtros' : 'Tipo, datas e valores'}</button>
        {mais && <div className="grid ajuste-grid filtros-m"><div className="field"><label htmlFor="g-tipo">Tipo</label><select id="g-tipo" className="select" value={f.tipo} onChange={e => m({ tipo: e.target.value })}><option value="">Tudo</option><option value="gasto">Gastos</option><option value="entrada">Entradas</option><option value="transferencia">Transferências</option><option value="entrou">O que somou em Entrou</option><option value="saiu">O que somou em Saiu</option></select></div>
          <div className="field"><label htmlFor="g-de">De</label><input id="g-de" type="date" className="input" value={f.de} onChange={e => m({ de: e.target.value })} /></div><div className="field"><label htmlFor="g-ate">Até</label><input id="g-ate" type="date" className="input" value={f.ate} onChange={e => m({ ate: e.target.value })} /></div>
          <div className="field"><label htmlFor="g-min">Valor a partir de</label><CampoValor id="g-min" valor={f.min} onChange={min => m({ min })} /></div><div className="field"><label htmlFor="g-max">Valor até</label><CampoValor id="g-max" valor={f.max} onChange={max => m({ max })} /></div></div>}
        <div className="row wrap g-acoes"><button type="button" className="btn sm soft" onClick={() => abrir({ k: 'importar' })}>Importar extrato</button>{filtrados.length > 0 && <button type="button" className="btn sm soft" aria-pressed={!!sel} onClick={() => setSel(sel ? null : [])}>{sel ? 'Parar de selecionar' : 'Selecionar vários'}</button>}{!!data.lixeira?.length && <button type="button" className="btn sm soft" onClick={() => abrir({ k: 'lixeira' })}>Lixeira</button>}</div></div></Card>}
      {filtrando && filtrados.length > 0 && <p className="soma-f" role="status">{plural(filtrados.length, 'lançamento', 'lançamentos')}{somaS > 0 && <> · saiu <b>{brl(somaS)}</b></>}{somaE > 0 && <> · entrou <b>{brl(somaE)}</b></>}</p>}
      {filtrando && <button type="button" className="btn sm ghost" style={{ justifySelf: 'start' }} onClick={() => { setF(LIMPO); setMais(false) }}>Limpar filtros</button>}
      {!dias.length ? <Card><Empty icon="recibo" text={filtrando ? 'Nada com esse filtro' : 'Nenhum lançamento neste mês'} action={filtrando ? undefined : 'Lançamento'} onAction={() => abrir({ k: 'lancar' })} /></Card>
        : <Card>{dias.map(d => { const xs = mostra.filter(l => l.data === d), t = soma(xs); return <section key={d} className="dia" aria-label={fmt(d)}><div className="dia-h"><b>{d === hoje ? 'Hoje' : `${WD[parse(d).getDay()]}, ${fmt(d)}${periodo ? `/${d.slice(2, 4)}` : ''}`}</b>{t > 0 && <span className="mono muted">{brl(t)}</span>}</div>
          {xs.map(l => sel ? <label key={l.id} className="sel-l"><input type="checkbox" aria-label={`Selecionar ${l.descricao}`} checked={sel.includes(l.id)} onChange={() => marcar(l.id)} /><div {...{ inert: '' }}><LinhaLanc l={l} d={data} /></div></label> : f.tipo === 'entrou' || f.tipo === 'saiu' ? <div key={l.id} className="conta-l"><LinhaLanc l={conta.get(l.id) ?? l} d={data} />{l.tipo !== 'transferencia' && <button type="button" className="chip" aria-label={`${l.fora ? 'Contar' : 'Não contar'} ${l.descricao}`} onClick={() => contarOuNao(l)}>{l.fora ? 'Contar' : 'Não contar'}</button>}</div> : <LinhaLanc key={l.id} l={l} d={data} />)}</section> })}
          {filtrados.length > cabe && <button className="btn ghost sm" style={{ width: '100%', marginTop: 10 }} onClick={() => setCabe(cabe + 100)}>Mostrar mais ({filtrados.length - cabe})</button>}</Card>}
      {sel && <div className="total-barra"><span><small className="muted">{sel.length ? plural(sel.length, 'escolhido', 'escolhidos') : 'Toque nos lançamentos'}</small><b>{brl(soma(escolhidos))}</b></span>
        {sel.length > 0 && <><EscolheCategoria rotulo="Trocar a categoria" vazio="Trocar categoria…" d={data} tipo={escolhidos.every(l => l.tipo === 'entrada') ? 'entrada' : 'gasto'} onChange={v => v && emLote(v)} /><Btn variant="ghost" style={{ color: 'var(--bad)' }} onClick={apagarLote}>Apagar</Btn></>}</div>}
    </div>{!mob && <div className="col-b"><Card title="Por categoria" sub={cats.length ? 'toque para filtrar' : undefined}>{cats.length ? <div className="pilha">{cats.map(c => <button key={c.id} className={`orc-l bt ${f.cat === c.id && f.cat ? 'on' : ''}`} aria-pressed={!!f.cat && f.cat === c.id} disabled={!c.id} onClick={() => m({ cat: f.cat === c.id ? '' : c.id })}><span className="row"><span>{comIcones(c.cat ? `${c.cat.icone} ${c.cat.nome}` : '💸 Sem categoria')}</span><b>{brl(c.total)}</b></span><Barra pct={(c.total / cats[0].total) * 100} cor={c.cat?.cor ?? '#a8a29e'} /></button>)}</div> : <p className="muted">Ainda sem gastos.</p>}</Card></div>}</div>
  </>
}
