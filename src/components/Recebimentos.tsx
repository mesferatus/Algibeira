import { comIcones } from '../lib/comIcones'
import { useMemo } from 'react'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from './editores'
import { Btn, Card, Empty, Icon } from './ui'
import { plano } from '../lib/contas'
import { fmt } from '../lib/date'

/** o que cada recebimento já tem de destino, e o que fica livre */
export function Recebimentos() {
  const { data } = useStore(), { abrir } = useEditores(), brl = useBrl(), pl = useMemo(() => plano(data), [data])
  return <>{pl.length ? <div className="planos">{pl.map(p => <Card key={p.c.id + p.ref} title={`${fmt(p.ref)} · ${p.c.nome}`} sub={brl(p.valor)}>
        {p.contas.map(v => <div key={v.c.id + v.ref} className="pl-l"><span>{v.c.nome} <small className="muted">{fmt(v.ref)}</small></span><span className="num">{brl(v.valor)}</span></div>)}
        {p.divisao.map(i => { const e = data.envelopes.find(x => x.id === i.envelopeId)!; return <div key={i.envelopeId} className="pl-l"><span>{comIcones(e.icone)} {e.nome}</span><span className="num">{brl(i.valor)}</span></div> })}
        <div className="pl-l livre"><b>Livre</b><b className="num" style={{ color: p.livre < 0 ? 'var(--bad)' : 'var(--ok)' }}>{brl(p.livre)}</b></div>
        <div className="row" style={{ marginTop: 10 }}><Btn variant="sm soft" disabled={!data.envelopes.length} onClick={() => abrir({ k: 'dividir', v: p })}>Dividir</Btn><Btn variant="sm ghost" onClick={() => abrir({ k: 'pagar', v: p })}><Icon n="check" s={14} /> Recebi</Btn></div></Card>)}</div>
        : <Card><Empty icon="cal" text="Cadastre quando o dinheiro cai e eu mostro quanto sobra de cada recebimento" action="Recebimento" onAction={() => abrir({ k: 'compromisso', pre: { direcao: 'receber' } })} /></Card>}</>
}
