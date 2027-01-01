import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { aplicadoEm, vigiarBanco, soRenda, regra3, foraDosCofres, guardadoCerto, faltaGuardado, arrumar, desviado, devolver, guardadoAntes, alinhar, buscar, chegou, comDiaDoBanco, diaDaqui, explicarErro, ErroBanco, estadoBanco, horaDeBuscar, juntarContas, lerItens, lerTransacao, ligarBanco, manterCofrinho, novos, palpite, periodo, pistaDe, sobras, soltas, type Banco } from '../lib/banco'
import { lerExtrato, porNoApp, preparar } from '../lib/extrato'
import { caixinha, doCofrinho, cdbPelaConta, emCdb, guardadosDa, rendeuCada, seguirBanco, rendimento } from '../lib/investeBanco'
import { patrimonio, pontoEm, entrouNoMes, gastoAte, liquidos, guardadoTotal, naConta, nasContas, saldoConta } from '../lib/contas'
import { vazio } from '../lib/padrao'
import type { Compromisso, Conta, Data } from '../lib/types'

const HOJE = '2026-05-20', A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222'
const conta = (id: string, nome: string, tipo: Conta['tipo'] = 'corrente'): Conta => ({ id, nome, tipo, icone: '🏦', cor: '#fff', saldoInicial: 0 })
const base = (): Data => ({ ...vazio(), contas: [conta('c', 'Nubank'), conta('k', 'Cartão roxo', 'cartao')] })
const banco = (p: Partial<Banco> = {}): Banco => ({ id: 'cli', segredo: 'seg', itens: [A], contas: [{ id: 'ac', item: A, nome: 'Nubank', cartao: false, para: 'c' }], desde: '2026-05-01', linhas: [], vistos: [], ...p })
const tx = (id: string, amount: number, p: object = {}) => ({ id, amount, type: amount < 0 ? 'DEBIT' : 'CREDIT', status: 'POSTED', date: '2026-05-10T15:00:00.000Z', description: 'Padaria Sol', currencyCode: 'BRL', ...p })
const linhas = (...xs: object[]) => xs.map(x => ({ ...(lerTransacao(x as Record<string, unknown>, false, HOJE) as Exclude<ReturnType<typeof lerTransacao>, null | 'moeda'>), origem: 'ac' }))

