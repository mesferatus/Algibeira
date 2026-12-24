import { comIcones } from '../lib/comIcones'
import { useState } from 'react'
import type { Ficha } from '../lib/types'
import { useBrl, useStore } from '../lib/store'
import { MODELOS, compararMercados, despensa, estadoDe, inflacao, porNaLista, precoPor } from '../lib/despensa'
import { fichasDe } from '../lib/fichas'
import { separarLista } from '../lib/mercado'
import { mais } from '../lib/contas'
import { WD, fmt, parse, today } from '../lib/date'
import { useLembrado } from '../lib/lembrar'
import { pct } from '../lib/dinheiro'
import { Btn, Modal, Seg, plural } from './ui'
import { Campo, CampoValor } from './campos'
import { confirmar } from './Dialogo'

type P = { aberto: boolean; fechar: () => void }
export type Ferramenta = 'despensa' | 'modelos' | 'cardapio' | 'precos'
export const FERRAMENTAS: { v: Ferramenta; l: string }[] = [{ v: 'despensa', l: '🥫 Despensa' }, { v: 'modelos', l: '📝 Modelos' }, { v: 'cardapio', l: '🍽️ Cardápio' }, { v: 'precos', l: '⚖️ Preços' }]
const UNS = ['un', 'kg', 'g', 'l', 'ml', 'pct', 'cx', 'dz'], n2 = (v: number) => String(Math.round(v * 100) / 100).replace('.', ',')
const Uns = ({ v, on, r }: { v: string; on: (u: string) => void; r: string }) => <select className="select" aria-label={r} value={v} onChange={e => on(e.target.value)}>{UNS.map(u => <option key={u}>{u}</option>)}</select>

export function MercadoMais({ aberto, fechar, q }: P & { q: Ferramenta }) {
  const [v, setV] = useState(q)
  return <Modal open={aberto} onClose={fechar} title={FERRAMENTAS.find(f => f.v === v)!.l}><Seg value={v} onChange={setV} options={FERRAMENTAS.map(f => ({ v: f.v, l: f.l.replace(/^\S+ /, '') }))} />{v === 'despensa' ? <Despensa /> : v === 'modelos' ? <Modelos /> : v === 'cardapio' ? <Cardapio /> : <Precos />}</Modal>
}

