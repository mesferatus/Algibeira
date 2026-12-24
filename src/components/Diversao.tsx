import { comIcones } from '../lib/comIcones'
import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import type { Desafio } from '../lib/types'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from './editores'
import { DESAFIOS, ENFEITES, LUGARES, cofre, comprarEnfeite, estadoDesafio, infoDesafio, juntou52, missoes, moedinhas, type Lugar } from '../lib/jogo'
import { conquistas } from '../lib/conquistas'
import { figurinha } from '../lib/desenho'
import { entregarBlob } from '../lib/nativo'
import { noEnvelope } from '../lib/contas'
import { fmt, today } from '../lib/date'
import { play } from '../lib/sound'
import { Barra } from './linhas'
import { Campo, CampoValor } from './campos'
import { confirmar } from './Dialogo'
import { GibiFace, gibiDo, type Mood } from './Gibi'
import { Jogo } from './Jogo'
import { Btn, Card, Modal, Seg } from './ui'

/** missões da semana, desafios, cofre, quarto, jogo e figurinhas: a coluna divertida da tela do Gibi */
export function Diversao() {
  const { data, setSettings, mudar, toast } = useStore(), { abrir } = useEditores(), brl = useBrl(), s = data.settings, ms = missoes(data), ds = s.desafios ?? [], c = cofre(data), saldo = moedinhas(data)
  const [loja, setLoja] = useState(false), [jogo, setJogo] = useState(false), [figs, setFigs] = useState(false), [novo52, setNovo52] = useState(false)
  const comecar = (t: Desafio['tipo']) => { if (t === 'semanas52') { setNovo52(true); return } setSettings({ desafios: [...ds.filter(x => x.tipo !== t), { tipo: t, inicio: today() }] }); toast(`${infoDesafio(t).nome}: valendo a partir de hoje!`); play('fanfare'); gibiDo('cheer') }
  const parar = async (t: Desafio['tipo']) => { if (await confirmar('Encerrar este desafio?', { ok: 'Encerrar' })) setSettings({ desafios: ds.filter(x => x.tipo !== t) }) }
  return <>
    <Card title="Missões da semana" sub={`${ms.filter(m => m.feito >= m.alvo).length} de ${ms.length}`}>{ms.map(m => <div key={m.id} className="missao"><span className="missao-i" aria-hidden>{comIcones(m.feito >= m.alvo ? '✅' : m.icone)}</span><span className="linha-t"><b>{m.nome}</b><Barra pct={m.feito / m.alvo * 100} cor="var(--accent)" /></span><small className="num">{m.feito}/{m.alvo}<br />+{m.pts}</small></div>)}<p className="muted nota-p">Trocam toda segunda. Os pontos entram sozinhos.</p></Card>
    <Card title="Desafios">{ds.map(x => { const i = infoDesafio(x.tipo), e = estadoDesafio(data, x), env = data.envelopes.find(y => y.id === x.envelopeId); return <div key={x.tipo} className="missao"><span className="missao-i" aria-hidden>{comIcones(e.acabou ? '🏅' : i.icone)}</span><span className="linha-t"><b>{i.nome}</b><small>{e.acabou ? 'Você conseguiu!' : e.quebrou ? `Parou em ${fmt(e.quebrou.data)}: ${e.quebrou.descricao}` : e.falta ? `${e.texto}: faltam ${brl(e.falta)}` : e.texto}</small><Barra pct={e.pct} cor={e.quebrou ? 'var(--warn)' : 'var(--ok)'} /></span>
      <span className="missao-b">{!e.acabou && !!e.falta && env && <button className="btn sm soft" onClick={() => abrir({ k: 'mover', e: env })}>Guardar</button>}{(e.quebrou || e.acabou) && <button className="btn sm soft" onClick={() => comecar(x.tipo)}>De novo</button>}<button className="btn sm ghost" aria-label={`Encerrar ${i.nome}`} onClick={() => void (e.acabou ? setSettings({ desafios: ds.filter(y => y !== x) }) : parar(x.tipo))}>✕</button></span></div> })}
      <div className="desafios">{DESAFIOS.filter(i => !ds.some(x => x.tipo === i.id)).map(i => <button key={i.id} className="desafio" onClick={() => comecar(i.id)}><span aria-hidden>{comIcones(i.icone)}</span><b>{i.nome}</b><small>{i.dica} · +{i.pts}</small></button>)}</div></Card>
    <Card title="Quarto do Gibi" sub={`🪙 ${saldo} para gastar`}><Quarto /><div className="row wrap" style={{ gap: 8, marginTop: 10 }}><Btn variant="sm soft" onClick={() => setLoja(true)}>{comIcones('🛍️ ')}Lojinha</Btn><Btn variant="sm ghost" onClick={() => setJogo(true)}>{comIcones('🎮 ')}Pega-moedas</Btn><Btn variant="sm ghost" onClick={() => setFigs(true)}>{comIcones('💬 ')}Figurinhas</Btn></div></Card>
    <Card title="Cofre" sub={c.metas ? `${Math.round(c.pct)}% das metas` : 'tudo que você guardou'}><Cofre pct={c.pct} /><div style={{ textAlign: 'center' }}><b className="num" style={{ fontSize: 20 }}>{brl(c.guardado)}</b><br /><small className="muted">{c.metas ? `em envelopes e investimentos · metas somam ${brl(c.metas)}` : 'em envelopes e investimentos'}</small></div></Card>
    <Jogo aberto={jogo} fechar={() => setJogo(false)} />
    <Figurinhas aberto={figs} fechar={() => setFigs(false)} />
    <Modal open={loja} onClose={() => setLoja(false)} title={`🛍️ Lojinha · 🪙 ${saldo}`}><Quarto /><p className="muted" style={{ margin: 0 }}>As moedinhas vêm dos pontos do Gibi. Gastar aqui não baixa o nível e não mexe no seu dinheiro.</p>
      {(Object.keys(LUGARES) as Lugar[]).map(l => <div key={l}><div className="qa-sec">{LUGARES[l]}</div><div className="loja">{ENFEITES.filter(e => e.lugar === l).map(e => { const tem = s.loja?.includes(e.id), usa = tem && s.quarto?.[l] === e.id; return <button key={e.id} className={`loja-i ${usa ? 'on' : ''}`} aria-pressed={tem ? usa : undefined} aria-label={tem ? `${e.nome}: ${usa ? 'tirar do quarto' : 'pôr no quarto'}` : `Comprar ${e.nome} por ${e.preco}`} onClick={() => { if (tem) setSettings({ quarto: { ...s.quarto, [l]: usa ? '' : e.id } }); else if (saldo < e.preco) toast(`Faltam ${e.preco - saldo} moedinhas`); else { mudar(d => comprarEnfeite(d, e.id)); play('coin'); gibiDo('tada'); toast(`${e.icone} ${e.nome} é do Gibi!`) } }}><span aria-hidden>{comIcones(e.icone)}</span><b>{e.nome}</b><small>{tem ? usa ? 'no quarto' : 'guardado' : `🪙 ${e.preco}`}</small></button> })}</div></div>)}</Modal>
    <Novo52 aberto={novo52} fechar={() => setNovo52(false)} />
  </>
}
function Quarto() {
  const { data } = useStore(), q = data.settings.quarto ?? {}, em = (l: Lugar) => ENFEITES.find(e => e.id === q[l] && data.settings.loja?.includes(e.id)), ganhas = conquistas(data).filter(c => c.ganhou).slice(-7)
  return <div className="quarto" role="img" aria-label={`Quarto do Gibi com ${(Object.keys(LUGARES) as Lugar[]).map(em).filter(Boolean).map(e => e!.nome).join(', ') || 'só a prateleira de troféus'}`}>
    <span className="q-janela">{em('janela')?.icone}</span><span className="q-parede">{em('parede')?.icone}</span><span className="q-prateleira">{ganhas.length ? ganhas.map(c => <i key={c.id} title={c.nome}>{comIcones(c.icone)}</i>) : <small>troféus aqui</small>}</span>
    <span className="q-mesa">{em('mesa')?.icone}</span><span className="q-chao">{em('chao')?.icone}</span><span className="q-bicho">{em('bicho')?.icone}</span><span className="q-gibi"><GibiFace size={78} mood="happy" level={data.settings.gibiXp} /></span></div>
}
/** cofrinho de vidro que enche de moedas */
function Cofre({ pct }: { pct: number }) {
  const n = Math.round(pct / 100 * 40)
  return <svg className="cofre" viewBox="0 0 160 130" role="img" aria-label={`Cofre ${Math.round(pct)}% cheio`}>
    {Array.from({ length: n }, (_, i) => { const l = Math.floor(i / 8), k = i % 8; return <motion.g key={i} initial={{ y: -90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: i * .025, type: 'spring', stiffness: 220, damping: 18 }}><circle cx={35 + k * 12.8 + (l % 2 ? 5 : -1)} cy={110 - l * 16} r="8" fill="#ffd36b" stroke="#b9822c" strokeWidth="1.6" /><path d={`M${35 + k * 12.8 + (l % 2 ? 5 : -1)} ${106 - l * 16}v8`} stroke="#b9822c" strokeWidth="1.8" strokeLinecap="round" /></motion.g> })}
    <path d="M42 14h76v10q18 6 18 26v54q0 18-18 18H42q-18 0-18-18V50q0-20 18-26z" fill="var(--text)" fillOpacity=".06" stroke="var(--muted)" strokeWidth="3" /><path d="M36 54v40" stroke="#fff" strokeOpacity=".5" strokeWidth="5" strokeLinecap="round" /><rect x="36" y="6" width="88" height="11" rx="5" fill="var(--accent)" /><rect x="68" y="9.500" width="24" height="4" rx="2" fill="var(--accent-ink)" /></svg>
}
function Novo52({ aberto, fechar }: { aberto: boolean; fechar: () => void }) {
  const { data, setSettings, toast } = useStore(), brl = useBrl(), [passo, setPasso] = useState(100), vivos = data.envelopes.filter(e => !e.arquivado), [env, setEnv] = useState(''), id = env || vivos[0]?.id || ''
  return <Modal open={aberto} onClose={fechar} title="🐷 52 semanas guardando" footer={<Btn variant="primary" disabled={!id || !passo} onClick={() => { setSettings({ desafios: [...(data.settings.desafios ?? []).filter(x => x.tipo !== 'semanas52'), { tipo: 'semanas52', inicio: today(), envelopeId: id, passo, base: Math.max(0, noEnvelope(data, id)) }] }); toast('Desafio começou! Guarde a primeira semana 🐷'); fechar() }}>Começar</Btn>}>
    <p className="muted" style={{ margin: 0 }}>Na primeira semana você guarda um pouquinho, e a cada semana aumenta o mesmo tanto.</p>
    <Campo rotulo="Na primeira semana">{i => <CampoValor id={i} valor={passo} onChange={setPasso} />}</Campo>
    {vivos.length ? <Campo rotulo="Guardar em qual envelope?">{i => <select id={i} className="select" value={id} onChange={e => setEnv(e.target.value)}>{vivos.map(e => <option key={e.id} value={e.id}>{e.nome}</option>)}</select>}</Campo> : <p className="muted">Crie um envelope primeiro, em Envelopes.</p>}
    {passo > 0 && <p style={{ margin: 0 }}>A última semana pede <b>{brl(passo * 52)}</b>, e no fim você tem <b>{brl(juntou52(passo, 52))}</b>.</p>}</Modal>
}
const FIGS: [Mood, string][] = [['happy', ''], ['love', 'te amo!'], ['wow', 'caiu o pix?'], ['sad', 'tô sem dinheiro'], ['brava', 'cadê meu dinheiro?'], ['sleep', 'só dia 5…'], ['happy', 'paguei tudo!'], ['think', 'fazendo as contas'], ['sonolenta', 'boleto de novo']]
function Figurinhas({ aberto, fechar }: { aberto: boolean; fechar: () => void }) {
  const { data, toast } = useStore(), [com, setCom] = useState<'sim' | 'nao'>('sim'), [indo, setIndo] = useState(-1), grade = useRef<HTMLDivElement>(null)
  const mandar = async (i: number) => { const svg = grade.current?.querySelectorAll<SVGSVGElement>('svg.gibi-face')[i]; if (!svg || indo >= 0) return; setIndo(i); try { await entregarBlob(`gibi-${i + 1}.png`, await figurinha(svg, com === 'sim' ? FIGS[i][1] : '')) } catch { toast('Não consegui criar a figurinha neste aparelho') } setIndo(-1) }
  return <Modal open={aberto} onClose={fechar} title="💬 Figurinhas do Gibi"><p className="muted" style={{ margin: 0 }}>Toque para compartilhar. Com a roupa e as cores que ele está usando agora. No WhatsApp, abra a imagem e escolha criar figurinha.</p>
    <Seg value={com} onChange={setCom} options={[{ v: 'sim', l: 'Com frase' }, { v: 'nao', l: 'Só o Gibi' }]} />
    <div className="figs" ref={grade}>{FIGS.map(([m, f], i) => <button key={i} className="fig" aria-label={`Compartilhar figurinha ${f || 'sorrindo'}`} disabled={indo >= 0} onClick={() => void mandar(i)}><GibiFace size={72} mood={m} level={data.settings.gibiXp} /><small>{com === 'sim' ? f || '\u00a0' : '\u00a0'}</small></button>)}</div></Modal>
}
