import { useEffect, useMemo, useRef, useState } from 'react'
import { useBrl, useStore } from '../lib/store'
import { acompanhar, dizerFatura, fecharPagas, proximaFatura, seguirCofres, umaReserva } from '../lib/reservas'
import { nomesDeFabrica } from '../lib/apelidos'
import { REGRAS, regra3, soRenda, alinhar, arrumar, atualizarBanco, carregarBanco, chegou, desligarBanco, desviado, disseGuardado, guardadoAntes, estadoBanco, faltaGuardado, guardadoCerto, lerItens, ligarBanco, ligarCorrente, mudarBanco, novos, ouvirBanco, puxarTudo, soltas, vigiarBanco, emDia, abrirPluggy, seguindoPluggy, conferidos, type Banco } from '../lib/banco'
import { contarFatura, naConta } from '../lib/contas'
import { porNoApp } from '../lib/extrato'
import { listBackups, makeBackup } from '../lib/backup'
import { logErro } from '../lib/diag'
import { irPara } from '../lib/nav'
import { nativo } from '../lib/nativo'
import { lembrarDe } from '../lib/lembrar'
import { acharValor } from '../lib/frase'
import { cdbPelaConta, emCdb, seguirBanco } from '../lib/investeBanco'
import type { Conta, Data } from '../lib/types'
import { comIcones } from '../lib/comIcones'
import { agendarNoAparelho, permitirAvisos } from '../lib/avisos'
import { useAvisos } from './AvisoBanco'
import { casarAvisos } from '../lib/avisoBanco'
import { avisar, confirmar, perguntar } from './Dialogo'
import { useEditores } from './editores'
import { Campo, EscolheConta } from './campos'
import { Ajuda, Btn, plural } from './ui'

export function useBanco() { const [e, set] = useState(estadoBanco); useEffect(() => { void carregarBanco(); return ouvirBanco(set) }, []); return e }
function useNovos() { const { data } = useStore(), e = useBanco(), n = useMemo(() => novos(chegou(data, e.b)).length, [data, e.b]); return { ...e, n } }

/** busca tudo e abre a conferência que deixa o app igual ao banco */
function useAcerto() {
  const { agora } = useStore(), { abrir } = useEditores()
  return async () => {
    const erro = await puxarTudo(agora); await ligarCorrente(agora()); const b = estadoBanco().b, fora = desviado(agora(), b)
    const cofre = fora && { ...fora, valor: guardadoAntes(agora(), await listBackups(), fora.de) }; if (erro) await avisar(erro); else if (!b?.contas.some(c => c.para)) await avisar('Escolha primeiro qual conta do app é a do banco, em Ajustes, Meus bancos.'); else abrir({ k: 'importar', banco: true, acerto: true, cofre }) }
}

