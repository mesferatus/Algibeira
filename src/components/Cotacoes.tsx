import { useState } from 'react'
import { useStore } from '../lib/store'
import { acompanhados, buscarPrecos, chaveBrapi, explicar, guardarChave, pedeChave, porPrecos, ultimaBusca } from '../lib/cotacao'
import { Btn, Card } from './ui'
import { Campo } from './campos'

/** Aparece em Dinheiro, Investir, só para quem pôs o código e a quantidade em algum investimento. */
export function Cotacoes() {
  const { data, deOutro, toast } = useStore(), xs = acompanhados(data), [chave, setChave] = useState(chaveBrapi), [nova, setNova] = useState(''), [indo, setIndo] = useState(false), [msg, setMsg] = useState(''), [mudar, setMudar] = useState(false)
  if (!xs.length) return null
  const em = ultimaBusca(), falta = xs.some(pedeChave) && !chave
  const buscar = async (k = chave) => { setIndo(true); setMsg(''); const { precos, faltas } = await buscarPrecos(data, k); setIndo(false); if (Object.keys(precos).length) { deOutro(d => porPrecos(d, precos)); toast('Cotações atualizadas ✓') } setMsg(explicar(faltas)) }
  const salvar = () => { const k = nova.trim(); guardarChave(k); setChave(k); setNova(''); setMudar(false); void buscar(k) }
  return <Card title="Cotações" sub={em ? `busquei ${new Date(em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}` : undefined}>
    <p className="muted" style={{ margin: 0 }}>O preço de {xs.map(i => i.papel).join(', ')} chega sozinho quando você abre o app. Só o código do papel é enviado, nunca a quantidade nem os seus valores.</p>
    {falta || mudar ? <>
      <p className="muted" style={{ margin: 0 }}>Ações e FIIs vêm do brapi, que pede uma chave grátis: <a href="https://brapi.dev/dashboard" target="_blank" rel="noreferrer">crie a conta no brapi</a>, copie a chave e cole aqui. Ela fica só neste aparelho.</p>
      <Campo rotulo="Chave do brapi">{id => <input id={id} className="input" type="password" autoComplete="off" value={nova} onChange={e => setNova(e.target.value)} />}</Campo>
      <div className="row wrap"><Btn variant="sm primary" disabled={!nova.trim() || indo} onClick={salvar}>Guardar e buscar</Btn>{mudar && <Btn variant="sm ghost" onClick={() => { guardarChave(''); setChave(''); setMudar(false) }}>Tirar a chave</Btn>}</div>
    </> : null}
    <div className="row wrap"><Btn variant="sm soft" disabled={indo} onClick={() => void buscar()}>{indo ? 'Buscando…' : 'Buscar agora'}</Btn>{chave && !mudar && <Btn variant="sm ghost" onClick={() => setMudar(true)}>Trocar a chave</Btn>}</div>
    {msg && <p className="erro" role="status" style={{ margin: 0 }}>{msg}</p>}
  </Card>
}
