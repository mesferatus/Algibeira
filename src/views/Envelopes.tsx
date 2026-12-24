import { useMemo } from 'react'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from '../components/editores'
import { Btn, Card, Empty, Icon, Page } from '../components/ui'
import { Bolinha } from '../components/campos'
import { Barra } from '../components/linhas'
import { envelopesVivos, livreAgora, noEnvelope, plano, porMes, quandoBate, saldoTotal, separado, totalEnvelope } from '../lib/contas'
import { MONTHS, fmt } from '../lib/date'

export default function Envelopes() {
  const { data, mudar } = useStore(), { abrir } = useEditores(), brl = useBrl()
  const pl = useMemo(() => plano(data), [data]), sep = separado(data), saldo = saldoTotal(data), livre = livreAgora(data)
  const vivos = envelopesVivos(data), arquivados = data.envelopes.filter(e => e.arquivado)
  const trocar = (k: number, p: number) => mudar(d => { const xs = envelopesVivos(d).map(e => e.id); [xs[k], xs[k + p]] = [xs[k + p], xs[k]]; return { ...d, envelopes: d.envelopes.map(e => { const o = xs.indexOf(e.id); return o < 0 || e.ordem === o ? e : { ...e, ordem: o } }) } })
  return <Page>
    <div className="head"><div><h1>Envelopes</h1><p>Primeiro as contas, depois os envelopes, o resto é livre</p></div><Btn variant="primary" onClick={() => abrir({ k: 'envelope' })}>+ Envelope</Btn></div>
    <div className="rolagem">
      <div className="hero"><div className="k">Livre até {fmt(livre.ate)}</div><div className="big" style={{ color: livre.livre < 0 ? 'var(--gasto-ruim)' : undefined }}>{brl(livre.livre)}</div><div className="sub">{brl(saldo)} nas contas − {brl(sep)} em envelopes − {brl(livre.aPagar)} de contas a pagar</div></div>
      {sep > saldo && <Card><p style={{ margin: 0 }}>⚠️ Os envelopes somam {brl(sep)}, mas nas contas só tem {brl(Math.max(0, saldo))}. Tire {brl(sep - Math.max(0, saldo))} de algum deles para os números voltarem a bater.</p></Card>}
      {vivos.length ? <div className="envs">{vivos.map((e, k) => { const v = noEnvelope(data, e.id), t = totalEnvelope(data, e.id), inv = t - Math.max(0, v), m = porMes(t, e.meta, e.prazo), cheio = !!e.meta && t >= e.meta, bate = !m && quandoBate(data, e)
        return <Card key={e.id} className="env"><button className="env-h" onClick={() => abrir({ k: 'extrato', e })} aria-label={`Abrir ${e.nome}`}><Bolinha icone={e.icone} cor={e.cor} /><b>{e.nome}</b>{cheio && <span className="chip" style={{ color: 'var(--ok)' }}>meta ✓</span>}</button>
          <div className="v">{brl(inv ? t : v)}</div>{inv > 0 && <small className="muted">{brl(Math.max(0, v))} na conta + {brl(inv)} investido 📈</small>}{e.meta ? <><Barra pct={(t / e.meta) * 100} cor={e.cor} /><small className="muted">{Math.floor((t / e.meta) * 100)}% de {brl(e.meta)}{m ? ` · ${brl(m)} por mês até ${fmt(e.prazo)}/${e.prazo!.slice(2, 4)}` : bate ? ` · no seu ritmo, em ${MONTHS[Number(bate.slice(5)) - 1].toLowerCase()} de ${bate.slice(0, 4)}` : ''}</small></> : <small className="muted">sem meta</small>}
          <div className="row"><Btn variant="sm soft" onClick={() => abrir({ k: 'mover', e })}>Guardar</Btn><Btn variant="sm ghost" disabled={v <= 0} onClick={() => abrir({ k: 'mover', e, tira: true })}>Tirar</Btn>{vivos.length > 1 && <span className="ordem"><button className="btn sm ghost icon" aria-label={`${e.nome}: mover para antes`} disabled={!k} onClick={() => trocar(k, -1)}>‹</button><button className="btn sm ghost icon" aria-label={`${e.nome}: mover para depois`} disabled={k === vivos.length - 1} onClick={() => trocar(k, 1)}>›</button></span>}</div></Card> })}</div>
        : <Card><Empty icon="envelope" text="Crie envelopes para a reserva de emergência, um curso, a fatura do cartão… O dinheiro continua na conta, só deixa de ser livre." /></Card>}
      {arquivados.length > 0 && <div className="row wrap"><small className="muted">Arquivados:</small>{arquivados.map(e => <button key={e.id} className="chip" onClick={() => abrir({ k: 'extrato', e })}>{e.icone} {e.nome}</button>)}</div>}
      <h2 className="sub-t">Próximos recebimentos</h2>
      {pl.length ? <div className="planos">{pl.map(p => <Card key={p.c.id + p.ref} title={`${fmt(p.ref)} · ${p.c.nome}`} sub={brl(p.valor)}>
        {p.contas.map(v => <div key={v.c.id + v.ref} className="pl-l"><span>{v.c.nome} <small className="muted">{fmt(v.ref)}</small></span><span className="num">{brl(v.valor)}</span></div>)}
        {p.divisao.map(i => { const e = data.envelopes.find(x => x.id === i.envelopeId)!; return <div key={i.envelopeId} className="pl-l"><span>{e.icone} {e.nome}</span><span className="num">{brl(i.valor)}</span></div> })}
        <div className="pl-l livre"><b>Livre</b><b className="num" style={{ color: p.livre < 0 ? 'var(--bad)' : 'var(--ok)' }}>{brl(p.livre)}</b></div>
        <div className="row" style={{ marginTop: 10 }}><Btn variant="sm soft" disabled={!data.envelopes.length} onClick={() => abrir({ k: 'dividir', v: p })}>Dividir</Btn><Btn variant="sm ghost" onClick={() => abrir({ k: 'pagar', v: p })}><Icon n="check" s={14} /> Recebi</Btn></div></Card>)}</div>
        : <Card><Empty icon="cal" text="Cadastre quando o dinheiro cai e eu mostro quanto sobra de cada recebimento" action="Recebimento" onAction={() => abrir({ k: 'compromisso', pre: { direcao: 'receber' } })} /></Card>}
    </div>
  </Page>
}