/** roda uma vez no app: busca ao abrir e ao voltar, sem travar nada */
const igual = (d: Data, b: Banco) => alinhar(b.investe ? seguirBanco(d, b) : d, b)
export function BancoSozinho() {
  const { data, agora, deOutro, mudar } = useStore(), { b, ocupado } = useBanco(), brl = useBrl(), mexendo = useRef(false), lembrar = useLembreteBanco()
  // o banco caiu na conta do dinheiro guardado: corrige sozinho, uma vez, com uma cópia antes e o Desfazer no aviso
  useEffect(() => {
    if (!b?.acertado || b.arrumou || ocupado || mexendo.current || !desviado(data, b)) return
    mexendo.current = true; void (async () => {
      await atualizarBanco(agora) // o saldo de agora, e não o da última busca; sem internet, segue com o que tem
      const fora = desviado(agora(), b)!, valor = guardadoAntes(agora(), await listBackups(), fora.de); await makeBackup(agora(), true); await ligarCorrente(agora()); await mudarBanco({ arrumou: true })
      const certo = estadoBanco().b; if (certo) mudar(d => arrumar(d, certo, fora, valor), 'Saldo corrigido pelo banco ✓')
    })().catch(e => logErro('arrumar banco', e)).finally(() => { mexendo.current = false })
  }, [data, b, ocupado]) // eslint-disable-line react-hooks/exhaustive-deps
  // espera os dados no formato novo (`emDia`): a busca ao abrir já traz.
  // o que o banco mostrou e não é renda sai das entradas, e a fatura passa a contar quando é paga: uma vez, com cópia e Desfazer
  useEffect(() => {
    if (!b?.acertado || b.limpo === REGRAS || !emDia(b) || ocupado || mexendo.current || desviado(data, b)) return
    mexendo.current = true; void (async () => {
      const antes = b.limpo; if (antes !== 2) await atualizarBanco(agora)
      await makeBackup(agora(), true); await mudarBanco({ limpo: REGRAS })
      const certo = estadoBanco().b; if (certo) mudar(d => regra3(antes === 2 ? d : soRenda(d, certo), certo), 'Entradas e categorias acertadas pelo banco ✓')
    })().catch(e => logErro('acertar entradas', e)).finally(() => { mexendo.current = false })
  }, [data, b, ocupado]) // eslint-disable-line react-hooks/exhaustive-deps
  // nomes de empresa de pagamento viram o da loja: uma vez no que já existia, com cópia e Desfazer
  useEffect(() => {
    if (!b?.acertado || b.limpo !== REGRAS || data.settings.nomesProntos || ocupado || mexendo.current) return
    const { n } = nomesDeFabrica(data); if (!n) return
    mexendo.current = true; void makeBackup(agora(), true).then(() => mudar(d => { const r = nomesDeFabrica(d).d; return { ...r, settings: { ...r.settings, nomesProntos: true } } }, `${plural(n, 'gasto ganhou', 'gastos ganharam')} nome e categoria ✓`))
      .catch(e => logErro('nomes do banco', e)).finally(() => { mexendo.current = false })
  }, [data, b, ocupado]) // eslint-disable-line react-hooks/exhaustive-deps
  // as reservas do mesmo cartão viram uma só, e a fatura já paga no banco fecha: uma vez, com cópia e Desfazer
  const arrumaCartao = (d: Data) => fecharPagas(umaReserva(d))
  useEffect(() => {
    if (!b?.acertado || b.limpo !== REGRAS || data.settings.reservaUnica || ocupado || mexendo.current || arrumaCartao(data) === data) return
    mexendo.current = true; void makeBackup(agora(), true).then(() => mudar(d => { const r = arrumaCartao(d); return { ...r, settings: { ...r.settings, reservaUnica: true } } }, 'Cartão em dia: uma reserva só ✓'))
      .catch(e => logErro('reserva do cartão', e)).finally(() => { mexendo.current = false })
  }, [data, b, ocupado]) // eslint-disable-line react-hooks/exhaustive-deps
  // a fatura que soma as compras e as reservas ligadas aos cofrinhos andam com o que o banco manda
  useEffect(() => { const segue = (d: Data) => seguirCofres(acompanhar(d), b); if (b?.acertado && !ocupado && segue(agora()) !== agora()) deOutro(segue) }, [data.lancamentos, data.compromissos, data.envelopes, b, ocupado]) // eslint-disable-line react-hooks/exhaustive-deps
  // a carteira também segue o banco. Na primeira vez guarda uma cópia e deixa desfazer
  useEffect(() => {
    if (!b?.acertado || b.limpo !== REGRAS || b.investe || ocupado || mexendo.current || !b.contas.some(c => c.partes)) return
    mexendo.current = true; void (async () => {
      const fora = b.foraCofre ? undefined : cdbPelaConta(b, emCdb(agora(), b)); await makeBackup(agora(), true); await mudarBanco({ investe: true, ...(fora ? { foraCofre: fora, guardado: true } : {}) }); if (fora) await atualizarBanco(agora)
      const certo = estadoBanco().b; if (certo) mudar(d => alinhar(seguirBanco(d, certo), certo), 'Investimentos iguais aos do banco ✓')
    })().catch(e => logErro('investimentos do banco', e)).finally(() => { mexendo.current = false })
  }, [data, b, ocupado]) // eslint-disable-line react-hooks/exhaustive-deps
  // o que chega do banco entra direto, com a categoria que o app aprendeu; quem quiser conferir antes liga isso nos Ajustes
  useEffect(() => {
    if (!b?.acertado || b.limpo !== REGRAS || b.confere || ocupado || mexendo.current || desviado(data, b) || soltas(data, b)) return
    const xs = novos(chegou(data, b)); if (!xs.length) return
    mexendo.current = true; const so = xs.filter(x => !x.destino), um = so.length === 1 ? so[0] : undefined
    mudar(d => alinhar(porNoApp(d, xs.map(x => ({ ...x, pagar: x.paga?.certo })), chegou(d, b).filter(x => x.ja)), b), um ? `${um.descricao}, ${brl(Math.abs(um.valor))}, chegou do banco ✓` : `${plural(xs.length, 'lançamento chegou', 'lançamentos chegaram')} do banco ✓`)
    void conferidos(xs.map(x => x.fit!)).catch(e => logErro('banco', e)).finally(() => { mexendo.current = false })
  }, [data, b, ocupado]) // eslint-disable-line react-hooks/exhaustive-deps
  // quem já usa o banco ganha o lembrete uma vez; dali em diante vale o que a pessoa puser
  useEffect(() => { if (nativo && b?.acertado && data.settings.lembrarBanco === undefined) { const t = setTimeout(() => void lembrar(HORAS), 4000); return () => clearTimeout(t) } }, [b?.acertado, data.settings.lembrarBanco]) // eslint-disable-line react-hooks/exhaustive-deps
  // o que entrou pelo aviso do celular vira o lançamento do banco quando ele chega
  useEffect(() => { if (b?.acertado && !ocupado && casarAvisos(agora(), b, chegou(agora(), b)) !== agora()) deOutro(d => casarAvisos(d, b, chegou(d, b))) }, [data.lancamentos, b, ocupado]) // eslint-disable-line react-hooks/exhaustive-deps
  // o saldo segue o do banco, mesmo com lançamentos esperando conferência: quando entram, ele é acertado de novo
  useEffect(() => { if (b?.acertado && b.em && Date.now() - b.em < 36 * 3_600_000 && igual(agora(), b) !== agora()) deOutro(d => igual(d, b)) }, [b?.em, b?.acertado]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const ver = () => { if (document.hidden || !navigator.onLine) return; void carregarBanco().then(b => { if (b) return vigiarBanco(agora) }).catch(e => logErro('banco', e)) }
    const t = setTimeout(ver, 2000), i = setInterval(ver, 10 * 60_000), j = setInterval(() => { if (seguindoPluggy()) ver() }, 20_000); document.addEventListener('visibilitychange', ver); return () => { clearTimeout(t); clearInterval(i); clearInterval(j); document.removeEventListener('visibilitychange', ver) }
  }, [agora])
  return null
}