function Despensa() {
  const { data, salvar, mudar, apagar, setSettings } = useStore(), hoje = today(), xs = despensa(data), [nome, setNome] = useState(''), [ed, setEd] = useState<Ficha | null>(null), fim = xs.filter(f => estadoDe(f) === 'fim')
  const qtd = (f: Ficha, p: number) => mudar(d => ({ ...d, fichas: d.fichas.map(x => x.id === f.id ? { ...x, qtd: Math.max(0, Math.round(((x.qtd ?? 0) + p) * 1000) / 1000) } : x) }))
  const passo = (f: Ficha) => f.un === 'g' || f.un === 'ml' ? 100 : f.un === 'kg' || f.un === 'l' ? .5 : 1
  if (ed) return <><Campo rotulo="Produto">{id => <input id={id} className="input" value={ed.nome} onChange={e => setEd({ ...ed, nome: e.target.value })} />}</Campo>
    <div className="duas"><Campo rotulo="Tem quanto">{id => <input id={id} className="input" type="number" min={0} step="any" inputMode="decimal" value={ed.qtd ?? ''} onChange={e => setEd({ ...ed, qtd: Number(e.target.value) || 0 })} />}</Campo><div className="field"><span className="rot">Unidade</span><Uns r="Unidade" v={ed.un ?? 'un'} on={un => setEd({ ...ed, un })} /></div></div>
    <div className="duas"><Campo rotulo="Avisar com" dica="Vai para “acabando”.">{id => <input id={id} className="input" type="number" min={0} step="any" inputMode="decimal" value={ed.min ?? ''} placeholder="0" onChange={e => setEd({ ...ed, min: Number(e.target.value) || undefined })} />}</Campo><Campo rotulo="Validade">{id => <input id={id} className="input" type="date" value={ed.ate ?? ''} onChange={e => setEd({ ...ed, ate: e.target.value || undefined })} />}</Campo></div>
    <div className="row"><Btn variant="ghost" style={{ marginRight: 'auto', color: 'var(--bad)' }} onClick={() => { apagar('fichas', ed.id, `${ed.nome} saiu da despensa`); setEd(null) }}>Apagar</Btn><Btn variant="ghost" onClick={() => setEd(null)}>Voltar</Btn><Btn variant="primary" disabled={!ed.nome.trim()} onClick={() => { mudar(d => ({ ...d, fichas: d.fichas.map(x => x.id === ed.id ? { ...ed, nome: ed.nome.trim() } : x) })); setEd(null) }}>Salvar</Btn></div></>
  return <><label className="marca"><input type="checkbox" checked={!!data.settings.despensa} onChange={e => setSettings({ despensa: e.target.checked })} /> Guardar aqui o que eu comprar no mercado</label>
    <form className="row novo-item" onSubmit={e => { e.preventDefault(); if (nome.trim()) { for (const x of separarLista(nome)) { const m = /^(\d+(?:[.,]\d+)?)\s*(kg|g|l|ml|un|cx|pct|dz)?\s+(.+)$/i.exec(x); salvar('fichas', { tipo: 'despensa', nome: m ? m[3] : x, qtd: m ? Number(m[1].replace(',', '.')) : 1, un: m?.[2]?.toLowerCase() ?? 'un' }) } setNome('') } }}><input className="input" aria-label="Adicionar na despensa" placeholder="ex.: 2 kg arroz" value={nome} onChange={e => setNome(e.target.value)} /><Btn variant="soft" type="submit" disabled={!nome.trim()} aria-label="Adicionar">+</Btn></form>
    {fim.length > 0 && <Btn variant="sm soft" onClick={() => mudar(d => porNaLista(d, fim.map(f => f.nome)).d, 'O que acabou está na lista do mercado ✓')}>{comIcones('🛒 ')}Pôr {plural(fim.length, 'item que acabou', 'itens que acabaram')} na lista</Btn>}
    {!xs.length && <p className="muted" style={{ margin: 0 }}>Anote o que tem em casa. Quando chegar no mínimo ou perto de vencer, ele sobe para o topo.</p>}
    <div>{xs.map(f => { const e = estadoDe(f); return <div key={f.id} className="list-row linha"><button className="linha-t link" onClick={() => setEd(f)} aria-label={`Editar ${f.nome}`}><b>{f.nome}</b><small style={{ color: e === 'fim' ? 'var(--bad)' : e === 'vence' ? 'var(--warn)' : undefined }}>{[e === 'fim' && ((f.qtd ?? 0) ? 'acabando' : 'acabou'), f.ate && `${f.ate < hoje ? 'venceu' : 'vence'} ${fmt(f.ate)}`].filter(Boolean).join(' · ') || 'ok'}</small></button>
      <button className="btn sm ghost icon" aria-label={`Usei ${f.nome}`} disabled={!f.qtd} onClick={() => qtd(f, -passo(f))}>−</button><span className="num qtd">{n2(f.qtd ?? 0)} {f.un ?? 'un'}</span><button className="btn sm ghost icon" aria-label={`Mais ${f.nome}`} onClick={() => qtd(f, passo(f))}>+</button></div> })}</div></>
}

