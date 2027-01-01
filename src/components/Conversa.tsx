/* Conversa com o Gibi: a mesma na janelinha flutuante e na tela inteira. */
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useBrl, useStore } from '../lib/store'
import { AJUDA, aplicar, chipsDaHora, conversar, descrever, pedidosPerto, type Acao, type Efeito, type Resposta } from '../lib/conversa'
import { conversaAtual, mudarConversa, useMsgs, type Msg } from '../lib/gibiConversa'
import { ensinar, esquecer, fatoDe, frequentes, guardarFato, mesmoAssunto, naPersona, noEstilo, novaLembranca, traduzir } from '../lib/aprender'
import { cerebroAtual, oQueUsou, perguntarAoCerebro } from '../lib/cerebro'
import { lerImagem, type Lido as LidoDaFoto } from '../lib/lerImagem'
import { linhasDoPdf } from '../lib/pdf'
import { decodificar } from '../lib/extrato'
import { adivinharCategoria } from '../lib/frase'
import { COLECOES, type Data } from '../lib/types'
import { comIcones } from '../lib/comIcones'
import { lembrarDe } from '../lib/lembrar'
import { logErro } from '../lib/diag'
import { today } from '../lib/date'
import { irPara } from '../lib/nav'
import { play } from '../lib/sound'
import { resumoFalado } from '../lib/resumo'
import { calar, falar as emVoz, ouvir, podeOuvir } from '../lib/aparelho'
import { soNumero } from '../lib/dinheiro'
import { useEditores } from './editores'
import { GibiBuddy, GibiFace, gibiDo, gibiLevel, type GibiAct, type Mood } from './Gibi'
import { Ic } from './Ic'
import { Btn, Icon, spring } from './ui'

const BRINCAR: GibiAct[] = ['hop', 'spin', 'wave', 'cheer', 'loop', 'heart']

/** negrito e listas simples */
function Texto({ t }: { t: string }) {
  const rico = (s: string): ReactNode => s.split(/\*\*(.+?)\*\*/g).map((p, i) => i % 2 ? <b key={i}>{p}</b> : <Fragment key={i}>{p}</Fragment>)
  const blocos: ReactNode[] = []; let itens: string[] = []
  const fecha = () => { if (itens.length) blocos.push(<ul key={blocos.length}>{itens.map((x, i) => <li key={i}>{rico(x)}</li>)}</ul>); itens = [] }
  for (const l of t.split('\n')) if (l.startsWith('- ')) itens.push(l.slice(2)); else { fecha(); blocos.push(<p key={blocos.length}>{rico(l)}</p>) }
  fecha(); return <div className="md">{blocos}</div>
}

/** a foto virou o quê? Um pedido para confirmar, ou uma explicação */
function daFoto(d: Data, l: LidoDaFoto, semLeitor: boolean): { texto: string; acoes?: Acao[] } {
  if (l && 'boleto' in l) return l.boleto.valor ? { texto: 'Achei um boleto. Cadastro e aviso antes de vencer?', acoes: [{ t: 'conta', c: { nome: 'Boleto', direcao: 'pagar', valor: l.boleto.valor, inicio: l.boleto.vence ?? today(), repete: 'unica', chave: l.boleto.linha } }] } : { texto: `Achei um boleto sem valor escrito. O número dele é:\n${l.boleto.linha}` }
  if (l && ('cupom' in l || 'nota' in l)) {
    const c = 'cupom' in l ? l.cupom : { valor: l.nota.valor, data: l.nota.data, descricao: '', link: l.nota.link }
    return c.valor ? { texto: 'Li o recibo. Confere se está certo:', acoes: [{ t: 'lancar', l: { tipo: 'gasto', valor: c.valor, data: c.data ?? today(), descricao: c.descricao || 'Compra', categoriaId: c.descricao ? adivinharCategoria(d, c.descricao, 'gasto', c.descricao) : undefined } }] } : { texto: 'É uma nota fiscal, mas o valor não vem no código. Me conte quanto foi, como “gastei 80 no mercado”.' }
  }
  if (l) { const nome = d.settings.produtos?.[l.ean]; return nome ? { texto: 'Conheço esse produto. Ponho na lista?', acoes: [{ t: 'item', lista: 'mercado', nome }] } : { texto: 'É um produto que eu ainda não conheço. Em Compras, toque em Código de barras e me diga o nome uma vez.' } }
  return { texto: semLeitor ? 'Aqui eu só leio foto de boleto, nota com código e produto. Para ler o que está escrito no recibo, use o app do Android.' : 'Não achei recibo, boleto nem código nessa foto. Tente mais perto, com luz e sem reflexo.' }
}
const ehExtrato = (f: File) => /\.(ofx|csv|pdf|tsv)$/i.test(f.name) || /pdf|csv|ofx/.test(f.type)
const ABERTA = /^(por ?que|porque|explica|escreve|escreva|resum|traduz|me ajuda|me conta|me ensina|d[aá] ideias?|sugere|sugira|o que voc[eê] acha|voc[eê] acha|compare|analis)/i