const HORAS = ['12:00', '20:00']
/** liga os lembretes de atualizar o banco; sem a permissão do Android, avisa */
function useLembreteBanco() {
  const { setSettings, toast, agora } = useStore()
  return async (horas: string[]) => {
    setSettings({ lembrarBanco: horas }); if (!horas.length) return
    // a permissão pode sair depois que o app já tentou agendar: agenda de novo
    if (await permitirAvisos().catch(() => false)) await agendarNoAparelho(agora()).catch(e => logErro('agendar lembretes', e))
    else toast('O aparelho não deixou mostrar notificações. Libere o Algibeira nas configurações do Android.')
  }
}
function LembreteBanco() {
  const { data } = useStore(), por = useLembreteBanco(), hs = data.settings.lembrarBanco ?? []
  return <div className="pilha" role="group" aria-label="Lembrete para atualizar o banco"><label className="marca"><input type="checkbox" checked={hs.length > 0} onChange={e => void por(e.target.checked ? HORAS : [])} /> Me lembrar de atualizar o banco</label>
    {hs.length > 0 && <><div className="row wrap">{hs.map((h, i) => <span key={i} className="row"><input type="time" className="input sm" style={{ width: 'auto' }} aria-label={`Horário ${i + 1} do lembrete`} value={h} onChange={e => { if (e.target.value) void por(hs.map((x, k) => k === i ? e.target.value : x)) }} />{hs.length > 1 && <Btn variant="sm ghost" aria-label={`Tirar o horário ${h}`} onClick={() => void por(hs.filter((_, k) => k !== i))}>×</Btn>}</span>)}{hs.length < 4 && <Btn variant="sm soft" onClick={() => void por([...hs, '18:00'])}>+ Horário</Btn>}</div>
      <small className="muted">O lembrete abre a Pluggy. Atualize o banco lá e volte: os gastos entram sozinhos.</small></>}</div>
}

