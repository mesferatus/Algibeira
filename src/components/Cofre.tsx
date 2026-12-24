import { useEffect, useRef, useState } from 'react'
import { destrancar } from '../lib/cofre'
import { SenhaErrada } from '../lib/cifra'
import { errouPin, esperaPin, limpaErros } from '../lib/pin'
import { abriuBem } from '../lib/atualizar'
import { logErro } from '../lib/diag'
import { nativo } from '../lib/nativo'
import { GibiFace } from './Gibi'
import { avisar } from './Dialogo'
import { Btn } from './ui'

/** Antes de qualquer dado: a senha que decifra tudo. Só aparece para quem ligou a cifra em Ajustes. */
export function Cofre({ abrir }: { abrir: () => void }) {
  const [senha, setSenha] = useState(''), [msg, setMsg] = useState(''), [indo, setIndo] = useState(false), [espera, setEspera] = useState(esperaPin), el = useRef<HTMLInputElement>(null)
  useEffect(() => { el.current?.focus(); void abriuBem() }, [])
  useEffect(() => { if (!espera) return; const t = setInterval(() => setEspera(esperaPin()), 500); return () => clearInterval(t) }, [espera])
  const ir = async () => {
    if (!senha || indo || espera) return
    setIndo(true); setMsg('')
    try { await destrancar(senha); limpaErros(); abrir() } catch (e) { setIndo(false); setSenha(''); if (e instanceof SenhaErrada) { errouPin(); setEspera(esperaPin()); setMsg('Senha errada, tente de novo') } else { logErro('abrir cofre', e); setMsg('Não consegui ler os dados guardados. Feche e abra o app.') } el.current?.focus() }
  }
  return <main className="lock cofre"><GibiFace size={76} mood={msg ? 'wow' : 'happy'} />
    <h1>Seus dados estão cifrados</h1><p role="status">{espera ? `Muitas tentativas. Espere ${espera >= 60 ? `${Math.ceil(espera / 60)} min` : `${espera} s`}` : msg || 'Digite a senha para abrir'}</p>
    <form onSubmit={e => { e.preventDefault(); void ir() }}><input ref={el} className="input" type="password" autoComplete="current-password" aria-label="Senha dos dados" value={senha} onChange={e => setSenha(e.target.value)} /><Btn variant="primary" type="submit" disabled={!senha || indo || !!espera}>{indo ? 'Abrindo…' : 'Abrir'}</Btn></form>
    <button className="btn ghost sm" onClick={() => void avisar(`Sem a senha não dá para abrir: ela não fica guardada em lugar nenhum, nem comigo.\n\nSe não lembrar mesmo: ${nativo ? 'segure o ícone do app, toque em Informações, Armazenamento e Limpar dados' : 'apague os dados do Algibeira nas configurações do navegador'}. Isso apaga tudo que está no app. Depois restaure um arquivo de backup ou ligue a sincronização.`)}>Esqueci a senha</button>
  </main>
}
