/* Filtro, mês e aba continuam como estavam ao trocar de tela (valem enquanto o app está aberto). */
import { useCallback, useEffect, useState } from 'react'

const guardado = new Map<string, unknown>(), ouvintes = new Map<string, Set<(v: unknown) => void>>()
/** assunto aberto na tela Rotina (saúde, documentos, viagens…) */
export const ASSUNTO = 'vida.assunto'
/** deixa uma tela no ponto certo, aberta ou ainda por abrir */
export const lembrarDe = (chave: string, v: unknown) => { guardado.set(chave, v); ouvintes.get(chave)?.forEach(f => f(v)) }
export function useLembrado<T>(chave: string, inicial: T | (() => T)): [T, (v: T | ((a: T) => T)) => void] {
  const comeco = () => guardado.has(chave) ? guardado.get(chave) as T : typeof inicial === 'function' ? (inicial as () => T)() : inicial
  const [v, setV] = useState<T>(comeco)
  useEffect(() => {
    const f = (n: unknown) => setV(() => n as T), xs = ouvintes.get(chave) ?? new Set(); xs.add(f); ouvintes.set(chave, xs)
    if (guardado.has(chave)) f(guardado.get(chave))
    return () => { xs.delete(f) }
  }, [chave])
  const por = useCallback((n: T | ((a: T) => T)) => lembrarDe(chave, typeof n === 'function' ? (n as (a: T) => T)(guardado.has(chave) ? guardado.get(chave) as T : comeco()) : n), [chave]) // eslint-disable-line react-hooks/exhaustive-deps
  return [v, por]
}
/** recado para a próxima tela, lido uma vez só */
export const pegarRecado = <T>(chave: string): T | undefined => { const v = guardado.get(chave) as T | undefined; guardado.delete(chave); return v }
