import { useState } from 'react'
import { Btn } from './ui'
import { comIcones } from '../lib/comIcones'
import { useStore } from '../lib/store'
import { nativo } from '../lib/nativo'
import { pc } from '../lib/pc'
import { VERSAO, aplicar, ligarAutomatica, procurar, sozinha, ultimaProcura, versaoPronta } from '../lib/atualizar'

const quando = (t: number) => { const d = new Date(t), h = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); return d.toDateString() === new Date().toDateString() ? `hoje às ${h}` : `${d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} às ${h}` }

/** no topo dos Ajustes: versão, busca automática e o botão de procurar, com a resposta ali mesmo */
export function Atualizacao() {
  const { toast } = useStore(), [auto, setAuto] = useState(sozinha), [buscando, setBuscando] = useState(false)
  const [achou, setAchou] = useState<Awaited<ReturnType<typeof procurar>> | null>(() => { const v = versaoPronta(); return v ? { r: 'pronta', v } : null })
  if (!nativo && !pc) return null
  const buscar = async () => { setBuscando(true); setAchou(await procurar()); setBuscando(false) }
  const trocar = async () => { if (!await aplicar()) { setAchou(null); toast('Não consegui trocar agora. Procure de novo.') } }
  const visto = ultimaProcura()
  const diz = buscando ? 'Procurando… se tiver versão nova, já baixo.'
    : achou?.r === 'pronta' ? `Versão ${achou.v} pronta. Seus dados continuam iguais.`
      : achou?.r === 'apk' ? `A versão ${achou.v} precisa ser instalada por cima. Seus dados continuam.`
        : achou?.r === 'erro' ? 'Não consegui procurar agora. Confira a internet.'
          : achou?.r === 'atual' ? 'Você já está na versão mais nova ✓'
            : visto ? `Última busca: ${quando(visto)}` : 'Ainda não procurei neste aparelho'
  return <section className="card atz" id="atualizacao" aria-labelledby="atz-t">
    <div className="atz-l"><span className="sec-i">{comIcones('🔄')}</span><div className="atz-t"><b id="atz-t">Atualização{VERSAO ? ` · versão ${VERSAO}` : ''}</b><small role="status">{diz}</small></div></div>
    <label className="marca"><input type="checkbox" checked={auto} onChange={e => { ligarAutomatica(e.target.checked); setAuto(e.target.checked) }} /><span>Atualizar sozinho<small>{auto ? 'Procuro sempre e troco quando você sai do app' : 'Desligado: só atualiza quando você tocar no botão'}</small></span></label>
    {achou?.r === 'pronta' && !buscando ? <Btn variant="primary" onClick={() => void trocar()}>Atualizar agora</Btn>
      : achou?.r === 'apk' && !buscando ? <Btn variant="primary" onClick={() => window.open(achou.url, '_blank')}>Baixar a versão {achou.v}</Btn>
        : <Btn variant="soft" disabled={buscando} onClick={() => void buscar()}>{buscando ? 'Procurando…' : 'Procurar atualização'}</Btn>}
  </section>
}
