import { comIcones } from '../lib/comIcones'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from './editores'
import { Btn, Card, Empty } from './ui'
import { Bolinha } from './campos'
import { Barra } from './linhas'
import { envelopesVivos, livreAgora, noEnvelope, porMes, quandoBate, saldoTotal, separado, totalEnvelope } from '../lib/contas'
import { MONTHS, fmt } from '../lib/date'

/** dinheiro separado dentro das contas */
export function Envelopes() {
  const { data, mudar } = useStore(), { abrir } = useEditores(), brl = useBrl()
  const sep = separado(data), saldo = saldoTotal(data), livre = livreAgora(data)
  const vivos = envelopesVivos(data), arquivados = data.envelopes.filter(e => e.arquivado)
  const trocar = (k: number, p: number) => mudar(d => { const xs = envelopesVivos(d).map(e => e.id); [xs[k], xs[k + p]] = [xs[k + p], xs[k]]; return { ...d, envelopes: d.envelopes.map(e => { const o = xs.indexOf(e.id); return o < 0 || e.ordem === o ? e : { ...e, ordem: o } }) } })
  return <section className="rolagem" aria-label="Envelopes">
      <div className="sec-t"><h2>Envelopes</h2><small className="muted">livre até {fmt(livre.ate)}: <b style={{ color: livre.livre < 0 ? 'var(--bad)' : 'var(--text)' }}>{brl(livre.livre)}</b></small></div>
      {sep > saldo && <Card><p style={{ margin: 0 }}>{comIcones('⚠️ ')}Os envelopes somam {brl(sep)}, mas nas contas só tem {brl(Math.max(0, saldo))}. Tire {brl(sep - Math.max(0, saldo))} de algum deles para os números voltarem a bater.</p></Card>}
      {vivos.length ? <div className="envs">{vivos.map((e, k) => { const v = noEnvelope(data, e.id), t = totalEnvelope(data, e.id), inv = t - Math.max(0, v), m = porMes(t, e.meta, e.prazo), cheio = !!e.meta && t >= e.meta, bate = !m && quandoBate(data, e)
        return <Card key={e.id} className="env"><button className="env-h" onClick={() => abrir({ k: 'extrato', e })} aria-label={`Abrir ${e.nome}`}><Bolinha icone={e.icone} cor={e.cor} /><b>{e.nome}</b>{cheio && <span className="chip" style={{ color: 'var(--ok)' }}>meta ✓</span>}</button>
          <div className="v">{brl(inv ? t : v)}</div>{inv > 0 && <small className="muted">{brl(Math.max(0, v))} na conta + {brl(inv)} investido</small>}{e.meta ? <><Barra pct={(t / e.meta) * 100} cor={e.cor} /><small className="muted">{Math.floor((t / e.meta) * 100)}% de {brl(e.meta)}{m ? ` · ${brl(m)} por mês até ${fmt(e.prazo)}/${e.prazo!.slice(2, 4)}` : bate ? ` · no seu ritmo, em ${MONTHS[Number(bate.slice(5)) - 1].toLowerCase()} de ${bate.slice(0, 4)}` : ''}</small></> : <small className="muted">sem meta</small>}
          <div className="row"><Btn variant="sm soft" onClick={() => abrir({ k: 'mover', e })}>Guardar</Btn><Btn variant="sm ghost" disabled={v <= 0} onClick={() => abrir({ k: 'mover', e, tira: true })}>Tirar</Btn>{vivos.length > 1 && <span className="ordem"><button className="btn sm ghost icon" aria-label={`${e.nome}: mover para antes`} disabled={!k} onClick={() => trocar(k, -1)}>‹</button><button className="btn sm ghost icon" aria-label={`${e.nome}: mover para depois`} disabled={k === vivos.length - 1} onClick={() => trocar(k, 1)}>›</button></span>}</div></Card> })}</div>
        : <Card><Empty icon="envelope" text="Crie envelopes para a reserva de emergência, um curso, a fatura do cartão… O dinheiro continua na conta, só deixa de ser livre." /></Card>}
      {arquivados.length > 0 && <div className="row wrap"><small className="muted">Arquivados:</small>{arquivados.map(e => <button key={e.id} className="chip" onClick={() => abrir({ k: 'extrato', e })}>{comIcones(e.icone)} {e.nome}</button>)}</div>}
  </section>
}
