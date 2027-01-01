import { describe, expect, it } from 'vitest'
import { barraDe, telaDe } from '../lib/nav'
import { novoAqui } from '../lib/criar'
import { ensinar, esquecer, fatoDe, frequentes, mesmoAssunto, naPersona, noEstilo, novaLembranca, traduzir } from '../lib/aprender'
import { conversar, pedidosPerto } from '../lib/conversa'
import { enderecoDaConversa, lerPedacos } from '../lib/cerebro'
import { GIBI_LEVELS, itensVisiveis } from '../lib/niveis'
import { vazio } from '../lib/padrao'
import type { Msg } from '../lib/gibiConversa'

const brl = (v: number) => `R$ ${(v / 100).toFixed(2)}`
describe('as 14 telas viraram 8', () => {
  it('nome antigo cai na tela nova', () => {
    for (const v of ['gastos', 'contas', 'orcamento', 'envelopes', 'carteira']) expect(telaDe(v)).toBe('dinheiro')
    expect(telaDe('planejar')).toBe('insights'); expect(telaDe('vida')).toBe('rotina'); expect(telaDe('compras')).toBe('compras')
  })
  it('a barra escolhida antes continua com 4 telas, sem repetir', () => { const b = barraDe(['inicio', 'gastos', 'contas', 'compras']); expect(b).toHaveLength(4); expect(new Set(b).size).toBe(4); expect(b).toContain('dinheiro') })
  it('o botão de criar entende a parte de Dinheiro', () => { expect(novoAqui('dinheiro', 'contas', 'dividas').abre).toMatchObject({ k: 'divida' }); expect(novoAqui('dinheiro', 'orcamento', 'pagar').abre.k).toBe('envelope'); expect(novoAqui('inicio', 'contas', 'pagar').abre.k).toBe('lancar') })
})
describe('o que o Gibi aprende', () => {
  it('troca a frase ensinada, e esquece quando a pessoa pede', () => {
    const j = ensinar([], 'Como anda a bufunfa?', 'Quanto eu tenho?'); expect(traduzir(j, 'como anda a BUFUNFA')).toBe('Quanto eu tenho?'); expect(traduzir(j, 'outra')).toBe('outra'); expect(esquecer(j, 'como anda a bufunfa')).toEqual([])
  })
  it('só liga dois pedidos seguidos quando falam da mesma coisa', () => { expect(mesmoAssunto('torrei dindin mercado', 'quanto gastei no mercado')).toBe(true); expect(mesmoAssunto('blablabla zumbi', 'quanto eu tenho?')).toBe(false) })
  it('separa fato de lembrete', () => { expect(fatoDe('lembre que o aluguel sobe em março.')).toBe('o aluguel sobe em março'); expect(fatoDe('me lembra de levar o lixo sexta')).toBeNull(); expect(fatoDe('lembra que preciso pagar a luz')).toBeNull(); expect(fatoDe('anota que a reunião é dia 10')).toBeNull() })
  it('resume a conversa uma vez só', () => {
    const ms: Msg[] = [{ de: 'eu', texto: 'quanto eu tenho?', at: '2026-01-01T10:00:00Z' }, { de: 'gibi', texto: 'x', at: '2026-01-01T10:00:01Z' }], d = vazio(), n = novaLembranca(d, ms, new Date('2026-01-01T11:00:00Z'))!
    expect(n.gibiMemorias![0]).toContain('quanto eu tenho?'); Object.assign(d.settings, n); expect(novaLembranca(d, ms)).toBeNull()
  })
  it('mostra o que a pessoa mais pede', () => { const m = (texto: string): Msg => ({ de: 'eu', texto }); expect(frequentes([m('Quanto eu tenho?'), m('oi'), m('quanto eu tenho')], 2)).toEqual(['quanto eu tenho']) })
  it('responde no tamanho e no tom escolhidos', () => { expect(noEstilo('Topo:\n- a\n- b\n- c\n- d\n- e', 'curto')).toBe('Topo:\n- a\n- b\n- c\n- d\ne mais 1'); expect(naPersona('Oba! Feito 🎉', 'direta')).toBe('Oba. Feito') })
  it('quando não entende, sugere pedidos que ele entende', () => { const d = vazio(); for (const p of pedidosPerto('zzz', undefined, 12)) expect(conversar(d, p, brl).naoEntendi, p).toBeFalsy(); expect(pedidosPerto('minhas contas atrasadas')[0]).toBe('O que vence essa semana?') })
})
describe('cérebro num programa do computador', () => {
  it('só aceita endereço deste computador', () => {
    expect(enderecoDaConversa('localhost:11434')).toBe('http://localhost:11434/v1/chat/completions'); expect(enderecoDaConversa('http://127.0.0.1:1234/v1')).toBe('http://127.0.0.1:1234/v1/chat/completions')
    for (const x of ['https://api.exemplo.com', 'http://localhost.exemplo.com', 'http://10.0.0.2:11434', '%']) expect(enderecoDaConversa(x)).toBeNull()
  })
  it('junta os pedaços da resposta', () => { expect(lerPedacos(['data: {"choices":[{"delta":{"content":"Oi"}}]}', '', 'data: {"choices":[{"delta":{"content":"!"}}]}', 'data: [DONE]', 'lixo'])).toBe('Oi!') })
})
it('acessórios: o do nível entra, o mais novo troca, e dá para pôr antes da hora', () => {
  expect([...itensVisiveis(4)]).toEqual(['lacinho', 'cachecol', 'oculos']); expect(itensVisiveis(5).has('lacinho')).toBe(false); expect(itensVisiveis(5, ['coroa']).has('lacinho')).toBe(true)
  expect([...itensVisiveis(1, [], ['varinha'])]).toEqual(['varinha']); expect(itensVisiveis(16, GIBI_LEVELS.map(l => l.id)).size).toBe(0)
})
