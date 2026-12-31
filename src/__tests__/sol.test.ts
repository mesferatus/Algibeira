import { describe, it, expect } from 'vitest'
import { solDoDia } from '../lib/sol'

describe('nascer e pôr do sol', () => {
  it('São Paulo no verão: nasce perto das 5h e se põe perto das 18h40 (horário de Brasília)', () => {
    const d = new Date(2026, 11, 21, 12), s = solDoDia(d, -23.55, -46.63)!
    // converte para o horário de Brasília (UTC−3), seja qual for o fuso de quem roda o teste
    const brt = (h: number) => h + d.getTimezoneOffset() / 60 - 3
    expect(brt(s.nasce)).toBeGreaterThan(4.9); expect(brt(s.nasce)).toBeLessThan(5.6)
    expect(brt(s.poe)).toBeGreaterThan(18.4); expect(brt(s.poe)).toBeLessThan(19.0)
  })
  it('noite polar não quebra', () => {
    expect(solDoDia(new Date(2026, 11, 21, 12), 80, 0)).toBeUndefined()
  })
})