describe('ler o que a Pluggy manda', () => {
  it('sinal, dia de Brasília, parcela e o que fica de fora', () => {
    expect(lerTransacao(tx('1', -12.5), false, HOJE)).toMatchObject({ valor: -1250, data: '2026-05-10', fit: 'pg:1', descricao: 'Padaria Sol' })
    expect(lerTransacao(tx('2', 30, { type: 'DEBIT', status: 'PENDING', creditCardMetadata: { installmentNumber: 2, totalInstallments: 5, payeeMCC: 5411 } }), true, HOJE)).toMatchObject({ valor: -3000, descricao: 'Padaria Sol (2/5)', pista: 'mercado' })
    expect(lerTransacao(tx('3', -5, { status: 'PENDING' }), false, HOJE)).toBeNull()
    expect(lerTransacao(tx('4', 30, { type: 'DEBIT', date: '2026-06-10T12:00:00.000Z' }), true, HOJE)).toBeNull()
    expect(lerTransacao(tx('5', 10, { currencyCode: 'USD' }), true, HOJE)).toBe('moeda')
    expect(lerTransacao(tx('6', 10, { currencyCode: 'USD', amountInAccountCurrency: 55.1, type: 'DEBIT' }), true, HOJE)).toMatchObject({ valor: -5510 })
    expect(diaDaqui('2026-05-11T01:30:00.000Z')).toBe('2026-05-10'); expect(diaDaqui('2026-05-11T00:00:00.000Z')).toBe('2026-05-11')
    expect(pistaDe(undefined, 'Taxi and ride-hailing')).toBe('transporte'); expect(pistaDe(undefined, 'Credit card payment')).toBeUndefined()
  })
  it('códigos colados de qualquer jeito', () => expect(lerItens(`Nubank: ${A.toUpperCase()}\n${B}, ${A} xx`)).toEqual([A, B]))
  it('Pix ganha o nome de quem recebeu e o recado', () => expect(lerTransacao(tx('7', -40, { description: 'Pix enviado', paymentData: { receiver: { name: 'SHPP BRASIL' }, reason: 'capinha' } }), false, HOJE)).toMatchObject({ descricao: 'Pix enviado SHPP BRASIL', obs: 'capinha' }))
})
describe('conferir', () => {
  it('entra uma vez só, mesmo já anotado à mão, vindo de arquivo ou com o código trocado', () => {
    let d = base(); d.lancamentos = [{ id: 'm', tipo: 'gasto', valor: 1250, data: '2026-05-09', descricao: 'Pão', contaId: 'c', criadoEm: '' }]
    const b = banco({ linhas: linhas(tx('1', -12.5), tx('2', -7)) }); expect(novos(chegou(d, b)).map(x => x.fit)).toEqual(['pg:2'])
    const xs = chegou(d, b); d = porNoApp(d, novos(xs), xs); expect(d.lancamentos).toHaveLength(2); expect(d.lancamentos[0].fit).toBe('pg:1'); expect(novos(chegou(d, b))).toHaveLength(0)
    expect(novos(chegou(d, banco({ linhas: linhas(tx('9', -12.5), tx('8', -7)) })))).toHaveLength(0) // reconectou: códigos novos
    const ofx = preparar(d, lerExtrato('<OFX><STMTTRN><DTPOSTED>20260510<TRNAMT>-7.00<FITID>Z<MEMO>PADARIA</STMTTRN></OFX>'), 'c'); expect(ofx[0].ja).toBeTruthy()
  })
  it('duas compras iguais no mesmo dia são duas', () => { let d = base(); const b = banco({ linhas: linhas(tx('1', -5)) }); d = porNoApp(d, chegou(d, b)); expect(novos(chegou(d, banco({ linhas: linhas(tx('1', -5), tx('2', -5)) }))).map(x => x.fit)).toEqual(['pg:2']) })
  it('o que ficou de fora não volta, e conta sem destino não aparece', () => { const l = linhas(tx('1', -5)); expect(novos(chegou(base(), banco({ linhas: l, vistos: ['pg:1'] })))).toHaveLength(0); expect(chegou(base(), banco({ linhas: l, contas: [{ id: 'ac', item: A, nome: 'x', cartao: false, para: '' }] }))).toHaveLength(0) })
  const luz: Compromisso = { id: 'luz', nome: 'Luz', direcao: 'pagar', valor: 9000, inicio: '2026-05-08', repete: 'mensal', categoriaId: 'casa' }
  it('conta cadastrada é paga uma vez; só o valor igual vira pergunta', () => {
    let d: Data = { ...base(), compromissos: [luz] }; const l = linhas(tx('1', -90, { description: 'PAG LUZ SA' }), tx('2', -90, { description: 'Loja' }))
    const xs = chegou(d, banco({ linhas: l })), p = xs.find(x => x.fit === 'pg:1')!; expect(p.paga).toMatchObject({ certo: true })
    d = porNoApp(d, xs.map(x => ({ ...x, pagar: x.paga?.certo }))); expect(d.lancamentos.filter(x => x.compromissoId === 'luz')).toMatchObject([{ fit: 'pg:1', valor: 9000 }]); expect(d.lancamentos).toHaveLength(2)
    expect(chegou({ ...base(), compromissos: [luz] }, banco({ linhas: linhas(tx('2', -90, { description: 'Loja' })) }))[0].paga).toMatchObject({ certo: false })
  })
  it('fatura do cartão vira transferência; dinheiro entre contas suas vem desmarcado', () => {
    const d: Data = { ...base(), compromissos: [{ ...luz, id: 'f', nome: 'Fatura', cartaoId: 'k', valor: 30000 }] }, xs = chegou(d, banco({ linhas: linhas(tx('1', -300, { description: 'Pagamento de fatura' }), tx('2', -50, { category: 'Same person transfer' })) }))
    expect(novos(xs).map(x => x.fit)).toEqual(['pg:1']); expect(porNoApp(d, novos(xs).map(x => ({ ...x, pagar: true }))).lancamentos).toMatchObject([{ tipo: 'transferencia', paraContaId: 'k', fit: 'pg:1' }])
  })
  it('aprende com quem recebeu, mas não com um Pix sem nome', () => {
    const d = base(), j = { tipo: 'gasto' as const, valor: 1, data: '2026-05-02', contaId: 'c', categoriaId: 'beleza', criadoEm: '' }
    d.lancamentos = [{ ...j, id: 'a', descricao: 'Pix enviado SHPP BRASIL' }, { ...j, id: 'b', descricao: 'Pix enviado' }]
    const xs = chegou(d, banco({ linhas: linhas(tx('1', -40, { description: 'Pix enviado SHPP BRASIL' }), tx('2', -41, { description: 'Pix enviado' })) }))
    expect(xs.find(x => x.fit === 'pg:1')!.categoriaId).toBe('beleza'); expect(xs.find(x => x.fit === 'pg:2')!.categoriaId).toBeUndefined()
  })
})
vi.mock('../lib/idb', () => ({ kvGet: async () => undefined, kvSet: async () => undefined, kvDel: async () => undefined, kvKeys: async () => [] }))
describe('trocar a conexão', () => {
  it('a conta nova fica no lugar da antiga e nada entra em dobro nem volta como novidade', async () => {
    vi.stubGlobal('fetch', async (u: string) => { const c = new URL(u), novo = u.includes(B) || u.includes('=n'), r = (j: unknown) => new Response(JSON.stringify(j)); const p = novo ? 'n' : 'v'
      return c.pathname === '/auth' ? r({ apiKey: 'k' }) : c.pathname === '/accounts' ? r({ results: [{ id: `${p}p`, type: 'BANK', subtype: 'SAVINGS_ACCOUNT', name: 'x', balance: 0 }, { id: `${p}c`, type: 'BANK', name: 'Conta', number: '123/4567-8', balance: 10 }, ...(novo ? [{ id: 'nk', type: 'CREDIT', name: 'Cartão', number: '9999', balance: 5 }] : [])] }) : c.pathname.startsWith('/items/') ? r({ connector: { name: 'Itaú' } }) : c.pathname === '/investments' ? r({ results: [] })
        : r({ results: u.includes('=nk') || u.includes(`=${p}p`) ? [] : [1, 2, 3, 3].map((v, i) => tx(`${p}${i}`, -v, { date: new Date(Date.now() - 5 * 86400000).toISOString() })), next: null }) })
    let d: Data = { ...base(), contas: [conta('c', 'Conta principal'), conta('outra', 'Outra'), conta('k', 'Cartão', 'cartao')] }
    await ligarBanco('i', 's', [A], d); const b = () => estadoBanco().b!; b().contas.find(c => c.id === 'vc')!.para = 'c'
    const xs = novos(chegou(d, b())); expect(xs).toHaveLength(4); d = porNoApp(d, xs.slice(0, 3)); b().vistos = xs.map(x => x.fit!)
    await ligarBanco('', '', [B], d).catch(() => undefined); await ligarBanco('i', 's', [B], d)
    expect(b().contas.map(c => [c.id, c.para])).toEqual([['np', ''], ['nc', 'c'], ['nk', 'k']]); expect(novos(chegou(d, b()))).toHaveLength(0); expect(chegou(d, b()).filter(x => x.ja)).toHaveLength(3); vi.unstubAllGlobals()
  })
})
describe('buscar', () => {
  const idas: string[] = []; let falha = false
  beforeEach(() => { idas.length = 0; falha = false; vi.stubGlobal('fetch', async (u: string, o: RequestInit) => {
    const url = new URL(u); idas.push(`${o.method} ${url.pathname}${url.search}`); const r = (j: unknown, status = 200) => new Response(JSON.stringify(j), { status })
    if (url.pathname === '/auth') return JSON.parse(o.body as string).clientSecret === 'errado' ? r({ codeDescription: 'CLIENT_KEYS_UNAUTHORIZED' }, 401) : r({ apiKey: 'k' })
    if (falha && u.includes(B)) return r({}, 500)
    if (url.pathname === '/accounts') return r({ results: url.searchParams.get('itemId') === A ? [{ id: 'ac', type: 'BANK', name: 'Conta', balance: 10.5 }] : [{ id: 'cc', type: 'CREDIT', name: 'Cartão', balance: 99 }] })
    if (url.pathname.startsWith('/items/')) return r({ connector: { name: 'Nubank' }, status: 'UPDATED' })
    return r(url.searchParams.get('after') ? { results: [tx('2', -2)], next: null } : { results: [tx('1', -1), tx('0', -9, { date: '2026-04-01T12:00:00.000Z' })], next: `?accountId=${url.searchParams.get('accountId')}&after=x` }) }) })
  afterEach(() => vi.unstubAllGlobals())
  it('segue as páginas, sugere a conta e respeita a data de começo', async () => {
    const r = await buscar(banco({ contas: [], itens: [A, B] }), base(), HOJE)
    expect(r.contas).toMatchObject([{ id: 'ac', nome: 'Nubank · Conta', para: 'c', saldo: 1050 }, { id: 'cc', cartao: true, para: 'k' }]); expect(r.linhas.map(l => l.fit)).toEqual(['pg:1', 'pg:2', 'pg:1', 'pg:2']); expect(r.erro).toBeUndefined()
    expect(idas).toContain('GET /v2/transactions?accountId=ac&dateFrom=2026-05-01')
  })
  it('um banco com problema não apaga o que ele já tinha mandado', async () => { falha = true; const r = await buscar(banco({ itens: [A, B], contas: [{ id: 'cc', item: B, nome: 'Outro', cartao: true, para: 'k' }], linhas: [{ data: '2026-05-02', valor: -1, descricao: 'x', fit: 'pg:z', origem: 'cc' }] }), base(), HOJE); expect(r.linhas.some(l => l.fit === 'pg:z')).toBe(true); expect(r.erro).toMatch(/500/); expect(r.contas).toHaveLength(2) })
  it('a mesma conta em duas conexões entra uma vez só; contas diferentes do mesmo banco entram as duas', async () => {
    const roda = async (n1: string | null, n2: string | null, iguais: boolean) => {
      vi.stubGlobal('fetch', async (u: string) => {
        const url = new URL(u), seg = u.includes(B) || u.includes('acc2'), r = (j: unknown) => new Response(JSON.stringify(j))
        if (url.pathname === '/auth') return r({ apiKey: 'k' })
        if (url.pathname === '/accounts') return r({ results: [{ id: seg ? 'acc2' : 'acc1', type: 'BANK', name: 'Conta', number: seg ? n2 : n1 }] })
        if (url.pathname.startsWith('/items/')) return r({ connector: { name: 'Itaú' } })
        return r({ results: [1, 2, 3].map(i => tx(`${seg ? 'z' : 'y'}${i}`, seg && !iguais ? -i * 7 : -i)), next: null })
      })
      return buscar(banco({ contas: [], itens: [A, B] }), { ...base(), contas: [conta('c', 'Itaú'), conta('d', 'Outra')] }, HOJE)
    }
    for (const [a, b, igual, n] of [['0001/12345-6', '0001/12345-6', true, 3], ['0001/12345-6', '0001/99999-1', true, 6], [null, null, true, 3], [null, null, false, 6]] as const) { const r = await roda(a, b, igual); expect(r.linhas).toHaveLength(n); expect(r.contas.filter(c => c.repete)).toHaveLength(n === 3 ? 1 : 0) }
  })
  it('conexão sem conta nenhuma diz o que falta, pelo que a Pluggy responde dela', async () => {
    const roda = (item: object, status = 200) => { vi.stubGlobal('fetch', async (u: string) => { const c = new URL(u).pathname; return c === '/auth' ? new Response('{"apiKey":"k"}') : c === '/accounts' ? new Response('{"results":[],"total":0}') : new Response(JSON.stringify(item), { status }) }); return buscar(banco({ contas: [] }), base(), HOJE).then(r => r.erro) }
    expect(await roda({}, 404)).toMatch(/Conexões na API.*404/); expect(await roda({ status: 'UPDATING' })).toMatch(/ainda está puxando/); expect(await roda({ status: 'UPDATED' })).toMatch(/UPDATED/); expect(await roda({ status: 'LOGIN_ERROR' })).toMatch(/reconecte/)
  })
  it('poupança vem antes da conta corrente e não toma o lugar dela; aplicação automática não vira gasto', async () => {
    vi.stubGlobal('fetch', async (u: string) => { const c = new URL(u), r = (j: unknown) => new Response(JSON.stringify(j)); return c.pathname === '/auth' ? r({ apiKey: 'k' }) : c.pathname === '/accounts' ? r({ results: [{ id: 'p', type: 'BANK', subtype: 'SAVINGS_ACCOUNT', name: 'x', balance: 5 }, { id: 'cc', type: 'BANK', subtype: 'CHECKING_ACCOUNT', name: 'Conta Corrente', balance: 100, bankData: { automaticallyInvestedBalance: 100 } }] }) : c.pathname.startsWith('/items/') ? r({}) : r({ results: [], next: null }) })
    const d = { ...base(), contas: [conta('principal', 'Conta principal'), conta('k', 'Cartão', 'cartao')] }, x = await buscar(banco({ contas: [] }), d, HOJE); expect(x.contas).toMatchObject([{ id: 'p', nome: 'Poupança', para: '' }, { id: 'cc', para: 'principal', saldo: 10000 }])
    // quem ligou na versão 36 ficou com as duas trocadas
    const antes = (acertado: boolean) => banco({ acertado, contas: [{ id: 'p', item: A, nome: 'x', cartao: false, para: 'principal' }, { id: 'cc', item: A, nome: 'y', cartao: false, para: '' }] }); expect((await buscar(antes(false), d, HOJE)).contas.map(c => c.para)).toEqual(['', 'principal']); expect((await buscar(antes(true), d, HOJE)).contas.map(c => c.para)).toEqual(['principal', ''])
    const xs = chegou(base(), banco({ linhas: linhas(tx('1', -50, { description: 'APL APLIC AUT MAIS' }), tx('2', 0.1, { description: 'REND PAGO APLIC AUT MAIS' })) })); expect(novos(xs).map(l => l.fit)).toEqual(['pg:2'])
  })
  it('chave errada explica o que fazer', async () => { const e = await buscar(banco({ segredo: 'errado' }), base(), HOJE).catch(x => x); expect(explicarErro(e)).toMatch(/não aceitou/); expect(explicarErro(new ErroBanco(401, 'CLIENT_SECRET_EXPIRED'))).toMatch(/venceu/) })
  it('hora de buscar e ponto de partida', () => { const n = 1e12; expect(horaDeBuscar(banco({ em: n }), n + 7 * 3_600_000)).toBe(true); expect(horaDeBuscar(banco({ v: 4, em: n, tentou: n + 7 * 3_600_000 }), n + 7.5 * 3_600_000)).toBe(false); expect(palpite({ ...base(), contas: [conta('c', 'Nubank'), conta('i', 'Inter')] }, 'Banco Inter', false)).toBe('i') })
})
describe('deixar o app igual ao banco', () => {
  const l = (id: string, valor: number, data: string, p: object = {}) => ({ id, tipo: 'gasto' as const, valor, data, descricao: id, contaId: 'c', criadoEm: id, ...p })
  const b = () => banco({ contas: [{ id: 'ac', item: A, nome: 'Nubank', cartao: false, para: 'c', saldo: 50000 }], linhas: linhas(tx('1', -10, { date: '2026-05-01T00:00:00.000Z' }), tx('2', -20), tx('3', 300)) })
  it('acha o que sobra e o repetido, sem mexer no que é de fora do período, recente ou ligado a uma conta', () => {
    const d = base(); d.lancamentos = [l('certo', 2000, '2026-05-09'), l('igual', 2000, '2026-05-10'), l('errado', 777, '2026-05-06'), l('antigo', 5, '2026-04-20'), l('ontem', 900, '2026-05-19'), l('pagou', 800, '2026-05-07', { compromissoId: 'x', ref: '2026-05-07' }), l('outra', 1, '2026-05-06', { contaId: 'k' })]
    const xs = chegou(d, b()); expect(periodo(b(), 'c')).toEqual({ de: '2026-05-01', ate: '2026-05-10' })
    expect(sobras(d, b(), xs, HOJE).map(s => [s.l.id, s.repetido, s.preso]).sort()).toEqual([['certo', true, false], ['errado', false, false], ['pagou', false, true]])
  })
  it('o saldo fica o do banco, com o guardado à parte e o que você acabou de anotar', () => {
    const d: Data = { ...base(), envelopes: [{ id: 'e', nome: 'Cofre', icone: '', cor: '' }], movs: [{ id: 'm', envelopeId: 'e', valor: 10000, data: '2026-05-02' }] }; d.lancamentos = [l('hoje', 1500, HOJE), l('velho', 3000, '2026-05-02')]
    const r = alinhar(d, b(), HOJE); expect(naConta(r, 'c', HOJE)).toBe(48500); expect(alinhar(r, b(), HOJE)).toBe(r)
    expect(alinhar(d, banco(), HOJE)).toBe(d) // sem saldo do banco, não mexe
  })
  it('o que foi anotado antes de o banco mandar o saldo, ou que ele já mostrou, não soma de novo', () => {
    const d = base(), em = Date.parse('2026-05-20T12:00:00Z'), x = { ...b(), em, contas: [{ ...b().contas[0], ate: em }] }
    d.lancamentos = [l('salario', 97700, '2026-05-19', { tipo: 'entrada', criadoEm: '2026-05-20T09:00:00.000Z' }), l('depois', 1500, HOJE, { criadoEm: '2026-05-20T13:00:00.000Z' })]
    expect(naConta(alinhar(d, x, HOJE), 'c', HOJE)).toBe(48500)
  })
  it('duas contas do app para o mesmo banco viram uma, sem repetir e sem perder o que estava ligado', () => {
    const d: Data = { ...base(), contas: [{ ...conta('v', 'Conta principal'), saldoInicial: 345000 }, conta('c', 'Banco Azul'), { ...conta('din', 'Carteira', 'dinheiro'), saldoInicial: 5000 }, { ...conta('k', 'Cartão', 'cartao'), pagaCom: 'v' }], envelopes: [{ id: 'e', nome: 'Cofre', icone: '', cor: '', contaId: 'v' }] }
    d.lancamentos = [l('mao', 2000, '2026-05-09', { contaId: 'v', categoriaId: 'casa', compromissoId: 'x', ref: '2026-05-09' }), l('copia', 2000, '2026-05-10', { fit: 'pg:2' }), l('entrou', 30000, '2026-05-10', { tipo: 'entrada', fit: 'pg:3' }), l('passou', 700, '2026-05-10', { tipo: 'transferencia', contaId: 'v', paraContaId: 'c' }), l('antigo', 100, '2026-01-02', { contaId: 'v' })]
    expect(soltas(d, b())).toEqual({ alvo: 'c', de: ['v'] }); expect(soltas(d, { ...b(), separadas: ['v'] })).toBeUndefined()
    const { d: r, repetidos } = juntarContas(d, ['v'], 'c'); expect(repetidos.map(x => x.id)).toEqual(['copia']); expect(r.lancamentos.map(x => [x.id, x.contaId, x.fit])).toEqual([['mao', 'c', 'pg:2'], ['entrou', 'c', 'pg:3'], ['antigo', 'c', undefined]])
    expect(r.lancamentos[0]).toMatchObject({ compromissoId: 'x', categoriaId: 'casa', data: '2026-05-10' }); expect(r.contas.map(c => [c.id, !!c.arquivada, c.pagaCom])).toEqual([['v', true, undefined], ['c', false, undefined], ['din', false, undefined], ['k', false, 'c']]); expect(r.envelopes[0].contaId).toBe('c'); expect(r.settings.contaPadrao).toBe('c')
    const fim = alinhar(r, b(), HOJE); expect(nasContas(fim, HOJE)).toBe(55000); expect(soltas(fim, b())).toBeUndefined(); expect(juntarContas(r, ['v'], 'c').d).toBe(r)
  })
  it('conta corrente do banco ligada nos cofrinhos: tudo volta para a principal, uma vez só, e o cofrinho recupera o valor', () => {
    const d: Data = { ...base(), contas: [{ ...conta('v', 'Conta principal'), saldoInicial: 345000 }, { ...conta('c', 'Cofrinhos'), saldoInicial: 48500 }, conta('k', 'Cartão', 'cartao')] }
    d.lancamentos = [l('mao', 2000, '2026-05-09', { contaId: 'v', compromissoId: 'x', ref: '2026-05-09' }), l('veio', 2000, '2026-05-10', { fit: 'pg:2' }), l('entrou', 30000, '2026-05-10', { tipo: 'entrada', fit: 'pg:3' }), l('fatura', 1000, '2026-05-01', { tipo: 'transferencia', paraContaId: 'k', fit: 'pg:1' }), l('meu', 500, '2026-05-10')]
    const x = b(); expect(soltas(d, x)).toBeUndefined(); expect(alinhar(d, x, HOJE)).toBe(d); expect(palpite(d, 'itau', false)).toBe('v')
    expect(desviado(d, x)).toEqual({ de: 'c', alvo: 'v' }); const certo = { ...x, contas: [{ ...x.contas[0], para: 'v' }] }; expect(desviado(d, certo)).toEqual({ de: 'c', alvo: 'v' })
    const copia = (contas: Conta[], ls = d.lancamentos) => ({ at: '2026-05-19T12:00:00.000Z', data: { ...d, contas, lancamentos: ls } }); expect(guardadoAntes(d, [copia(d.contas), copia([d.contas[0], { ...d.contas[1], saldoInicial: 90000 }], [])], 'c')).toBe(90000)
    const { d: r, repetidos, quantos } = devolver(d, { de: 'c', alvo: 'v' }, 90000, HOJE); expect(quantos).toBe(3); expect(repetidos.map(y => y.id)).toEqual(['veio'])
    expect(r.lancamentos.map(y => [y.id, y.contaId, y.fit])).toEqual([['mao', 'v', 'pg:2'], ['entrou', 'v', 'pg:3'], ['fatura', 'v', 'pg:1'], ['meu', 'c', undefined]]); expect(r.lancamentos[0]).toMatchObject({ compromissoId: 'x' })
    const fim = alinhar(r, certo, HOJE); expect(nasContas(fim, HOJE)).toBe(50000); expect(saldoConta(fim, 'c', HOJE)).toBe(90000); expect(desviado(fim, certo)).toBeUndefined(); expect(soltas(fim, certo)).toBeUndefined(); expect(novos(chegou(fim, certo))).toHaveLength(0)
  })
  it('arruma sozinho: histórico que entrou duas vezes nos cofrinhos fica uma vez só na principal, e cofrinho e aplicação saem dos gastos', () => {
    const d: Data = { ...base(), contas: [{ ...conta('v', 'Conta principal'), saldoInicial: 345000 }, conta('c', 'Cofrinhos'), conta('k', 'Cartão', 'cartao')] }, p = { tipo: 'gasto' as const, contaId: 'c', criadoEm: 'x', data: '2026-05-10' }
    d.lancamentos = [1, 2].flatMap(n => [{ ...p, id: `a${n}`, valor: 2000, descricao: 'Padaria', fit: n > 1 ? 'pg:2' : 'pg:velho' }, { ...p, id: `b${n}`, valor: 5000, descricao: 'APLICACAO COFRINHOS', fit: n > 1 ? 'pg:3' : 'pg:velho3' }])
    d.lancamentos.push({ ...p, id: 'cdb', valor: 900, descricao: 'APLICACAO CDB', fit: 'pg:4' }, { ...p, id: 'meu', valor: 333, descricao: 'Feira', data: '2026-05-08' })
    const x = banco({ acertado: true, contas: [{ id: 'ac', item: A, nome: 'itau', cartao: false, para: 'v', saldo: 18600 }], linhas: linhas(tx('0', -1, { date: '2026-05-01T00:00:00.000Z' }), tx('2', -20, { description: 'Padaria' }), tx('3', -50, { description: 'APLICACAO COFRINHOS' }), tx('4', -9, { description: 'APLICACAO CDB' })) })
    const r = arrumar(d, x, desviado(d, x)!, 88000, HOJE); expect(r.lancamentos.map(y => [y.tipo, y.valor, y.contaId, y.paraContaId])).toEqual([['gasto', 2000, 'v', undefined], ['transferencia', 5000, 'v', 'c'], ['gasto', 333, 'c', undefined]])
    expect(nasContas(r, HOJE)).toBe(18600); expect(saldoConta(r, 'c', HOJE)).toBe(88000); expect(desviado(r, x)).toBeUndefined()
  })
  it('cofrinhos e CDB com o mesmo nome: ignora os velhos e separa pelo total que a pessoa disse', async () => {
    const inv = [['a', 3000.5, '2026-05-19'], ['b', 250.25, '2026-05-19'], ['c', 90, '2026-05-19'], ['velho', 700, '2025-11-02'], ['x', 12.3, '2026-05-18']].map(([id, balance, date]) => ({ id, balance, date: `${date}T00:00:00.000Z`, name: id === 'x' ? 'ACAO' : 'CDB', type: id === 'x' ? 'EQUITY' : 'FIXED_INCOME', status: 'ACTIVE' }))
    vi.stubGlobal('fetch', async (u: string) => { const c = new URL(u).pathname; return new Response(JSON.stringify(c === '/auth' ? { apiKey: 'k' } : c === '/accounts' ? { results: [{ id: 'ac', type: 'BANK', balance: 1 }, { id: 'cc', type: 'CREDIT', name: 'Cartão', balance: 190.5 }] } : c === '/investments' ? { results: inv } : { results: u.includes('=cc') ? [tx('f', 180, { type: 'DEBIT', status: 'PENDING', date: '2026-07-05T12:00:00.000Z' })] : [] })) })
    const d: Data = { ...base(), contas: [conta('c', 'Conta'), conta('p', 'Cofrinhos', 'poupanca'), conta('k', 'Cartão', 'cartao')] }, r = await buscar(banco({ contas: [] }), d, HOJE)
    expect(r.contas.map(c => [c.nome, c.saldo])).toEqual([['Conta', 100], ['Cartão', 19050], ['Investimentos no banco', 335305]]); expect(foraDosCofres(banco(r), 99999)).toBeUndefined()
    const foraCofre = foraDosCofres(banco(r), 325080); expect(foraCofre).toEqual(['c']); expect((await buscar(banco({ ...r, foraCofre }), d, HOJE)).contas.slice(2)).toMatchObject([{ nome: 'Cofrinhos no banco', saldo: 325075, para: 'p' }, { saldo: 10230, para: '' }]); vi.unstubAllGlobals()
  })
  it('o total dos cofrinhos já inclui os envelopes: não soma duas vezes', () => {
    const d: Data = { ...base(), contas: [conta('c', 'Conta'), { ...conta('p', 'Cofrinhos', 'poupanca'), saldoInicial: 88000 }], envelopes: [{ id: 'e', nome: 'Reserva', icone: '', cor: '' }], movs: [{ id: 'm', envelopeId: 'e', valor: 110000, data: '2026-05-02' }] }, x = { ...b(), acertado: true }
    expect(faltaGuardado(d, x)?.id).toBe('p'); expect(faltaGuardado(d, { ...x, guardado: true })).toBeUndefined(); const r = guardadoCerto(d, x, 'p', 500000, HOJE)
    expect(nasContas(r, HOJE)).toBe(50000); expect(guardadoTotal(r, HOJE)).toBe(500000); expect(r.envelopes[0].contaId).toBe('p'); expect(guardadoCerto(d, x, 'p', 1000, HOJE).envelopes[0].contaId).toBeUndefined()
  })
  it('poupança vazia do banco nunca zera o cofrinho do app, nem é ligada a ele sozinha', async () => {
    const d: Data = { ...base(), contas: [conta('c', 'Conta'), { ...conta('p', 'Cofrinhos', 'poupanca'), saldoInicial: 88000 }] }, x = banco({ contas: [{ id: 'ap', item: A, nome: 'Poupança', cartao: false, para: 'p', saldo: 0 }] })
    expect(alinhar(d, x, HOJE)).toBe(d); expect(palpite(d, 'Poupança', false, [], true)).toBe('')
    vi.stubGlobal('fetch', async (u: string) => { const c = new URL(u).pathname; return new Response(JSON.stringify(c === '/auth' ? { apiKey: 'k' } : c === '/accounts' ? { results: [{ id: 'ap', type: 'BANK', subtype: 'SAVINGS_ACCOUNT', balance: 0 }] } : { results: [] })) })
    expect((await buscar(x, d, HOJE)).contas[0].para).toBe(''); vi.unstubAllGlobals()
  })
  it('aplicação em cofrinho vira transferência, some do que é gasto e não muda quanto o cofrinho tem', async () => {
    const d: Data = { ...base(), contas: [conta('c', 'Conta'), { ...conta('p', 'Cofrinhos', 'poupanca'), saldoInicial: 88000 }] }, x = banco({ contas: [{ id: 'ac', item: A, nome: 'x', cartao: false, para: 'c', saldo: 18622 }], linhas: linhas(tx('1', -50, { description: 'Saída APLICACAO COFRINHOS' }), tx('2', 20, { description: 'Entrada RESGATE COFRINHOS' }), tx('3', -9, { description: 'APLICACAO CDB' })) })
    const xs = chegou(d, x); expect(novos(xs).map(l => l.fit).sort()).toEqual(['pg:1', 'pg:2']); const r = alinhar(manterCofrinho(d, porNoApp(d, novos(xs)), x, HOJE), x, HOJE)
    expect(r.lancamentos.map(l => [l.tipo, l.contaId, l.paraContaId])).toEqual([['transferencia', 'c', 'p'], ['transferencia', 'p', 'c']]); expect(saldoConta(r, 'p', HOJE)).toBe(88000); expect(naConta(r, 'c', HOJE)).toBe(18622); expect(novos(chegou(r, x))).toHaveLength(0)
    const com = { ...x, contas: [...x.contas, { id: 'inv:cofre:x', item: A, nome: 'Cofrinhos', cartao: false, para: 'p', saldo: 90000 }] }; expect(saldoConta(alinhar(manterCofrinho(d, r, com, HOJE), com, HOJE), 'p', HOJE)).toBe(90000)
  })
  it('com o cartão ligado, a fatura paga abate dele e a dívida fica a do banco; sem ele, fica de fora', () => {
    const d = base(), l = linhas(tx('1', -300, { description: 'PAGTO FATURA CARTAO' })), so = banco({ linhas: l }), xs = chegou(d, so); expect(novos(xs)).toHaveLength(0)
    const x = banco({ linhas: l, contas: [...so.contas, { id: 'cc', item: A, nome: 'Cartão', cartao: true, para: 'k', saldo: 4500 }] }), r = porNoApp(d, novos(chegou(d, x))); expect(r.lancamentos).toMatchObject([{ tipo: 'transferencia', paraContaId: 'k' }]); expect(saldoConta(alinhar(r, x, HOJE), 'k', HOJE)).toBe(-4500)
  })
  it('cofrinhos chegam como investimento e vão para a conta certa; os outros investimentos não entram sozinhos', async () => {
    const d: Data = { ...base(), contas: [conta('c', 'Conta'), conta('p', 'Cofrinhos', 'poupanca')] }; vi.stubGlobal('fetch', async (u: string) => { const c = new URL(u).pathname; return new Response(JSON.stringify(c === '/auth' ? { apiKey: 'k' } : c === '/accounts' ? { results: [{ id: 'ac', type: 'BANK', subtype: 'CHECKING_ACCOUNT', balance: 1 }] } : c === '/investments' ? { results: [{ name: 'Cofrinho viagem', balance: 10.5 }, { name: 'COFRINHOS', balance: 2 }, { name: 'CDB', balance: 99 }, { name: 'Cofrinho velho', balance: 5, status: 'TOTAL_WITHDRAWAL' }] } : { results: [] })) })
    expect((await buscar(banco({ contas: [] }), d, HOJE)).contas).toMatchObject([{ id: 'ac', para: 'c' }, { nome: 'Cofrinhos no banco', saldo: 1250, para: 'p' }, { nome: 'Investimentos no banco', saldo: 9900, para: '' }]); vi.unstubAllGlobals()
  })
  it('o que já estava anotado fica com o dia do banco', () => { const d = base(); d.lancamentos = [l('m', 2000, '2026-05-08')]; const xs = chegou(d, b()); expect(comDiaDoBanco(d, xs).lancamentos[0].data).toBe('2026-05-10') })
})

