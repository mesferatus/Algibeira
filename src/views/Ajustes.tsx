import { comIcones } from '../lib/comIcones'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { createPortal } from 'react-dom'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from '../components/editores'
import { Btn, Page, Seg, plural, useIsMobile } from '../components/ui'
import { Bolinha, CampoValor, EscolheConta, emArvore } from '../components/campos'
import { AjusteAvisos } from '../components/AvisoBanco'
import { AjusteBanco, useBanco } from '../components/Banco'
import { AjusteNuvem, AjustePasta, useNuvem } from '../components/Nuvem'
import { chaveDe, decifrar, estaCifrado, salDe, cifrar } from '../lib/cifra'
import { avisar, confirmar, perguntar } from '../components/Dialogo'
import { guardadoDaConta, naConta } from '../lib/contas'
import { TIPOS_CONTA } from '../lib/nomes'
import { PASTAS, THEMES } from '../lib/temas'
import { TEMA_PADRAO, contraste } from '../lib/tema'
import { WIDGETS_PC, pc, type AjustesPC } from '../lib/pc'
import { porHora } from '../lib/jogo'
import { lembrarDe, pegarRecado } from '../lib/lembrar'
import { logErro } from '../lib/diag'
import { hashPin } from '../lib/pin'
import { cofreAberto, conferirSenha, desligarCofre, ligarCofre } from '../lib/cofre'
import { apagarAberta, saveData } from '../lib/persist'
import { exportarAnexos, importarAnexos } from '../lib/anexos'
import { lerBackup, vazio } from '../lib/padrao'
import { listBackups, makeBackup, type Backup } from '../lib/backup'
import { lerErros, limparErros, relatorio } from '../lib/diag'
import { clicavel } from '../lib/clicavel'
import { today } from '../lib/date'
import { entregarArquivo, nativo } from '../lib/nativo'
import { pedirDigital, temDigital } from '../lib/aparelho'
import { permitirAvisos, planejarAvisos } from '../lib/avisos'
import { fundoDoTema } from '../components/Efeitos'
import { GibiFace } from '../components/Gibi'
import { norm } from '../lib/mercado'
import { barraDe, irPara } from '../lib/nav'
import type { Data } from '../lib/types'
import { juntarAparelhos } from '../lib/juntarAparelhos'
import { VERSAO } from '../lib/atualizar'
import { Atualizacao } from '../components/Atualizacao'

type SecP = { aberta: string | null; abre: (v: string | null) => void; painel: HTMLElement | null }
function Sec({ id, icon, title, sub, aberta, abre, painel, children }: SecP & { id: string; icon: ReactNode; title: string; sub?: string; children: ReactNode }) {
  const on = aberta === id
  // PC: lista à esquerda e a seção à direita · celular: abre embaixo
  if (painel) return <div className={`sec sec-aba ${on ? 'on' : ''}`}><button className="sec-h" onClick={() => abre(id)} aria-current={on || undefined}><span className="sec-i">{comIcones(icon)}</span><span className="sec-t"><b>{title}</b>{sub && <small>{sub}</small>}</span></button>{on && createPortal(<div className="sec-in"><h2 className="aj-tit">{comIcones(icon)} {title}</h2>{children}</div>, painel)}</div>
  return <div className={`sec ${on ? 'on' : ''}`}><button className="sec-h" onClick={() => abre(on ? null : id)} aria-expanded={on}><span className="sec-i">{comIcones(icon)}</span><span className="sec-t"><b>{title}</b>{sub && <small>{sub}</small>}</span><motion.span className="sec-c" animate={{ rotate: on ? 90 : 0 }} aria-hidden>›</motion.span></button>
    <AnimatePresence initial={false}>{on && <motion.div className="sec-b" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: .22 }}><div className="sec-in">{children}</div></motion.div>}</AnimatePresence></div>
}

