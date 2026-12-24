/* Filtro, mês e aba continuam como estavam ao trocar de tela (valem enquanto o app está aberto). */
import { useCallback, useState } from 'react'

const guardado = new Map<string, unknown>()
/** assunto aberto na tela Vida */
export const ASSUNTO = 'vida.assunto'
/** deixa uma tela no ponto certo antes de abrir */
export const lembrarDe = (chave: string, v: unknown) => { guardado.set(chave, v) }
export function useLembrado<T>(chave: string, inicial: T | (() => T)): [T, (v: T | ((a: T) => T)) => void] {
  const [v, setV] = useState<T>(() => guardado.has(chave) ? guardado.get(chave) as T : typeof inicial === 'function' ? (inicial as () => T)() : inicial)
  const por = useCallback((n: T | ((a: T) => T)) => setV(a => { const x = typeof n === 'function' ? (n as (a: T) => T)(a) : n; guardado.set(chave, x); return x }), [chave])
  return [v, por]
}
