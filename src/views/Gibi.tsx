import type { ReactNode } from 'react'
import { useStore } from '../lib/store'
import { Btn, Card, Icon, Page, Seg, useIsMobile } from '../components/ui'
import { AjustesCerebro } from '../components/AjustesCerebro'
import { Conversa } from '../components/Conversa'
import { Dobra } from '../components/Dobra'
import { Diversao } from '../components/Diversao'
import { useEditores } from '../components/editores'
import { GIBI_LEVELS, GibiFace, OutfitPreview, gibiDo, gibiLevel } from '../components/Gibi'
import { TROCADO_POR, itensLigados, itensVisiveis } from '../lib/niveis'
import { conquistas } from '../lib/conquistas'
import { TRUQUES } from '../lib/truques'
import { TOTAL_SEGREDOS, segredoDoTema, temSegredo } from '../lib/segredos'
import { simboloDoTema } from '../lib/ornatos'
import { TEMAS_ROUPA, temaDaRoupa } from '../lib/temasRoupa'
import { comIcones } from '../lib/comIcones'
import { lembrarDe, useLembrado } from '../lib/lembrar'
import { falar } from '../lib/aparelho'
import { irPara } from '../lib/nav'
import { play } from '../lib/sound'

/** Tela do Gibi: conversar de um lado, configurar do outro. */
export default function Gibi() {
  const [aba, setAba] = useLembrado<'conversa' | 'config'>('gibi.aba', 'conversa'), { abrir } = useEditores(), mob = useIsMobile()
  return <Page>
    <div className="head gibi-head"><div><h1>Gibi</h1><p>Entende pedidos do dia a dia, aprende com você e evolui com o uso.</p></div><div className="sp" />
      <button className="btn ghost sm" aria-label="Dançar" title="O Gibi dança a música deste tema" onClick={() => gibiDo('dance')}>{comIcones('💃')}<span className="gibi-danca-t"> Dançar</span></button>
      <button className="btn ghost sm" aria-label="Resumo e relatórios" title="Resumo e relatórios" onClick={() => abrir({ k: 'relatorios' })}>{comIcones('📤')}<span className="gibi-danca-t"> Relatórios</span></button>
      <Seg value={aba} onChange={setAba} options={[{ v: 'conversa', l: '💬 Conversa' }, { v: 'config', l: mob ? '⚙️ Configurar' : '⚙️ Configurar o Gibi' }]} /></div>
    {aba === 'config' ? <Configurar /> : <div className="ai"><Conversa configurar={() => setAba('config')} /><div className="ai-side scroll" tabIndex={0} role="region" aria-label="Sobre o Gibi"><Lado /></div></div>}
  </Page>
}

