import { useEffect, useRef, useState } from 'react'
import { useStore } from '../lib/store'
import { Btn } from './ui'
import { avisar, confirmar, perguntar } from './Dialogo'
import { nativo } from '../lib/nativo'
import { abrirBackupDaNuvem, backupsDaNuvem, chaveDeAcesso, conferirNuvem, desligarNuvem, estadoNuvem, ligarNuvem, ouvirNuvem, sincronizar } from '../lib/nuvem'
import { copiarNaPasta, escolherPasta, esquecerPasta, pastaAtual, type Pasta } from '../lib/pasta'
import type { Data } from '../lib/types'

export function useNuvem() { const [e, set] = useState(estadoNuvem); useEffect(() => { void conferirNuvem(); return ouvirNuvem(set) }, []); return e }

/** roda uma vez no app: busca ao abrir e ao voltar, envia pouco depois de cada mudança, e copia para a pasta uma vez por dia */
export function Sincronia() {
  const { data, agora, deOutro, setSettings } = useStore(), { ligada } = useNuvem(), t = useRef<number>()
  const vai = useRef(() => { /* preenchido abaixo */ }); vai.current = () => { if (agora().settings.onboarded) void sincronizar(agora, deOutro) }
  useEffect(() => {
    if (!ligada) return
    vai.current()
    const volta = () => vai.current(), i = window.setInterval(() => { if (!document.hidden) vai.current() }, 60_000)
    document.addEventListener('visibilitychange', volta); window.addEventListener('online', volta)
    return () => { clearInterval(i); document.removeEventListener('visibilitychange', volta); window.removeEventListener('online', volta) }
  }, [ligada])
  useEffect(() => { if (!ligada) return; clearTimeout(t.current); t.current = window.setTimeout(() => vai.current(), 5000); return () => clearTimeout(t.current) }, [data, ligada])
  useEffect(() => { if (!nativo) return; const x = window.setTimeout(() => { if (agora().settings.onboarded) void copiarNaPasta(agora()).then(async () => { const tem = ligada || !!(await pastaAtual()); if (tem !== !!agora().settings.nuvemLigada) setSettings({ nuvemLigada: tem }) }) }, 6000); return () => clearTimeout(x) }, [agora, ligada, setSettings])
  return null
}

const quando = (s?: string) => s ? new Date(s).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''
async function senhaNova(para: string) {
  const a = await perguntar(`Crie uma senha para ${para} (8 caracteres ou mais). Guarde bem: sem ela ninguém abre, nem eu.`, { senha: true }); if (!a) return null
  if (a.length < 8) { await avisar('A senha precisa de pelo menos 8 caracteres'); return null }
  if (await perguntar('Repita a senha', { senha: true }) !== a) { await avisar('As senhas não batem'); return null }
  return a
}

