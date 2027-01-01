import { comIcones } from '../lib/comIcones'
import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { ItemCompra, Lista } from '../lib/types'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from '../components/editores'
import { Btn, Card, DoneToggle, Empty, Icon, Page, Seg } from '../components/ui'
import { Barra, quando } from '../components/linhas'
import { compraDe, conhecidos, esfriando, lerItem, norm, secaoDe, secaoPara, secoesDe, separarLista, sugestoes, totalLista, ultimaCompra } from '../lib/mercado'
import { FERRAMENTAS } from '../components/Mercado'
import { CampoValor } from '../components/campos'
import { uid } from '../lib/padrao'
import { emHoras } from '../lib/jogo'
import { livreAgora, noEnvelope } from '../lib/contas'
import { daysBetween, today } from '../lib/date'
import { telaAcesa } from '../lib/aparelho'
import { clicavel } from '../lib/clicavel'
import { play } from '../lib/sound'

const LISTAS: { v: Lista; l: string; vazio: string; dica: string }[] = [
  { v: 'mercado', l: 'Mercado', vazio: 'Lista vazia. Escreva o que falta aí em cima', dica: 'ex.: 2 kg batata' },
  { v: 'urgentes', l: 'Urgentes', vazio: 'Nada urgente para comprar', dica: 'ex.: Lâmpada da cozinha' },
  { v: 'desejos', l: 'Desejos', vazio: 'Anote o que você quer e deixe esfriar 30 dias', dica: 'ex.: Fone sem fio' },
]
/** item no carrinho: dá para pôr o preço ali mesmo */
function Preco({ i }: { i: ItemCompra }) {
  const { salvar } = useStore(), [v, setV] = useState(i.preco ?? 0)
  return <span className="preco-l" onBlur={() => { if (v !== (i.preco ?? 0)) salvar('itens', { ...i, preco: v || undefined }) }}><CampoValor rotulo={`Preço de ${i.nome}`} valor={v} onChange={setV} /></span>
}
const PESO = { alta: 0, media: 1, baixa: 2 }
export default function Compras() {
  const { data, salvar, mudar, toast } = useStore(), { abrir } = useEditores(), brl = useBrl()
  const [aba, setAba] = useState<Lista>(() => { try { return (localStorage.getItem('algibeira:lista') as Lista) || 'mercado' } catch { return 'mercado' } }), [txt, setTxt] = useState(''), [extras, setExtras] = useState(false)
  useEffect(() => { try { localStorage.setItem('algibeira:lista', aba) } catch { /* sem acesso */ } }, [aba])
  useEffect(() => { const h = () => abrir({ k: 'item', lista: aba }); window.addEventListener('algibeira:novo-item', h); return () => window.removeEventListener('algibeira:novo-item', h) }, [aba, abrir])
  // mercado aberto com itens: a tela não apaga no meio da compra
  const comprando = aba === 'mercado' && data.itens.some(i => i.lista === 'mercado' && !i.feito)
  useEffect(() => { telaAcesa(comprando); return () => telaAcesa(false) }, [comprando])
  const secoes = secoesDe(data.settings.secoes), livre = useMemo(() => livreAgora(data).livre, [data])
  const info = LISTAS.find(l => l.v === aba)!, itens = data.itens.filter(i => i.lista === aba), feitos = itens.filter(i => i.feito), sug = aba === 'mercado' ? sugestoes(data.compras, data.itens) : []
  const por = (t: string) => {
    const x = lerItem(t); if (!x.nome) return
    if (itens.some(i => norm(i.nome) === norm(x.nome))) { toast(`${x.nome} já está na lista`); return }
    salvar('itens', { ...x, lista: aba, criadoEm: new Date().toISOString(), ...(aba === 'mercado' ? { secao: secaoPara(data.compras, x.nome), preco: ultimaCompra(data.compras, x.nome)?.preco } : {}) }); setTxt(''); play('pop')
  }
  const marcar = (i: ItemCompra) => mudar(d => ({ ...d, itens: d.itens.map(x => x.id === i.id ? { ...x, feito: !x.feito } : x) }))
  const mover = (i: ItemCompra, para: Lista) => mudar(d => ({ ...d, itens: d.itens.map(x => x.id === i.id ? { ...x, lista: para, feito: false, secao: para === 'mercado' ? x.secao ?? secaoDe(x.nome) : x.secao } : x) }), `${i.nome} foi para ${LISTAS.find(l => l.v === para)!.l} ✓`)
  const comprar = (i: ItemCompra) => abrir({ k: 'lancar', item: i, pre: compraDe(data, i) })
  const Mover = ({ i }: { i: ItemCompra }) => <select className="mover" aria-label={`Mover ${i.nome}`} value="" onChange={e => mover(i, e.target.value as Lista)}><option value="" disabled>{'⇄'}</option>{LISTAS.filter(l => l.v !== i.lista).map(l => <option key={l.v} value={l.v}>Mover para {l.l}</option>)}</select>
  return <Page>
    <div className="head"><div><h1>Compras</h1><p>{aba === 'mercado' ? 'Marque enquanto coloca no carrinho' : aba === 'urgentes' ? 'O que não dá para esperar' : 'O que eu quero, sem pressa'}</p></div>
      <Seg value={aba} onChange={setAba} options={LISTAS.map(l => { const n = data.itens.filter(i => i.lista === l.v && !i.feito).length; return { v: l.v, l: n ? `${l.l} ${n}` : l.l } })} /></div>
    <div className="estreita">
      <form className="row novo-item" onSubmit={e => { e.preventDefault(); por(txt) }}><input className="input" aria-label={`Adicionar em ${info.l}`} placeholder={info.dica} value={txt} onChange={e => setTxt(e.target.value)} enterKeyHint="done" list="conhecidos" onPaste={e => { const t = e.clipboardData.getData('text'); if (t.split(/\r?\n/).filter(x => x.trim()).length < 2) return; e.preventDefault(); const xs = separarLista(t).map(lerItem).filter(x => !itens.some(i => norm(i.nome) === norm(x.nome))), agora = new Date().toISOString(); mudar(d => ({ ...d, itens: [...d.itens, ...xs.map(x => ({ ...x, id: uid(), lista: aba, criadoEm: agora, ...(aba === 'mercado' ? { secao: secaoPara(d.compras, x.nome), preco: ultimaCompra(d.compras, x.nome)?.preco } : {}) }))] }), `${xs.length} itens entraram na lista ✓`) }} /><datalist id="conhecidos">{conhecidos(data.compras).slice(0, 80).map(n => <option key={n} value={n}>{(p => p ? brl(p) : undefined)(ultimaCompra(data.compras, n)?.preco)}</option>)}</datalist><Btn variant="primary icon" type="submit" aria-label="Adicionar"><Icon n="plus" /></Btn><Btn variant="soft icon" type="button" aria-label="Mais opções da lista" aria-expanded={extras} onClick={() => setExtras(!extras)}>⋯</Btn></form>
      {extras && <div className="row wrap">{aba === 'mercado' && <button className="chip" onClick={() => abrir({ k: 'camera', para: 'produto' })}>{comIcones('📷 ')}Código de barras</button>}{aba === 'mercado' && FERRAMENTAS.map(f => <button key={f.v} className="chip" onClick={() => abrir({ k: 'mercado', q: f.v })}>{comIcones(f.l)}</button>)}<button className="chip" onClick={() => abrir({ k: 'colar', lista: aba })}>{comIcones('📋 ')}Colar uma lista</button>{aba === 'mercado' && <button className="chip" onClick={() => abrir({ k: 'secoes' })}>Ordenar seções</button>}</div>}
      {sug.length > 0 && <div className="row wrap sug"><small className="muted">Acabando:</small>{sug.map(s => <button key={s.nome} className="chip" title={`Você compra a cada ${s.cada} dias; faz ${s.faz}`} onClick={() => por(s.nome)}>+ {s.nome}</button>)}</div>}
      {!itens.length ? <Card><Empty icon="sacola" text={info.vazio} /></Card>
        : aba === 'mercado' ? <>{secoes.map(s => ({ s, xs: itens.filter(i => (secoes.some(x => x.nome === i.secao) ? i.secao : 'Outros') === s.nome).sort((a, b) => Number(!!a.feito) - Number(!!b.feito)) })).filter(g => g.xs.length).map(({ s, xs }) => <Card key={s.nome} title={`${s.icone} ${s.nome}`} sub={`${xs.filter(i => i.feito).length}/${xs.length}`}><AnimatePresence initial={false}>{xs.map(i => <motion.div layout="position" key={i.id} exit={{ opacity: 0 }} className={`list-row item ${i.feito ? 'feito' : ''}`}>
          <DoneToggle done={!!i.feito} nome={i.nome} onToggle={() => marcar(i)} /><span className="linha-t" {...clicavel(() => abrir({ k: 'item', lista: aba, i }))}><b>{i.nome}</b>{(i.qtd || i.preco && (i.qtd ?? 1) !== 1) && <small>{[i.qtd && `${String(i.qtd).replace('.', ',')} ${i.un ?? 'un'}`, i.preco && (i.qtd ?? 1) !== 1 && `${brl(i.preco)} cada`].filter(Boolean).join(' · ')}</small>}</span>
          {i.feito ? <Preco i={i} /> : !!i.preco && <span className="mono muted">{brl(totalLista([i]))}</span>}<Mover i={i} /></motion.div>)}</AnimatePresence></Card>)}
          <div className="total-barra"><span><small className="muted">{feitos.length} de {itens.length} no carrinho</small><b>{brl(totalLista(feitos))}</b><small className="muted">de {brl(totalLista(itens))}</small></span><Btn variant="primary" disabled={!feitos.length} onClick={() => abrir({ k: 'terminar' })}>Terminar compra</Btn></div></>
          : <Card>{[...itens].sort((a, b) => aba === 'urgentes' ? (a.prazo ?? '9').localeCompare(b.prazo ?? '9') : PESO[a.prioridade ?? 'media'] - PESO[b.prioridade ?? 'media']).map(i => { const frio = esfriando(i), env = data.envelopes.find(e => e.id === i.envelopeId), tem = env ? Math.max(0, noEnvelope(data, env.id)) : 0, parte = !env && aba === 'desejos' && i.preco && livre > 0 ? Math.round(i.preco / livre * 100) : 0, logo = i.prazo && daysBetween(today(), i.prazo) <= 1
            return <div key={i.id} className="list-row item"><span className="linha-t" {...clicavel(() => abrir({ k: 'item', lista: aba, i }))}><b>{i.nome}</b><small style={{ color: logo ? 'var(--warn)' : undefined }}>{[i.preco && brl(i.preco), aba === 'urgentes' ? i.prazo && `até ${quando(i.prazo).replace('venceu', 'era')}` : frio ? `esfriando: ${frio} ${frio === 1 ? 'dia' : 'dias'}` : 'já faz 30 dias. Ainda quer?', aba === 'desejos' && i.preco && emHoras(data, i.preco), parte ? parte > 100 ? 'passa do seu dinheiro livre' : `${parte}% do seu dinheiro livre` : '', aba === 'desejos' && i.prioridade === 'alta' && 'prioridade alta'].filter(Boolean).join(' · ')}</small>
              {env && i.preco && <><Barra pct={(tem / i.preco) * 100} cor={env.cor} /><small>{tem >= i.preco ? `já dá para comprar` : `${env.icone} faltam ${brl(i.preco - tem)}`}</small></>}</span>
              {i.link && /^https?:\/\//i.test(i.link) && <a className="btn sm ghost icon" href={i.link} target="_blank" rel="noreferrer" aria-label={`Abrir a loja de ${i.nome}`}>{comIcones('↗')}</a>}<Mover i={i} /><button className="btn sm soft" aria-label={`Comprei ${i.nome}`} onClick={() => comprar(i)}>Comprei</button></div> })}</Card>}
    </div>
  </Page>
}