function Lado() {
  const { data, setSettings } = useStore(), s = data.settings, xp = s.gibiXp ?? 0, lv = gibiLevel(xp), cs = conquistas(data)
  const off = s.gibiItensOff ?? [], on = s.gibiItensOn ?? [], ligados = itensLigados(lv.n, off, on), visiveis = itensVisiveis(lv.n, off, on)
  const trocar = (id: string, ganhou: boolean) => { const a = on.filter(x => x !== id), b = off.filter(x => x !== id); setSettings(ligados.has(id) ? { gibiItensOn: a, gibiItensOff: ganhou ? [...b, id] : b } : { gibiItensOn: ganhou ? a : [...a, id], gibiItensOff: b }); play('pop') }
  const vestir = (roupa?: string) => { setSettings({ gibiRoupa: roupa }); play('pop'); gibiDo('spin') }
  const comTema = (roupa: string) => { const t = temaDaRoupa(roupa); if (t) { setSettings({ theme: t.id, gibiRoupa: roupa, temaAuto: undefined }); play('chime') } }
  const roupa = (id: string, o: string, nome: ReactNode, nota?: ReactNode) => { const t = temaDaRoupa(o); return <div key={id} className="ko-wrap"><button className={`gibi-outfit ${s.gibiRoupa === o ? 'on' : ''}`} aria-pressed={s.gibiRoupa === o} onClick={() => vestir(o)}><span className="ko-face"><OutfitPreview o={o} /></span><small>{nome}</small>{nota && <i>{nota}</i>}</button>
    {t && <button className={`ko-tema-b ${s.theme === t.id ? 'on' : ''}`} aria-label={`Usar o tema ${t.name}`} onClick={() => comTema(o)}>{comIcones('🎨 ')}{t.name}</button>}</div> }
  return <>
    <Card title={`Nível ${lv.n} · ${lv.name}`} sub={`${xp} ${xp === 1 ? 'ponto' : 'pontos'}`}><div className="gibi-lv"><GibiFace size={64} mood="happy" level={xp} /><div style={{ flex: 1 }}><div className="bar" style={{ margin: '6px 0' }}><i style={{ width: `${lv.pct}%`, background: 'var(--accent)' }} /></div><small className="muted">{lv.next ? `Faltam ${lv.next.xp - xp} pontos para ${lv.next.name} (ganha ${lv.next.item})` : 'Nível máximo! 🌟'}</small></div></div>
      <p className="muted" style={{ fontSize: 12.5, margin: '10px 0 0' }}>Ele ganha pontos quando vocês conversam, quando aprende uma frase e quando você anota, paga ou marca alguma coisa.</p></Card>
    <Dobra id="gibi.itens" titulo="🎀 Acessórios do Gibi" sub={`${ligados.size} em uso · tudo livre`}>
      <div className="row wrap" style={{ gap: 6 }}><small className="muted" style={{ flex: '1 1 160px' }}>Toque para pôr ou tirar, em qualquer nível.</small>
        {ligados.size > 0 ? <button className="btn sm ghost" onClick={() => setSettings({ gibiItensOn: [], gibiItensOff: GIBI_LEVELS.slice(1, lv.n).map(l => l.id) })}>Tirar todos</button> : lv.n > 1 && <button className="btn sm ghost" onClick={() => setSettings({ gibiItensOff: [] })}>Pôr os do nível</button>}</div>
      <ol className="gibi-trilha">{GIBI_LEVELS.slice(1).map((l, i) => { const tem = ligados.has(l.id), novo = GIBI_LEVELS.find(x => x.id === TROCADO_POR[l.id]); return <li key={l.id} className={tem ? 'ok' : 'off'}><button aria-pressed={tem} onClick={() => trocar(l.id, lv.n >= i + 2)}><span aria-hidden>{comIcones(l.icone)}</span><b>{l.item[0].toUpperCase() + l.item.slice(1)}</b><small>nível {i + 2} · {!tem ? 'pôr' : visiveis.has(l.id) ? 'em uso' : `trocado por ${novo?.item}`}</small></button></li> })}</ol></Dobra>
    <Dobra id="gibi.roupas" titulo="👗 Guarda-roupa do Gibi" sub="roupas e fantasias · tudo livre">
      <div className="gibi-ward"><button className={`gibi-outfit ${!s.gibiRoupa ? 'on' : ''}`} onClick={() => vestir(undefined)}><span className="ko-face"><OutfitPreview o="" /></span><small>Automático</small></button>
        <button className={`gibi-outfit ${s.gibiRoupa === 'nenhuma' ? 'on' : ''}`} onClick={() => vestir('nenhuma')}><span className="ko-face"><OutfitPreview o="nenhuma" /></span><small>Sem roupa</small></button>
        {cs.map(c => roupa(c.id, c.roupa, c.nome, c.ganhou ? 'conquista feita' : c.como))}</div>
      <b className="ko-sub">{comIcones('🎭 ')}Fantasias</b><div className="gibi-ward">{TEMAS_ROUPA.filter(t => t.fantasia).map(t => roupa(t.id, t.roupa, t.name))}</div>
      <b className="ko-sub">{comIcones('🔮 ')}Místicas</b><div className="gibi-ward">{TEMAS_ROUPA.filter(t => t.mistico).map(t => roupa(t.id, t.roupa, t.name))}</div></Dobra>
    <Diversao />
    <Truques />
  </>
}