function Modelos() {
  const { data, salvar, mudar, apagar, toast } = useStore(), meus = fichasDe(data, 'modelo'), [ed, setEd] = useState<{ id?: string; nome: string; txt: string } | null>(null), lista = data.itens.filter(i => i.lista === 'mercado')
  const usar = (nome: string, itens: string[]) => { const r = porNaLista(data, itens); if (r.n) mudar(d => porNaLista(d, itens).d, `${nome}: ${plural(r.n, 'item novo', 'itens novos')} na lista ✓`); else toast('Tudo isso já está na lista') }
  if (ed) return <><Campo rotulo="Nome do modelo">{id => <input id={id} className="input" value={ed.nome} onChange={e => setEd({ ...ed, nome: e.target.value })} />}</Campo><Campo rotulo="Itens, um por linha">{id => <textarea id={id} className="input" rows={8} value={ed.txt} onChange={e => setEd({ ...ed, txt: e.target.value })} />}</Campo>
    <div className="row"><Btn variant="ghost" onClick={() => setEd(null)}>Voltar</Btn><Btn variant="primary" disabled={!ed.nome.trim() || !separarLista(ed.txt).length} onClick={() => { salvar('fichas', { id: ed.id, tipo: 'modelo', nome: ed.nome.trim(), itens: separarLista(ed.txt) }); setEd(null) }}>Salvar</Btn></div></>
  const linha = (k: string, icone: string, nome: string, itens: string[], meu?: Ficha) => <div key={k} className="list-row linha"><button className="linha-t link" onClick={() => setEd({ id: meu?.id, nome, txt: itens.join('\n') })} aria-label={`${meu ? 'Editar' : 'Adaptar'} ${nome}`}><b>{icone} {nome}</b><small>{itens.slice(0, 5).join(', ')}{itens.length > 5 ? '…' : ''}</small></button>{meu && <button className="btn sm ghost icon" aria-label={`Apagar o modelo ${nome}`} onClick={async () => { if (await confirmar(`Apagar o modelo “${nome}”?`, { ok: 'Apagar' })) apagar('fichas', meu.id, 'Modelo apagado') }}>×</button>}<button className="btn sm soft" aria-label={`Usar ${nome}`} onClick={() => usar(nome, itens)}>Usar</button></div>
  return <><div>{meus.map(f => linha(f.id, '📝', f.nome, f.itens ?? [], f))}{MODELOS.filter(m => !meus.some(f => f.nome === m.nome)).map(m => linha(m.nome, m.icone, m.nome, m.itens))}</div>
    <div className="row wrap"><Btn variant="sm soft" onClick={() => setEd({ nome: '', txt: '' })}>+ Novo modelo</Btn>{lista.length > 1 && <Btn variant="sm ghost" onClick={() => setEd({ nome: '', txt: lista.map(i => `${i.qtd ? `${i.qtd} ${i.un ?? 'un'} ` : ''}${i.nome}`).join('\n') })}>Guardar a lista de agora</Btn>}</div></>
}

function Cardapio() {
  const { data, salvar, mudar, apagar } = useStore(), hoje = today(), pratos = fichasDe(data, 'prato'), dias = Array.from({ length: 7 }, (_, i) => mais(hoje, i)), [ed, setEd] = useState<{ id?: string; nome: string; txt: string } | null>(null)
  const de = (dia: string, r: string) => data.fichas.find(f => f.id === `cardapio:${dia}:${r}`)
  const por = (dia: string, r: string, pratoId: string) => mudar(d => { const id = `cardapio:${dia}:${r}`, sem = d.fichas.filter(f => f.id !== id && !(f.tipo === 'cardapio' && f.data! < mais(hoje, -30))); return { ...d, fichas: pratoId ? [...sem, { id, tipo: 'cardapio' as const, nome: r, data: dia, pratoId }] : sem, apagados: d.apagados.filter(x => x.id !== id) } })
  const ings = dias.flatMap(dia => ['almoço', 'jantar'].flatMap(r => pratos.find(p => p.id === de(dia, r)?.pratoId)?.itens ?? []))
  if (ed) return <><Campo rotulo="Prato">{id => <input id={id} className="input" value={ed.nome} placeholder="ex.: Strogonoff" onChange={e => setEd({ ...ed, nome: e.target.value })} />}</Campo><Campo rotulo="Ingredientes, um por linha">{id => <textarea id={id} className="input" rows={6} value={ed.txt} placeholder={'500 g frango\ncreme de leite\narroz'} onChange={e => setEd({ ...ed, txt: e.target.value })} />}</Campo>
    <div className="row">{ed.id && <Btn variant="ghost" style={{ marginRight: 'auto', color: 'var(--bad)' }} onClick={() => { apagar('fichas', ed.id!, `${ed.nome} apagado`); setEd(null) }}>Apagar</Btn>}<Btn variant="ghost" onClick={() => setEd(null)}>Voltar</Btn><Btn variant="primary" disabled={!ed.nome.trim()} onClick={() => { salvar('fichas', { id: ed.id, tipo: 'prato', nome: ed.nome.trim(), itens: separarLista(ed.txt) }); setEd(null) }}>Salvar</Btn></div></>
  return <><div className="row wrap">{pratos.map(p => <button key={p.id} className="chip" onClick={() => setEd({ id: p.id, nome: p.nome, txt: (p.itens ?? []).join('\n') })}>{comIcones('✎ ')}{p.nome}</button>)}<button className="chip" onClick={() => setEd({ nome: '', txt: '' })}>+ Prato</button></div>
    {!pratos.length ? <p className="muted" style={{ margin: 0 }}>Cadastre alguns pratos com os ingredientes. Depois é só escolher o da semana e a lista do mercado se monta sozinha.</p> : <>
      <div className="cardapio"><span /><small className="muted">almoço</small><small className="muted">jantar</small>{dias.map(dia => [<b key={dia}>{dia === hoje ? 'Hoje' : `${WD[parse(dia).getDay()]} ${dia.slice(8)}`}</b>, ...['almoço', 'jantar'].map(r => <select key={dia + r} className="select" aria-label={`${r} de ${fmt(dia)}`} value={de(dia, r)?.pratoId ?? ''} onChange={e => por(dia, r, e.target.value)}><option value="">–</option>{pratos.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}</select>)])}</div>
      <Btn variant="soft" disabled={!ings.length} onClick={() => mudar(d => porNaLista(d, ings).d, 'Ingredientes da semana na lista ✓')}>{comIcones('🛒 ')}Montar a lista da semana</Btn><small className="muted">Só entra o que ainda não está na lista. Confira as quantidades quando um ingrediente repete.</small></>}</>
}

