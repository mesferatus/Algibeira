import { useEffect, useState } from 'react'
import { CEREBROS, MODELO_PADRAO, URL_PADRAO, cerebroAtual, desligarCerebro, ligarCerebro, ligarServidor, noServidor, servidor, temPlaca } from '../lib/cerebro'
import { logErro } from '../lib/diag'
import { nativo } from '../lib/nativo'
import { comIcones } from '../lib/comIcones'
import { useStore } from '../lib/store'
import { Barra } from './linhas'
import { Btn } from './ui'
import { Campo } from './campos'

type Modo = 'off' | 'aqui' | 'servidor'
/** liga, troca e apaga o cérebro do Gibi: no aparelho ou num programa deste computador */
export function AjustesCerebro() {
  const { toast } = useStore(), [atual, setAtual] = useState(cerebroAtual), [modo, setModo] = useState<Modo>(() => noServidor() ? 'servidor' : atual ? 'aqui' : 'off')
  const [id, setId] = useState(!atual || noServidor() ? CEREBROS[nativo ? 0 : 1].id : atual), [srv, setSrv] = useState(servidor), [p, setP] = useState<number | null>(null), [pode, setPode] = useState<boolean | null>(null), [erro, setErro] = useState('')
  useEffect(() => { void temPlaca().then(setPode) }, [])
  const pronto = () => { setAtual(cerebroAtual()); toast('🧠 Pronto! Converse com o Gibi do seu jeito.') }
  const ligar = async () => { setErro(''); setP(0); try { await ligarCerebro(id, setP); pronto() } catch (e) { logErro('ligar cérebro', e); setErro('Não deu certo. Confira a internet e o espaço livre, ou tente um menor.') } setP(null) }
  const programa = async () => { setErro(''); setP(0); try { await ligarServidor(srv.url, srv.modelo); pronto() } catch (e) { logErro('ligar servidor', e); setErro((e as Error).message) } setP(null) }
  const tirar = async () => { await desligarCerebro(); setAtual(''); setModo('off'); toast('Cérebro desligado. O Gibi continua entendendo os pedidos de sempre.') }
  const troca = (m: Modo) => { setErro(''); if (m === 'off' && atual) void tirar(); else setModo(m) }
  return <div className="pilha"><p className="muted" style={{ margin: 0 }}>Deixa o Gibi conversar sobre qualquer coisa e responder perguntas abertas sobre o seu dinheiro. É de graça e nada sai do aparelho.</p>
    <div className="row wrap" style={{ gap: 6 }} role="group" aria-label="Onde o cérebro roda">{([['off', 'Desligado'], ['aqui', '📱 No aparelho'], ...(nativo ? [] : [['servidor', '🖥️ Programa no computador']])] as [Modo, string][]).map(([k, l]) => <button key={k} className={`chip ${modo === k ? 'on' : ''}`} aria-pressed={modo === k} disabled={p !== null} onClick={() => troca(k)}>{comIcones(l)}</button>)}</div>
    {modo === 'aqui' && (pode === false ? <p className="muted" style={{ margin: 0 }}>Este aparelho não tem o que ele precisa (placa de vídeo com WebGPU). O Gibi de sempre continua funcionando.</p>
      : <><Campo rotulo="Tamanho" dica="Prefira o Wi-Fi: ele é baixado uma vez, do Hugging Face. Quanto maior, melhor a conversa e mais pesado para o aparelho.">{i => <select id={i} className="select" value={id} disabled={p !== null} onChange={e => setId(e.target.value)}>{CEREBROS.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>}</Campo>
        {p !== null && <div role="status"><small className="muted">Baixando… {Math.round(p * 100)}%. Deixe o app aberto.</small><Barra pct={p * 100} cor="var(--ok)" /></div>}
        <div className="row wrap">{id !== atual && <Btn variant="soft" disabled={p !== null || !pode} onClick={() => void ligar()}>{atual ? 'Trocar' : 'Baixar e ligar'}</Btn>}{atual === id && <Btn disabled={p !== null} onClick={() => void tirar()}>Desligar e apagar</Btn>}</div></>)}
    {modo === 'servidor' && <><Campo rotulo="Endereço">{i => <input id={i} className="input" inputMode="url" placeholder={URL_PADRAO} value={srv.url} onChange={e => setSrv({ ...srv, url: e.target.value })} />}</Campo>
      <Campo rotulo="Modelo" dica={`Funciona com Ollama e LM Studio. No Ollama, rode “ollama pull ${MODELO_PADRAO}” e deixe o endereço como está. Se ele recusar, libere o app com OLLAMA_ORIGINS=*.`}>{i => <input id={i} className="input" placeholder={MODELO_PADRAO} value={srv.modelo} onChange={e => setSrv({ ...srv, modelo: e.target.value })} />}</Campo>
      <div className="row wrap"><Btn variant="soft" disabled={p !== null} onClick={() => void programa()}>{p !== null ? 'Testando…' : noServidor() ? 'Salvar e testar' : 'Testar e ligar'}</Btn></div></>}
    {erro && <p className="erro" role="alert">{erro}</p>}</div>
}