/** Os gestos mágicos e a coleção de truques secretos, um por tema. */
function Truques() {
  const { data } = useStore(), vistos = (data.settings.gibiSegredos ?? []).filter(temSegredo)
  const faz = (a: Parameters<typeof gibiDo>[0]) => { document.querySelector('.ai-topo')?.scrollIntoView({ block: 'center' }); gibiDo(a) }
  return <Dobra id="gibi.truques" titulo="🪄 Truques do Gibi" sub={`${vistos.length} de ${TOTAL_SEGREDOS} secretos`}>
    <small className="muted">Toque para ver. Ele também faz sozinho de vez em quando.</small>
    <div className="truques">{TRUQUES.map(t => <button key={t.id} className="gibi-outfit" onClick={() => faz(t.id)}><span aria-hidden style={{ fontSize: 22 }}>{t.icone}</span><small>{t.nome}</small></button>)}</div>
    <b className="ko-sub">{comIcones('🤫 ')}Truque secreto</b><p className="muted" style={{ margin: '4px 0 8px', fontSize: 13 }}>Cada tema tem o seu. Segure o Gibi por 2 segundos para descobrir o deste.</p>
    {vistos.length > 0 && <div className="segredos">{vistos.map(id => <span key={id}><svg width="26" height="26" viewBox="-13 -13 26 26" aria-hidden dangerouslySetInnerHTML={{ __html: simboloDoTema(id) }} /><small>{segredoDoTema(id).nome}</small></span>)}</div>}</Dobra>
}
function Escolha<T extends string | undefined>({ nome, valor, opcoes, por }: { nome: string; valor: T; opcoes: [T, string][]; por: (v: T) => void }) {
  return <div className="row wrap" style={{ gap: 6 }} role="group" aria-label={nome}>{opcoes.map(([k, l]) => <button key={l} className={`chip ${valor === k ? 'on' : ''}`} aria-pressed={valor === k} onClick={() => por(k)}>{comIcones(l)}</button>)}</div>
}
function Memoria({ xs, tirar, vazio }: { xs: string[]; tirar: (i: number) => void; vazio: string }) {
  return xs.length ? <div>{xs.map((x, i) => <div key={i} className="list-row"><span style={{ flex: 1, fontSize: 13.5 }}>{x}</span><button className="btn ghost icon sm" aria-label={`Esquecer: ${x}`} onClick={() => tirar(i)}><Icon n="x" s={14} /></button></div>)}</div> : <p className="muted nota-p">{vazio}</p>
}
function Configurar() {
  const { data, setSettings } = useStore(), s = data.settings, fatos = s.gibiFatos ?? [], memorias = s.gibiMemorias ?? [], jeitos = s.gibiJeitos ?? [], sem = <T,>(xs: T[], i: number) => xs.filter((_, k) => k !== i), n = fatos.length + memorias.length + jeitos.length
  return <div className="ai-conf">
    <Card title="🧠 Cérebro"><AjustesCerebro /></Card>
    <Card title="💬 Jeito de responder"><div className="pilha"><Escolha nome="Tamanho da resposta" valor={s.gibiEstilo ?? 'normal'} por={v => setSettings({ gibiEstilo: v })} opcoes={[['curto', '⚡ Curtinho'], ['normal', 'Normal'], ['detalhado', '📖 Detalhado']]} />
      <small className="muted">Personalidade</small><Escolha nome="Personalidade" valor={s.gibiPersona} por={v => setSettings({ gibiPersona: v })} opcoes={[[undefined, 'De sempre'], ['animada', '🎉 Animada'], ['calma', '🍃 Calma'], ['direta', '🎯 Direta']]} /></div></Card>
    <Card title="🔊 Voz do Gibi" sub={s.gibiVoz ? 'ligada' : 'muda'}><div className="pilha"><Escolha nome="Voz" valor={s.gibiVoz ? 'sim' : 'nao'} por={v => setSettings({ gibiVoz: v === 'sim' || undefined })} opcoes={[['nao', 'Muda'], ['sim', 'Ler as respostas em voz alta']]} />
      {s.gibiVoz && <div><Btn variant="sm" onClick={() => void falar('Oi! Eu sou o Gibi. Vamos cuidar das moedinhas?')}>▶ Testar voz</Btn></div>}<small className="muted">Para conversar sem tocar em nada, use o microfone da conversa. Diga “tchau” para parar.</small></div></Card>
    <Card title="🔔 O Gibi avisa sozinho" sub={s.avisos ? `todo dia às ${s.avisos.hora}` : 'desligado'}><div className="pilha"><p className="muted" style={{ margin: 0 }}>Contas perto de vencer, cuidados da casa e compras com prazo.</p><div><Btn variant="sm soft" onClick={() => { lembrarDe('ajustes.abrir', 'lembretes'); irPara('ajustes') }}>{s.avisos ? 'Mudar os lembretes' : 'Ligar os lembretes'}</Btn></div></div></Card>
    <Card title="📌 O que o Gibi lembra" sub={n ? `${n} ${n === 1 ? 'anotação' : 'anotações'}` : undefined}>
      <small className="muted">Sobre você</small><Memoria xs={fatos} tirar={i => setSettings({ gibiFatos: sem(fatos, i) })} vazio="Diga na conversa: “lembre que o aluguel sobe em março”." />
      <small className="muted">Frases que ele aprendeu</small><Memoria xs={jeitos.map(j => `“${j.de}” é “${j.para}”`)} tirar={i => setSettings({ gibiJeitos: sem(jeitos, i) })} vazio="Quando ele não entende, toque na sugestão certa e ele aprende." />
      <small className="muted">Conversas anteriores</small><Memoria xs={memorias} tirar={i => setSettings({ gibiMemorias: sem(memorias, i) })} vazio="Ao começar uma conversa nova, um resumo da anterior fica aqui." /></Card>
  </div>
}