describe('o que conta como entrada e saída', () => {
  const M = '2026-05', renda: Compromisso = { id: 'ajuda', nome: 'Ajuda', direcao: 'receber', valor: 80000, inicio: '2026-06-01', repete: 'mensal' }
  const ls = () => [...linhas(tx('sal', 900, { description: 'Pagamento de salário', category: 'Salary' }), tx('ajuda', 800, { description: 'Pix recebido Beltrana' }), tx('inv', 2000, { description: 'Pix recebido Fulana' }), tx('ida', -2000, { description: 'APLICACAO COFRINHOS' }), tx('volta', 50.07, { description: 'RESGATE COFRINHOS' }),
    tx('pix', -40, { description: 'Pix enviado Sicrana', date: '2026-05-04T12:00:00.000Z' }), tx('dev', 40, { description: 'Pix devolvido Sicrana', date: '2026-05-04T13:00:00.000Z' }), tx('fat', -300, { description: 'Pagamento de fatura', category: 'Credit card payment' }), tx('loja', -10, { description: 'Loja' })),
    ...[tx('c1', 120, { type: 'DEBIT', description: 'Mercado Bom' }), tx('c2', -300, { type: 'CREDIT', description: 'PAGAMENTO COM SALDO', category: 'Credit card payment' })].map(x => ({ ...(lerTransacao(x as Record<string, unknown>, true, HOJE) as Exclude<ReturnType<typeof lerTransacao>, null | 'moeda'>), origem: 'ak' }))]
  const ligado = () => banco({ acertado: true, em: Date.now(), linhas: ls(), contas: [{ id: 'ac', item: A, nome: 'Nubank', cartao: false, para: 'c', saldo: 100000 }, { id: 'ak', item: A, nome: 'Cartão', cartao: true, para: 'k', saldo: 12000 }] })
  const com = (): Data => ({ ...base(), contas: [...base().contas, conta('g', 'Cofrinhos', 'poupanca')], compromissos: [renda] })
  /** como ficou em quem importou nas versões anteriores: tudo virou gasto ou entrada, até com categoria */
  const antigo = (): Data => ({ ...com(), lancamentos: [...ls().map((x, i) => ({ id: `l${i}`, criadoEm: '2026-05-10', tipo: x.valor < 0 ? 'gasto' as const : 'entrada' as const, valor: Math.abs(x.valor), data: x.data, descricao: x.descricao, contaId: x.origem === 'ak' ? 'k' : 'c', fit: x.fit, categoriaId: x.valor > 0 ? 'outras-entradas' : undefined })), { id: 'solta', criadoEm: '2026-05-10', tipo: 'entrada', valor: 5000, data: '2026-05-12', descricao: 'Resgate à mão', contaId: 'c' }] })
  const confere = (d: Data) => { expect(entrouNoMes(d, M)).toBe(170000); expect(gastoAte(d, M)).toBe(31000); expect(liquidos(d).filter(l => l.tipo === 'gasto').map(l => l.valor).sort()).toEqual([1000, 30000]) }
  it('acerta sozinho o que já estava no app, sem apagar nada nem mexer no saldo', () => {
    const antes = antigo(), d = soRenda(antes, ligado(), HOJE); confere(d); expect(d.lancamentos).toHaveLength(antes.lancamentos.length); expect(naConta(d, 'c', HOJE)).toBe(100000)
    expect(d.lancamentos.find(l => l.fit === 'pg:dev')!.reembolsoDe).toBe(d.lancamentos.find(l => l.fit === 'pg:pix')!.id)
    const volta = { ...d, lancamentos: d.lancamentos.map(l => l.fit === 'pg:inv' ? { ...l, fora: false } : l) }; expect(entrouNoMes(volta, M)).toBe(370000); expect(entrouNoMes(soRenda(volta, ligado(), HOJE), M)).toBe(370000)
  })
  it('fatura paga que tinha ficado de fora entra', () => { const d = antigo(), x = { ...d, lancamentos: d.lancamentos.filter(l => l.fit !== 'pg:fat') }, b = ligado(); b.vistos = ['pg:fat']; confere(soRenda(x, b, HOJE)) })
  it('o que chega depois já entra certo', () => { const b = ligado(), d = com(), xs = chegou(d, b), r = porNoApp({ ...d, settings: { ...d.settings, faturaPaga: true } }, xs.filter(x => !x.interno || x.destino)); expect(gastoAte(r, M)).toBe(31000); expect(entrouNoMes(r, M)).toBe(370000) })
  it('regra 3: Pix recebido volta a contar, o grande que passou pela conta não, e o chute errado de categoria é trocado', () => {
    const b = ligado(); b.linhas = [...b.linhas, ...linhas(tx('mae', 24, { description: 'Pix recebido Parente' }), tx('lenha', -110, { description: 'Compra débito Casa Da Brasa Restaura', category: 'Eating out' }), tx('food', -30, { description: 'Pix QR Code 99 FOOD LTDA', category: 'Food delivery' }), tx('refe', -20, { description: 'Compra débito Quiosque Azul 2', category: 'Shopping' }), tx('ia', -15, { description: 'Google Claude', category: 'Internet' }), tx('meu', -12, { description: 'Compra débito Loja X', category: 'Shopping' }), tx('pes', -9, { description: 'Pix enviado Fulana', category: 'Transfers' }))]
    const cat: Record<string, string> = { lenha: 'casa', food: 'transporte', refe: 'compras', ia: 'casa', meu: 'pets' }, d0 = soRenda(antigo(), ligado(), HOJE), novas = b.linhas.slice(-7)
    const d: Data = { ...d0, lancamentos: [...d0.lancamentos, ...novas.map(x => { const k = x.fit!.slice(3); return { id: k, criadoEm: '2026-05-10', tipo: x.valor < 0 ? 'gasto' as const : 'entrada' as const, valor: Math.abs(x.valor), data: x.data, descricao: x.descricao, contaId: 'c', fit: x.fit, categoriaId: cat[k], ...(k === 'mae' ? { fora: true } : {}) } })] }
    const r = regra3(d, b), de = (k: string) => r.lancamentos.find(l => l.fit === `pg:${k}`)!
    expect(de('mae').fora).toBeUndefined(); expect(de('inv').fora).toBe(true); expect(entrouNoMes(r, M)).toBe(172400)
    expect(['lenha', 'food', 'refe', 'ia', 'meu', 'pes'].map(k => de(k).categoriaId)).toEqual(['comida', 'delivery', 'comida', 'assinaturas', 'pets', undefined]); expect(regra3(r, b)).toBe(r)
  })
  it('sem a escolha da fatura, vale cada compra; entrada no cartão nunca é renda', () => { const d = soRenda(antigo(), ligado(), HOJE), x = { ...d, settings: { ...d.settings, faturaPaga: undefined } }; expect(gastoAte(x, M)).toBe(13000); expect(entrouNoMes(x, M)).toBe(170000) })
  it('anotado à mão fica de fora até o banco confirmar', () => { const d = soRenda(antigo(), ligado(), HOJE); expect(d.lancamentos.find(l => l.id === 'solta')!.fora).toBe(true); const b = ligado(); b.linhas = [...b.linhas, ...linhas(tx('ok', 50, { description: 'Loja devolveu', date: '2026-05-12T12:00:00.000Z' }))]; const xs = chegou(d, b); expect(porNoApp(d, [], xs.filter(x => x.ja)).lancamentos.find(l => l.id === 'solta')).toMatchObject({ fit: 'pg:ok', fora: undefined }) })
})
describe('a carteira segue o banco', () => {
  const dep = (id: string, v: number, d: string, dia: string) => tx(id, v, { description: d, date: `${dia}T12:00:00.000Z` }), M = '2026-05'
  const ls = () => linhas(dep('d1', -50, 'APLICACAO COFRINHOS', '2026-05-02'), dep('r1', 50.07, 'RESGATE COFRINHOS', '2026-05-06'), dep('r2', 333.33, 'RESGATE COFRINHOS', '2026-05-07'), dep('c1', -200, 'APLICACAO CDB XY', '2026-05-05'), dep('c2', -100, 'APLICACAO CDB XY', '2026-05-15'), dep('s', 900, 'Pagamento de salário', '2026-05-05'))
  const b = (p: Partial<Banco> = {}) => banco({ acertado: true, limpo: true, investe: true, linhas: ls(), contas: [{ id: 'ac', item: A, nome: 'Banco', cartao: false, para: 'c', saldo: 70000 }, { id: `inv:cofre:${A}`, item: A, nome: 'Cofrinhos no banco', cartao: false, para: 'g', saldo: 510000, partes: [{ id: 'x', v: 510000 }] }, { id: `inv:resto:${A}`, item: A, nome: 'Investimentos no banco', cartao: false, para: '', saldo: 31426, partes: [{ id: 'y', v: 30041 }, { id: 'z', v: 1385, acao: true }] }], ...p })
  const d0 = (): Data => ({ ...base(), contas: [...base().contas, { ...conta('g', 'Cofrinhos', 'poupanca'), saldoInicial: 510000 }] })
  const faz = (d: Data, x = b()) => alinhar(seguirBanco(porNoApp(d, novos(chegou(d, x))), x, HOJE), x, HOJE)
  it('cria CDB e ações com o valor do banco, põe os movimentos e só o rendimento conta', () => {
    const d = faz(d0()), v = (n: string) => pontoEm(d.investimentos.find(i => i.nome === n)!, HOJE); expect(v('CDB')).toMatchObject({ aplicado: 30000, atual: 30041 }); expect(v('Ações')).toMatchObject({ atual: 1385 })
    expect(entrouNoMes(d, M)).toBe(90007); expect(gastoAte(d, M)).toBe(0); expect(naConta(d, 'c', HOJE)).toBe(70000); expect(patrimonio(d, HOJE)).toBe(70000 + 510000 + 31426)
    expect(d.lancamentos.filter(l => l.investimentoId).map(l => [l.tipo, l.valor])).toEqual([['transferencia', 10000], ['transferencia', 20000]]); expect(seguirBanco(d, b(), HOJE)).toBe(d)
  })
  it('usa o CDB que a pessoa já tinha, sem criar outro, e o cofrinho cadastrado não soma duas vezes', () => {
    const inv = (id: string, nome: string, v: number) => ({ id, nome, tipo: 'cdb' as const, hist: [{ data: '2026-05-01', aplicado: v, atual: v }] }), d = faz({ ...d0(), investimentos: [inv('meu', 'CDB XY', 5000), inv('vi', 'Cofrinho Viagem', 80000)], lancamentos: [{ id: 'm', tipo: 'transferencia', valor: 10000, data: '2026-05-15', descricao: 'Aporte: CDB XY', contaId: 'c', investimentoId: 'meu', criadoEm: '' }] })
    expect(d.investimentos.map(i => [i.id, !!i.dentro, pontoEm(i, HOJE).atual])).toEqual([['meu', false, 30041], ['vi', true, 80000], ['banco:acao', false, 1385]]); expect(d.lancamentos.filter(l => l.investimentoId === 'meu')).toHaveLength(2)
    expect(guardadosDa(d, HOJE)).toMatchObject([{ atual: 510000, dentro: [{ id: 'vi' }] }]); expect(patrimonio(d, HOJE)).toBe(70000 + 510000 + 31426)
  })
  it('resgate sem depósito que explique não vira rendimento; aplicação apagada não volta', () => {
    expect(rendeuCada([{ id: 'a', data: '2026-05-01', valor: 1000 }, { id: 'b', data: '2026-05-02', valor: -1100 }]).get('b')).toBe(0)
    const d = { ...d0(), apagados: [{ id: 'banco:acao', at: '' }] }; expect(faz(d).investimentos.map(i => i.id)).toEqual(['banco:renda'])
  })
  it('descobre qual é o CDB pelo que saiu da conta', () => { const x = b({ contas: [b().contas[0], { ...b().contas[2], partes: [{ id: 'x', v: 510000 }, { id: 'y', v: 30041 }, { id: 'z', v: 1385, acao: true }] }] }); expect(emCdb(d0(), x)).toBe(30000); expect(cdbPelaConta(x, 30000)).toEqual(['y']) })
  it('CDB todo resgatado zera', () => { const d = faz(d0()), x = b({ linhas: [...ls(), ...linhas(dep('fim', 300.41, 'RESGATE CDB XY', '2026-05-19'))] }); x.contas = x.contas.slice(0, 2); const r = seguirBanco(d, x, HOJE); expect(pontoEm(r.investimentos.find(i => i.nome === 'CDB')!, HOJE).atual).toBe(0) })
})

