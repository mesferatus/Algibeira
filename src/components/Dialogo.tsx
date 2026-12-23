/*
 * Janelas do próprio app no lugar de alert/confirm/prompt do navegador: ficam com a cara do tema,
 * funcionam bem no celular e não mostram o PIN em texto aberto.
 *   if (await confirmar('Apagar?', { perigo: true })) …
 *   const pin = await perguntar('Escolha um PIN', { senha: true })
 */
import { useEffect, useRef, useState } from 'react'

type Pedido =
  | { tipo: 'confirmar'; msg: string; ok: string; perigo?: boolean; resolve: (v: boolean) => void }
  | { tipo: 'perguntar'; msg: string; ok: string; senha?: boolean; valor?: string; placeholder?: string; inputMode?: 'numeric' | 'decimal' | 'text'; resolve: (v: string | null) => void }
  | { tipo: 'avisar'; msg: string; ok: string; resolve: () => void }

let abrir: ((p: Pedido) => void) | null = null
const fila: Pedido[] = []
const pedir = (p: Pedido) => { if (abrir) abrir(p); else fila.push(p) }

export const confirmar = (msg: string, o: { ok?: string; perigo?: boolean } = {}) =>
  new Promise<boolean>(resolve => pedir({ tipo: 'confirmar', msg, ok: o.ok ?? 'Confirmar', perigo: o.perigo, resolve }))
export const perguntar = (msg: string, o: { ok?: string; senha?: boolean; valor?: string; placeholder?: string; inputMode?: 'numeric' | 'decimal' | 'text' } = {}) =>
  new Promise<string | null>(resolve => pedir({ tipo: 'perguntar', msg, ok: o.ok ?? 'OK', senha: o.senha, valor: o.valor, placeholder: o.placeholder, inputMode: o.inputMode, resolve }))
export const avisar = (msg: string) => new Promise<void>(resolve => pedir({ tipo: 'avisar', msg, ok: 'Entendi', resolve }))

/** Monte uma vez no topo do app. */
export function DialogoHost() {
  const [p, setP] = useState<Pedido | null>(null), [txt, setTxt] = useState('')
  const okRef = useRef<HTMLButtonElement>(null), inRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    abrir = q => setP(cur => { if (cur) { fila.push(q); return cur } setTxt(q.tipo === 'perguntar' ? q.valor ?? '' : ''); return q })
    const q = fila.shift(); if (q) abrir(q)
    return () => { abrir = null }
  }, [])
  useEffect(() => { if (p) setTimeout(() => (p.tipo === 'perguntar' ? inRef.current : okRef.current)?.focus(), 30) }, [p])
  if (!p) return null
  const fechar = (sim: boolean) => {
    if (p.tipo === 'confirmar') p.resolve(sim)
    else if (p.tipo === 'perguntar') p.resolve(sim ? txt : null)
    else p.resolve()
    const q = fila.shift()
    if (q) { setTxt(q.tipo === 'perguntar' ? q.valor ?? '' : ''); setP(q) } else setP(null)
  }
  return <div className="overlay dlg-overlay" onMouseDown={e => { if (e.target === e.currentTarget) fechar(false) }}
    onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); fechar(false) } }}>
    <form className="modal dlg" role="dialog" aria-modal="true" aria-labelledby="dlg-msg" onSubmit={e => { e.preventDefault(); fechar(true) }}>
      <div className="modal-b">
        <div id="dlg-msg" style={{ whiteSpace: 'pre-line', fontSize: 15 }}>{p.msg}</div>
        {p.tipo === 'perguntar' && <input ref={inRef} className="input" type={p.senha ? 'password' : 'text'} inputMode={p.inputMode} autoComplete="off"
          placeholder={p.placeholder} value={txt} onChange={e => setTxt(e.target.value)} />}
      </div>
      <div className="modal-f">
        {p.tipo !== 'avisar' && <button type="button" className="btn ghost" onClick={() => fechar(false)}>Cancelar</button>}
        <button ref={okRef} type="submit" className="btn primary" style={p.tipo === 'confirmar' && p.perigo ? { background: 'var(--bad)', borderColor: 'var(--bad)', color: '#fff' } : undefined}>{p.ok}</button>
      </div>
    </form>
  </div>
}
