import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Data, Lancamento } from '../lib/types'
import { baseDe, juntarAparelhos, resumo } from '../lib/juntarAparelhos'
import { chaveDe, cifrar, decifrar, salDe } from '../lib/cifra'
import { vazio } from '../lib/padrao'
import { carimbar } from '../lib/store'

const kv = new Map<string, unknown>()
vi.mock('../lib/idb', () => ({ kvGet: async (k: string) => kv.get(k), kvSet: async (k: string, v: unknown) => { kv.set(k, v) }, kvDel: async (k: string) => { kv.delete(k) } }))
import { __zerar, desligarNuvem, estadoNuvem, ligarNuvem, sincronizar } from '../lib/nuvem'

let n = 0
const l = (valor: number, x: Partial<Lancamento> = {}): Lancamento => ({ id: `l${n++}`, tipo: 'gasto', valor, data: '2027-03-01', descricao: 'x', contaId: 'principal', criadoEm: `2027-03-01T00:00:${String(n).padStart(2, '0')}`, ...x })
const casa = (): Data => { const d = vazio(50000); return { ...d, updatedAt: '2027-03-01T00:00:00Z', lancamentos: [l(1000), l(2000)], habitos: [{ id: 'h', nome: 'Água', icone: '💧', dias: ['2027-03-01'] }], settings: { ...d.settings, onboarded: true, userName: 'Duda' } } }
const muda = (d: Data, quando: string, f: (d: Data) => Data) => carimbar(d, f(d), quando)

