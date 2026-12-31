/** Tema surpresa e temas favoritos. */
import { THEMES } from './temas'
const numeroDoDia = (d: Date) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5)

/** Os que entram no sorteio: todos, menos o de alto contraste (acessibilidade). */
const TODOS = THEMES.map(t => t.id).filter(id => id !== 'contraste')
/** Com 2 ou mais favoritos, o sorteio é só entre eles. */
export const sorteaveis = (fav: string[] = []) => { const f = TODOS.filter(id => fav.includes(id)); return f.length >= 2 ? f : TODOS }
export function sorteiaTema(atual: string, fav?: string[], sorteio = Math.random) {
  const l = sorteaveis(fav).filter(id => id !== atual)
  return l[Math.floor(sorteio() * l.length)]
}
/** O tema de hoje: sai da data, para dois aparelhos trocarem para o mesmo. Passa por todos antes de repetir. */
export function temaDoDia(d = new Date(), fav?: string[]) {
  const l = sorteaveis(fav), mdc = (a: number, b: number): number => b ? mdc(b, a % b) : a
  let passo = Math.max(1, Math.round(l.length * .382)); while (mdc(passo, l.length) > 1) passo++ // salta pela lista, para dias seguidos não caírem na mesma pasta
  return l[numeroDoDia(d) * passo % l.length]
}
export const trocaFavorito = (fav: string[] = [], id: string) => fav.includes(id) ? fav.filter(x => x !== id) : [...fav, id]
