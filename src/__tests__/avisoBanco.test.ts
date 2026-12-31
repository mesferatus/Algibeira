import { describe, expect, it } from 'vitest'
import { casarAvisos, entrarAvisos, lerAviso } from '../lib/avisoBanco'
import { alinhar, chegou, type Banco } from '../lib/banco'
import { naConta } from '../lib/contas'
import { iso } from '../lib/date'
import { vazio } from '../lib/padrao'
import type { Aviso } from '../lib/aparelho'
import type { Data } from '../lib/types'

const le = (texto: string, titulo = 'Itaú') => lerAviso({ titulo, texto }), AGORA = Date.now(), HOJE = iso(new Date(AGORA))
const av = (id: string, texto: string, em = AGORA - 60_000, app = 'com.itau'): Aviso => ({ id, app, titulo: 'Itaú', texto, em })
const conta = (id: string, tipo: 'corrente' | 'cartao', saldoInicial = 0) => ({ id, nome: id, tipo, icone: '', cor: '', saldoInicial })
const base = (): Data => ({ ...vazio(), contas: [conta('c', 'corrente', 100000), conta('k', 'cartao')], lancamentos: [], compromissos: [], settings: { ...vazio().settings, contaPadrao: 'c' } })
const banco = (p: Partial<Banco> = {}): Banco => ({ id: 'x', segredo: 'y', itens: ['i'], desde: '2020-01-01', vistos: [], linhas: [], acertado: true, em: AGORA, contas: [{ id: 'ac', item: 'i', nome: 'Conta', cartao: false, saldo: 100000, ate: AGORA - 3_600_000, para: 'c' }, { id: 'kc', item: 'i', nome: 'Cartão', cartao: true, para: 'k' }], ...p })

describe('ler o aviso do banco', () => {
  it.each([
    ['Compra aprovada no cartão final 1234: R$ 45,90 em PADARIA EXEMPLO.', -4590, true, 'PADARIA EXEMPLO'],
    ['Compra de R$ 1.234,56 aprovada em LOJA BOA no cartão final 1234', -123456, true, 'LOJA BOA'],
    ['Compra no débito de R$ 12,00 em MERCADO BOM, às 10:22', -1200, false, 'MERCADO BOM'],
    ['Você enviou R$ 25,90 via Pix para Ana Souza', -2590, false, 'Pix enviado Ana Souza'],
    ['Pix realizado! Você enviou um Pix de R$ 10,00 para Fulana de Tal.', -1000, false, 'Pix enviado Fulana de Tal'],
    ['Você recebeu R$ 80,00 via Pix de Carlos Lima', 8000, false, 'Pix recebido Carlos Lima'],
    ['Você recebeu um Pix de R$ 80,00 de Carlos Lima', 8000, false, 'Pix recebido Carlos Lima'],
    ['Compra aprovada em LOJA BOA R$ 200,00 em 4x', -5000, true, 'LOJA BOA (1/4)'],
  ])('%s', (t, valor, cartao, descricao) => { expect(le(t)).toEqual({ valor, cartao, descricao }) })
  it.each(['Compra não aprovada: R$ 45,90 em PADARIA', 'Sua fatura fechou em R$ 300,00', 'Você tem R$ 5.000,00 de limite', 'Pix agendado de R$ 10,00 para Ana', 'Recebemos o pagamento da sua fatura de R$ 300,00', 'Seu cofrinho rendeu R$ 1,00', 'Olá!'])('não é gasto: %s', t => { expect(le(t)).toBe('ignora') })
  it('na dúvida, não inventa', () => { expect(le('R$ 10,00 na sua conta')).toBeUndefined(); expect(le('Compra de R$ 10,00. Total do mês R$ 50,00')).toBeUndefined() })
})

describe('pôr o aviso no app', () => {
  it('cada um na sua conta, uma vez só, e Pix de alguém não conta como renda', () => {
    const xs = [av('1', 'Você enviou R$ 25,90 via Pix para Ana'), av('2', 'Compra aprovada no cartão final 1: R$ 45,90 em PADARIA'), av('3', 'Compra aprovada no cartão final 1: R$ 45,90 em PADARIA', AGORA - 50_000, 'com.itaucard.activity'), av('4', 'Você recebeu R$ 80,00 via Pix de Carlos'), av('5', 'R$ 10,00 na sua conta')]
    const r = entrarAvisos(base(), banco(), xs); expect(r.feitos).toEqual(expect.arrayContaining(['1', '2', '3', '4'])); expect(r.feitos).not.toContain('5')
    expect(new Set(r.d.lancamentos.map(l => `${l.contaId} ${l.tipo} ${l.valor} ${!!l.fora}`))).toEqual(new Set(['k gasto 4590 false', 'c gasto 2590 false', 'c entrada 8000 true'])); expect(r.d.lancamentos).toHaveLength(3)
    expect(entrarAvisos(r.d, banco(), xs).entrou).toEqual([])
  })
  it('sem banco ligado também funciona', () => { expect(entrarAvisos(base(), null, [av('1', 'Você enviou R$ 25,90 via Pix para Ana')]).d.lancamentos[0].contaId).toBe('c') })
  it('o saldo cai na hora e continua certo; quando o banco manda, é o mesmo lançamento', () => {
    const d = entrarAvisos(base(), banco(), [av('1', 'Você enviou R$ 25,90 via Pix para Ana')]).d; expect(naConta(alinhar(d, banco(), HOJE), 'c', HOJE)).toBe(97410)
    const b = banco({ contas: [{ ...banco().contas[0], saldo: 97410, ate: AGORA }], linhas: [{ data: HOJE, valor: -2590, descricao: 'PIX TRANSF ANA', fit: 'pg:9', origem: 'ac' }] })
    const e = alinhar(casarAvisos(d, b, chegou(d, b)), b, HOJE); expect(e.lancamentos).toHaveLength(1); expect(e.lancamentos[0].fit).toBe('pg:9'); expect(naConta(e, 'c', HOJE)).toBe(97410)
  })
  it('o que o banco não confirmou deixa de contar', () => {
    const d = entrarAvisos(base(), banco(), [av('1', 'Você enviou R$ 25,90 via Pix para Ana', AGORA - 8 * 86_400_000)]).d; expect(casarAvisos(d, banco(), []).lancamentos[0].fora).toBe(true)
    const novo = entrarAvisos(base(), banco(), [av('1', 'Você enviou R$ 25,90 via Pix para Ana')]).d; expect(casarAvisos(novo, banco(), [])).toBe(novo)
  })
})
