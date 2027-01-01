import { describe, expect, it } from 'vitest'
import { lerExtrato, lerNumero, preparar, virarLancamento } from '../lib/extrato'
import { aportePara, devido, empata, esquecidas, futuro, linhaDoSaldo, parcelaPrice, pior, quitarDividas, reserva, saude, sugestaoEnvelope } from '../lib/planejar'
import { vazio } from '../lib/padrao'
import type { Data } from '../lib/types'

const base = (x: Partial<Data> = {}): Data => ({ ...vazio(), contas: [{ id: 'c', nome: 'Banco', tipo: 'conta', saldoInicial: 100000, cor: '#000' }, { id: 'k', nome: 'Cartão', tipo: 'cartao', saldoInicial: 0, cor: '#000' }] as Data['contas'], ...x })
const OFX = `<OFX><BANKTRANLIST><STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20260105120000[-3:BRT]<TRNAMT>-45.90<FITID>A1<MEMO>PADARIA &amp; CIA</STMTTRN>
<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20260106<TRNAMT>1200.00<FITID>A2<NAME>PIX RECEBIDO</STMTTRN></BANKTRANLIST></OFX>`

describe('extrato', () => {
  it('lê números de vários jeitos', () => { expect(['1.234,56', '1234.56', '-R$ 12,00', '(12,00)', '12,00 D', '1.234', 'abc', '1,234.56'].map(lerNumero)).toEqual([123456, 123456, -1200, -1200, -1200, 123400, null, 123456]) })
  it('lê OFX', () => { expect(lerExtrato(OFX)).toEqual([{ data: '2026-01-05', valor: -4590, descricao: 'PADARIA & CIA', fit: 'A1' }, { data: '2026-01-06', valor: 120000, descricao: 'PIX RECEBIDO', fit: 'A2' }]) })
  it('lê CSV com ponto e vírgula, cabeçalho solto e linha de saldo', () => {
    expect(lerExtrato('Extrato;;\nData;Histórico;Valor\n05/01/2026;"Mercado; loja 2";-1.045,90\n05/01/2026;SALDO DO DIA;900,00\n06/01/26;Pix;50,00')).toEqual([{ data: '2026-01-05', valor: -104590, descricao: 'Mercado; loja 2', fit: undefined }, { data: '2026-01-06', valor: 5000, descricao: 'Pix', fit: undefined }])
  })
  it('lê CSV com colunas de entrada e saída', () => { expect(lerExtrato('Data;Descrição;Crédito;Débito\n01/02/2026;Luz;;80,00\n02/02/2026;Salário;2.000,00;').map(x => x.valor)).toEqual([-8000, 200000]) })
  it('fatura de cartão vira gasto; pagamento recebido fica de fora', () => {
    const xs = preparar(base(), lerExtrato('date,title,amount\n2026-01-03,Farmacia,30.00\n2026-01-04,Livro,50.00\n2026-01-05,Pagamento recebido,-300.00'), 'k')
    expect(xs.map(x => [x.valor, !!x.interno])).toEqual([[30000, true], [-5000, false], [-3000, false]])
  })
  it('importar duas vezes não repete, e reconhece o que foi anotado à mão', () => {
    const d = base(), xs = preparar(d, lerExtrato(OFX), 'c'); d.lancamentos = xs.map((x, i) => virarLancamento(x, 'c', `n${i}`))
    expect(preparar(d, lerExtrato(OFX), 'c').every(x => x.ja)).toBe(true)
    d.lancamentos = [{ id: 'm', tipo: 'gasto', valor: 4590, data: '2026-01-04', descricao: 'pão', contaId: 'c', criadoEm: '' }]
    expect(preparar(d, lerExtrato(OFX), 'c').map(x => x.ja?.id)).toEqual([undefined, 'm'])
  })
  it('dois gastos iguais: um anotado só cobre um', () => {
    const d = base({ lancamentos: [{ id: 'm', tipo: 'gasto', valor: 500, data: '2026-01-04', descricao: 'café', contaId: 'c', criadoEm: '' }] })
    expect(preparar(d, lerExtrato('Data;Descrição;Valor\n04/01/2026;Cafe;-5,00\n04/01/2026;Cafe;-5,00'), 'c').filter(x => x.ja)).toHaveLength(1)
  })
})
describe('planejar', () => {
  const conta = { id: 'a', nome: 'Aluguel', direcao: 'pagar', valor: 80000, repete: 'mensal', inicio: '2026-03-10', contaId: 'c' } as unknown as Data['compromissos'][number]
  it('saldo cai no dia da conta e o "e se" muda o fim', () => {
    const d = base({ compromissos: [conta] }), xs = linhaDoSaldo(d, 60, {}, '2026-03-01'); expect(xs[8].saldo).toBe(100000); expect(xs[9].saldo).toBe(20000); expect(pior(xs).saldo).toBe(-60000)
    expect(linhaDoSaldo(d, 60, { sem: 'a' }, '2026-03-01').at(-1)!.saldo).toBe(100000); expect(linhaDoSaldo(d, 60, { sem: 'a', mes: -1000 }, '2026-03-01').at(-1)!.saldo).toBe(98000 + 1000)
  })
  it('dívidas: juros maiores primeiro custa menos', () => {
    const xs = [{ id: '1', nome: 'A', saldo: 100000, juros: 1, parcela: 5000 }, { id: '2', nome: 'B', saldo: 200000, juros: 10, parcela: 25000 }], j = quitarDividas(xs, 20000, 'juros'), m = quitarDividas(xs, 20000, 'menor')
    expect(j.meses).toBeGreaterThan(0); expect(j.juros).toBeLessThan(m.juros); expect(quitarDividas([{ id: '1', nome: 'A', saldo: 100000, juros: 10, parcela: 5000 }], 0, 'juros').meses).toBeNull()
    expect(quitarDividas([{ id: '1', nome: 'A', saldo: 10000, juros: 0, parcela: 5000 }], 0, 'juros').meses).toBe(2)
  })
  it('pagamento abate a dívida', () => { const d = base({ dividas: [{ id: 'd', nome: 'X', quem: 'eu', total: 10000, inicio: '2026-01-01' }], lancamentos: [{ id: 'l', tipo: 'gasto', valor: 4000, data: '2026-01-02', descricao: 'X', contaId: 'c', dividaId: 'd', criadoEm: '' }] }); expect(devido(d, d.dividas[0])).toBe(6000) })
  it('simuladores', () => { expect(parcelaPrice(1000000, 2, 12)).toBe(94560); expect(parcelaPrice(1200, 0, 12)).toBe(100); expect(futuro(100000, 0, 10, 12)).toBe(110000); expect(futuro(0, 1000, 0, 12)).toBe(12000); expect(futuro(0, aportePara(500000, 0, 8, 24), 8, 24)).toBeGreaterThanOrEqual(500000); expect(empata(85, 800)).toBeCloseTo(100) })
  it('sem dados não quebra', () => { const d = vazio(); expect(reserva(d).meses).toBeNull(); expect(saude(d).nota).toBeGreaterThanOrEqual(0); expect(linhaDoSaldo(d, 90)).toHaveLength(91) })
})
it('assinatura esquecida: mesmo valor todo mês; mercado não', () => {
  const l = (id: string, data: string, descricao: string, valor: number) => ({ id, data, descricao, valor, tipo: 'gasto' as const, contaId: 'c', criadoEm: '' })
  const d = base({ lancamentos: [l('1', '2026-01-05', 'STREAM 01', 2990), l('2', '2026-02-05', 'Stream 02', 2990), l('3', '2026-03-05', 'Stream 03', 3190), l('4', '2026-01-08', 'Mercado', 20000), l('5', '2026-02-02', 'Mercado', 41000), l('6', '2026-03-01', 'Mercado', 9000)] })
  expect(esquecidas(d, '2026-03-20').map(x => [x.k, x.meses])).toEqual([['stream', 3]]); expect(esquecidas({ ...d, settings: { ...d.settings, naoAssina: ['stream'] } }, '2026-03-20')).toEqual([]); expect(esquecidas(d, '2026-06-20')).toEqual([])
})
it('sugestão do envelope: prazo ou costume, sem repetir no mês', () => {
  const e = { id: 'e', nome: 'V', icone: '', cor: '', meta: 60000, prazo: '2026-06-30' }, m = (data: string, valor: number) => ({ id: data, envelopeId: 'e', data, valor })
  expect(sugestaoEnvelope(base({ envelopes: [e] }), e, '2026-03-10')).toBe(20000); expect(sugestaoEnvelope(base({ envelopes: [e], movs: [m('2026-03-02', 20000)] }), e, '2026-03-10')).toBe(0)
  const s = { ...e, meta: undefined, prazo: undefined }; expect(sugestaoEnvelope(base({ envelopes: [s], movs: [m('2026-01-02', 3000), m('2026-02-02', 3000)] }), s, '2026-03-10')).toBe(2000)
})
