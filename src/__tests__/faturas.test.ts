import { describe, expect, it } from 'vitest'
import type { Compromisso, Conta, Data, Lancamento } from '../lib/types'
import { agenda, cairEm, cartaoSolto, cicloDe, comprasDaFatura, emAberto, limiteEm, livreAgora, valorFatura, valorPrevisto, vencimentos } from '../lib/contas'
import { feriado, diaUtil } from '../lib/feriados'
import { irmas, parcelar, seguintes } from '../lib/parcelas'
import { quitar } from '../lib/quitar'
import { lerComprovante, lerLink } from '../lib/comprovante'
import { vazio } from '../lib/padrao'

const HOJE = '2027-03-10'
let n = 0
const l = (data: string, valor: number, x: Partial<Lancamento> = {}): Lancamento => ({ id: `l${n++}`, tipo: 'gasto', valor, data, descricao: 'x', contaId: 'principal', criadoEm: '', ...x })
const c = (x: Partial<Compromisso> = {}): Compromisso => ({ id: 'luz', nome: 'Luz', direcao: 'pagar', valor: 10000, inicio: '2027-02-08', repete: 'mensal', ...x })
const roxo: Conta = { id: 'cc', nome: 'Roxinho', tipo: 'cartao', icone: '', cor: '', saldoInicial: 0, fecha: 3, vence: 10, desde: '2027-01-03' }
const base = (x: Partial<Data> = {}, cartao?: Conta): Data => { const d = vazio(100000); return { ...d, contas: cartao ? [...d.contas, cartao] : d.contas, ...x } }
const abertas = (d: Data) => emAberto(d, 7, HOJE).map(v => v.ref)