export function Conversa({ compacto, fechar, expandir, configurar }: { compacto?: boolean; fechar?: () => void; expandir?: () => void; configurar?: () => void }) {
  const { data, mudar, setSettings, toast, undo } = useStore(), brl = useBrl(), lista = useMsgs(), [texto, setTexto] = useState(''), [pensando, setPensando] = useState(false), [baixando, setBaixando] = useState(''), [humor, setHumor] = useState<Mood>('happy')
  const caixa = useRef<HTMLDivElement>(null), entrada = useRef<HTMLInputElement>(null), arq = useRef<HTMLInputElement>(null), s = data.settings, xp = s.gibiXp ?? 0, lv = gibiLevel(xp), vivo = useRef(data); vivo.current = data
  const espera = useRef<number>(), { abrir } = useEditores(), errou = useRef(''), aberto = useRef(true)
  const [arquivo, setArquivo] = useState<{ nome: string; texto: string }>(), [arrastando, setArrastando] = useState(false), [quantas, setQuantas] = useState(30), pulo = Math.max(0, lista.length - quantas)
  // conversa por voz: ouve, responde falando e volta a ouvir, sem tocar em nada
  const [voz, setVoz] = useState<'ouvindo' | 'falando' | null>(null), porVoz = useRef(false)
  useEffect(() => { aberto.current = true; return () => { aberto.current = false; porVoz.current = false; clearTimeout(espera.current); calar() } }, [])
  // rola só a caixa das mensagens; ao abrir, já começa no fim
  const abriu = useRef(false)
  useEffect(() => { const el = caixa.current; el?.scrollTo({ top: el.scrollHeight, behavior: abriu.current && !s.menosAnimacao ? 'smooth' : 'instant' }); abriu.current = true }, [lista, pensando, s.menosAnimacao])
  useEffect(() => { if (!fechar) return; const h = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.overlay')) fechar() }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h) }, [fechar])
  // conversa parada há mais de 6 horas: guarda um resumo dela para lembrar depois
  useEffect(() => { const ult = [...lista].reverse().find(m => m.at)?.at; if (ult && Date.now() - Date.parse(ult) > 6 * 36e5) { const n = novaLembranca(vivo.current, lista); if (n) setSettings(n) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const por = (m: Omit<Msg, 'at'>) => mudarConversa(xs => [...xs, { ...m, at: new Date().toISOString() }])
  const muda = (i: number, p: Partial<Msg>) => mudarConversa(xs => xs.map((x, k) => k === i ? { ...x, ...p } : x))
  const ganhar = (n: number) => { const a = vivo.current.settings.gibiXp ?? 0; setSettings({ gibiXp: a + n }); if (gibiLevel(a + n).n > gibiLevel(a).n) { play('fanfare'); gibiDo('loop'); toast(`🎉 O Gibi subiu para o nível ${gibiLevel(a + n).n} e ganhou ${gibiLevel(a + n).item}!`) } }
  const efeito = (e: Efeito) => {
    if (e.e === 'tema') setSettings({ theme: e.id, temaAuto: undefined }); else if (e.e === 'discreto') setSettings({ discreto: e.v })
    else if (e.e === 'recibo') window.dispatchEvent(new Event('algibeira:recibo')); else if (e.e === 'falar') void emVoz(resumoFalado(vivo.current, brl)); else if (e.e === 'danca') gibiDo('dance'); else if (e.e === 'truque') gibiDo(e.id); else if (e.e === 'ir') irPara(e.tela)
  }
  const pararVoz = () => { porVoz.current = false; setVoz(null); calar() }
  const escutar = async () => {
    if (!porVoz.current) return
    setVoz('ouvindo'); let t = ''; try { t = (await ouvir()).trim() } catch { toast('Não consegui ouvir neste aparelho') }
    if (!porVoz.current) return
    if (!t || /^(tchau|para(r)?|chega|encerra(r)?)\b/i.test(t)) { pararVoz(); return }
    setVoz('falando'); falar(t)
  }
  const dizer = (t: string) => { if (porVoz.current) { setVoz('falando'); void emVoz(t).then(escutar) } else if (vivo.current.settings.gibiVoz) void emVoz(t) }
  const responde = (r: Resposta, pergunta: string, extra: Partial<Msg> = {}) => {
    const t = r.texto === AJUDA ? r.texto : naPersona(noEstilo(r.texto, s.gibiEstilo), s.gibiPersona)
    setPensando(false); setHumor(r.naoEntendi ? 'wow' : r.carinho ? 'love' : 'happy'); por({ de: 'gibi', texto: t, acoes: r.acoes, sugestoes: r.sugestoes, pergunta: r.carinho ? undefined : pergunta, aprende: r.naoEntendi, ...extra })
    play('pop'); gibiDo(r.carinho ? 'heart' : r.naoEntendi ? 'shake' : 'hop'); if (r.efeito) efeito(r.efeito); if (r.efeito?.e !== 'falar') dizer(t)
  }
  /** o cérebro responde aos poucos; o que ele quiser fazer volta pelas regras e espera o "sim" */
  const pensar = async (pedido: string, r: Resposta) => {
    try {
      const antes = conversaAtual().filter(m => !m.escrevendo)
      const c = await perguntarAoCerebro(vivo.current, brl, { antes, arquivo, prog: p => setBaixando(p < 1 ? `Acordando… ${Math.round(p * 100)}%` : ''), aosPoucos: t => { setPensando(false); mudarConversa(xs => xs.at(-1)?.escrevendo ? [...xs.slice(0, -1), { ...xs.at(-1)!, texto: t }] : [...xs, { de: 'gibi', texto: t, escrevendo: true }]) } })
      mudarConversa(xs => xs.filter(m => !m.escrevendo)); setBaixando('')
      const f = c.fazer ? conversar(vivo.current, c.fazer, brl) : null
      if (f && !f.naoEntendi) { responde(f, pedido); ganhar(1); return }
      if (c.texto) { setPensando(false); setHumor('happy'); por({ de: 'gibi', texto: c.texto, pergunta: pedido, doCerebro: true, usou: oQueUsou(vivo.current, arquivo?.nome) }); play('pop'); dizer(c.texto); ganhar(1); return }
    } catch (e) { mudarConversa(xs => xs.filter(m => !m.escrevendo)); setBaixando(''); logErro('cérebro', e); toast('🧠 O cérebro não respondeu. Fui pelo jeito simples.') }
    responde(r, pedido)
  }
  const falar = (t: string, mostra = true) => {
    const pedido = t.trim(); if (!pedido || pensando) return
    setTexto(''); if (mostra) { play('send'); por({ de: 'eu', texto: pedido }) } setPensando(true); setHumor('think')
    espera.current = window.setTimeout(() => {
      const d = vivo.current, fato = fatoDe(pedido)
      if (fato) { setSettings({ gibiFatos: guardarFato(d.settings.gibiFatos, fato) }); responde({ texto: `Guardei na memória 🧠: “${fato}”.` }, pedido, { pergunta: undefined }); return }
      const r = conversar(d, traduzir(d.settings.gibiJeitos, pedido), brl)
      if (cerebroAtual() && !r.acoes?.length && !r.efeito && (r.naoEntendi || arquivo || ABERTA.test(pedido))) { void pensar(pedido, r); return }
      if (r.naoEntendi) { errou.current = pedido; responde(r, pedido); return }
      // a pessoa disse de outro jeito e agora deu certo: da próxima vez o primeiro jeito já serve
      const antigo = errou.current; errou.current = ''
      if (antigo && mesmoAssunto(antigo, pedido)) { setSettings({ gibiJeitos: ensinar(d.settings.gibiJeitos, antigo, pedido) }); ganhar(5); responde({ ...r, texto: `${r.texto}\nAprendi: quando você disser “${antigo}”, é isso.` }, pedido); return }
      responde(r, pedido); ganhar(1)
    }, 420)
  }
  /** tocou numa sugestão: se era resposta de um engano, ele aprende */
  const sugestao = (i: number, t: string) => { const m = lista[i]; if (m.aprende && m.pergunta) { errou.current = ''; setSettings({ gibiJeitos: ensinar(s.gibiJeitos, m.pergunta, t) }); muda(i, { sugestoes: undefined, texto: 'Anotado! 📝 Da próxima vez eu entendo.' }); ganhar(5); falar(t, false) } else falar(t) }
  const votar = (i: number, bom: boolean) => {
    const m = lista[i]; muda(i, { voto: bom ? 'bom' : 'ruim' }); if (bom) { play('pop'); gibiDo('heart'); return }
    setSettings({ gibiJeitos: esquecer(s.gibiJeitos, m.pergunta!) }); play('boing'); por({ de: 'gibi', texto: 'Desculpa! 🙈 O que você quis dizer? Eu aprendo na hora.', sugestoes: pedidosPerto(m.pergunta!), pergunta: m.pergunta, aprende: true })
  }
  const anexar = async (f: File) => {
    por({ de: 'eu', texto: ehExtrato(f) ? 'Mandei um arquivo' : 'Mandei uma foto', anexo: f.name }); setPensando(true); setHumor('think')
    try {
      if (f.type.startsWith('image/')) { const { lido, semLeitor } = await lerImagem(f); responde(daFoto(vivo.current, lido, semLeitor), '', { pergunta: undefined }) }
      else if (ehExtrato(f) || /^text\//.test(f.type)) {
        if (cerebroAtual()) try { setArquivo({ nome: f.name, texto: /\.pdf$/i.test(f.name) || /pdf/.test(f.type) ? (await linhasDoPdf(await f.arrayBuffer())).join('\n') : decodificar(await f.arrayBuffer()) }) } catch (e) { logErro('ler arquivo', e) }
        responde({ texto: ehExtrato(f) ? `Posso pôr no app os lançamentos deste arquivo. Você confere tudo antes.${cerebroAtual() ? ' Se preferir, pergunte sobre ele.' : ''}` : cerebroAtual() ? 'Li o arquivo. O que você quer saber?' : 'Para eu conversar sobre um texto, ligue o cérebro em Configurar o Gibi.' }, '', { pergunta: undefined, importar: ehExtrato(f) ? f : undefined })
      } else responde({ texto: 'Esse tipo de arquivo eu não leio. Mande uma foto, um PDF, um CSV ou um OFX.' }, '', { pergunta: undefined })
    } catch (e) { logErro('ler anexo', e); responde({ texto: 'Não consegui ler esse arquivo.' }, '', { pergunta: undefined }) }
  }
  const nova = () => { const n = novaLembranca(vivo.current, lista); if (n) setSettings(n); mudarConversa(() => []); setArquivo(undefined); errou.current = ''; play('whoosh'); gibiDo('spin'); toast(n ? '🧹 Conversa nova. Guardei um resumo da anterior.' : '🧹 Conversa nova') }
  const copiar = (t: string) => void navigator.clipboard?.writeText(t.replace(/\*\*/g, '')).then(() => toast('📋 Copiado'), () => toast('Não consegui copiar'))
  const fazer = (i: number) => {
    const m = lista[i], acoes = (m.acoes ?? []).filter((_, k) => !m.fora?.includes(k)); if (!acoes.length) return
    const n = mudar(d => aplicar(d, acoes)); muda(i, { feito: n, desfeito: false, resumo: acoes.map(a => descrever(n, a, x => x ? soNumero(x) : '0')).slice(0, 8) }); ganhar(3)
    const gastou = acoes.some(a => a.t === 'lancar' && a.l.tipo === 'gasto' || a.t === 'pagar'); gibiDo('cheer'); play(gastou ? 'coin' : 'chime'); navigator.vibrate?.(15)
  }
  const iguais = (a: Data) => COLECOES.every(c => a[c] === data[c]), chips = chipsDaHora(data), config = () => { if (configurar) configurar(); else { lembrarDe('gibi.aba', 'config'); expandir?.() } }
  return <div className={`ai-chat card ${compacto ? 'compacto' : ''} ${arrastando ? 'arrastando' : ''}`} onDragOver={e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setArrastando(true) } }} onDragLeave={e => { if (e.currentTarget === e.target) setArrastando(false) }} onDrop={e => { e.preventDefault(); setArrastando(false); const f = e.dataTransfer.files[0]; if (f) void anexar(f) }}>
    {arrastando && <div className="ai-solte"><span><Ic n="paperclip" /> Solte aqui a foto do recibo, o extrato ou a fatura</span></div>}
    <div className="ai-topo"><span className="ai-topo-gibi"><GibiBuddy size={50} chegaVoando mood={pensando ? 'think' : humor} level={xp} label="Brincar com o Gibi" onTap={() => gibiDo(BRINCAR[Math.floor(Math.random() * BRINCAR.length)])} /></span><div style={{ flex: 1 }}><b>Gibi</b><small>{pensando ? 'digitando…' : `online · nível ${lv.n}`}</small></div>
      {lista.length > 0 && <button className="btn ghost icon sm" onClick={nova} aria-label="Nova conversa" title="Nova conversa (o Gibi guarda um resumo desta)">{comIcones('🧹')}</button>}
      {expandir && <button className="btn ghost icon sm" onClick={expandir} aria-label="Abrir a tela do Gibi" title="Abrir a tela do Gibi">⤢</button>}
      <button className="btn ghost icon sm" onClick={config} aria-label="Ajustar o Gibi" title="Configurar o Gibi"><Ic n="settings" /></button>
      {fechar && <button className="btn ghost icon sm" onClick={fechar} aria-label="Fechar conversa" title="Fechar (Esc)">✕</button>}</div>
    <div className="ai-msgs scroll" ref={caixa} tabIndex={0} role="log" aria-label="Conversa">
      {!lista.length && <div className="ai-hello"><motion.div className="ai-hello-ico" initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14, delay: .3 }}>{comIcones('💬')}</motion.div>
        <b>Oi{s.userName ? `, ${s.userName.split(' ')[0]}` : ''}! Eu sou o Gibi.</b><span className="muted">Toque num atalho ou escreva do seu jeito.</span>
        <div className="ai-presets">{chips.slice(0, compacto ? 4 : 7).map((l, i) => <motion.button key={l} className="chip" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .05 + i * .04 }} whileTap={{ scale: .95 }} onClick={() => falar(l)}>{l}</motion.button>)}</div></div>}
      {pulo > 0 && <button className="btn ghost sm ai-antigas" onClick={() => setQuantas(q => q + 30)}>Ver mensagens anteriores ({pulo})</button>}
      <AnimatePresence initial={false}>{lista.slice(pulo).map((m, j) => { const i = pulo + j; return <motion.div key={i} className={`ai-msg ${m.de === 'eu' ? 'user' : 'assistant'}`} initial={{ opacity: 0, y: 8, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={spring}>
        {m.de === 'gibi' && <span className="ai-av"><GibiFace size={28} level={xp} /></span>}
        <div className="ai-col"><div className={`ai-bubble ${m.escrevendo ? 'escrevendo' : ''}`}>{m.de === 'gibi' ? <Texto t={m.texto} /> : m.texto}{m.anexo && <span className="ai-anexo"><Ic n="paperclip" /> {m.anexo}</span>}</div>
          {m.de === 'gibi' && !m.escrevendo && <div className="ai-ferr"><button onClick={() => copiar(m.texto)}><Ic n="clipboard-list" /> Copiar</button>
            {m.doCerebro && m.pergunta && <><button onClick={() => falar(`${m.pergunta} (responda bem mais curto)`)}><Ic n="zap" /> Mais curto</button><button onClick={() => falar(`${m.pergunta} (explique com mais detalhes)`)}><Ic n="book-open" /> Detalhar</button></>}
            {m.pergunta && !m.voto && !m.aprende && <><button onClick={() => votar(i, true)} aria-label="Acertou" title="Acertou"><Ic n="thumbs-up" /></button><button onClick={() => votar(i, false)} aria-label="Não era isso" title="Não era isso"><Ic n="thumbs-down" /></button></>}</div>}
          {m.usou && <details className="ai-usou"><summary><Ic n="info" /> O que o Gibi usou</summary>{m.usou}</details>}
          {m.importar && <Btn variant="sm primary" onClick={() => { abrir({ k: 'importar', arquivo: m.importar }); muda(i, { importar: undefined }) }}>Conferir e importar</Btn>}
          {m.aprende && !!m.sugestoes && !cerebroAtual() && <div className="ai-teach"><button className="chip" onClick={config}><Ic n="brain" /> Ligar o cérebro para conversar sobre tudo</button></div>}
          {!!m.sugestoes?.length && <div className="ai-teach">{m.sugestoes.map(x => <motion.button key={x} className="chip" whileTap={{ scale: .95 }} onClick={() => sugestao(i, x)}>{x}</motion.button>)}</div>}
          {!m.acoes?.length && !!m.resumo?.length && <div className="ai-acts done">{m.resumo.map(x => <span key={x} className="ai-act">{comIcones(s.discreto ? x.replace(/\d[\d.,]*/g, '••') : x)}</span>)}<small className="muted">{comIcones(m.desfeito ? '↩ Desfeito' : '✓ Feito')}</small></div>}
          {!!m.acoes?.length && <div className={`ai-acts ${m.feito ? 'done' : ''}`}>
            {m.acoes.map((a, k) => <label key={k} className="ai-act"><input type="checkbox" disabled={!!m.feito} checked={!m.fora?.includes(k)} onChange={e => muda(i, { fora: e.target.checked ? (m.fora ?? []).filter(x => x !== k) : [...(m.fora ?? []), k] })} /><span>{comIcones(descrever(m.feito ?? data, a, brl))}</span>{!m.feito && a.t === 'lancar' && <button type="button" className="btn ghost icon sm" aria-label="Mudar antes de anotar" title="Mudar antes de anotar" onClick={e => { e.preventDefault(); const { vezes: _v, ...l } = a.l; void _v; abrir({ k: 'lancar', detalhes: true, pre: l, vezes: a.l.vezes }); muda(i, { fora: [...(m.fora ?? []), k] }) }}>{comIcones('✎')}</button>}</label>)}
            {m.feito ? <div className="row muted" style={{ fontSize: 12, gap: 8 }}>{comIcones(m.desfeito ? '↩ Desfeito' : '✓ Feito')}{!m.desfeito && iguais(m.feito) && <button className="btn ghost sm" onClick={() => { if (undo()) { muda(i, { desfeito: true }); toast('↩ Desfeito') } }}>{comIcones('↩ ')}Desfazer</button>}</div>
              : <Btn variant="sm primary" disabled={(m.fora?.length ?? 0) >= m.acoes.length} onClick={() => fazer(i)}><Icon n="check" s={14} /> {m.acoes.length === 1 ? 'Sim, pode fazer' : 'Fazer as marcadas'}</Btn>}</div>}
        </div></motion.div> })}</AnimatePresence>
      {pensando && <div className="ai-msg assistant"><span className="ai-av"><GibiFace size={28} mood="think" level={xp} /></span><div className="ai-bubble ai-typing">{baixando ? <span style={{ fontSize: 12 }}>{baixando}</span> : <><i /><i /><i /></>}</div></div>}
    </div>
    {voz && <div className="conv-bar" role="status"><span className="conv-dot" /><span className={voz === 'falando' ? 'muted' : ''}>{voz === 'ouvindo' ? 'Ouvindo… fale com o Gibi' : 'Gibi respondendo…'}</span><button className="btn sm ghost" onClick={pararVoz}>Parar</button></div>}
    {arquivo && <div className="ai-anexo-pronto"><Ic n="paperclip" /> {arquivo.nome}<button type="button" onClick={() => setArquivo(undefined)} aria-label="Tirar o arquivo da conversa">✕</button></div>}
    {lista.length > 0 && !texto && !pensando && !voz && <div className="ai-sug-hora" aria-label="Sugestões">{[...new Set([...frequentes(lista, 1), ...chips])].slice(0, 3).map(l => <button key={l} type="button" className="chip" onClick={() => falar(l)}>{l}</button>)}</div>}
    <form className="ai-input" onSubmit={e => { e.preventDefault(); falar(texto) }}>
      <input ref={arq} type="file" hidden accept="image/*,.ofx,.csv,.pdf,.txt,application/pdf,text/csv,text/plain" aria-label="Arquivo para o Gibi" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void anexar(f) }} />
      <button type="button" className="btn ghost icon" onClick={() => arq.current?.click()} title="Mandar uma foto de recibo ou boleto, um extrato ou uma fatura" aria-label="Anexar arquivo"><Ic n="paperclip" /></button>
      <input ref={entrada} className="input" aria-label="Mensagem para o Gibi" placeholder={arquivo ? `Pergunte sobre ${arquivo.nome}…` : compacto || innerWidth < 600 ? 'Fale com o Gibi…' : 'Ex.: gastei 32,50 no mercado ontem'} value={texto} onChange={e => setTexto(e.target.value)} />
      <Btn variant="primary" type="submit" disabled={!texto.trim()}>Enviar</Btn>
      {podeOuvir() && <button type="button" className={`btn conv-btn ${voz ? 'on' : ''}`} aria-label={voz ? 'Parar a conversa por voz' : 'Conversar por voz'} title={voz ? 'Parar' : 'Conversar por voz, sem tocar em nada'} onClick={() => { if (voz) pararVoz(); else { porVoz.current = true; void escutar() } }}>{voz ? '■' : <Icon n="mic" s={18} />}</button>}
    </form>
  </div>
}
