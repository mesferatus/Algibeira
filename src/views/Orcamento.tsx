import { comIcones } from '../lib/comIcones'
import { useMemo } from 'react'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from '../components/editores'
import { Card, Icon } from '../components/ui'
import { Envelopes } from '../components/Envelopes'
import { Barra } from '../components/linhas'
import { Dobra } from '../components/Dobra'
import { Bolinha } from '../components/campos'
import { agenda, diaNoMes, gastoAte, limiteEm, mesDe, orcamento, raiz, porCategoria, somaMes, ultimoDia } from '../lib/contas'
import { useLembrado } from '../lib/lembrar'
import { MONTHS, today } from '../lib/date'
import { CORES_NIVEL } from '../lib/nomes'
import { clicavel } from '../lib/clicavel'

export default function Orcamento() {
  const { data, mudar } = useStore(), { abrir } = useEditores(), brl = useBrl(), hoje = today(), atual = mesDe(hoje), [mes, setMes] = useLembrado('din.mes', atual), agora = mes === atual
  const o = useMemo(() => orcamento(data, mes), [data, mes]), faltam = agora ? ultimoDia(mes) - Number(hoje.slice(8)) + 1 : 0
  // contas do mês que ainda vão sair, somadas na categoria principal
  const vem = useMemo(() => { const m = new Map<string, number>(); if (agora) for (const v of agenda(data, hoje, diaNoMes(mes, 31), 'pagar')) if (!v.pago && !v.c.cartaoId) { const k = raiz(data.categorias, v.c.categoriaId)?.id; if (k) m.set(k, (m.get(k) ?? 0) + v.valor) } return m }, [data, hoje, mes, agora])
  // média dos 3 meses anteriores (só os que têm gasto), para ajudar a escolher o limite
  const media = useMemo(() => { const ms = [1, 2, 3].map(k => somaMes(mes, -k)).filter(m => gastoAte(data, m) > 0), t = new Map<string, number>(); ms.forEach(m => porCategoria(data, m).forEach(x => t.set(x.id, (t.get(x.id) ?? 0) + x.total / ms.length))); return t }, [data, mes])
  const usados = new Map(porCategoria(data, mes).map(x => [x.id, x.total])), sem = data.categorias.filter(c => c.tipo === 'gasto' && !c.pai && !limiteEm(c, mes))
  const semHist = !media.size, aceitar = () => mudar(d => ({ ...d, categorias: d.categorias.map(c => sem.some(x => x.id === c.id) && media.get(c.id) ? { ...c, orcamento: Math.ceil(media.get(c.id)! / 1000) * 1000 } : c) }), 'Limites criados pela sua média ✓')
  const pc = o.limite ? (o.usado / o.limite) * 100 : 0
  return <>
    <div className="mes-nav"><button className="btn icon sm" aria-label="Mês anterior" onClick={() => setMes(somaMes(mes, -1))}><Icon n="left" /></button><b aria-live="polite">{MONTHS[Number(mes.slice(5)) - 1]} {mes.slice(0, 4)}</b><button className="btn icon sm" aria-label="Próximo mês" disabled={mes >= somaMes(atual, 12)} onClick={() => setMes(somaMes(mes, 1))}><Icon n="right" /></button></div>
    <div className="colunas"><div className="col-a">
      <div className="hero"><div className="k">{agora ? 'Ainda posso gastar' : mes < atual ? 'Sobrou do orçamento' : 'Limite do mês'}</div><div className="big">{o.limite ? brl(Math.max(0, o.resta)) : '—'}</div><div className="sub">{o.limite ? o.resta >= 0 ? `${brl(o.usado)} de ${brl(o.limite)}${agora ? ` · ${brl(Math.floor(o.resta / faltam))} por dia` : ''}` : `passei ${brl(-o.resta)} dos ${brl(o.limite)}` : 'Toque numa categoria abaixo e dê um limite para ela'}</div>{o.limite > 0 && <div style={{ marginTop: 16, position: 'relative', zIndex: 1 }}><Barra pct={pc} cor={pc > 100 ? 'var(--gasto-ruim)' : 'var(--hero-barra)'} /></div>}</div>
      {o.itens.length + o.subs.length > 0 && <Card title="Com limite">{o.itens.flatMap(i => [i, ...o.subs.filter(s => s.cat.pai === i.cat.id)]).concat(o.subs.filter(s => !o.itens.some(i => i.cat.id === s.cat.pai))).map(i => <div key={i.cat.id} className={`list-row orc-i ${i.cat.pai ? 'sub' : ''}`} {...clicavel(() => abrir({ k: 'categoria', c: i.cat, mes }))}><Bolinha icone={i.cat.icone} cor={i.cat.cor} /><div className="linha-t"><div className="row"><b>{i.cat.nome}</b><b className="num" style={{ color: i.nivel === 'ok' ? undefined : CORES_NIVEL[i.nivel] }}>{i.resta >= 0 ? `resta ${brl(i.resta)}` : `passou ${brl(-i.resta)}`}</b></div><Barra pct={i.pct} cor={CORES_NIVEL[i.nivel]} /><small>{brl(i.usado)} de {brl(i.limite)}{vem.get(i.cat.id) ? ` · vem ${brl(vem.get(i.cat.id)!)} de contas` : ''}{i.veio ? ` · ${brl(Math.abs(i.veio))} ${i.veio > 0 ? 'do mês passado' : 'a menos, do mês passado'}` : ''}{i.cat.limites?.[mes] !== undefined ? ' · limite só deste mês' : ''}</small></div></div>)}</Card>}
      {sem.length > 0 && <Dobra id="orc.sem" titulo={`Sem limite (${sem.length})`}>{!semHist && sem.some(c => media.get(c.id)) && <button className="btn sm soft" style={{ marginBottom: 8 }} onClick={aceitar}>{comIcones('✨ ')}Usar minha média como limite</button>}{sem.map(c => <div key={c.id} className="list-row linha"><div className="linha-c" {...clicavel(() => abrir({ k: 'categoria', c }))}><Bolinha icone={c.icone} cor={c.cor} /><span className="linha-t"><b>{c.nome}</b>{(usados.get(c.id) || media.get(c.id)) ? <small>{[usados.get(c.id) && brl(usados.get(c.id)!), media.get(c.id) && `média ${brl(Math.round(media.get(c.id)!))}`].filter(Boolean).join(' · ')}</small> : null}</span><span className="btn sm soft" aria-hidden>Dar limite</span></div></div>)}</Dobra>}
      <button type="button" className="chip" style={{ justifySelf: 'start' }} onClick={() => abrir({ k: 'categoria', tipo: 'gasto' })}>+ Categoria</button>
    </div><div className="col-b"><Envelopes /></div></div>
  </>
}
