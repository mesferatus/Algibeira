import { useMemo } from 'react'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from '../components/editores'
import { Btn, Card, Empty, Icon, Page } from '../components/ui'
import { Bolinha } from '../components/campos'
import { Barra } from '../components/linhas'
import { livreAgora, noEnvelope, plano, porMes, saldoTotal, separado } from '../lib/contas'
import { fmt } from '../lib/date'

export default function Envelopes() {
  const { data } = useStore(), { abrir } = useEditores(), brl = useBrl()
  const pl = useMemo(() => plano(data), [data]), sep = separado(data), saldo = saldoTotal(data), livre = livreAgora(data)
  return <Page>
    <div className="head"><div><h1>Envelopes</h1><p>Primeiro as contas, depois os envelopes, o resto é livre</p></div><Btn variant="primary" onClick={() => abrir({ k: 'envelope' })}>+ Envelope</Btn></div>
    <div className="rolagem">
      <div className="hero"><div className="k">Livre até {fmt(livre.ate)}</div><div className="big" style={{ color: livre.livre < 0 ? 'var(--gasto-ruim)' : undefined }}>{brl(livre.livre)}</div><div className="sub">{brl(saldo)} nas contas − {brl(sep)} em envelopes − {brl(livre.aPagar)} de contas a pagar</div></div>
      {data.envelopes.length ? <div className="envs">{data.envelopes.map(e => { const v = noEnvelope(data, e.id), m = porMes(v, e.meta, e.prazo), cheio = !!e.meta && v >= e.meta
        return <Card key={e.id} className="env"><button className="env-h" onClick={() => abrir({ k: 'envelope', e })} aria-label={`Editar ${e.nome}`}><Bolinha icone={e.icone} cor={e.cor} /><b>{e.nome}</b>{cheio && <span className="chip" style={{ color: 'var(--ok)' }}>meta ✓</span>}</button>
          <div className="v">{brl(v)}</div>{e.meta ? <><Barra pct={(v / e.meta) * 100} cor={e.cor} /><small className="muted">{Math.floor((v / e.meta) * 100)}% de {brl(e.meta)}{m ? ` · ${brl(m)} por mês até ${fmt(e.prazo)}/${e.prazo!.slice(2, 4)}` : ''}</small></> : <small className="muted">sem meta</small>}
          <div className="row"><Btn variant="sm soft" onClick={() => abrir({ k: 'mover', e })}>Guardar</Btn><Btn variant="sm ghost" disabled={v <= 0} onClick={() => abrir({ k: 'mover', e, tira: true })}>Tirar</Btn></div></Card> })}</div>
        : <Card><Empty icon="envelope" text="Crie envelopes para a reserva de emergência, um curso, a fatura do cartão… O dinheiro continua na conta, só deixa de ser livre." /></Card>}
      <h2 className="sub-t">Próximos recebimentos</h2>
      {pl.length ? <div className="planos">{pl.map(p => <Card key={p.c.id + p.ref} title={`${fmt(p.ref)} · ${p.c.nome}`} sub={brl(p.c.valor)}>
        {p.contas.map(v => <div key={v.c.id + v.ref} className="pl-l"><span>{v.c.nome} <small className="muted">{fmt(v.ref)}</small></span><span className="num">{brl(v.c.valor)}</span></div>)}
        {p.divisao.map(i => { const e = data.envelopes.find(x => x.id === i.envelopeId)!; return <div key={i.envelopeId} className="pl-l"><span>{e.icone} {e.nome}</span><span className="num">{brl(i.valor)}</span></div> })}
        <div className="pl-l livre"><b>Livre</b><b className="num" style={{ color: p.livre < 0 ? 'var(--bad)' : 'var(--ok)' }}>{brl(p.livre)}</b></div>
        <div className="row" style={{ marginTop: 10 }}><Btn variant="sm soft" disabled={!data.envelopes.length} onClick={() => abrir({ k: 'dividir', v: p })}>Dividir</Btn><Btn variant="sm ghost" onClick={() => abrir({ k: 'pagar', v: p })}><Icon n="check" s={14} /> Recebi</Btn></div></Card>)}</div>
        : <Card><Empty icon="cal" text="Cadastre quando o dinheiro cai e eu mostro quanto sobra de cada recebimento" action="Recebimento" onAction={() => abrir({ k: 'compromisso', pre: { direcao: 'receber' } })} /></Card>}
    </div>
  </Page>
}
