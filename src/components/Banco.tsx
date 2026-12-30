import { useEffect, useMemo, useState } from 'react'
import { useBrl, useStore } from '../lib/store'
import { atualizarBanco, carregarBanco, chegou, desligarBanco, estadoBanco, horaDeBuscar, lerItens, ligarBanco, mudarBanco, novos, ouvirBanco } from '../lib/banco'
import { naConta } from '../lib/contas'
import { today } from '../lib/date'
import { logErro } from '../lib/diag'
import { irPara } from '../lib/nav'
import { lembrarDe } from '../lib/lembrar'
import { comIcones } from '../lib/comIcones'
import { confirmar } from './Dialogo'
import { useEditores } from './editores'
import { Campo, EscolheConta } from './campos'
import { Btn, plural } from './ui'

export function useBanco() { const [e, set] = useState(estadoBanco); useEffect(() => { void carregarBanco(); return ouvirBanco(set) }, []); return e }
function useNovos() { const { data } = useStore(), e = useBanco(), n = useMemo(() => novos(chegou(data, e.b)).length, [data, e.b]); return { ...e, n } }

/** roda uma vez no app: busca ao abrir e ao voltar, sem travar nada */
export function BancoSozinho() {
  const { agora } = useStore()
  useEffect(() => {
    const ver = () => { if (document.hidden || !navigator.onLine) return; void carregarBanco().then(b => { if (horaDeBuscar(b)) return atualizarBanco(agora) }).catch(e => logErro('banco', e)) }
    const t = setTimeout(ver, 3000); document.addEventListener('visibilitychange', ver); return () => { clearTimeout(t); document.removeEventListener('visibilitychange', ver) }
  }, [agora])
  return null
}

/** no Início, só quando há o que conferir */
export function FaixaBanco() {
  const { n, b } = useNovos(), { abrir } = useEditores()
  if (n) return <div className="banco-f" role="status"><span>{comIcones('🏦 ')}{plural(n, 'lançamento novo', 'lançamentos novos')} do banco</span><button className="btn sm primary" onClick={() => abrir({ k: 'importar', banco: true })}>Conferir</button></div>
  if (b?.erro && /reconecte|venceu/.test(b.erro)) return <div className="banco-f" role="status"><span>{comIcones('🏦 ')}O banco parou de mandar os lançamentos</span><button className="btn sm soft" onClick={() => { lembrarDe('ajustes.abrir', 'bancos'); irPara('ajustes') }}>Ver</button></div>
  return null
}