/** no Início, só quando há o que conferir */
export function FaixaBanco() {
  const { data, mudar, agora } = useStore(), { n, b, ocupado } = useNovos()
  const dizer = async (c: Conta) => {
    const s = await perguntar(`Qual é o total de ${c.nome} no app do banco? Só preciso saber uma vez: depois acompanho o que você guardar e tirar.`, { inputMode: 'decimal', placeholder: 'ex.: 1.250,00' }), v = s ? /^\D*0+([.,]0*)?\D*$/.test(s) ? 0 : acharValor(s)?.valor : undefined; if (!s?.trim()) return
    if (v === undefined || v < 0) return void avisar('Não entendi o valor. Escreva só o número, como 1.250,00.')
    const x = estadoBanco().b; if (x) { mudar(d => guardadoCerto(d, x, c.id, v), `${c.nome} acertado ✓`); await disseGuardado(v, agora) }
  }, { abrir } = useEditores(), acertar = useAcerto()
  if (b && !b.acertado && b.contas.some(c => c.para)) return <div className="banco-f" role="status"><span>{comIcones('🏦 ')}Deixar o app igual ao banco</span><button className="btn sm primary" disabled={ocupado} onClick={() => void acertar()}>{ocupado ? 'Buscando…' : 'Ver'}</button></div>
  if (b?.acertado && desviado(data, b)) return <div className="banco-f" role="status"><span>{comIcones('🏦 ')}O banco está caindo na conta errada do app</span><button className="btn sm primary" disabled={ocupado} onClick={() => void acertar()}>{ocupado ? 'Buscando…' : 'Arrumar'}</button></div>
  if (b?.acertado && soltas(data, b)) return <div className="banco-f" role="status"><span>{comIcones('🏦 ')}Tem duas contas no app para o mesmo banco</span><button className="btn sm primary" disabled={ocupado} onClick={() => void acertar()}>{ocupado ? 'Buscando…' : 'Juntar'}</button></div>
  const cofre = faltaGuardado(data, b)
  if (cofre) return <div className="banco-f" role="status"><span>{comIcones('🐷 ')}Quanto tem em {cofre.nome} hoje?</span><button className="btn sm primary" onClick={() => void dizer(cofre)}>Responder</button></div>
  if (n) return <div className="banco-f" role="status"><span>{comIcones('🏦 ')}{plural(n, 'lançamento novo', 'lançamentos novos')} do banco</span><button className="btn sm primary" onClick={() => abrir({ k: 'importar', banco: true })}>Conferir</button></div>
  const fat = b?.acertado ? proximaFatura(data) : undefined
  if (fat) return <div className="banco-f" role="status"><span>{comIcones('💳 ')}{fat.conta.nome} pago. E a próxima fatura?</span><button className="btn sm primary" onClick={() => void (async () => {
    const s = await perguntar('Quanto já tem na próxima fatura? As compras novas eu somo sozinho.', { inputMode: 'decimal', valor: (fat.palpite / 100).toFixed(2).replace('.', ',') }); if (!s?.trim()) return
    const v = /^\D*0+([.,]0*)?\D*$/.test(s) ? 0 : acharValor(s)?.valor; if (v === undefined || v < 0) return void avisar('Não entendi o valor. Escreva só o número, como 1.250,00.')
    mudar(d => dizerFatura(d, fat.v.c, v), 'Fatura acertada ✓')
  })()}>Ver</button></div>
  if (b?.erro && /reconecte|venceu/.test(b.erro)) return <div className="banco-f" role="status"><span>{comIcones('🏦 ')}O banco parou de mandar os lançamentos</span><button className="btn sm soft" onClick={() => { lembrarDe('ajustes.abrir', 'bancos'); irPara('ajustes') }}>Ver</button></div>
  return null
}