describe('juntar dois aparelhos', () => {
  const b = casa(), base = baseDe(b)
  it('o que cada um anotou entra; editado nos dois, vale o mais novo', () => {
    const id = b.lancamentos[0].id, val = (v: number) => (d: Data) => ({ ...d, lancamentos: d.lancamentos.map(x => x.id === id ? { ...x, valor: v } : x) })
    const cel = muda(muda(b, '2027-03-02T10:00:00Z', val(11)), '2027-03-02T10:01:00Z', d => ({ ...d, lancamentos: [...d.lancamentos, l(5)] })), pc = muda(muda(b, '2027-03-02T11:00:00Z', val(22)), '2027-03-02T11:01:00Z', d => ({ ...d, lancamentos: [...d.lancamentos, l(6)] }))
    for (const j of [juntarAparelhos(cel, pc, base), juntarAparelhos(pc, cel, base)]) { expect(j.lancamentos).toHaveLength(4); expect(j.lancamentos.find(x => x.id === id)!.valor).toBe(22) }
    expect(resumo(juntarAparelhos(cel, pc, base))).toBe(resumo(juntarAparelhos(pc, cel, base)))
  })
  it('apagado num aparelho não volta', () => {
    const cel = muda(b, '2027-03-02T10:00:00Z', d => ({ ...d, lancamentos: d.lancamentos.slice(1) }))
    expect(juntarAparelhos(cel, b, base).lancamentos).toHaveLength(1); expect(juntarAparelhos(b, cel, base).lancamentos).toHaveLength(1)
  })
  it('hábito: marcar nos dois soma, desmarcar fica desmarcado', () => {
    const dias = (xs: string[]) => (d: Data) => ({ ...d, habitos: d.habitos.map(h => ({ ...h, dias: xs })) })
    const cel = muda(b, '2027-03-02T10:00:00Z', dias([])), pc = muda(b, '2027-03-02T09:00:00Z', dias(['2027-03-01', '2027-03-02']))
    expect(juntarAparelhos(cel, pc, base).habitos[0].dias).toEqual(['2027-03-02'])
  })
  it('mesma conta paga nos dois conta uma vez', () => {
    const paga = (d: Data) => ({ ...d, lancamentos: [...d.lancamentos, l(900, { compromissoId: 'luz', ref: '2027-03-05' })] })
    expect(juntarAparelhos(muda(b, '2027-03-02T10:00:00Z', paga), muda(b, '2027-03-02T10:00:01Z', paga), base).lancamentos.filter(x => x.compromissoId)).toHaveLength(1)
  })
  it('aparelho recém-aberto não apaga o saldo nem os ajustes de quem já usava, seja quem for o primeiro', () => {
    const novo = { ...vazio(0), updatedAt: '2027-03-09T00:00:00Z' }, cheio = { ...b, settings: { ...b.settings, theme: 'oceano', pinHash: 'x' } }
    for (const j of [juntarAparelhos(novo, cheio), juntarAparelhos(cheio, novo)]) { expect(j.contas.find(c => c.id === 'principal')!.saldoInicial).toBe(50000); expect(j.settings.theme).toBe('oceano'); expect(j.settings.userName).toBe('Duda') }
    expect(juntarAparelhos(novo, cheio).settings.pinHash).toBeUndefined()
  })
  it('ajuste vale de quem mudou, mesmo que o outro tenha anotado depois', () => {
    const cel = { ...b, updatedAt: '2027-03-02T08:00:00Z', settings: { ...b.settings, theme: 'oceano' } }, pc = muda(b, '2027-03-02T10:00:00Z', d => ({ ...d, lancamentos: [...d.lancamentos, l(5)] }))
    expect(juntarAparelhos(pc, cel, base).settings.theme).toBe('oceano'); expect(juntarAparelhos(cel, pc, base).settings.theme).toBe('oceano')
  })
})
describe('cifra', () => {
  it('abre com a senha certa e recusa a errada', async () => {
    const t = await cifrar('segredo '.repeat(500), await chaveDe('senha boa')); expect(t).not.toContain('segredo'); expect(t.length).toBeLessThan(400)
    expect(await decifrar(t, await chaveDe('senha boa', salDe(t)))).toMatch(/^segredo/)
    await expect(decifrar(t, await chaveDe('outra senha', salDe(t)))).rejects.toThrow('Senha errada')
  })
})
describe('nuvem', () => {
  type G = { id: string; description: string; files: Record<string, { content: string }> }
  let gists: G[], v = 0, envios = 0
  beforeEach(() => {
    gists = []; kv.clear(); __zerar(); envios = 0
    vi.stubGlobal('fetch', async (u: string, o: RequestInit = {}) => {
      const h = o.headers as Record<string, string>, id = /gists\/(\w+)/.exec(u)?.[1], r = (x: unknown, status = 200) => new Response(status === 304 ? null : JSON.stringify(x), { status, headers: { ETag: `"${v}"` } })
      if (h.Authorization !== 'Bearer ghp_ok') return r({}, 401)
      if (o.method === 'POST') { v++; const g = { ...JSON.parse(o.body as string), id: `g${gists.length}` } as G; gists.push(g); return r(g) }
      const g = gists.find(x => x.id === id)
      if (o.method === 'PATCH') { v++; envios++; Object.assign(g!.files, JSON.parse(o.body as string).files); return r(g) }
      if (!id) return r(gists); return h['If-None-Match'] === `"${v}"` ? r(null, 304) : r(g)
    })
  })
  const aparelho = (d: Data) => { const a = { d, ler: () => a.d, por: (f: (x: Data) => Data) => { a.d = f(a.d) }, guarda: undefined as unknown }; return a }
  it('celular e PC ficam iguais, tudo cifrado, e param de enviar quando nada muda', async () => {
    const cel = aparelho(casa()), pc = aparelho({ ...vazio(0), updatedAt: '2027-03-09T00:00:00Z' })
    const usa = async (a: typeof cel, f: () => Promise<unknown>) => { __zerar(); if (a.guarda) kv.set('nuvem', a.guarda); else kv.delete('nuvem'); await f(); a.guarda = structuredClone(kv.get('nuvem')) }
    await usa(cel, async () => { cel.d = await ligarNuvem('ghp_ok', 'senha boa', cel.d) })
    expect(JSON.stringify(gists)).not.toMatch(/Duda|principal/)
    await usa(pc, async () => { pc.d = await ligarNuvem('ghp_ok', 'senha boa', pc.d) }); expect(pc.d.lancamentos).toHaveLength(2)
    pc.d = muda(pc.d, new Date(Date.now() + 1000).toISOString(), d => ({ ...d, lancamentos: [...d.lancamentos, l(77)] }))
    await usa(pc, () => sincronizar(pc.ler, pc.por)); await usa(cel, () => sincronizar(cel.ler, cel.por))
    expect(cel.d.lancamentos).toHaveLength(3); expect(resumo(cel.d)).toBe(resumo(pc.d)); expect(estadoNuvem().erro).toBeUndefined()
    const antes = envios; await usa(pc, () => sincronizar(pc.ler, pc.por)); await usa(cel, () => sincronizar(cel.ler, cel.por)); expect(envios).toBe(antes)
    expect(gists.find(g => /backup/.test(g.description))).toBeTruthy()
  })
  it('chave ou senha errada não mexe em nada', async () => {
    await expect(ligarNuvem('ghp_x', 'senha boa', casa())).rejects.toThrow(/não aceitou/); await ligarNuvem('ghp_ok', 'senha boa', casa()); await desligarNuvem()
    const antes = JSON.stringify(gists); await expect(ligarNuvem('ghp_ok', 'senha ruim', casa())).rejects.toThrow('Senha errada'); expect(JSON.stringify(gists)).toBe(antes); expect(kv.get('nuvem')).toBeUndefined()
  })
})