describe('pagamento de conta', () => {
  it('mudar o dia do vencimento não reabre os meses pagos', () => {
    let d = base({ compromissos: [c()] })
    for (const v of agenda(d, '2027-02-01', '2027-03-31')) d = quitar(d, v, v.valor, 'principal', HOJE)
    d = { ...d, compromissos: [c({ inicio: '2027-02-12' })] }
    expect(abertas(d)).toEqual([])
    expect(agenda(d, '2027-02-01', '2027-04-30').map(v => !!v.pago)).toEqual([true, true, false])
  })
  it('conta esquecida há mais de três meses continua aparecendo', () => expect(abertas(base({ compromissos: [c({ inicio: '2026-09-08', fim: '2026-09-30' })] }))).toEqual(['2026-09-08']))
  it('pagar uma parte deixa o resto; completar fecha', () => {
    let d = base({ compromissos: [c({ inicio: '2027-03-08' })] })
    d = quitar(d, emAberto(d, 7, HOJE)[0], 4000, 'principal', HOJE, { parcial: true })
    expect(emAberto(d, 7, HOJE)[0]).toMatchObject({ valor: 6000, total: 10000, partes: 4000 })
    d = quitar(d, emAberto(d, 7, HOJE)[0], 6000, 'principal', HOJE)
    expect(abertas(d)).toEqual([])
    expect(quitar(d, agenda(d, '2027-03-08', '2027-03-08')[0], 1, 'principal', HOJE)).toBe(d)
  })
  it('valor só de um mês, mês pulado e conta pausada', () => {
    const d = base({ compromissos: [c({ inicio: '2027-01-08', valores: { '2027-02-08': 500 }, pulados: ['2027-03-08'] })] })
    expect(agenda(d, '2027-01-01', '2027-04-30').map(v => [v.ref, v.valor])).toEqual([['2027-01-08', 10000], ['2027-02-08', 500], ['2027-04-08', 10000]])
    expect(agenda(base({ compromissos: [c({ pausado: true })] }), '2027-01-01', '2027-04-30')).toEqual([])
  })
  it('conta que varia usa a média dos três últimos pagamentos', () => {
    const p = (ref: string, v: number) => l(ref, v, { compromissoId: 'luz', ref })
    const d = base({ lancamentos: [p('2026-11-08', 90000), p('2026-12-08', 9000), p('2027-01-08', 12000), p('2027-02-08', 15000)] })
    expect(valorPrevisto(d, c({ varia: true }), '2027-03-08')).toBe(12000)
    expect(valorPrevisto(d, c(), '2027-03-08')).toBe(10000)
  })
})
describe('repetições e dias úteis', () => {
  it('a cada 2 semanas e a cada 2 meses', () => {
    expect(vencimentos(c({ inicio: '2027-03-01', repete: 'quinzenal' }), '2027-03-02', '2027-04-15')).toEqual(['2027-03-15', '2027-03-29', '2027-04-12'])
    expect(vencimentos(c({ inicio: '2027-01-31', repete: 'bimestral' }), '2027-02-01', '2027-08-01')).toEqual(['2027-03-31', '2027-05-31', '2027-07-31'])
  })
  it('feriados fixos e móveis', () => { expect(feriado('2027-12-25')).toBeTruthy(); expect(feriado('2027-03-26')).toBeTruthy(); expect(feriado('2027-03-25')).toBeFalsy() })
  it('quinto dia útil pula feriado e fim de semana', () => expect(diaUtil('2027-01', 5)).toBe('2027-01-08'))
  it('conta em fim de semana anda para o dia útil, mas é a mesma conta', () => {
    const x = c({ inicio: '2027-03-06', ajuste: 'depois' }) // sábado
    expect(cairEm(x, '2027-03-06')).toBe('2027-03-08'); expect(cairEm({ ...x, ajuste: 'antes' }, '2027-03-06')).toBe('2027-03-05')
    expect(agenda(base({ compromissos: [x] }), '2027-03-08', '2027-03-08')[0]).toMatchObject({ ref: '2027-03-08', chave: '2027-03-06' })
  })
})
describe('fatura do cartão', () => {
  it('a compra do dia do fechamento já vai para a próxima', () => {
    expect(cicloDe(roxo, '2027-03-02')).toMatchObject({ fecha: '2027-03-03', vence: '2027-03-10' })
    expect(cicloDe(roxo, '2027-03-03')).toMatchObject({ fecha: '2027-04-03', vence: '2027-04-10' })
    expect(cicloDe({ ...roxo, fecha: 28, vence: 5 }, '2027-02-27').vence).toBe('2027-03-05')
  })
  const d = base({ lancamentos: [l('2027-02-20', 5000, { contaId: 'cc' }), l('2027-03-02', 2500, { contaId: 'cc' }), l('2027-03-03', 900, { contaId: 'cc' })] }, roxo)
  it('soma as compras do ciclo e some depois de paga', () => {
    expect(valorFatura(d, 'cc', '2027-03-10')).toBe(7500); expect(comprasDaFatura(d, 'cc', '2027-03-10')).toHaveLength(2)
    const v = emAberto(d, 7, HOJE)[0]; expect(v).toMatchObject({ valor: 7500, ref: '2027-03-10' })
    const p = quitar(d, v, v.valor, 'principal', HOJE)
    expect(p.lancamentos.at(-1)).toMatchObject({ tipo: 'transferencia', paraContaId: 'cc' }); expect(abertas(p)).toEqual([])
    expect(valorFatura(p, 'cc', '2027-04-10')).toBe(900)
  })
  it('a fatura sai do dinheiro livre', () => expect(livreAgora(d, HOJE).livre).toBe(100000 - 7500))
  it('cartão sem os dias: a dívida que nenhuma conta cobre também sai do livre, sem contar duas vezes', () => {
    const { fecha: _f, vence: _v, desde: _d, ...simples } = roxo; void [_f, _v, _d]
    const s = base({ lancamentos: [l('2027-03-02', 8000, { contaId: 'cc' })] }, simples)
    expect(cartaoSolto(s, HOJE)).toBe(8000); expect(livreAgora(s, HOJE).livre).toBe(92000)
    const m = { ...s, compromissos: [c({ id: 'f', cartaoId: 'cc', valor: 8000, repete: 'unica' as const, inicio: '2027-03-15' })] }
    expect(cartaoSolto(m, HOJE)).toBe(0); expect(livreAgora(m, HOJE).livre).toBe(92000)
  })
})
describe('parcelas', () => {
  it('não perde centavo e respeita mês curto', () => {
    const xs = parcelar(l('2027-01-31', 10000, { contaId: 'cc' }), 3)
    expect(xs.map(x => [x.data, x.valor])).toEqual([['2027-01-31', 3334], ['2027-02-28', 3333], ['2027-03-31', 3333]])
    const d = base({ lancamentos: xs }); expect(irmas(d, xs[1])).toHaveLength(3); expect(seguintes(d, xs[1]).map(x => x.parcela!.i)).toEqual([2, 3])
  })
})
it('limite só de um mês vale naquele mês', () => { const k = { id: 'a', nome: 'A', icone: '', cor: '', tipo: 'gasto' as const, orcamento: 100, limites: { '2027-03': 50 } }; expect([limiteEm(k, '2027-03'), limiteEm(k, '2027-04')]).toEqual([50, 100]) })

describe('texto compartilhado', () => {
  it('comprovante de Pix enviado', () => expect(lerComprovante('Comprovante de Pix\nValor\nR$ 1.234,56\nData 08/03/2027 - 14:22\nPara\nPadaria Exemplo\nCNPJ 00.000.000/0001-00', HOJE)).toEqual({ tipo: 'gasto', valor: 123456, data: '2027-03-08', descricao: 'Padaria Exemplo' }))
  it('Pix recebido, com mês por extenso', () => expect(lerComprovante('Você recebeu um Pix de R$ 50,00\n05 MAR 2027\nDe: Fulana Teste', HOJE)).toEqual({ tipo: 'entrada', valor: 5000, data: '2027-03-05', descricao: 'Fulana Teste' }))
  it('sem valor não inventa', () => expect(lerComprovante('oi, tudo bem?', HOJE)).toBeNull())
  it('link de loja', () => {
    expect(lerLink('Fone Bluetooth XYZ | Amazon https://loja.exemplo/dp/123 R$ 199,90')).toEqual({ nome: 'Fone Bluetooth XYZ', link: 'https://loja.exemplo/dp/123', preco: 19990 })
    expect(lerLink('https://www.loja.exemplo/fone-de-ouvido-azul/p')).toMatchObject({ nome: expect.stringMatching(/fone de ouvido azul/i) })
  })
})