function Precos() {
  const { data } = useStore(), brl = useBrl(), c = compararMercados(data), inf = inflacao(data), [es, setEs] = useLembrado('mercado.emb', [{ v: 0, q: '', u: 'g' }, { v: 0, q: '', u: 'g' }])
  const r = es.map(e => precoPor(e.v, Number(e.q.replace(',', '.')) || 0, e.u)), ok = r.filter(x => !!x), mesma = new Set(ok.map(x => x.por)).size === 1, menor = ok.length > 1 && mesma ? Math.min(...ok.map(x => x.valor)) : undefined
  return <><div className="bloco"><b>Qual embalagem compensa?</b>{es.map((e, k) => <div key={k}><div className="tres-c emb"><CampoValor rotulo={`Preço ${k + 1}`} valor={e.v} onChange={v => setEs(es.map((x, i) => i === k ? { ...x, v } : x))} /><input className="input" inputMode="decimal" aria-label={`Quantidade ${k + 1}`} placeholder="ex.: 500" value={e.q} onChange={ev => setEs(es.map((x, i) => i === k ? { ...x, q: ev.target.value } : x))} /><Uns r={`Unidade ${k + 1}`} v={e.u} on={u => setEs(es.map((x, i) => i === k ? { ...x, u } : x))} /></div>
    {r[k] && <small style={{ color: r[k]!.valor === menor ? 'var(--ok)' : 'var(--muted)' }}>{brl(Math.round(r[k]!.valor))} por {r[k]!.por}{r[k]!.valor === menor ? ' ✓ compensa mais' : menor ? `, ${Math.round((r[k]!.valor / menor - 1) * 100)}% mais caro` : ''}</small>}</div>)}
    {ok.length > 1 && !mesma && <small className="erro">Use a mesma medida nas duas: peso com peso, volume com volume.</small>}{es.length < 4 && <button type="button" className="btn ghost sm" onClick={() => setEs([...es, { v: 0, q: '', u: es[0].u }])}>+ Outra embalagem</button>}</div>
    <div className="bloco"><b>Onde a sua lista sai mais barata</b>{c.lojas.length ? <>{c.lojas.map((l, k) => <div key={l.nome} className="pl-l"><span>{comIcones(k === 0 ? '🏆 ' : '')}{l.nome}</span><span className="num">{brl(l.total)}</span></div>)}<small className="muted">Compara {plural(c.comuns.length, 'item', 'itens')} dos {c.n} da lista: os que você já comprou em todos esses mercados, pelo último preço pago.</small></> : <small className="muted">Preciso de preços dos mesmos produtos em dois mercados. Ponha o nome do mercado ao terminar cada compra.</small>}</div>
    <div className="bloco"><div className="pl-l"><b>Sua inflação</b>{inf.pct !== undefined && <b className="num" style={{ color: inf.pct > 0 ? 'var(--bad)' : 'var(--ok)' }}>{pct(inf.pct, true)}</b>}</div>{inf.xs.length ? <>{inf.xs.slice(0, 8).map(x => <div key={x.nome} className="pl-l"><span>{x.nome} <small className="muted">{brl(x.de)} e agora {brl(x.para)}</small></span><span className="num" style={{ color: x.pct > 0 ? 'var(--bad)' : 'var(--ok)' }}>{pct(x.pct, true)}</span></div>)}<small className="muted">{plural(inf.xs.length, 'produto', 'produtos')} que você comprou mais de uma vez no último ano.</small></> : <small className="muted">Aparece quando um produto tiver preço em duas compras com um mês ou mais entre elas.</small>}</div></>
}
