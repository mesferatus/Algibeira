import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { createPortal } from 'react-dom'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from '../components/editores'
import { Btn, Page, Seg, useIsMobile } from '../components/ui'
import { Bolinha, EscolheConta, emArvore } from '../components/campos'
import { avisar, confirmar, perguntar } from '../components/Dialogo'
import { saldoConta } from '../lib/contas'
import { TIPOS_CONTA } from '../lib/nomes'
import { PASTAS, THEMES } from '../lib/temas'
import { hashPin } from '../lib/pin'
import { lerBackup, vazio } from '../lib/padrao'
import { listBackups, makeBackup, type Backup } from '../lib/backup'
import { lerErros, limparErros, relatorio } from '../lib/diag'
import { clicavel } from '../lib/clicavel'
import { today } from '../lib/date'
import type { Data } from '../lib/types'

type SecP = { aberta: string | null; abre: (v: string | null) => void; painel: HTMLElement | null }
function Sec({ id, icon, title, sub, aberta, abre, painel, children }: SecP & { id: string; icon: ReactNode; title: string; sub?: string; children: ReactNode }) {
  const on = aberta === id
  // PC: lista à esquerda e a seção à direita · celular: abre embaixo
  if (painel) return <div className={`sec aba ${on ? 'on' : ''}`}><button className="sec-h" onClick={() => abre(id)} aria-current={on || undefined}><span className="sec-i">{icon}</span><span className="sec-t"><b>{title}</b>{sub && <small>{sub}</small>}</span></button>{on && createPortal(<div className="sec-in"><h2 className="aj-tit">{icon} {title}</h2>{children}</div>, painel)}</div>
  return <div className={`sec ${on ? 'on' : ''}`}><button className="sec-h" onClick={() => abre(on ? null : id)} aria-expanded={on}><span className="sec-i">{icon}</span><span className="sec-t"><b>{title}</b>{sub && <small>{sub}</small>}</span><motion.span className="sec-c" animate={{ rotate: on ? 90 : 0 }} aria-hidden>›</motion.span></button>
    <AnimatePresence initial={false}>{on && <motion.div className="sec-b" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: .22 }}><div className="sec-in">{children}</div></motion.div>}</AnimatePresence></div>
}

