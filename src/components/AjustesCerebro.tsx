import { useEffect, useState } from 'react'
import { CEREBROS, cerebroAtual, desligarCerebro, ligarCerebro, temPlaca } from '../lib/cerebro'
import { logErro } from '../lib/diag'
import { nativo } from '../lib/nativo'
import { useStore } from '../lib/store'
import { Barra } from './linhas'
import { Btn } from './ui'
import { Campo } from './campos'

/** liga, troca e apaga o modelo que roda no aparelho */
export function AjustesCerebro() {
  const { toast } = useStore(), [atual, setAtual] = useState(cerebroAtual), [id, setId] = useState(atual || CEREBROS[nativo ? 0 : 1].id), [p, setP] = useState<number | null>(null), [pode, setPode] = useState<boolean | null>(null), [erro, setErro] = useState('')
  useEffect(() => { void temPlaca().then(setPode) }, [])
  const ligar = async () => { setErro(''); setP(0); try { await ligarCerebro(id, setP); setAtual(id); toast('🧠 Pronto! Converse com o Gibi do seu jeito.') } catch (e) { logErro('ligar cérebro', e); setErro('Não deu certo. Confira a internet e o espaço livre, ou tente um menor.') } setP(null) }
  const tirar = async () => { await desligarCerebro(); setAtual(''); toast('Cérebro maior apagado. O Gibi continua entendendo os pedidos de sempre.') }
  return <><p className="muted">Uma IA que roda dentro do seu aparelho, de graça. Ela ajuda quando o Gibi não entende um pedido. Seus dados não saem daqui: só o modelo é baixado, uma vez, do Hugging Face.</p>
    {pode === false ? <p className="muted">Este aparelho não tem o que ela precisa (placa de vídeo com WebGPU). O Gibi de sempre continua funcionando.</p>
      : <><Campo rotulo="Tamanho" dica="Prefira o Wi-Fi. Quanto maior, melhor a conversa e mais pesado para o aparelho.">{i => <select id={i} className="select" value={id} disabled={p !== null} onChange={e => setId(e.target.value)}>{CEREBROS.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>}</Campo>
        {p !== null && <div role="status"><small className="muted">Baixando… {Math.round(p * 100)}%. Deixe o app aberto.</small><Barra pct={p * 100} cor="var(--ok)" /></div>}{erro && <p className="erro" role="alert">{erro}</p>}
        <div className="row wrap">{id !== atual && <Btn variant="soft" disabled={p !== null || !pode} onClick={() => void ligar()}>{atual ? 'Trocar' : 'Baixar e ligar'}</Btn>}{atual && <Btn disabled={p !== null} onClick={() => void tirar()}>Desligar e apagar</Btn>}</div></>}</>
}
