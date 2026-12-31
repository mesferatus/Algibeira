import { useCallback, useEffect, useRef, useState } from 'react'
import { useBrl, useStore } from '../lib/store'
import { Aparelho, type Aviso } from '../lib/aparelho'
import { entrarAvisos } from '../lib/avisoBanco'
import { carregarBanco, estadoBanco } from '../lib/banco'
import { comIcones } from '../lib/comIcones'
import { logErro } from '../lib/diag'
import { irPara } from '../lib/nav'
import { lembrarDe } from '../lib/lembrar'
import { nativo } from '../lib/nativo'
import { avisar } from './Dialogo'
import { Btn, plural } from './ui'

/** undefined = ainda não sei; null = este APK não tem a leitura de avisos */
type Estado = { ligado: boolean; itens: Aviso[] } | null | undefined
let est: Estado; const ouvintes = new Set<(e: Estado) => void>()
const mostra = (e: Estado) => { est = e; ouvintes.forEach(f => f(e)) }
async function ver() { if (!nativo) { mostra(null); return null } try { const r = await Aparelho.avisos(); mostra(r); return r } catch { mostra(null); return null } }
export function useAvisos() { const [e, set] = useState<Estado>(est); useEffect(() => { ouvintes.add(set); set(est); return () => { ouvintes.delete(set) } }, []); return e }

/** roda uma vez no app: põe na lista os avisos do Itaú, ao abrir, ao voltar e na hora em que chegam */
export function AvisosSozinho() {
  const { agora, mudar } = useStore(), brl = useBrl(), mexendo = useRef(false), denovo = useRef(false)
  const passar = useCallback(async () => {
    if (mexendo.current) { denovo.current = true; return }
    mexendo.current = true
    try {
      do {
        denovo.current = false; const r = await ver(); if (!r?.itens.length) continue
        await carregarBanco(); const b = estadoBanco().b, x = entrarAvisos(agora(), b, r.itens), um = x.entrou.length === 1 ? x.entrou[0] : undefined
        if (x.entrou.length) mudar(d => entrarAvisos(d, b, r.itens).d, um ? `${um.descricao}, ${brl(Math.abs(um.valor))}, pelo aviso do Itaú ✓` : `${plural(x.entrou.length, 'lançamento chegou', 'lançamentos chegaram')} pelo aviso do Itaú ✓`)
        if (x.feitos.length) { await Aparelho.tirarAvisos({ ids: x.feitos }); await ver() }
      } while (denovo.current)
    } catch (e) { logErro('avisos do banco', e) } finally { mexendo.current = false }
  }, [agora, mudar]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!nativo) return
    void passar(); const volta = () => { if (!document.hidden) void passar() }, h = Aparelho.addListener('aviso', () => void passar()); document.addEventListener('visibilitychange', volta)
    return () => { document.removeEventListener('visibilitychange', volta); void h.then(x => x.remove()).catch(() => { /* APK antigo */ }) }
  }, [passar])
  return null
}

const abrir = (app: boolean) => void Aparelho.liberarAvisos({ app }).catch(() => avisar('Não consegui abrir essa tela. Procure “Acesso a notificações” nas configurações do Android.'))
export function AjusteAvisos() {
  const e = useAvisos(); useEffect(() => { void ver() }, []); if (!nativo || e === undefined) return null
  return <div className="pilha" role="group" aria-label="Gasto na hora"><b>Gasto na hora</b>
    {e === null ? <p className="muted" style={{ margin: 0 }}>Para o gasto entrar na hora, pelo aviso do Itaú, instale o APK mais novo por cima deste.</p>
      : e.ligado ? <p className="muted" style={{ margin: 0 }}>Ligado ✓ Quando o Itaú avisa de uma compra ou Pix, o app anota. Deixe as notificações ligadas também no app do Itaú, em Menu, Notificações.</p>
      : <><p className="muted" style={{ margin: 0 }}>O app lê o aviso do Itaú e anota a compra ou o Pix. Só os avisos do Itaú são lidos, e nada sai do celular.</p>
        <ol className="muted passos"><li>Toque em Liberar e ligue o Algibeira.</li><li>Se o Android disser “Configuração restrita”, toque em Dados do app, depois nos três pontinhos no alto e em “Permitir configurações restritas”. Volte e toque em Liberar de novo.</li><li>No app do Itaú, em Menu, Notificações, deixe ligados os avisos de compra e de Pix.</li></ol>
        <div className="row wrap"><Btn variant="primary" onClick={() => abrir(false)}>Liberar</Btn><Btn variant="soft" onClick={() => abrir(true)}>Dados do app</Btn></div></>}
    {!!e?.itens.length && <details><summary>{plural(e.itens.length, 'aviso que não entendi', 'avisos que não entendi')}</summary>{e.itens.map(a => <p key={a.id} className="muted" style={{ margin: '8px 0', userSelect: 'text' }}>{new Date(a.em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} · {a.titulo} {a.texto}</p>)}<Btn variant="sm ghost" onClick={() => void Aparelho.tirarAvisos({ ids: e.itens.map(a => a.id) }).then(ver)}>Limpar</Btn></details>}
  </div>
}
const NAO = 'algibeira:avisos-nao'
/** no Início, enquanto a pessoa não libera */
export function FaixaAvisos() {
  const e = useAvisos(), [nao, setNao] = useState(() => { try { return !!localStorage.getItem(NAO) } catch { return true } })
  if (!e || e.ligado || nao) return null
  return <div className="banco-f" role="status"><span>{comIcones('⚡ ')}Anotar o gasto na hora, pelo aviso do Itaú</span><button className="btn sm primary" onClick={() => { lembrarDe('ajustes.abrir', 'bancos'); irPara('ajustes') }}>Ligar</button><button className="btn sm ghost" onClick={() => { try { localStorage.setItem(NAO, '1') } catch { /* sem acesso */ } setNao(true) }}>Agora não</button></div>
}
