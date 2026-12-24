/* Janelas em volta de um gasto: separar em duas categorias, rachar com alguém, outra moeda e lixeira. */
import { useState } from 'react'
import { restaurar, useBrl, useStore } from '../lib/store'
import type { Colecao, Divida, Lancamento } from '../lib/types'
import { compartilharTexto } from '../lib/nativo'
import { brl as real } from '../lib/dinheiro'
import { fmt, iso, today } from '../lib/date'
import { uid } from '../lib/padrao'
import { Btn, Empty, Modal, plural } from './ui'
import { Campo, CampoValor, EscolheCategoria } from './campos'

type P = { aberto: boolean; fechar: () => void }
export function SepararGasto({ aberto, fechar, l }: P & { l: Lancamento }) {
  const { data, mudar } = useStore(), brl = useBrl(), [ps, setPs] = useState<{ valor: number; cat?: string }[]>([{ valor: 0 }]), tirado = ps.reduce((s, p) => s + p.valor, 0), resto = l.valor - tirado, cat = data.categorias.find(c => c.id === l.categoriaId)
  return <Modal open={aberto} onClose={fechar} title="Separar em categorias" footer={<Btn variant="primary" disabled={resto <= 0 || !tirado || ps.some(p => p.valor && !p.cat)} onClick={() => { mudar(d => ({ ...d, lancamentos: d.lancamentos.flatMap(x => x.id === l.id ? [{ ...x, valor: resto }, ...ps.filter(p => p.valor).map(p => ({ ...x, id: uid(), valor: p.valor, categoriaId: p.cat, fit: undefined }))] : [x]) }), 'Gasto separado ✓'); fechar() }}>Separar</Btn>}>
    <p className="muted" style={{ margin: 0 }}>{l.descricao}, {brl(l.valor)}. Quanto disso é de outra categoria?</p>
    {ps.map((p, i) => <div key={i} className="duas"><Campo rotulo="Valor">{id => <CampoValor id={id} autoFocus={!i} valor={p.valor} onChange={valor => setPs(ps.map((y, k) => k === i ? { ...y, valor } : y))} />}</Campo><Campo rotulo="Categoria">{id => <EscolheCategoria id={id} d={data} tipo="gasto" valor={p.cat} onChange={c => setPs(ps.map((y, k) => k === i ? { ...y, cat: c } : y))} />}</Campo></div>)}
    {ps.length < 5 && <button type="button" className="btn ghost sm" onClick={() => setPs([...ps, { valor: 0 }])}>+ Mais uma categoria</button>}
    <p className={resto <= 0 ? 'erro' : ''} style={{ margin: 0 }}>{resto <= 0 ? 'As partes passaram do valor do gasto.' : <>Fica <b>{brl(resto)}</b> em {cat ? `${cat.icone} ${cat.nome}` : 'sem categoria'}.</>}</p>
  </Modal>
}
export function Rachar({ aberto, fechar, l }: P & { l: Lancamento }) {
  const { data, mudar, toast } = useStore(), brl = useBrl(), antigos = [...new Set(data.dividas.filter(x => x.quem === 'outro').map(x => x.nome.split(':')[0]))].slice(0, 6), [nomes, setNomes] = useState(''), xs = nomes.split(',').map(x => x.trim()).filter(Boolean), parte = Math.floor(l.valor / (xs.length + 1)), [chave, setChave] = useState(data.settings.minhaChave ?? '')
  const { setSettings } = useStore()
  const ok = async () => {
    const agora = today(), novas: Divida[] = xs.map(n => ({ id: uid(), nome: `${n}: ${l.descricao}`, quem: 'outro', total: parte, inicio: agora })); setSettings({ minhaChave: chave.trim() || undefined })
    mudar(d => ({ ...d, dividas: [...d.dividas, ...novas] }), `${plural(xs.length, 'pessoa anotada', 'pessoas anotadas')} em Dinheiro, Contas, Dívidas`); fechar()
    const r = await compartilharTexto(`Oi! ${l.descricao} (${fmt(l.data)}) deu ${real(l.valor)}. A parte de cada um é ${real(parte)}.${chave.trim() ? `\nMeu Pix: ${chave.trim()}` : ''}`); if (r === 'copiado') toast('Mensagem copiada: é só colar na conversa')
  }
  return <Modal open={aberto} onClose={fechar} title="Rachar com alguém" footer={<Btn variant="primary" disabled={!xs.length} onClick={() => void ok()}>Anotar e cobrar</Btn>}>
    <p className="muted" style={{ margin: 0 }}>{l.descricao}, {brl(l.valor)}.</p>
    <Campo rotulo="Com quem? (separe os nomes por vírgula)">{id => <input id={id} className="input" autoFocus value={nomes} onChange={e => setNomes(e.target.value)} />}</Campo>
    {antigos.length > 0 && <div className="row wrap">{antigos.map(n => <button key={n} type="button" className="chip" onClick={() => setNomes([...xs.filter(x => x !== n), n].join(', '))}>+ {n}</button>)}</div>}
    <Campo rotulo="Seu Pix, para ir na mensagem (opcional)">{id => <input id={id} className="input" value={chave} onChange={e => setChave(e.target.value)} />}</Campo>
    {xs.length > 0 && <p style={{ margin: 0 }}>Cada um paga <b>{brl(parte)}</b>, contando você. Quando receberem, marque em Dinheiro, Contas, Dívidas.</p>}
  </Modal>
}
const MOEDAS: Record<string, string> = { USD: 'US$', EUR: '€', GBP: '£', ARS: 'AR$', CLP: 'CLP$', UYU: 'UY$', PYG: '₲' }
/** converte com a cotação que a pessoa digita (a do cartão ou da casa de câmbio, que é a que vale) */
export function OutraMoeda({ usar }: { usar: (centavos: number, texto: string) => void }) {
  const { data, setSettings } = useStore(), brl = useBrl(), [m, setM] = useState('USD'), [v, setV] = useState(0), [q, setQ] = useState(String(data.settings.cambio?.USD ?? '').replace('.', ',')), taxa = Number(q.replace(',', '.')) || 0, total = Math.round(v * taxa)
  return <div className="so-este" style={{ display: 'grid', gap: 10 }}><div className="duas"><Campo rotulo="Moeda">{id => <select id={id} className="select" value={m} onChange={e => { setM(e.target.value); setQ(String(data.settings.cambio?.[e.target.value] ?? '').replace('.', ',')) }}>{Object.entries(MOEDAS).map(([k, s]) => <option key={k} value={k}>{s} {k}</option>)}</select>}</Campo><Campo rotulo={`Valor em ${m}`}>{id => <CampoValor id={id} valor={v} onChange={setV} prefixo={MOEDAS[m]} />}</Campo></div>
    <Campo rotulo={`1 ${m} em reais`} dica="Use a cotação do seu cartão, já com IOF.">{id => <input id={id} className="input" inputMode="decimal" value={q} onChange={e => setQ(e.target.value.replace(/[^\d.,]/g, ''))} placeholder="ex.: 5,60" />}</Campo>
    <Btn variant="sm soft" disabled={!total} onClick={() => { setSettings({ cambio: { ...data.settings.cambio, [m]: taxa } }); usar(total, `${MOEDAS[m]} ${(v / 100).toFixed(2).replace('.', ',')} a R$ ${q}`) }}>Usar {total ? brl(total) : ''}</Btn></div>
}
const TIPO: Partial<Record<Colecao, string>> = { lancamentos: 'lançamento', compromissos: 'conta', envelopes: 'envelope', itens: 'item de compra', investimentos: 'investimento', fichas: 'registro', categorias: 'categoria', contas: 'conta do banco', habitos: 'hábito', cuidados: 'cuidado', dividas: 'dívida' }
export function Lixeira({ aberto, fechar }: P) {
  const { data, mudar } = useStore(), brl = useBrl(), xs = (data.lixeira ?? []).map(a => ({ a, v: a.itens.filter(i => TIPO[i.c]) })).filter(x => x.v.length)
  const nome = (x: object) => { const y = x as { nome?: string; descricao?: string; valor?: number }; return `${y.descricao ?? y.nome ?? ''}${y.valor ? ` · ${brl(y.valor)}` : ''}` }
  return <Modal open={aberto} onClose={fechar} title="Lixeira">
    <p className="muted" style={{ margin: 0 }}>O que você apagou nos últimos 30 dias, neste aparelho.</p>
    {!xs.length ? <Empty icon="check" text="Nada por aqui" /> : <div>{xs.slice(0, 60).map(({ a, v }) => <div key={a.at} className="list-row"><span style={{ flex: 1, minWidth: 0 }}><b>{nome(v[0].x)}</b><br /><small className="muted">{v.length > 1 ? `e mais ${v.length - 1} · ` : `${TIPO[v[0].c]} · `}apagado em {fmt(iso(new Date(a.at)))}</small></span><Btn variant="sm soft" onClick={() => mudar(d => restaurar(d, a), 'De volta ✓')}>Trazer de volta</Btn></div>)}</div>}
  </Modal>
}
