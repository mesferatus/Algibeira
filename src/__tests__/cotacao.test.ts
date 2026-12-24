import { afterEach, describe, expect, it, vi } from 'vitest'
import { vazio } from '../lib/padrao'
import { comAporte, pontoEm } from '../lib/contas'
import { remover } from '../lib/remover'
import { buscarPrecos, comCota, explicar, intervalo, lerQtd, papelCerto, porPrecos, precoBrapi } from '../lib/cotacao'
import type { Data, Investimento } from '../lib/types'

const inv = (x: Partial<Investimento> = {}): Investimento => ({ id: 'i', nome: 'Papel', tipo: 'acoes', papel: 'PETR4', qtd: 10, hist: [{ data: '2027-01-04', aplicado: 30000, atual: 30000 }], ...x })
const com = (...investimentos: Investimento[]): Data => ({ ...vazio(), investimentos })
const resposta = (j: unknown, status = 200) => ({ ok: status === 200, status, json: async () => j })
afterEach(() => vi.unstubAllGlobals())

describe('cotação', () => {
  it('confere código e quantidade', () => {
    expect(['PETR4', 'HGLG11', 'B3SA3'].every(p => papelCerto('acoes', p))).toBe(true); expect(papelCerto('acoes', 'PETR')).toBe(false); expect(papelCerto('cripto', 'BTC')).toBe(true); expect(papelCerto('cripto', 'toString')).toBe(false)
    expect(lerQtd('0,015')).toBe(.015); expect(lerQtd('1.000,5')).toBe(1000.5); expect(lerQtd('0.5')).toBe(.5); expect(lerQtd('-1')).toBeUndefined(); expect(lerQtd('')).toBeUndefined()
  })
  it('guarda um ponto automático por mês e não toca no que foi digitado', () => {
    const a = comCota(inv(), 31.5, '2027-01-10'), b = comCota(a, 32, '2027-01-20'), c = comCota(b, 33, '2027-02-02')
    expect(b.hist.map(h => [h.data, h.atual])).toEqual([['2027-01-04', 30000], ['2027-01-20', 32000]]); expect(c.hist).toHaveLength(3); expect(pontoEm(c, '2027-02-02').aplicado).toBe(30000)
    expect(comCota(c, 33, '2027-02-02')).toBe(c); expect(comCota(c, 0, '2027-02-03')).toBe(c)
  })
  it('aporte muda a quantidade, e apagar o aporte devolve', () => {
    expect(comAporte(inv(), '2027-01-05', 6000).qtd).toBe(12); expect(comAporte(inv(), '2027-01-05', -6000, 1).qtd).toBe(9); expect(comAporte(inv({ papel: undefined, qtd: undefined }), '2027-01-05', 6000)).toHaveProperty('qtd', undefined)
    const d = { ...com(comAporte(inv(), '2027-01-05', 6000, 3)), lancamentos: [{ id: 'l', tipo: 'transferencia' as const, valor: 6000, data: '2027-01-05', descricao: '', contaId: 'c', investimentoId: 'i', cotas: 3 }] } as Data
    expect(remover(d, 'lancamentos', 'l').investimentos[0].qtd).toBe(10)
  })
  it('manda só o código, separa cripto e explica o que faltou', async () => {
    const f = vi.fn(async (u: string) => u.includes('coingecko') ? resposta({ bitcoin: { brl: 500000 } }) : resposta({ results: [{ requestedSymbol: 'PETR4', data: { symbol: 'PETR4', regularMarketPrice: 40.25 } }] })); vi.stubGlobal('fetch', f)
    const d = com(inv(), inv({ id: 'b', tipo: 'cripto', papel: 'BTC', qtd: .01 }), inv({ id: 'f', tipo: 'fii', papel: 'HGLG11', qtd: 7 }), inv({ id: 'x', papel: undefined })), r = await buscarPrecos(d, '')
    expect(f).toHaveBeenCalledTimes(2); expect(f.mock.calls.map(c => c[0]).join(' ')).not.toMatch(/0\.01|qtd|300/); expect(r.faltas).toEqual([{ papel: 'HGLG11', motivo: 'chave' }]); expect(explicar(r.faltas)).toContain('chave grátis')
    const n = porPrecos(d, r.precos, '2027-01-10'); expect(n.investimentos.map(i => pontoEm(i, '2027-01-10').atual)).toEqual([40250, 500000, 30000, 30000])
  })
  it('chave recusada ou internet fora não mexem em nada', async () => {
    vi.stubGlobal('fetch', async () => resposta({}, 401)); const d = com(inv()), r = await buscarPrecos(d, 'x'); expect(r.faltas[0].motivo).toBe('recusada'); expect(porPrecos(d, r.precos)).toBe(d)
    vi.stubGlobal('fetch', async () => { throw new TypeError('sem rede') }); expect((await buscarPrecos(d, 'x')).faltas[0].motivo).toBe('rede')
  })
  it('lê os dois formatos do brapi e respeita as mil consultas do mês', () => {
    expect(precoBrapi({ results: [{ symbol: 'VALE3', regularMarketPrice: 60 }] }, 'VALE3')).toBe(60); expect(precoBrapi({ results: [{ symbol: 'OUTR3', regularMarketPrice: 60 }] }, 'VALE3')).toBeUndefined(); expect(precoBrapi(null, 'VALE3')).toBeUndefined()
    for (const n of [1, 5, 12, 40]) expect(n * 31 * 24 * 3_600_000 / intervalo(n)).toBeLessThanOrEqual(1000)
  })
})