export function AjusteNuvem({ usar }: { usar: (d: Data, de: string) => Promise<void> }) {
  const { agora, deOutro, toast } = useStore(), e = useNuvem(), [chave, setChave] = useState(''), [senha, setSenha] = useState(''), [indo, setIndo] = useState(false), [bks, setBks] = useState<string[] | null>(null)
  const ligar = async () => {
    setIndo(true)
    try { const d = await ligarNuvem(chave, senha, agora()); deOutro(() => d); setChave(''); setSenha(''); toast('Sincronização ligada ✓') }
    catch (x) { await avisar((x as Error).message === 'Senha errada' ? 'Já existe um Algibeira nessa conta, e a senha não é essa. Use a mesma senha do outro aparelho.' : (x as Error).message) } finally { setIndo(false) }
  }
  if (!e.ligada) return <>
    <p className="muted">Deixa o celular e o PC iguais usando um arquivo secreto na sua conta do GitHub, como no Kairotec. Ele vai cifrado com a sua senha: nem o GitHub consegue ler.</p>
    <ol className="muted passos"><li><a href="https://github.com/settings/tokens/new?scopes=gist&description=Algibeira" target="_blank" rel="noreferrer">Crie uma chave de acesso no GitHub</a> só com a permissão “gist”. Se você sincroniza o Kairotec, a chave dele também serve.</li><li>Cole a chave aqui e crie uma senha.</li><li>No outro aparelho, use a mesma chave e a mesma senha.</li></ol>
    <form className="pilha" onSubmit={x => { x.preventDefault(); void ligar() }}>
      <div className="field"><label htmlFor="nv-chave">Chave de acesso do GitHub</label><input id="nv-chave" className="input" type="password" autoComplete="off" placeholder="ghp_…" value={chave} onChange={x => setChave(x.target.value)} /></div>
      <div className="field"><label htmlFor="nv-senha">Senha dos seus dados</label><input id="nv-senha" className="input" type="password" autoComplete="new-password" placeholder="8 caracteres ou mais" value={senha} onChange={x => setSenha(x.target.value)} /></div>
      <div className="row"><Btn variant="primary" type="submit" disabled={indo || !chave.trim() || senha.length < 8}>{indo ? 'Ligando…' : 'Ligar'}</Btn></div></form>
    <p className="muted">Guarde a senha: se você esquecer, o que está na nuvem não abre mais. O que está no aparelho continua normal.</p></>
  return <>
    <p className={e.erro ? '' : 'muted'} role="status" style={e.erro ? { color: 'var(--bad)' } : undefined}>{e.ocupada ? 'Sincronizando…' : e.erro ? `Não sincronizou: ${e.erro}. Tento de novo sozinho.` : `Tudo igual nos aparelhos · ${quando(e.ok)}`}</p>
    <div className="row wrap"><Btn variant="soft" disabled={e.ocupada} onClick={() => void sincronizar(agora, deOutro)}>Sincronizar agora</Btn>
      <Btn onClick={async () => { const k = await chaveDeAcesso(); if (k && await confirmar('Copiar a chave de acesso para usar no outro aparelho? Ela dá acesso aos seus Gists: não mande para ninguém.', { ok: 'Copiar' })) navigator.clipboard.writeText(k).then(() => toast('Chave copiada'), () => toast('Não deu para copiar')) }}>Copiar chave para o outro aparelho</Btn>
      <Btn variant="ghost" onClick={async () => { if (await confirmar('Parar de sincronizar neste aparelho? Os dados daqui ficam, e o arquivo cifrado continua no GitHub.', { ok: 'Desligar' })) { await desligarNuvem(); toast('Sincronização desligada') } }}>Desligar aqui</Btn></div>
    <p className="muted">Também guardo um backup cifrado por dia na nuvem, os 14 últimos.</p>
    {bks === null ? <div className="row"><Btn variant="sm ghost" onClick={() => backupsDaNuvem().then(setBks, x => void avisar((x as Error).message))}>Ver backups da nuvem</Btn></div>
      : bks.length ? <div>{bks.map(b => <div key={b} className="list-row"><span style={{ flex: 1 }}>{b.replace(/^backup-(\d+)-(\d+)-(\d+)\.txt$/, '$3/$2/$1')}</span><Btn variant="sm" onClick={async () => { try { await usar(await abrirBackupDaNuvem(b), 'deste backup da nuvem') } catch (x) { await avisar((x as Error).message) } }}>Usar</Btn></div>)}</div> : <p className="muted">Nenhum ainda.</p>}</>
}

export function AjustePasta() {
  const { agora, toast } = useStore(), [p, setP] = useState<Pasta>(); useEffect(() => { void pastaAtual().then(setP) }, [])
  if (!nativo) return null
  const escolher = async () => {
    const s = await senhaNova('as cópias da pasta'); if (!s) return
    try { const x = await escolherPasta(s, agora()); if (!x) return; setP(x); toast(x.erro ? 'Não consegui gravar nessa pasta. Escolha outra.' : `Cópias em "${x.nome}" ✓`) } catch { await avisar('Não consegui abrir o seletor de pastas') }
  }
  return <div className="field"><span className="rot">Cópia automática numa pasta do celular</span>
    <p className="muted" style={{ margin: 0 }}>{p ? <>Pasta “{p.nome}” · {p.erro ? 'a última cópia falhou: escolha a pasta de novo' : p.ok ? `última cópia ${p.ok.split('-').reverse().join('/')}` : 'ainda sem cópia'}</> : 'Uma cópia por dia, com senha, fora do app. Fica guardada mesmo se o Algibeira for desinstalado.'}</p>
    <div className="row wrap"><Btn variant="sm soft" onClick={() => void escolher()}>{p ? 'Trocar pasta' : 'Escolher pasta'}</Btn>{p && <><Btn variant="sm" onClick={async () => { await copiarNaPasta(agora(), true); const x = await pastaAtual(); setP(x); toast(x?.erro ? 'A cópia falhou' : 'Cópia feita ✓') }}>Copiar agora</Btn><Btn variant="sm ghost" onClick={async () => { await esquecerPasta(); setP(undefined) }}>Parar</Btn></>}</div></div>
}
