import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { filete, ornato, simboloDoTema, temEnfeite, truqueDoTema } from '../lib/ornatos'
import { MUSICAS, partitura } from '../lib/musicas'
import { TOTAL_SEGREDOS, pedeSegredo, segredoDoTema, temSegredo } from '../lib/segredos'
import { sorteiaTema, temaDoDia, trocaFavorito } from '../lib/surpresa'
import { PASTAS, THEMES } from '../lib/temas'
import { temaDeAgora } from '../lib/temaSozinho'
import { truquePedido } from '../lib/truques'

const comuns = THEMES.filter(t => t.id !== 'contraste')

describe('cada tema está completo', () => {
  it('tem enfeite, truque, segredo e música, e está em uma pasta só', () => {
    for (const t of comuns) { expect(temEnfeite(t.id), t.id).toBe(true); expect(truqueDoTema(t.id), t.id).toBeTruthy(); expect(temSegredo(t.id), t.id).toBe(true); expect(MUSICAS[t.id], t.id).toBeTruthy(); expect(partitura(t.id).length).toBeGreaterThan(8) }
    expect(TOTAL_SEGREDOS).toBe(comuns.length)
    expect(PASTAS.flatMap(p => p.temas.map(t => t.id)).sort()).toEqual(THEMES.map(t => t.id).sort())
  })
  it('os desenhos são SVG inteiros', () => {
    for (const t of comuns) for (const x of [simboloDoTema(t.id), ornato(t.id), filete(t.id)]) expect(x, t.id).not.toMatch(/undefined|NaN/)
  })
  it('as cores dele estão no CSS', () => {
    const css = readFileSync('src/index.css', 'utf8') + readFileSync('src/enfeites.css', 'utf8')
    for (const t of THEMES) expect(css.includes(`[data-theme="${t.id}"]`) || css.includes(`[data-theme=${t.id}]`) || t.id === 'cafe', t.id).toBe(true)
  })
  it('o Gibi fala de si como Gibi', () => { for (const t of comuns) expect(segredoDoTema(t.id).frase).not.toMatch(/\bKai\b|Obrigada|docinha|planilha|entregas/) })
})

describe('tema que troca sozinho', () => {
  const s = (x: object) => ({ theme: 'lua', ...x })
  it('pelo horário, também quando o dia passa da meia-noite', () => {
    const a = { dia: 'creme', noite: 'lua', de: 7, ate: 19 }, h = (n: number) => new Date(2026, 5, 10, n)
    expect(temaDeAgora(s({ temaAuto: a }), h(12), false)).toEqual({ theme: 'creme' })
    expect(temaDeAgora(s({ temaAuto: a }), h(22), false)).toBeUndefined()
    expect(temaDeAgora(s({ temaAuto: { ...a, de: 20, ate: 4 } }), h(2), false)).toEqual({ theme: 'creme' })
  })
  it('igual ao aparelho', () => {
    const a = { dia: 'creme', noite: 'lua', de: 7, ate: 19, sistema: true }
    expect(temaDeAgora(s({ temaAuto: a }), new Date(2026, 5, 10, 23), false)).toEqual({ theme: 'creme' })
    expect(temaDeAgora(s({ temaAuto: a }), new Date(2026, 5, 10, 12), true)).toBeUndefined()
  })
  it('surpresa troca uma vez por dia e só entre os favoritos', () => {
    const d = new Date(2026, 5, 10, 9), fav = ['taro', 'fenix'], r = temaDeAgora(s({ temaSurpresa: '2026-06-09', temasFav: fav }), d, false)!
    expect(fav).toContain(r.theme); expect(r.temaSurpresa).toBe('2026-06-10')
    expect(temaDeAgora(s({ temaSurpresa: '2026-06-10' }), d, false)).toBeUndefined()
  })
  it('sorteia outro tema, e em dias seguidos não repete', () => {
    expect(sorteiaTema('taro', ['taro', 'fenix'])).toBe('fenix')
    const xs = Array.from({ length: 60 }, (_, i) => temaDoDia(new Date(2026, 0, 1 + i))); expect(new Set(xs).size).toBe(60)
    expect(trocaFavorito(['a'], 'a')).toEqual([]); expect(trocaFavorito(undefined, 'a')).toEqual(['a'])
  })
})

describe('pedidos de truque', () => {
  it('entende o pedido e não confunde com gasto ou compra', () => {
    expect(truquePedido('faz um truque', () => 0)?.id).toBe('levita'); expect(truquePedido('Gibi, voa de vassoura')?.id).toBe('vassoura')
    expect(pedeSegredo('me mostra seu truque secreto')).toBe(true)
    for (const x of ['comprar vassoura', 'gastei 30 em fogos', 'paguei a vassoura 25', 'quanto gastei em mercado', 'coloca vassoura na lista', 'tira a vassoura da lista']) { expect(truquePedido(x), x).toBeUndefined(); expect(pedeSegredo(x)).toBe(false) }
  })
})