describe('a Pluggy busca sozinha', () => {
  it('o app só olha se chegou coisa nova, nunca pede a busca, e baixa o gasto quando chega', async () => {
    let quando = Date.now() - 5 * 3_600_000, baixou = 0; const metodos = new Set<string>()
    vi.stubGlobal('fetch', async (u: string, o?: RequestInit) => { const c = new URL(u), r = (j: unknown) => new Response(JSON.stringify(j)); if (c.pathname !== '/auth') metodos.add(o?.method ?? 'GET')
      if (c.pathname.startsWith('/items')) return r({ status: 'UPDATED', lastUpdatedAt: new Date(quando).toISOString(), connector: { name: 'Azul' } })
      if (c.pathname.includes('transactions')) baixou++
      return r(c.pathname === '/auth' ? { apiKey: 'k' } : c.pathname === '/accounts' ? { results: [{ id: 'ac', type: 'BANK', name: 'Conta', balance: 10 }] } : c.pathname === '/investments' ? { results: [] } : { results: baixou > 1 ? [tx('novo', -9, { date: new Date().toISOString() })] : [] }) })
    await ligarBanco('cli', 'seg', [A], base()); expect(baixou).toBe(1); quando = Date.now(); await vigiarBanco(base)
    expect(baixou).toBe(2); expect(estadoBanco().b!.linhas.map(l => l.fit)).toEqual(['pg:novo']); expect([...metodos]).toEqual(['GET']); vi.unstubAllGlobals()
  })
})
describe('quanto os investimentos renderam', () => {
  it('tira o aplicado da quantidade, em reais ou em centavos, e não chuta', () => {
    expect(aplicadoEm({ balance: 500.8, amount: 502.1, quantity: 50000 })).toBe(50000); expect(aplicadoEm({ balance: 300.4, amount: 301.2, quantity: 300 })).toBe(30000); expect(aplicadoEm({ balance: 300.4, amount: 301.2, quantity: 12 })).toBeUndefined(); expect(aplicadoEm({ balance: 300 })).toBeUndefined()
  })
  it('soma cofrinhos e CDB, e o depósito depois da leitura não vira rendimento', () => {
    const x = banco({ acertado: true, contas: [{ id: 'inv:cofre:i', item: A, nome: 'Cofrinhos', cartao: false, para: 'k', partes: [{ id: '1', v: 50080, posto: 50000 }] }, { id: 'inv:resto:i', item: A, nome: 'Resto', cartao: false, para: '', partes: [{ id: '2', v: 30041, posto: 30000 }] }] })
    const d0: Data = { ...base(), contas: [...base().contas.filter(c => c.id !== 'k'), { id: 'k', nome: 'Cofrinhos', tipo: 'poupanca', icone: '', cor: '', saldoInicial: 50080 }], lancamentos: [] }, d = seguirBanco(d0, x, HOJE)
    expect(rendimento(d, HOJE.slice(0, 7), HOJE)).toEqual({ agora: 121, voltou: 0, sabe: true }); expect(seguirBanco(d, x, HOJE)).toBe(d)
    expect(rendimento({ ...d, contas: d.contas.map(c => c.id === 'k' ? { ...c, saldoInicial: 90080 } : c) }, HOJE.slice(0, 7), HOJE).agora).toBe(121)
  })
})