export default function Ajustes() {
  const { data, setSettings, trocarTudo, toast } = useStore(), { abrir } = useEditores(), brl = useBrl(), s = data.settings, mob = useIsMobile()
  const [aberta, abre] = useState<string | null>(mob ? null : 'voce'), [painel, setPainel] = useState<HTMLElement | null>(null), [cats, setCats] = useState<'gasto' | 'entrada'>('gasto')
  const [bks, setBks] = useState<Backup[]>([]), [erros, setErros] = useState(lerErros), arq = useRef<HTMLInputElement>(null)
  useEffect(() => { void listBackups().then(setBks) }, [])
  const tema = THEMES.find(t => t.id === s.theme) ?? THEMES[0], p: SecP = { aberta, abre, painel: mob ? null : painel }
  const baixar = () => {
    // o PIN não vai no arquivo: ele é só deste aparelho
    const u = URL.createObjectURL(new Blob([JSON.stringify({ ...data, settings: { ...s, pinHash: undefined } })], { type: 'application/json' })), a = document.createElement('a')
    a.href = u; a.download = `algibeira-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); toast('Backup baixado. Guarde num lugar seguro: ele não tem senha.')
  }
  const usar = async (d: Data, de: string) => {
    if (!await confirmar(`Trocar tudo que está no app pelos dados ${de}?\n\n${d.lancamentos.length} lançamentos, ${d.contas.length} contas. Antes disso eu guardo uma cópia do que está aqui.`, { ok: 'Trocar' })) return
    try { await makeBackup(data, true) } catch { if (!await confirmar('Não consegui guardar a cópia do que está aqui. Trocar mesmo assim?', { ok: 'Trocar', perigo: true })) return }
    trocarTudo({ ...d, settings: { ...d.settings, onboarded: true, exemplosVistos: true, pinHash: s.pinHash, userName: d.settings.userName || s.userName } }); setBks(await listBackups()); toast('Dados trocados ✓')
  }
  const doArquivo = async (f?: File) => { if (!f) return; try { await usar(lerBackup(await f.text()), `do arquivo ${f.name}`) } catch (e) { await avisar((e as Error).message) } finally { if (arq.current) arq.current.value = '' } }
  const porPin = async () => {
    const a = await perguntar('Escolha um PIN de 4 a 8 números', { senha: true, inputMode: 'numeric' }); if (!a) return
    if (!/^\d{4,8}$/.test(a)) { await avisar('Use só números, de 4 a 8 dígitos'); return }
    if (await perguntar('Repita o PIN', { senha: true, inputMode: 'numeric' }) !== a) { await avisar('Os PINs não batem'); return }
    setSettings({ pinHash: await hashPin(a) }); toast('PIN ligado. Baixe um backup: sem o PIN, não dá para entrar.')
  }
  const tirarPin = async () => { const a = await perguntar('Digite o PIN atual para tirar', { senha: true, inputMode: 'numeric' }); if (a === null) return; if (await hashPin(a) === s.pinHash) { setSettings({ pinHash: undefined }); toast('PIN desligado') } else await avisar('PIN errado') }
  return <Page>
    <div className="head"><div><h1>Ajustes</h1><p>{mob ? 'Toque numa seção para abrir' : 'Escolha uma aba à esquerda'}</p></div></div>
    <div className={mob ? '' : 'aj'}><div className="settings-list">
      <div className="sec-group">
        <Sec id="voce" {...p} icon="👤" title="Você" sub={`${s.userName || 'Sem nome'} · sons ${s.sounds === false ? 'desligados' : 'ligados'}`}><div className="grid ajuste-grid">
          <div className="field"><label htmlFor="aj-nome">Seu nome</label><input id="aj-nome" className="input" value={s.userName} onChange={e => setSettings({ userName: e.target.value })} /></div>
          <div className="field"><span className="rot">Semana começa</span><Seg value={String(s.weekStart) as '0' | '1'} onChange={v => setSettings({ weekStart: Number(v) as 0 | 1 })} options={[{ v: '1', l: 'Segunda' }, { v: '0', l: 'Domingo' }]} /></div>
          <div className="field"><span className="rot">Sons</span><Seg value={s.sounds === false ? 'off' : 'on'} onChange={v => setSettings({ sounds: v === 'on' })} options={[{ v: 'on', l: 'Ligados' }, { v: 'off', l: 'Desligados' }]} /></div>
          <div className="field"><span className="rot">Animações</span><Seg value={s.menosAnimacao ? 'off' : 'on'} onChange={v => setSettings({ menosAnimacao: v === 'off' })} options={[{ v: 'on', l: 'Todas' }, { v: 'off', l: 'Menos' }]} /></div></div></Sec>
        <Sec id="tema" {...p} icon={<span className="sec-sw" style={{ background: `linear-gradient(135deg, ${tema.c[1]}, ${tema.c[2]})` }} />} title="Tema" sub={tema.name}>{PASTAS.map(g => <div key={g.id}><div className="qa-sec">{g.nome}</div><div className="themes">{g.temas.map(t => <button key={t.id} aria-pressed={s.theme === t.id} className={`tsw ${s.theme === t.id ? 'on' : ''}`} onClick={() => setSettings({ theme: t.id })}><div className="pv" style={{ background: t.c[0] }}><div style={{ background: t.c[1] }} /><div style={{ padding: 8, display: 'grid', gap: 5, alignContent: 'start' }}><i style={{ height: 6, width: '60%', borderRadius: 4, background: t.c[2] }} /><i style={{ height: 6, width: '80%', borderRadius: 4, background: t.c[1] }} /></div></div>{t.name}</button>)}</div></div>)}</Sec>
      </div>
      <div className="sec-group">
        <Sec id="contas" {...p} icon="🏦" title="Contas e cartões" sub={data.contas.filter(c => !c.arquivada).map(c => c.nome).join(', ')}>
          <div>{data.contas.map(c => { const v = saldoConta(data, c.id); return <div key={c.id} className="list-row linha"><div className="linha-c" {...clicavel(() => abrir({ k: 'conta', c }))}><Bolinha icone={c.icone} cor={c.cor} /><span className="linha-t"><b>{c.nome}</b><small>{TIPOS_CONTA[c.tipo].nome}{c.arquivada ? ' · arquivada' : ''}</small></span><b className="num">{c.tipo === 'cartao' ? (v < 0 ? `deve ${brl(-v)}` : brl(v)) : brl(v)}</b></div></div> })}</div>
          <div className="row wrap"><Btn variant="sm soft" onClick={() => abrir({ k: 'conta' })}>+ Conta ou cartão</Btn></div>
          <div className="field"><label htmlFor="aj-padrao">Conta que já vem escolhida nos lançamentos</label><EscolheConta id="aj-padrao" d={data} valor={s.contaPadrao} onChange={v => setSettings({ contaPadrao: v || undefined })} vazio="Automática" /></div></Sec>
        <Sec id="categorias" {...p} icon="🏷️" title="Categorias" sub={`${data.categorias.length} categorias`}><Seg value={cats} onChange={setCats} options={[{ v: 'gasto', l: 'Gastos' }, { v: 'entrada', l: 'Entradas' }]} />
          <div>{emArvore(data.categorias, cats).map(c => <div key={c.id} className="list-row linha" style={c.pai ? { paddingLeft: 28 } : undefined}><div className="linha-c" {...clicavel(() => abrir({ k: 'categoria', c }))}><Bolinha icone={c.icone} cor={c.cor} /><span className="linha-t"><b>{c.nome}</b></span>{c.orcamento ? <small className="muted">limite {brl(c.orcamento)}</small> : null}</div></div>)}</div>
          <div className="row"><Btn variant="sm soft" onClick={() => abrir({ k: 'categoria', tipo: cats })}>+ Categoria</Btn></div></Sec>
      </div>
      <div className="sec-group">
        <Sec id="privacidade" {...p} icon="🔒" title="Privacidade" sub={s.pinHash ? 'PIN ligado' : 'sem PIN'}><p className="muted">Nada sai deste aparelho: o app não tem servidor nem conta. O PIN tranca a tela, mas não cifra os dados guardados no navegador.</p>
          <div className="row wrap">{s.pinHash ? <Btn onClick={() => void tirarPin()}>Tirar o PIN</Btn> : <Btn variant="soft" onClick={() => void porPin()}>Definir PIN</Btn>}</div>
          <div className="field"><span className="rot">Valores na tela</span><Seg value={s.discreto ? 'off' : 'on'} onChange={v => setSettings({ discreto: v === 'off' })} options={[{ v: 'on', l: 'Mostrar' }, { v: 'off', l: 'Esconder' }]} /></div></Sec>
        <Sec id="dados" {...p} icon="💾" title="Backup e dados" sub={bks[0] ? `última cópia ${new Date(bks[0].at).toLocaleDateString('pt-BR')}` : 'cópia automática todo dia'}>
          <p className="muted">Uma cópia por dia fica aqui no aparelho (as 7 últimas). Se você limpar o navegador ela some junto, então baixe um arquivo de vez em quando.</p>
          <div className="row wrap"><Btn variant="soft" onClick={baixar}>⬇ Baixar backup</Btn><Btn onClick={() => arq.current?.click()}>📂 Abrir arquivo</Btn><input ref={arq} type="file" accept=".json,application/json" hidden aria-label="Arquivo de backup" onChange={e => void doArquivo(e.target.files?.[0])} /></div>
          {bks.length > 0 && <div>{bks.map(b => <div key={b.at} className="list-row"><span style={{ flex: 1 }}>{new Date(b.at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })} <small className="muted">· {b.data.lancamentos?.length ?? 0} lançamentos</small></span><Btn variant="sm" onClick={async () => { try { await usar(lerBackup(JSON.stringify(b.data)), 'desta cópia') } catch (e) { await avisar((e as Error).message) } }}>Voltar para esta</Btn></div>)}</div>}
          <div className="row"><Btn variant="ghost" style={{ color: 'var(--bad)' }} onClick={async () => { if (await confirmar('Apagar contas, lançamentos, listas, envelopes e investimentos? Eu guardo uma cópia antes, em Backup.', { ok: 'Apagar tudo', perigo: true })) { try { await makeBackup(data, true) } catch { await avisar('Não consegui guardar a cópia, então não apaguei nada. Baixe um backup primeiro.'); return } const v = vazio(); trocarTudo({ ...v, settings: { ...s, contaPadrao: undefined, exemplosVistos: true } }); setBks(await listBackups()); toast('Tudo limpo ✓') } }}>Começar do zero</Btn></div></Sec>
        <Sec id="diag" {...p} icon="🩺" title="Diagnóstico" sub={erros.length ? `${erros.length} erros anotados` : 'nenhum erro anotado'}>{erros.length ? <div className="mono" style={{ maxHeight: 220, overflow: 'auto', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{relatorio()}</div> : <p className="muted">Nenhum erro anotado ✨</p>}
          {erros.length > 0 && <div className="row"><Btn variant="sm" onClick={() => navigator.clipboard.writeText(relatorio()).then(() => toast('Copiado'), () => toast('Não deu para copiar'))}>Copiar</Btn><Btn variant="sm ghost" onClick={() => { limparErros(); setErros([]) }}>Limpar</Btn></div>}</Sec>
      </div>
    </div>{!mob && <div className="aj-pane" ref={setPainel} />}</div>
  </Page>
}
