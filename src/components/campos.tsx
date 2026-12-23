/* Campos de formulário usados nas janelas: valor em dinheiro, conta, categoria. */
import { useId, useState, type ReactNode } from 'react'
import type { Categoria, Data } from '../lib/types'
import { lerDigitos, soNumero } from '../lib/dinheiro'

export function Campo({ rotulo, children, dica }: { rotulo: string; dica?: string; children: (id: string) => ReactNode }) {
  const id = useId()
  return <div className="field"><label htmlFor={id}>{rotulo}</label>{children(id)}{dica && <small className="muted">{dica}</small>}</div>
}
/** Digita como na maquininha: os números entram pela direita e a vírgula se ajeita sozinha. */
export function CampoValor({ id, valor, onChange, grande, autoFocus, rotulo, negativo }: { id?: string; valor: number; onChange: (v: number) => void; grande?: boolean; autoFocus?: boolean; rotulo?: string; /** aceita valor negativo (tecla −) */ negativo?: boolean }) {
  const [neg, setNeg] = useState(valor < 0)
  return <span className={`valor-in ${grande ? 'grande' : ''}`}><i aria-hidden>R$</i>
    <input id={id} aria-label={rotulo} autoFocus={autoFocus} inputMode={negativo ? 'text' : 'numeric'} autoComplete="off" placeholder="0,00" value={valor ? soNumero(valor) : neg ? '-' : ''}
      onChange={e => { const v = lerDigitos(e.target.value), n = !!negativo && /[-−]/.test(e.target.value); setNeg(n); onChange(n ? -v : v) }} /></span>
}
export function EscolheConta({ id, d, valor, onChange, vazio, filtro, rotulo }: { id?: string; rotulo?: string; d: Data; valor?: string; onChange: (v: string) => void; vazio?: string; filtro?: (c: Data['contas'][number]) => boolean }) {
  return <select id={id} aria-label={rotulo} className="select" value={valor ?? ''} onChange={e => onChange(e.target.value)}>
    {vazio !== undefined && <option value="">{vazio}</option>}
    {d.contas.filter(c => (!c.arquivada || c.id === valor) && (!filtro || filtro(c))).map(c => <option key={c.id} value={c.id}>{c.icone} {c.nome}</option>)}</select>
}
/** principais primeiro, cada uma seguida das suas subcategorias */
export const emArvore = (cats: Categoria[], tipo: Categoria['tipo']) => cats.filter(c => c.tipo === tipo && !c.pai).flatMap(c => [c, ...cats.filter(s => s.pai === c.id)])
export function EscolheCategoria({ id, d, tipo, valor, onChange }: { id?: string; d: Data; tipo: Categoria['tipo']; valor?: string; onChange: (v: string) => void }) {
  return <select id={id} className="select" value={valor ?? ''} onChange={e => onChange(e.target.value)}><option value="">Sem categoria</option>
    {emArvore(d.categorias, tipo).map(c => <option key={c.id} value={c.id}>{c.pai ? '   ' : ''}{c.icone} {c.nome}</option>)}</select>
}
export const Bolinha = ({ icone, cor }: { icone: string; cor: string }) => <span className="ico-cor" style={{ '--c': cor } as React.CSSProperties} aria-hidden>{icone}</span>
export const CORES = ['#7cc68a', '#ff9f6b', '#7fb4ff', '#c9a7ff', '#ff8fab', '#ffd36b', '#f2a7c3', '#8fd3c8', '#d9b48f', '#a8a29e']
export function EscolheCor({ valor, onChange }: { valor: string; onChange: (c: string) => void }) {
  return <div className="cores" role="group" aria-label="Cor">{CORES.map((c, i) => <button type="button" key={c} aria-label={`Cor ${i + 1}`} aria-pressed={valor === c} className={valor === c ? 'on' : ''} style={{ background: c }} onClick={() => onChange(c)} />)}</div>
}