describe('outros meses também batem com o banco', () => {
  const M = '2026-04', t = (id: string, v: number, d: string, dia: string) => tx(id, v, { description: d, date: `${dia}T12:00:00.000Z` }), l = (id: string, valor: number, data: string, p: object = {}) => ({ id, tipo: 'gasto' as const, valor, data, descricao: id, contaId: 'c', criadoEm: id, ...p })
  const b = () => banco({ acertado: true, em: Date.now(), linhas: linhas(t('ini', -1, 'Loja', '2026-04-01'), t('u1', -47, 'Compra débito Uber viagem', '2026-04-10'), t('u2', -47, 'Compra débito Uber viagem', '2026-04-11'), t('e1', 47, 'Estorno Uber viagem', '2026-04-12'), t('e2', 47, 'Estorno Uber viagem', '2026-04-12'), t('if', -60, 'Compra débito Restaurante Bom', '2026-04-15'), t('ip', 10, 'Devolução Restaurante Bom', '2026-04-16'), t('nf', -33, 'Farmácia', '2026-04-18'), t('sep', -100, 'Mercado', '2026-04-19')) })
  it('devoluções abatem cada uma do seu gasto, o que falta entra e o que sobra não conta', () => {
    const d0: Data = { ...base(), lancamentos: [l('repetido', 6000, '2026-04-22'), l('guardei', 9000, '2026-04-08', { tipo: 'transferencia', paraContaId: 'k' }), l('a', 7000, '2026-04-19', { descricao: 'Mercado', criadoEm: 'j' }), l('b', 3000, '2026-04-19', { descricao: 'Mercado', criadoEm: 'j', categoriaId: 'casa' })] }
    const d = soRenda(d0, b(), HOJE); expect(entrouNoMes(d, M)).toBe(0); expect(gastoAte(d, M)).toBe(100 + 5000 + 3300 + 10000); expect(d.lancamentos.find(x => x.id === 'repetido')!.fora).toBe(true)
    expect(new Set(d.lancamentos.flatMap(x => x.reembolsoDe ?? [])).size).toBe(3); const e = soRenda(d, b(), HOJE); expect(gastoAte(e, M)).toBe(18400); expect(e.lancamentos).toHaveLength(d.lancamentos.length)
  })
  it('o que o cofrinho cobriu do que saiu a mais, já sem o que foi guardado e o rendimento', () => {
    const t1 = (id: string, valor: number, sai: boolean, p: object = {}) => ({ id, tipo: 'transferencia' as const, valor, data: '2026-04-10', descricao: id, contaId: sai ? 'g' : 'c', paraContaId: sai ? 'c' : 'g', criadoEm: id, fit: `pg:${id}`, ...p }), d: Data = { ...base(), contas: [...base().contas, conta('g', 'Cofrinhos', 'poupanca')], lancamentos: [t1('a', 30000, true, { rendeu: 200 }), t1('b', 5000, false)] }
    expect([50000, 24800, 100, 0, -9].map(f => doCofrinho(d, M, f, HOJE))).toEqual([24800, 24800, 100, 0, 0]); expect(doCofrinho({ ...d, lancamentos: [t1('b', 5000, false)] }, M, 100, HOJE)).toBe(0)
  })
  it('investimento fica na caixinha dele, e não em Saiu', () => {
    const d: Data = { ...base(), contas: [...base().contas, { ...conta('g', 'Cofrinhos', 'poupanca'), saldoInicial: 50000 }], investimentos: [{ id: 'i', nome: 'CDB', tipo: 'cdb', hist: [{ data: '2026-05-01', aplicado: 30000, atual: 30041 }] }], lancamentos: [l('1', 7000, '2026-05-03', { tipo: 'transferencia', paraContaId: 'g', fit: 'pg:1' }), l('2', 2000, '2026-05-04', { tipo: 'transferencia', contaId: 'g', paraContaId: 'c', fit: 'pg:2' }), l('3', 30000, '2026-05-01', { tipo: 'transferencia', investimentoId: 'i', fit: 'pg:3' })] }
    expect(caixinha(d, '2026-05', HOJE)).toEqual({ total: 50000 + 5000 + 30041, guardou: 37000, tirou: 2000 }); expect(gastoAte(d, '2026-05')).toBe(0); expect(entrouNoMes(d, '2026-05')).toBe(0)
  })
})