export function AjusteBanco() {
  const { data, agora, toast } = useStore(), brl = useBrl(), { abrir } = useEditores(), { b, ocupado, n } = useNovos()
  const [id, setId] = useState(''), [segredo, setSegredo] = useState(''), [itens, setItens] = useState(''), [erro, setErro] = useState(''), [trocar, setTrocar] = useState(false), codigos = lerItens(itens)
  const ligar = async () => { setErro(''); try { const veio = await ligarBanco(id || b?.id || '', segredo || b?.segredo || '', codigos.length ? codigos : b?.itens ?? [], agora()); setId(''); setSegredo(''); setItens(''); setTrocar(false); toast(veio ? 'Banco ligado ✓' : 'Chaves guardadas. Falta liberar o banco') } catch (e) { setErro((e as Error).message) } }
  const campos = <form className="pilha" onSubmit={e => { e.preventDefault(); void ligar() }}>
    <Campo rotulo="Client ID">{i => <input id={i} className="input" autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder={b ? 'o mesmo de antes' : ''} value={id} onChange={e => setId(e.target.value)} />}</Campo>
    <Campo rotulo="Client Secret">{i => <input id={i} className="input" type="password" autoComplete="off" placeholder={b ? 'o mesmo de antes' : ''} value={segredo} onChange={e => setSegredo(e.target.value)} />}</Campo>
    <Campo rotulo="Código da conexão (itemId)">{i => <textarea id={i} className="input" rows={2} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder={b ? `${plural(b.itens.length, 'banco ligado', 'bancos ligados')}. Para mudar, cole todos os códigos` : 'um por banco, até 5'} value={itens} onChange={e => setItens(e.target.value)} />}</Campo>
    {itens.trim() && !codigos.length && <small className="erro">O código é comprido, com letras, números e traços. Copie ele inteiro.</small>}
    {erro && <p className="erro" role="alert" style={{ margin: 0 }}>{erro}</p>}
    <div className="row wrap"><Btn variant="primary" type="submit" disabled={ocupado || !b && (!id.trim() || !segredo.trim() || !codigos.length)}>{ocupado ? 'Buscando…' : b ? 'Guardar' : 'Ligar'}</Btn>{b && <Btn variant="ghost" onClick={() => setTrocar(false)}>Cancelar</Btn>}</div></form>
  if (!b) return <>
    <p className="muted">Os gastos e entradas chegam sozinhos, e você confere antes de entrarem. Usa o Pluggy Passport, que é grátis para as suas próprias contas (até 5 bancos) e só lê: não movimenta dinheiro.</p>
    <ol className="muted passos"><li>Entre no <a href="https://passport.pluggy.ai" target="_blank" rel="noreferrer">Pluggy Passport</a> e conecte seus bancos.</li><li>Abra “Acesso via API”, escolha os bancos e crie o acesso.</li><li>Guarde o Client ID e o Client Secret, que aparece uma vez só.</li><li>Em “Conexões na API”, espere “Disponível na API”, copie o itemId de cada banco e cole tudo aqui.</li></ol>
    {campos}
    <p className="muted">As chaves ficam só neste aparelho, fora do backup. Não mande para ninguém. A Pluggy recebe os dados que o banco enviar; o Algibeira não tem servidor.</p></>
  return <>
    <p className={b.erro ? '' : 'muted'} role="status" style={b.erro ? { color: 'var(--bad)' } : undefined}>{ocupado ? 'Buscando…' : b.erro ?? `Busquei ${b.em ? new Date(b.em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'ainda não'}. O banco costuma atualizar uma vez por dia.`}</p>
    <div className="row wrap">{n > 0 && <Btn variant="primary" onClick={() => abrir({ k: 'importar', banco: true })}>Conferir {n} {n === 1 ? 'novo' : 'novos'}</Btn>}<Btn variant="soft" disabled={ocupado} onClick={() => void atualizarBanco(agora)}>Buscar agora</Btn>{!n && b.contas.length > 0 && <Btn variant="ghost" onClick={() => abrir({ k: 'importar', banco: true })}>Ver o que chegou</Btn>}</div>
    {b.contas.some(c => c.repete) && <p className="muted" style={{ margin: 0 }}>{b.contas.filter(c => c.repete).map(c => c.nome).join(', ')}: a mesma conta apareceu em duas conexões, então uso só uma, para nada entrar em dobro.</p>}
    {b.contas.filter(c => !c.repete).map(c => { const conta = data.contas.find(x => x.id === c.para), app = conta && !c.cartao ? naConta(data, conta.id) : undefined
      return <div key={c.id} className="field"><label htmlFor={`bc-${c.id}`}>{c.nome}</label><EscolheConta id={`bc-${c.id}`} d={data} valor={conta ? c.para : ''} vazio="Não usar" onChange={para => void mudarBanco({ contas: b.contas.map(x => x.id === c.id ? { ...x, para } : x) })} />
        {app !== undefined && c.saldo !== undefined && <small className="muted">No banco {brl(c.saldo)}{app === c.saldo ? ', igual ao app ✓' : ` · no app ${brl(app)}`}</small>}</div> })}
    {b.contas.length > 0 && <Campo rotulo="Trazer a partir de" dica="O que veio antes já está no saldo inicial da conta.">{i => <input id={i} type="date" className="input" max={today()} value={b.desde} onChange={e => { if (e.target.value && e.target.value <= today()) void mudarBanco({ desde: e.target.value }).then(() => atualizarBanco(agora)) }} />}</Campo>}
    {trocar ? campos : <div className="row wrap"><Btn variant="sm soft" onClick={() => setTrocar(true)}>Trocar chaves ou bancos</Btn><Btn variant="sm ghost" onClick={async () => { if (await confirmar('Desligar o banco? As chaves saem deste aparelho. O que já entrou no app fica.', { ok: 'Desligar' })) { await desligarBanco(); toast('Banco desligado') } }}>Desligar</Btn></div>}</>
}