/** o que a busca dos ajustes acha: seção, nome e outras palavras */
const ACHAR: [string, string, string][] = [['bancos', 'Ligar meus bancos', 'pluggy open finance extrato automatico nubank importar conexao'], ['cerebro', 'Configurar o Gibi', 'ia inteligencia modelo cerebro voz memoria jeito'], ['nuvem', 'Sincronizar celular e PC', 'nuvem github computador outro aparelho'], ['dados', 'Cópia numa pasta', 'backup automático senha'], ['voce', 'Seu nome', 'apelido'], ['freio', 'Pergunta antes de compra grande', 'impulso esperar limite'], ['freio', 'Horas de trabalho', 'salario quanto custa'], ['tema', 'Meu tema', 'cor propria criar'], ['lembretes', 'Perguntar à noite', 'relogio notificacao responder'], ['voce', 'Semana começa', 'domingo segunda'], ['voce', 'Sons', 'barulho volume'], ['voce', 'Animações', 'movimento'], ['voce', 'Dicas do Gibi', 'tour tutorial ajuda'], ['tema', 'Tema', 'cor visual aparência escuro claro'], ['tema', 'Tema de dia e de noite', 'automático horário'], ['tema', 'Fundo animado', 'neve estrelas'], ['tema', 'Tamanho e cantos', 'compacto denso retos redondos'], ['lembretes', 'Lembretes', 'aviso notificação vencer'], ['contas', 'Contas e cartões', 'banco carteira saldo'], ['contas', 'Conta padrão', 'escolhida'], ['categorias', 'Categorias', 'ícone cor'], ['privacidade', 'PIN', 'senha trancar'], ['privacidade', 'Esconder valores', 'discreto'], ['dados', 'Backup', 'exportar baixar cópia salvar'], ['dados', 'Abrir arquivo', 'importar restaurar'], ['dados', 'Começar do zero', 'apagar tudo'], ['diag', 'Diagnóstico', 'erro problema'], ...(nativo || pc ? [['atualizacao', 'Atualização', 'versao nova atualizar sozinho procurar'] as [string, string, string]] : [])]
const opcoesTema = () => PASTAS.map(p => <optgroup key={p.id} label={p.nome}>{p.temas.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</optgroup>)

const ABAS_POSSIVEIS = [['inicio', 'Início'], ['calendario', 'Calendário'], ['dinheiro', 'Dinheiro'], ['compras', 'Compras'], ['gibi', 'Gibi'], ['rotina', 'Rotina'], ['insights', 'Insights']] as const
export default function Ajustes() {
  const { data, setSettings, trocarTudo, mudar, toast, agora } = useStore(), { abrir } = useEditores(), brl = useBrl(), s = data.settings, mob = useIsMobile()
  const [aberta, abre] = useState<string | null>(() => pegarRecado<string>('ajustes.abrir') ?? (mob ? null : 'voce')), [painel, setPainel] = useState<HTMLElement | null>(null), [cats, setCats] = useState<'gasto' | 'entrada'>('gasto')
  const [bks, setBks] = useState<Backup[]>([]), [erros, setErros] = useState(lerErros), arq = useRef<HTMLInputElement>(null)
  useEffect(() => { void listBackups().then(setBks) }, [])
  const [leDigital, setLeDigital] = useState(false); useEffect(() => { void temDigital().then(setLeDigital) }, [])
  const [comSenha, setComSenha] = useState(false)
  const [bq, setBq] = useState(''), achados = bq.trim().length > 1 ? ACHAR.filter(a => norm(`${a[1]} ${a[2]}`).includes(norm(bq))).slice(0, 7) : [], achar = (a: [string, string, string]) => { setBq(''); if (a[0] === 'cerebro') { lembrarDe('gibi.aba', 'config'); irPara('gibi') } else if (a[0] === 'atualizacao') document.getElementById('atualizacao')?.scrollIntoView({ block: 'center' }); else abre(a[0]) }
  const avisos = async (on: boolean) => {
    if (!on) { setSettings({ avisos: undefined }); return }
    const ok = await permitirAvisos(); setSettings({ avisos: { hora: '09:00', antes: 1 } })
    toast(ok ? '🔔 Lembretes ligados' : '🔔 Ligado só dentro do app: o aparelho não deixou mostrar notificações')
  }, prox = planejarAvisos(data).slice(0, 3)
  const nuvem = useNuvem(), banco = useBanco()
  const tema = s.theme === 'meu' ? { id: 'meu', name: 'Meu tema', c: (x => [x.fundo, x.fundo, x.destaque])(s.temaMeu ?? TEMA_PADRAO) } : THEMES.find(t => t.id === s.theme) ?? THEMES[0], p: SecP = { aberta, abre, painel: mob ? null : painel }
  const baixar = async (): Promise<boolean | void> => {
    // o PIN não vai no arquivo: ele é só deste aparelho
    let txt = JSON.stringify({ ...data, anexos: await exportarAnexos(data), settings: { ...s, pinHash: undefined, digital: undefined } })
    if (comSenha) { const a = await perguntar('Senha do arquivo (8 caracteres ou mais)', { senha: true }); if (!a) return; if (a.length < 8) { await avisar('Use pelo menos 8 caracteres'); return } if (await perguntar('Repita a senha', { senha: true }) !== a) { await avisar('As senhas não batem'); return } txt = await cifrar(txt, await chaveDe(a)) }
    try { if (await entregarArquivo(`algibeira-${today()}.${comSenha ? 'algibeira' : 'json'}`, txt)) { setSettings({ ultimoBackup: today() }); toast(comSenha ? 'Backup com senha pronto. Guarde a senha junto com você.' : 'Backup pronto. Guarde num lugar seguro: ele não tem senha.'); return true } }
    catch { await avisar('Não consegui criar o arquivo de backup. Tente de novo.') }
  }
  const modoJuntar = useRef(false)
  const juntarCom = async (d: Data, de: string) => {
    const n = juntarAparelhos(data, d), novos = n.lancamentos.length - data.lancamentos.length
    if (!await confirmar(`Juntar com os dados ${de}?\n\n${novos > 0 ? `Entram ${novos} lançamentos.` : 'Nenhum lançamento novo.'} O que mudou nos dois lados fica com a versão mais nova, e seus ajustes continuam os daqui.`, { ok: 'Juntar' })) return
    try { await makeBackup(data, true) } catch { await avisar('Não consegui guardar a cópia do que está aqui, então não juntei nada.'); return }
    mudar(() => ({ ...n, settings: data.settings }), 'Dados juntados ✓'); setBks(await listBackups())
  }
  const usar = async (d: Data, de: string) => {
    if (!await confirmar(`Trocar tudo que está no app pelos dados ${de}?\n\n${d.lancamentos.length} lançamentos, ${d.contas.length} contas. Antes disso eu guardo uma cópia do que está aqui.`, { ok: 'Trocar' })) return
    try { await makeBackup(data, true) } catch { if (!await confirmar('Não consegui guardar a cópia do que está aqui. Trocar mesmo assim?', { ok: 'Trocar', perigo: true })) return }
    trocarTudo({ ...d, settings: { ...d.settings, onboarded: true, exemplosVistos: true, pinHash: s.pinHash, digital: s.digital, userName: d.settings.userName || s.userName } }); setBks(await listBackups()); toast('Dados trocados ✓')
  }
  const doArquivo = async (f?: File) => { if (!f) return; try { let t = (await f.text()).trim(); if (estaCifrado(t)) { const senha = await perguntar('Este arquivo tem senha', { senha: true }); if (!senha) return; t = await decifrar(t, await chaveDe(senha, salDe(t))) } const d = lerBackup(t); await (modoJuntar.current ? juntarCom : usar)(d, `do arquivo ${f.name}`); await importarAnexos(t) } catch (e) { await avisar((e as Error).message) } finally { if (arq.current) arq.current.value = '' } }
  const porPin = async () => {
    const a = await perguntar('Escolha um PIN de 4 a 8 números', { senha: true, inputMode: 'numeric' }); if (!a) return
    if (!/^\d{4,8}$/.test(a)) { await avisar('Use só números, de 4 a 8 dígitos'); return }
    if (await perguntar('Repita o PIN', { senha: true, inputMode: 'numeric' }) !== a) { await avisar('Os PINs não batem'); return }
    setSettings({ pinHash: await hashPin(a) }); toast('PIN ligado. Baixe um backup: sem o PIN, não dá para entrar.')
  }
  const [cifrado, setCifrado] = useState(cofreAberto), [cifrando, setCifrando] = useState(false)
  const cifrarTudo = async () => {
    if (!await confirmar('Cifrar os dados com uma senha?\n\nO app vai pedir a senha toda vez que abrir do zero. Se você esquecer, não existe jeito de recuperar: sobra só o seu arquivo de backup. Por isso eu baixo um backup antes.', { ok: 'Baixar backup e continuar' })) return
    if (!await baixar()) return
    const a = await perguntar('Escolha uma senha (8 caracteres ou mais; uma frase é melhor)', { senha: true }); if (!a) return
    if (a.length < 8) { await avisar('Use pelo menos 8 caracteres'); return }
    if (await perguntar('Repita a senha', { senha: true }) !== a) { await avisar('As senhas não batem'); return }
    setCifrando(true)
    try { await ligarCofre(a, JSON.stringify(agora()), apagarAberta); try { localStorage.removeItem('algibeira:conversa') } catch { /* sem acesso */ } setCifrado(true); toast('Dados cifrados ✓ Guarde bem a senha.') } catch (e) { logErro('cifrar', e); await avisar('Não consegui cifrar agora. Seus dados continuam como estavam.') }
    setCifrando(false)
  }
  const decifrarTudo = async () => { const a = await perguntar('Digite a senha para tirar a cifra', { senha: true }); if (!a) return; if (!await conferirSenha(a)) { await avisar('Senha errada'); return } try { await desligarCofre(async () => { const r = await saveData(agora(), localStorage, true); return r.idb || r.local }); setCifrado(false); toast('Cifra desligada') } catch (e) { logErro('decifrar', e); await avisar('Não consegui tirar a cifra. Seus dados continuam cifrados e inteiros.') } }
  const tirarPin = async () => { const a = await perguntar('Digite o PIN atual para tirar', { senha: true, inputMode: 'numeric' }); if (a === null) return; if (await hashPin(a) === s.pinHash) { setSettings({ pinHash: undefined, digital: undefined }); toast('PIN desligado') } else await avisar('PIN errado') }
  return <Page>
    <div className="head aj-head"><div><h1>Ajustes</h1><p>{mob ? 'Toque numa seção para abrir' : 'Escolha uma aba à esquerda'}</p></div><div className="sp" />
      <div className="aj-busca"><input className="input" placeholder="Buscar nos ajustes" aria-label="Buscar nos ajustes" value={bq} onChange={e => setBq(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') setBq(''); if (e.key === 'Enter' && achados[0]) achar(achados[0]) }} />{bq.trim().length > 1 && <div className="pmenu aj-busca-l">{achados.length ? achados.map(a => <button key={a[1]} onClick={() => achar(a)}>{a[1]}</button>) : <span className="muted" style={{ padding: 8, fontSize: 13 }}>Nada com esse nome</span>}</div>}</div></div>
    <Atualizacao />
    <div className={mob ? '' : 'aj'}><div className="settings-list">
      <div className="sec-group">
        <Sec id="voce" {...p} icon="👤" title="Você" sub={`${s.userName || 'Sem nome'} · sons ${s.sounds === false ? 'desligados' : 'ligados'}`}><div className="grid ajuste-grid">
          <div className="field"><label htmlFor="aj-nome">Seu nome</label><input id="aj-nome" className="input" value={s.userName} onChange={e => setSettings({ userName: e.target.value })} /></div>
          <div className="field"><span className="rot">Semana começa</span><Seg value={String(s.weekStart) as '0' | '1'} onChange={v => setSettings({ weekStart: Number(v) as 0 | 1 })} options={[{ v: '1', l: 'Segunda' }, { v: '0', l: 'Domingo' }]} /></div>
          <div className="field"><span className="rot">Sons</span><Seg value={s.sounds === false ? 'off' : 'on'} onChange={v => setSettings({ sounds: v === 'on' })} options={[{ v: 'on', l: 'Ligados' }, { v: 'off', l: 'Desligados' }]} /></div>
          <div className="field"><span className="rot">Animações</span><Seg value={s.menosAnimacao ? 'off' : 'on'} onChange={v => setSettings({ menosAnimacao: v === 'off' })} options={[{ v: 'on', l: 'Todas' }, { v: 'off', l: 'Menos' }]} /></div></div>
          <div className="field" style={{ marginTop: 14 }}><span className="rot">Barra de baixo do celular (escolha 4)</span><div className="row wrap">{ABAS_POSSIVEIS.map(([id, l]) => { const at = s.abas?.length === 4 || !s.abas ? barraDe(s.abas) : s.abas, on = at.includes(id); return <button key={id} type="button" className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => { const n = on ? at.filter(x => x !== id) : [...at, id].slice(-4); setSettings({ abas: n }) }}>{on ? `${at.indexOf(id) + 1}. ` : ''}{l}</button> })}</div>{s.abas && s.abas.length < 4 && <small className="muted">Falta escolher {4 - s.abas.length}. Até lá fica como era.</small>}</div>
          <div className="row wrap" style={{ gap: 8, marginTop: 14 }}><Btn variant="sm soft" onClick={() => setSettings({ tourVisto: false })}>{comIcones('👋 ')}Ver as dicas do Gibi</Btn><Btn variant="sm ghost" onClick={() => irPara('gibi')}>{comIcones('👗 ')}Vestir o Gibi</Btn></div></Sec>
        <Sec id="tema" {...p} icon={<span className="sec-sw" style={{ background: `linear-gradient(135deg, ${tema.c[1]}, ${tema.c[2]})` }} />} title="Tema" sub={tema.name}>
          <div className="pastas-tema">{PASTAS.map(g => <details key={g.id} className="pasta-tema" open={g.temas.some(t => t.id === s.theme)}><summary><b>{g.nome}</b><small className="muted">{g.temas.length} temas</small><span className="pasta-sw">{g.temas.slice(0, 5).map(t => <i key={t.id} style={{ background: `linear-gradient(135deg, ${t.c[1]}, ${t.c[2]})` }} />)}</span></summary>
            <div className="themes">{g.temas.map(t => <button key={t.id} aria-pressed={s.theme === t.id} aria-label={t.name} className={`tsw ${s.theme === t.id ? 'on' : ''}`} onClick={() => setSettings({ theme: t.id, temaAuto: undefined })}><div className="pv" style={{ background: t.c[0] }}><div style={{ background: t.c[1] }} /><div style={{ padding: 8, display: 'grid', gap: 5, alignContent: 'start' }}><i style={{ height: 6, width: '60%', borderRadius: 4, background: t.c[2] }} /><i style={{ height: 6, width: '80%', borderRadius: 4, background: t.c[1] }} /></div></div><span className="tsw-n" data-theme={t.id}><GibiFace size={26} form={t.id} /><b style={{ fontSize: 13 }}>{t.name}</b></span></button>)}</div></details>)}</div>
          <MeuTema />
          <div className="pilha" style={{ marginTop: 14 }}>
            <label className="marca"><input type="checkbox" checked={!!s.temaAuto} onChange={e => { const claro = PASTAS.find(p => p.id === 'claros')!.temas.some(t => t.id === s.theme); setSettings({ temaAuto: e.target.checked ? { dia: claro ? s.theme : 'creme', noite: claro ? 'lua' : s.theme, de: 7, ate: 19 } : undefined }) }} />{comIcones('🌗 ')}Trocar sozinho entre dia e noite</label>
            {s.temaAuto && <div className="grid ajuste-grid"><div className="field"><label htmlFor="aj-dia">{comIcones('☀️ ')}De dia</label><select id="aj-dia" className="select" value={s.temaAuto.dia} onChange={e => setSettings({ temaAuto: { ...s.temaAuto!, dia: e.target.value } })}>{opcoesTema()}</select></div><div className="field"><label htmlFor="aj-noite">{comIcones('🌙 ')}De noite</label><select id="aj-noite" className="select" value={s.temaAuto.noite} onChange={e => setSettings({ temaAuto: { ...s.temaAuto!, noite: e.target.value } })}>{opcoesTema()}</select></div>
              <div className="field"><span className="rot">Quando trocar</span><Seg value={s.temaAuto.sistema ? 'sis' : 'hora'} onChange={v => setSettings({ temaAuto: { ...s.temaAuto!, sistema: v === 'sis' || undefined } })} options={[{ v: 'hora', l: `${s.temaAuto.de}h às ${s.temaAuto.ate}h` }, { v: 'sis', l: 'Igual ao aparelho' }]} /></div></div>}
            <label className="marca"><input type="checkbox" checked={!!s.fundoTema} onChange={e => setSettings({ fundoTema: e.target.checked || undefined })} />{comIcones('✨ ')}Fundo animado que combina com o tema{s.fundoTema && !fundoDoTema(s.theme) ? ' (este tema não tem)' : ''}</label>
            <div className="grid ajuste-grid"><div className="field"><span className="rot">Espaço entre as coisas</span><Seg value={s.densidade ?? 'normal'} onChange={v => setSettings({ densidade: v === 'compacta' ? v : undefined })} options={[{ v: 'normal', l: 'Normal' }, { v: 'compacta', l: 'Compacto' }]} /></div><div className="field"><label htmlFor="aj-letra">Tamanho da letra</label><select id="aj-letra" className="select" value={s.letra ?? 1} onChange={e => setSettings({ letra: Number(e.target.value) === 1 ? undefined : Number(e.target.value) })}><option value={.9}>Pequena</option><option value={1}>Normal</option><option value={1.12}>Grande</option><option value={1.25}>Muito grande</option></select></div><div className="field"><span className="rot">Cantos</span><Seg value={s.cantos ?? 'redondos'} onChange={v => setSettings({ cantos: v === 'retos' ? v : undefined })} options={[{ v: 'redondos', l: 'Redondos' }, { v: 'retos', l: 'Retos' }]} /></div></div>
          </div></Sec>
      </div>
      <div className="sec-group">
        <Sec id="lembretes" {...p} icon="🔔" title="Lembretes" sub={s.avisos ? `às ${s.avisos.hora}` : 'desligados'}>
          <p className="muted">{nativo ? 'O Android avisa mesmo com o app fechado.' : 'No navegador eu só aviso com o app aberto. No app do Android funciona com ele fechado.'} Contas, recebimentos, cuidados da casa e compras com prazo.</p>
          <label className="marca"><input type="checkbox" checked={!!s.avisos} onChange={e => void avisos(e.target.checked)} />Me lembrar</label>
          {s.avisos && <><div className="grid ajuste-grid"><div className="field"><label htmlFor="aj-hora">Horário</label><input id="aj-hora" className="input" type="time" value={s.avisos.hora} onChange={e => e.target.value && setSettings({ avisos: { ...s.avisos!, hora: e.target.value } })} /></div>
            <div className="field"><label htmlFor="aj-antes">Contas a pagar</label><select id="aj-antes" className="select" value={s.avisos.antes} onChange={e => setSettings({ avisos: { ...s.avisos!, antes: Number(e.target.value) } })}><option value={0}>Só no dia</option><option value={1}>1 dia antes e no dia</option><option value={2}>2 dias antes e no dia</option><option value={3}>3 dias antes e no dia</option><option value={5}>5 dias antes e no dia</option></select></div></div>
            <label className="marca"><input type="checkbox" checked={!!s.avisos.noite} onChange={e => setSettings({ avisos: { ...s.avisos!, noite: e.target.checked ? '20:30' : undefined } })} />Perguntar à noite se gastou algo</label>
            {s.avisos.noite && <div className="field"><label htmlFor="aj-noite-h">Que horas?</label><input id="aj-noite-h" className="input" type="time" value={s.avisos.noite} onChange={e => e.target.value && setSettings({ avisos: { ...s.avisos!, noite: e.target.value } })} /><small className="muted">{nativo ? 'Dá para responder na própria notificação, como “café 6”, até pelo relógio que mostra as notificações do celular.' : 'No app do Android dá para responder na própria notificação.'}</small></div>}
            <label className="marca"><input type="checkbox" checked={s.resumos !== false} onChange={e => setSettings({ resumos: e.target.checked })} />Resumo da semana (segunda) e do mês (dia 1º)</label>
            {prox.length > 0 && <div><div className="qa-sec">Próximos</div>{prox.map(a => <div key={a.id} className="list-row"><span style={{ flex: 1 }}>{a.titulo}</span><small className="muted">{a.quando.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</small></div>)}</div>}
            {(s.pinHash || s.discreto) && <p className="muted">Com PIN ou valores escondidos, o lembrete não mostra quanto é.</p>}</>}</Sec>
        <Sec id="freio" {...p} icon="🐢" title="Antes de comprar" sub={s.freio ? `pergunto a partir de ${brl(s.freio)}` : 'desligado'}>
          <p className="muted">Numa compra grande, o Gibi pergunta se você já comprou ou prefere esperar um dia.</p>
          <div className="field"><label htmlFor="aj-freio">Perguntar a partir de</label><CampoValor id="aj-freio" valor={s.freio ?? 0} onChange={v => setSettings({ freio: v || undefined })} /></div>
          <div className="field"><label htmlFor="aj-horas">Horas que você trabalha por mês</label><input id="aj-horas" className="input" type="number" inputMode="numeric" min={0} max={400} placeholder="ex.: 176" value={s.horasMes ?? ''} onChange={e => setSettings({ horasMes: Math.min(400, Math.max(0, Number(e.target.value))) || undefined })} /><small className="muted">{s.horasMes ? porHora(data) ? `Sua hora vale ${brl(Math.round(porHora(data)!))}. Os gastos mostram quantas horas custam.` : 'Cadastre seu salário em Contas, como recebimento que repete, para eu calcular a hora.' : '44 horas por semana dão mais ou menos 190 por mês.'}</small></div></Sec>
        <Sec id="contas" {...p} icon="🏦" title="Contas e cartões" sub={data.contas.filter(c => !c.arquivada).map(c => c.nome).join(', ')}>
          <div>{data.contas.map(c => { const v = naConta(data, c.id), g = guardadoDaConta(data, c.id); return <div key={c.id} className="list-row linha"><div className="linha-c" {...clicavel(() => abrir({ k: 'conta', c }))}><Bolinha icone={c.icone} cor={c.cor} /><span className="linha-t"><b>{c.nome}</b><small>{TIPOS_CONTA[c.tipo].nome}{c.arquivada ? ' · arquivada' : ''}{g ? ` · mais ${brl(g)} guardados` : ''}</small></span><b className="num">{c.tipo === 'cartao' ? (v < 0 ? `deve ${brl(-v)}` : brl(v)) : brl(v)}</b></div></div> })}</div>
          <div className="row wrap"><Btn variant="sm soft" onClick={() => abrir({ k: 'conta' })}>+ Conta ou cartão</Btn></div>
          <div className="field"><label htmlFor="aj-padrao">Conta que já vem escolhida nos lançamentos</label><EscolheConta id="aj-padrao" d={data} valor={s.contaPadrao} onChange={v => setSettings({ contaPadrao: v || undefined })} vazio="Automática" /></div></Sec>
        <Sec id="bancos" {...p} icon="🏦" title="Meus bancos" sub={banco.b ? banco.b.erro ? 'com problema' : `${plural(banco.b.itens.length, 'ligado', 'ligados')}` : 'trazer os gastos sozinho'}><AjusteAvisos /><AjusteBanco /></Sec>
        <Sec id="categorias" {...p} icon="🏷️" title="Categorias" sub={`${data.categorias.length} categorias`}><Seg value={cats} onChange={setCats} options={[{ v: 'gasto', l: 'Gastos' }, { v: 'entrada', l: 'Entradas' }]} />
          <div>{emArvore(data.categorias, cats).map(c => <div key={c.id} className="list-row linha" style={c.pai ? { paddingLeft: 28 } : undefined}><div className="linha-c" {...clicavel(() => abrir({ k: 'categoria', c }))}><Bolinha icone={c.icone} cor={c.cor} /><span className="linha-t"><b>{c.nome}</b></span>{c.orcamento ? <small className="muted">limite {brl(c.orcamento)}</small> : null}</div></div>)}</div>
          <div className="row"><Btn variant="sm soft" onClick={() => abrir({ k: 'categoria', tipo: cats })}>+ Categoria</Btn></div></Sec>
      </div>
      <div className="sec-group">
        <Sec id="privacidade" {...p} icon="🔒" title="Privacidade" sub={s.pinHash ? 'PIN ligado' : 'sem PIN'}><p className="muted">O app não tem servidor nem conta: nada sai deste aparelho, a não ser que você ligue a sincronização, e aí vai cifrado. O PIN tranca a tela. Para que nem outra pessoa com acesso ao aparelho leia o que está guardado, cifre com uma senha.</p>
          <div className="row wrap">{s.pinHash ? <Btn onClick={() => void tirarPin()}>Tirar o PIN</Btn> : <Btn variant="soft" onClick={() => void porPin()}>Definir PIN</Btn>}</div>
          <div className="pilha"><div className="row wrap">{cifrado ? <Btn onClick={() => void decifrarTudo()}>Tirar a cifra</Btn> : <Btn variant="soft" disabled={cifrando} onClick={() => void cifrarTudo()}>{cifrando ? 'Cifrando…' : 'Cifrar com senha'}</Btn>}</div><small className="muted">{cifrado ? 'Ligado: lançamentos, cópias diárias e fotos só abrem com a senha. Os lembretes já marcados ainda mostram o nome da conta, sem o valor.' : 'Opcional. O app pede a senha ao abrir.'}</small></div>
          {s.pinHash && <div className="field"><label htmlFor="aj-trava">Pedir o PIN de novo depois de</label><select id="aj-trava" className="select" value={s.travaEm ?? 2} onChange={e => setSettings({ travaEm: Number(e.target.value) })}><option value={0}>Sempre que sair do app</option><option value={1}>1 minuto fora</option><option value={2}>2 minutos fora</option><option value={5}>5 minutos fora</option><option value={15}>15 minutos fora</option><option value={60}>1 hora fora</option></select></div>}
          {nativo && <div className="pilha">{s.pinHash && leDigital && <label className="marca"><input type="checkbox" checked={!!s.digital} onChange={async e => { if (!e.target.checked) setSettings({ digital: undefined }); else if (await pedirDigital()) { setSettings({ digital: true }); toast('Digital ligada ✓') } }} />Entrar com a digital (o PIN continua valendo)</label>}
            <label className="marca"><input type="checkbox" checked={!!(s.esconder ?? s.pinHash)} onChange={e => setSettings({ esconder: e.target.checked })} />Esconder o conteúdo na lista de apps recentes</label></div>}
          <div className="field"><span className="rot">Valores na tela</span><Seg value={s.discreto ? 'off' : 'on'} onChange={v => setSettings({ discreto: v === 'off' })} options={[{ v: 'on', l: 'Mostrar' }, { v: 'off', l: 'Esconder' }]} /></div></Sec>
        <Sec id="dados" {...p} icon="💾" title="Backup e dados" sub={s.nuvemLigada ? 'cópia fora do aparelho ligada' : s.ultimoBackup ? `arquivo salvo em ${s.ultimoBackup.split('-').reverse().join('/')}` : 'só neste aparelho'}>
          <p className="muted">{bks[0] ? `A última cópia automática daqui é de ${new Date(bks[0].at).toLocaleDateString('pt-BR')}. ` : ''}Uma cópia por dia fica aqui no aparelho (as 7 últimas). Ela some se o app for apagado, então guarde também um arquivo fora daqui.</p>
          <div className="row wrap"><Btn variant="soft" onClick={() => void baixar()}>{comIcones('⬇ ')}Baixar backup</Btn><Btn onClick={() => { modoJuntar.current = false; arq.current?.click() }}>{comIcones('📂 ')}Abrir arquivo</Btn><Btn variant="ghost" onClick={() => { modoJuntar.current = true; arq.current?.click() }}>{comIcones('🔗 ')}Juntar com um arquivo</Btn><input ref={arq} type="file" accept=".json,.algibeira,.txt,application/json,application/octet-stream,text/plain" hidden aria-label="Arquivo de backup" onChange={e => void doArquivo(e.target.files?.[0])} /></div>
          <label className="marca"><input type="checkbox" checked={comSenha} onChange={e => setComSenha(e.target.checked)} />Pôr senha no arquivo baixado</label>
          <AjustePasta />
          {bks.length > 0 && <div>{bks.map(b => <div key={b.at} className="list-row"><span style={{ flex: 1 }}>{new Date(b.at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })} <small className="muted">· {b.data.lancamentos?.length ?? 0} lançamentos</small></span><Btn variant="sm" onClick={async () => { try { await usar(lerBackup(JSON.stringify(b.data)), 'desta cópia') } catch (e) { await avisar((e as Error).message) } }}>Voltar para esta</Btn></div>)}</div>}
          <div className="row"><Btn variant="ghost" style={{ color: 'var(--bad)' }} onClick={async () => { if (await confirmar('Apagar contas, lançamentos, listas, envelopes e investimentos? Eu guardo uma cópia antes, em Backup.', { ok: 'Apagar tudo', perigo: true })) { try { await makeBackup(data, true) } catch { await avisar('Não consegui guardar a cópia, então não apaguei nada. Baixe um backup primeiro.'); return } const v = vazio(); trocarTudo({ ...v, settings: { ...s, contaPadrao: undefined, exemplosVistos: true } }); setBks(await listBackups()); toast('Tudo limpo ✓') } }}>Começar do zero</Btn></div></Sec>
        {pc && <Sec id="pc" {...p} icon="🖥️" title="Programa do Windows" sub="widgets, atalho e abertura"><AjustesDoPC /></Sec>}
        <Sec id="nuvem" {...p} icon="🔁" title="Celular e PC" sub={nuvem.ligada ? nuvem.erro ? 'com problema' : 'sincronizando' : 'desligado'}><AjusteNuvem usar={usar} /></Sec>
        <Sec id="diag" {...p} icon="🩺" title="Versão e diagnóstico" sub={(VERSAO ? `versão ${VERSAO} · ` : '') + (erros.length ? `${erros.length} erros anotados` : 'nenhum erro anotado')}>{erros.length ? <div className="mono" style={{ maxHeight: 220, overflow: 'auto', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{relatorio()}</div> : <p className="muted">Nenhum erro anotado ✨</p>}
          {erros.length > 0 && <div className="row"><Btn variant="sm" onClick={() => navigator.clipboard.writeText(relatorio()).then(() => toast('Copiado'), () => toast('Não deu para copiar'))}>Copiar</Btn><Btn variant="sm ghost" onClick={() => { limparErros(); setErros([]) }}>Limpar</Btn></div>}</Sec>
      </div>
    </div>{!mob && <div className="aj-pane" ref={setPainel} />}</div>
  </Page>
}

/** três cores e o app calcula o resto */
function MeuTema() {
  const { data, setSettings } = useStore(), s = data.settings, t = s.temaMeu ?? TEMA_PADRAO, on = s.theme === 'meu', ruim = contraste(t.fundo, t.texto) < 4.5, fraco = !ruim && contraste(t.fundo, t.destaque) < 3
  const cor = (k: keyof typeof t, l: string) => <label className="meu-cor"><input type="color" value={t[k]} onChange={e => setSettings({ temaMeu: { ...t, [k]: e.target.value }, theme: 'meu', temaAuto: undefined })} />{l}</label>
  return <div className={`meu-tema ${on ? 'on' : ''}`}><b>{comIcones('🎨 ')}Meu tema</b>{cor('fundo', 'Fundo')}{cor('texto', 'Letras')}{cor('destaque', 'Destaque')}<Btn variant={on ? 'sm ghost' : 'sm soft'} disabled={on} onClick={() => setSettings({ theme: 'meu', temaMeu: t, temaAuto: undefined })}>{on ? 'Em uso' : 'Usar'}</Btn>
    {on && (ruim || fraco) && <small style={{ color: 'var(--warn)', flexBasis: '100%' }}>{ruim ? 'As letras estão parecidas com o fundo e vão ficar difíceis de ler.' : 'O destaque está parecido com o fundo.'}</small>}</div>
}
function AjustesDoPC() {
  const [x, setX] = useState<AjustesPC>(); useEffect(() => { void pc!.ajustes().then(setX) }, [])
  if (!x) return null
  const muda = (p: Parameters<NonNullable<typeof pc>['ajustes']>[0]) => void pc!.ajustes(p).then(setX)
  return <><span className="rot">Widgets na área de trabalho</span><div className="row wrap">{WIDGETS_PC.map(([t, l]) => { const on = x.widgets.includes(t); return <button key={t} className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => muda({ widget: t, on: !on })}>{l}</button> })}</div>
    <p className="muted">Arraste pelo topo para mudar de lugar. Com PIN, eles não mostram valores.</p>
    <label className="marca"><input type="checkbox" checked={x.comWindows} onChange={e => muda({ comWindows: e.target.checked })} />Abrir junto com o Windows</label>
    <label className="marca"><input type="checkbox" checked={x.bandeja} onChange={e => muda({ bandeja: e.target.checked })} />Ao fechar, ficar no ícone perto do relógio (os lembretes continuam)</label>
    <p className="muted"><b>Ctrl + Alt + G</b> abre um gasto novo de qualquer programa.</p></>
}
