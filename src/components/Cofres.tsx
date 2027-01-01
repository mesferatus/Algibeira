/* Qual cofrinho do banco é qual reserva. */
import { useState } from 'react'
import { useBrl, useStore } from '../lib/store'
import { envelopesVivos } from '../lib/contas'
import { cofresDoBanco, ligarCofres } from '../lib/reservas'
import { perguntar } from './Dialogo'
import { uid } from '../lib/padrao'
import { Btn, Modal } from './ui'
import { useBanco } from './Banco'

export function BotaoCofres() {
  const { b } = useBanco(), { data } = useStore(), [ver, setVer] = useState(false), ps = cofresDoBanco(b); if (!ps.length) return null
  const faltam = ps.filter(p => !data.envelopes.some(e => e.cofres?.includes(p.id))).length
  return <><button type="button" className="chip" style={{ justifySelf: 'start', alignSelf: 'start' }} onClick={() => setVer(true)}>🐷 {faltam ? 'Ligar aos cofrinhos do banco' : 'Cofrinhos ligados'}</button>{ver && <Cofres fechar={() => setVer(false)} />}</>
}
function Cofres({ fechar }: { fechar: () => void }) {
  const { b } = useBanco(), { data, mudar } = useStore(), brl = useBrl(), ps = cofresDoBanco(b), vivos = envelopesVivos(data), [novos, setNovos] = useState<{ id: string; nome: string }[]>([])
  const [qual, setQual] = useState<Record<string, string>>(() => Object.fromEntries(vivos.flatMap(e => (e.cofres ?? []).map(c => [c, e.id]))))
  const escolhe = async (p: string, v: string) => {
    if (v !== 'novo') return setQual(q => ({ ...q, [p]: v }))
    const nome = (await perguntar('Nome do cofrinho'))?.trim(); if (!nome) return
    const id = uid(); setNovos(n => [...n, { id, nome }]); setQual(q => ({ ...q, [p]: id }))
  }
  const salvar = () => { mudar(d => ligarCofres({ ...d, envelopes: [...d.envelopes, ...novos.filter(n => Object.values(qual).includes(n.id)).map(n => ({ id: n.id, nome: n.nome, icone: '🐷', cor: '#ffd36b' }))] }, b!, Object.fromEntries(Object.entries(qual).filter(([, v]) => v))), 'Cofrinhos ligados ✓'); fechar() }
  return <Modal open onClose={fechar} title="Qual é qual?" footer={<Btn variant="primary" onClick={salvar}>Salvar</Btn>}>
    <p className="muted" style={{ margin: 0 }}>O banco manda o valor, mas não o nome.</p>
    {ps.map(p => <div key={p.id} className="list-row cofre-l"><b className="num">{brl(p.v)}</b><select className="select" aria-label={`Cofrinho de ${brl(p.v)}`} value={qual[p.id] ?? ''} onChange={e => void escolhe(p.id, e.target.value)}><option value="">Escolher…</option>{[...vivos, ...novos].map(e => <option key={e.id} value={e.id}>{e.nome}</option>)}<option value="novo">+ Outro nome</option></select></div>)}</Modal>
}
