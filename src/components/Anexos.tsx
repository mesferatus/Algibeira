import { comIcones } from '../lib/comIcones'
import { useEffect, useRef, useState } from 'react'
import type { Anexo } from '../lib/types'
import { guardarAnexo, lerAnexo } from '../lib/anexos'
import { entregarBlob } from '../lib/nativo'
import { avisar, confirmar } from './Dialogo'
import { Modal, Btn } from './ui'

function Mini({ a, abrir, tirar }: { a: Anexo; abrir: (u?: string) => void; tirar: () => void }) {
  const [u, setU] = useState<string | null>(), foto = a.tipo.startsWith('image/')
  useEffect(() => { let url = '', vivo = true; void lerAnexo(a.id).then(b => { if (!vivo) return; if (!b) setU(null); else setU(url = URL.createObjectURL(b)) }).catch(() => vivo && setU(null)); return () => { vivo = false; if (url) URL.revokeObjectURL(url) } }, [a.id])
  return <div className="anexo"><button type="button" onClick={() => abrir(u ?? undefined)} aria-label={`Abrir ${a.nome}`} disabled={u === null}>{u && foto ? <img src={u} alt="" /> : <span aria-hidden>{comIcones(u === null ? '📵' : '📄')}</span>}<small>{u === null ? 'em outro aparelho' : foto ? 'foto' : a.nome}</small></button><button type="button" className="anexo-x" aria-label={`Tirar ${a.nome}`} onClick={tirar}>×</button></div>
}
/** Fotos e PDFs de um gasto, item ou ficha. */
export function Anexos({ xs = [], onChange, rotulo = 'Foto ou PDF' }: { xs?: Anexo[]; onChange: (a?: Anexo[]) => void; rotulo?: string }) {
  const arq = useRef<HTMLInputElement>(null), [indo, setIndo] = useState(false), [ver, setVer] = useState<{ a: Anexo; u: string } | null>(null)
  const por = async (fs: FileList | null) => { if (!fs?.length) return; setIndo(true); const novos: Anexo[] = []; try { for (const f of [...fs].slice(0, 8)) novos.push(await guardarAnexo(f)) } catch (e) { await avisar((e as Error).message || 'Não coube neste aparelho') } finally { setIndo(false); if (arq.current) arq.current.value = ''; if (novos.length) onChange([...xs, ...novos]) } }
  const entregar = async (a: Anexo) => { const b = await lerAnexo(a.id); if (b) await entregarBlob(a.nome, b).catch(() => avisar('Não consegui abrir este arquivo')) }
  return <div className="field"><span className="rot">{rotulo}</span><div className="anexos">{xs.map(a => <Mini key={a.id} a={a} abrir={u => u && a.tipo.startsWith('image/') ? setVer({ a, u }) : void entregar(a)} tirar={async () => { if (await confirmar(`Tirar ${a.nome}?`, { ok: 'Tirar' })) { const n = xs.filter(x => x.id !== a.id); onChange(n.length ? n : undefined) } }} />)}
    <button type="button" className="anexo-n" disabled={indo} onClick={() => arq.current?.click()}><span aria-hidden>{comIcones('📎')}</span><small>{indo ? 'guardando…' : 'Adicionar'}</small></button></div>
    <input ref={arq} type="file" accept="image/*,application/pdf" multiple hidden aria-label={`${rotulo}: escolher arquivo`} onChange={e => void por(e.target.files)} />
    {xs.length > 0 && <small className="muted">Fica só neste aparelho e vai junto no arquivo de backup.</small>}
    <Modal open={!!ver} onClose={() => setVer(null)} title={ver?.a.nome ?? ''} footer={<Btn variant="soft" onClick={() => ver && void entregar(ver.a)}>Compartilhar</Btn>}>{ver && <img className="anexo-g" src={ver.u} alt={ver.a.nome} />}</Modal></div>
}