/** de quando são os dados do banco: o que veio depois ainda não chegou. Se a busca falhou, diz por quê */
export function SeloBanco() {
  const { b, ocupado, pedindo } = useBanco(), avisos = useAvisos(); if (!b?.acertado) return null
  const ate = Math.max(0, ...b.contas.map(c => c.ate ?? 0)), t = new Date(ate), hoje = new Date(), ontem = new Date(Date.now() - 86_400_000), hora = t.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  const dia = t.toDateString() === hoje.toDateString() ? 'hoje' : t.toDateString() === ontem.toDateString() ? 'ontem' : `dia ${t.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}`
  const texto = ocupado || pedindo ? 'buscando…' : b.erro ? 'com problema' : ate ? `${dia}, ${hora}` : ''
  return texto ? <button type="button" className={`selo-b ${b.erro && !ocupado ? 'ruim' : ''}`} role="status" aria-label={`Banco: ${b.erro && !ocupado ? b.erro : texto}. ${avisos?.ligado ? 'O que veio depois entra pelo aviso do Itaú.' : 'Toque para atualizar.'}`} onClick={() => { lembrarDe('ajustes.abrir', 'bancos'); irPara('ajustes') }}>{comIcones('🔄')}{texto}</button> : null
}

export function AjusteBanco() {
  const { data, agora, mudar, toast } = useStore(), brl = useBrl(), { abrir } = useEditores(), { b, ocupado, pedindo, n } = useNovos(), acertar = useAcerto(), ate = Math.max(0, ...b?.contas.map(c => c.ate ?? 0) ?? []), hora = (t: number) => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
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
    <p className="muted">Os gastos e entradas chegam sozinhos. É grátis e só lê: não movimenta dinheiro.</p>
    <ol className="muted passos"><li>Entre no <a href="https://passport.pluggy.ai" target="_blank" rel="noreferrer">Pluggy Passport</a> e conecte seus bancos.</li><li>Abra “Acesso via API”, escolha os bancos e crie o acesso.</li><li>Guarde o Client ID e o Client Secret, que aparece uma vez só.</li><li>Em “Conexões na API”, espere “Disponível na API”, copie o itemId de cada banco e cole tudo aqui.</li></ol>
    {campos}
    <Ajuda t="É seguro?">As chaves ficam só neste aparelho, fora do backup. Não mande para ninguém. O Pluggy Passport é grátis para as suas próprias contas, até 5 bancos. A Pluggy recebe os dados que o banco enviar; o Algibeira não tem servidor.</Ajuda></>
  return <>
    <p className={b.erro ? '' : 'muted'} role="status" style={b.erro ? { color: 'var(--bad)' } : undefined}>{ocupado ? 'Buscando…' : pedindo ? 'A Pluggy está buscando no banco agora. Leva até uns três minutos…' : b.erro ?? (ate ? `Dados do banco de ${hora(ate)}` : `Busquei ${b.em ? hora(b.em) : 'ainda não'}`)}</p>
    <div className="row wrap">{b.contas.length > 0 && !b.acertado && <Btn variant="primary" disabled={ocupado} onClick={() => void acertar()}>Acertar pelo banco</Btn>}{n > 0 && b.acertado && <Btn variant="primary" onClick={() => abrir({ k: 'importar', banco: true })}>Conferir {n} {n === 1 ? 'novo' : 'novos'}</Btn>}<Btn variant="soft" disabled={ocupado || pedindo} onClick={() => void vigiarBanco(agora, true)}>Ver se chegou</Btn><Btn variant="soft" onClick={abrirPluggy}>Atualizar na Pluggy</Btn>{!n && b.acertado && <Btn variant="ghost" onClick={() => abrir({ k: 'importar', banco: true })}>Ver o que chegou</Btn>}</div>
    <Ajuda t="Quando atualiza?">A Pluggy busca no banco sozinha cerca de uma vez por dia, no horário dela. Para ter os gastos de agora, toque em Atualizar na Pluggy, atualize o banco lá e volte para cá.{b.em ? ` Olhei ${hora(b.em)} e era o mais novo que havia.` : ''} O saldo do app segue o do banco.</Ajuda>
    <LembreteBanco />
    {b.contas.length > 0 && !b.acertado && <p className="muted" style={{ margin: 0 }}>{'Acertar puxa tudo que o banco liberar, mostra o que entra e o que sai, e deixa o saldo igual ao de lá.'}</p>}
    {b.acertado && <label className="marca"><input type="checkbox" checked={!b.confere} onChange={e => void mudarBanco({ confere: !e.target.checked || undefined })} /> Entrar direto, sem conferir</label>}
    {data.contas.some(c => c.tipo === 'cartao') && <label className="marca"><input type="checkbox" checked={!!data.settings.faturaPaga} onChange={e => { const sim = e.target.checked; mudar(d => contarFatura(d, sim), sim ? 'A fatura conta no dia em que é paga ✓' : 'Cada compra do cartão conta no dia dela ✓') }} /> Cartão conta quando pago a fatura</label>}
    <details className="pasta-tema" open={!b.acertado || undefined}><summary><b>Contas e chaves</b></summary><div className="pilha" style={{ padding: '4px 12px 14px' }}>
    {b.contas.some(c => c.repete) && <p className="muted" style={{ margin: 0 }}>{b.contas.filter(c => c.repete).map(c => c.nome).join(', ')}: a mesma conta apareceu em duas conexões, então uso só uma, para nada entrar em dobro.</p>}
    {b.contas.filter(c => !c.repete).map(c => { const conta = data.contas.find(x => x.id === c.para), app = conta && !c.cartao ? naConta(data, conta.id) : undefined
      return <div key={c.id} className="field"><label htmlFor={`bc-${c.id}`}>{c.nome}</label><EscolheConta id={`bc-${c.id}`} d={data} valor={conta ? c.para : ''} vazio="Não usar" onChange={para => void mudarBanco({ contas: b.contas.map(x => x.id === c.id ? { ...x, para } : x) })} />
        {app !== undefined && c.saldo !== undefined && <small className="muted">No banco {brl(c.saldo)}{app === c.saldo ? ', igual ao app ✓' : ` · no app ${brl(app)}`}</small>}
        {c.cartao && c.saldo !== undefined && <small className="muted">A pagar no banco {brl(c.saldo)}{conta ? ` · no app ${brl(-naConta(data, conta.id))}` : ''}</small>}</div> })}
    {trocar ? campos : <div className="row wrap">{b.acertado && <Btn variant="sm soft" disabled={ocupado} onClick={() => void acertar()}>Acertar tudo de novo</Btn>}<Btn variant="sm soft" onClick={() => setTrocar(true)}>Trocar chaves ou bancos</Btn><Btn variant="sm ghost" onClick={async () => { if (await confirmar('Desligar o banco? As chaves saem deste aparelho. O que já entrou no app fica.', { ok: 'Desligar' })) { await desligarBanco(); toast('Banco desligado') } }}>Desligar</Btn></div>}</div></details></>
}
