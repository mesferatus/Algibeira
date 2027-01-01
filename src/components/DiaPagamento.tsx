import { useState } from 'react'
import { useBrl, useStore } from '../lib/store'
import { ATRAS, agenda, envelopesVivos, livreAgora, mais, noEnvelope } from '../lib/contas'
import { sugestaoEnvelope } from '../lib/planejar'
import { daysBetween, fmt, today } from '../lib/date'
import { uid } from '../lib/padrao'
import { Btn, Modal } from './ui'
import { Campo, CampoValor } from './campos'
import { gibiDo } from './Gibi'
import { play } from '../lib/sound'

/** Caiu o dinheiro: contas, cartão, envelopes e o que fica livre, um passo de cada vez. */
export function DiaPagamento({ aberto, fechar }: { aberto: boolean; fechar: () => void }) {
  const { data, mudar } = useStore(), brl = useBrl(), hoje = today(), [passo, setPasso] = useState(0), l = livreAgora(data, hoje)
  const vs = agenda(data, mais(hoje, -ATRAS), mais(l.ate, -1), 'pagar').filter(v => !v.pago), contas = vs.filter(v => !v.c.auto && !v.c.cartaoId), cartao = vs.filter(v => v.c.auto || v.c.cartaoId), es = envelopesVivos(data)
  const [q, setQ] = useState<Record<string, number>>(() => Object.fromEntries(es.map(e => [e.id, sugestaoEnvelope(data, e, hoje)]))), guardar = Object.values(q).reduce((a, b) => a + b, 0), resta = livreAgora({ ...data, movs: [...data.movs, ...Object.entries(q).map(([envelopeId, valor]) => ({ id: envelopeId, envelopeId, valor, data: hoje }))] }, hoje).livre, dias = Math.max(1, daysBetween(hoje, l.ate))
  const fim = () => { const itens = Object.entries(q).filter(([, v]) => v > 0); if (itens.length) mudar(d => ({ ...d, movs: [...d.movs, ...itens.map(([envelopeId, valor]) => ({ id: uid(), envelopeId, valor, data: hoje, obs: 'Dia do pagamento' }))] }), 'Dinheiro separado ✓'); play('chime'); gibiDo('cheer'); fechar() }
  const Lista = ({ xs, nada }: { xs: typeof vs; nada: string }) => xs.length ? <div>{xs.map(v => <div key={v.c.id + v.chave} className="pl-l"><span>{v.c.nome} <small className="muted">{v.ref < hoje ? 'venceu' : 'vence'} {fmt(v.ref)}</small></span><span className="num">{brl(v.valor)}</span></div>)}<div className="pl-l livre"><span>Total</span><b className="num">{brl(xs.reduce((s, v) => s + v.valor, 0))}</b></div></div> : <p className="muted" style={{ margin: 0 }}>{nada}</p>
  const T = ['As contas', 'O cartão', 'Os envelopes', 'O que é seu']
  return <Modal open={aberto} onClose={fechar} title={`${passo + 1} de 4 · ${T[passo]}`} footer={<>{passo > 0 && <Btn variant="ghost" style={{ marginRight: 'auto' }} onClick={() => setPasso(passo - 1)}>Voltar</Btn>}<Btn variant="primary" disabled={passo === 2 && resta < 0} onClick={() => passo < 3 ? setPasso(passo + 1) : fim()}>{passo < 3 ? 'Continuar' : guardar ? 'Separar e terminar' : 'Terminar'}</Btn></>}>
    {passo === 0 && <><p className="muted" style={{ margin: 0 }}>Isto vence antes do próximo dinheiro, em {fmt(l.ate)}. Já deixo reservado.</p><Lista xs={contas} nada="Nenhuma conta até lá 🎉" /></>}
    {passo === 1 && <Lista xs={cartao} nada="Nenhuma fatura até lá 🎉" />}
    {passo === 2 && <><p className={resta < 0 ? 'erro' : 'muted'} style={{ margin: 0 }}>{resta < 0 ? `Passou ${brl(-resta)} do que dá para guardar.` : `Dá para guardar até ${brl(Math.max(0, l.livre))}. Sugeri o ritmo de cada envelope; mude à vontade.`}</p>{es.length ? es.map(e => <Campo key={e.id} rotulo={`${e.icone} ${e.nome}`} dica={e.meta ? `Tem ${brl(noEnvelope(data, e.id))} de ${brl(e.meta)}` : undefined}>{id => <CampoValor id={id} valor={q[e.id] ?? 0} onChange={v => setQ(o => ({ ...o, [e.id]: v }))} />}</Campo>) : <p className="muted">Você ainda não tem envelopes.</p>}</>}
    {passo === 3 && <><div className="prev-v" style={{ color: resta < 0 ? 'var(--bad)' : 'var(--ok)' }}>{brl(resta)}</div><p style={{ margin: 0 }}>{resta < 0 ? `Falta dinheiro para tudo até ${fmt(l.ate)}. Vale rever uma conta ou adiar um gasto.` : <>É o que sobra livre até {fmt(l.ate)}. Dá <b>{brl(Math.floor(resta / dias))}</b> por dia, com contas, cartão{guardar ? ' e envelopes' : ''} já cobertos.</>}</p></>}
  </Modal>
}
