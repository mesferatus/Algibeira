import { useMemo } from 'react'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from '../components/editores'
import { Btn, Card, Page } from '../components/ui'
import { Barra } from '../components/linhas'
import { Bolinha } from '../components/campos'
import { gastoAte, mesDe, orcamento, porCategoria, somaMes, ultimoDia } from '../lib/contas'
import { MONTHS, today } from '../lib/date'
import { CORES_NIVEL } from '../lib/nomes'
import { clicavel } from '../lib/clicavel'

export default function Orcamento() {
  const { data } = useStore(), { abrir } = useEditores(), brl = useBrl(), hoje = today(), mes = mesDe(hoje)
  const o = useMemo(() => orcamento(data, mes), [data, mes]), faltam = ultimoDia(mes) - Number(hoje.slice(8)) + 1
  // média dos 3 meses anteriores (só os que têm gasto), para ajudar a escolher o limite
  const media = useMemo(() => { const ms = [1, 2, 3].map(k => somaMes(mes, -k)).filter(m => gastoAte(data, m) > 0), t = new Map<string, number>(); ms.forEach(m => porCategoria(data, m).forEach(x => t.set(x.id, (t.get(x.id) ?? 0) + x.total / ms.length))); return t }, [data, mes])
  const usados = new Map(porCategoria(data, mes).map(x => [x.id, x.total])), sem = data.categorias.filter(c => c.tipo === 'gasto' && !c.pai && !c.orcamento)
  const pc = o.limite ? (o.usado / o.limite) * 100 : 0
  return <Page>
    <div className="head"><div><h1>Orçamento</h1><p>{MONTHS[Number(mes.slice(5)) - 1]} · {faltam === 1 ? 'último dia' : `faltam ${faltam} dias`}</p></div><Btn onClick={() => abrir({ k: 'categoria', tipo: 'gasto' })}>+ Categoria</Btn></div>
    <div className="estreita">
      <div className="hero"><div className="k">Ainda posso gastar</div><div className="big">{o.limite ? brl(Math.max(0, o.resta)) : '—'}</div><div className="sub">{o.limite ? o.resta >= 0 ? `usei ${brl(o.usado)} de ${brl(o.limite)} · dá ${brl(Math.floor(o.resta / faltam))} por dia` : `passei ${brl(-o.resta)} dos ${brl(o.limite)}` : 'Toque numa categoria abaixo e dê um limite para ela'}</div>{o.limite > 0 && <div style={{ marginTop: 16, position: 'relative', zIndex: 1 }}><Barra pct={pc} cor={pc > 100 ? 'var(--gasto-ruim)' : 'var(--hero-barra)'} /></div>}</div>
      {o.itens.length > 0 && <Card title="Com limite" sub="toque para mudar">{o.itens.map(i => <div key={i.cat.id} className="list-row orc-i" {...clicavel(() => abrir({ k: 'categoria', c: i.cat }))}><Bolinha icone={i.cat.icone} cor={i.cat.cor} /><div className="linha-t"><div className="row"><b>{i.cat.nome}</b><b className="num" style={{ color: i.nivel === 'ok' ? undefined : CORES_NIVEL[i.nivel] }}>{i.resta >= 0 ? `resta ${brl(i.resta)}` : `passou ${brl(-i.resta)}`}</b></div><Barra pct={i.pct} cor={CORES_NIVEL[i.nivel]} /><small>{brl(i.usado)} de {brl(i.limite)} · {Math.round(i.pct)}%</small></div></div>)}</Card>}
      {sem.length > 0 && <Card title="Sem limite" sub="média dos últimos meses">{sem.map(c => <div key={c.id} className="list-row linha"><div className="linha-c" {...clicavel(() => abrir({ k: 'categoria', c }))}><Bolinha icone={c.icone} cor={c.cor} /><span className="linha-t"><b>{c.nome}</b><small>{usados.get(c.id) ? `${brl(usados.get(c.id)!)} neste mês` : 'nada neste mês'}{media.get(c.id) ? ` · média ${brl(Math.round(media.get(c.id)!))}` : ''}</small></span><span className="btn sm soft" aria-hidden>Dar limite</span></div></div>)}</Card>}
    </div>
  </Page>
}
