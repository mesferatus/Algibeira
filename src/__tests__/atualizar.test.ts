import { describe, expect, it } from 'vitest'
import { generateKeyPairSync, sign } from 'node:crypto'
import { lerAnuncio } from '../lib/atualizar'
import { juntar, situacao } from '../lib/semente'
import { saldoTotal } from '../lib/contas'
import { exemplos, vazio } from '../lib/padrao'
import type { Data } from '../lib/types'

const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' }), pub = publicKey.export({ type: 'spki', format: 'der' }).toString('base64'), h = 'a'.repeat(64)
const anuncio = (p: unknown, k = privateKey) => { const dados = JSON.stringify(p); return JSON.stringify({ dados, ass: sign('sha256', Buffer.from(dados), { key: k, dsaEncoding: 'ieee-p1363' }).toString('base64') }) }
const bom = { v: 12, nativo: 11, arquivos: [{ n: 'index.html', h }, { n: 'assets/a-1.js', h }] }
describe('anúncio de versão', () => {
  it('aceita o que foi assinado por nós', async () => expect(await lerAnuncio(anuncio(bom), pub)).toEqual(bom))
  it('recusa outra chave, texto trocado e lixo', async () => {
    expect(await lerAnuncio(anuncio(bom, generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).privateKey), pub)).toBeNull()
    expect(await lerAnuncio(anuncio(bom).replace('12', '13'), pub)).toBeNull(); expect(await lerAnuncio('<html>', pub)).toBeNull()
  })
  it.each(['../fora.js', '/etc/x', 'a/../../b', 'a//b', '.oculto'])('recusa caminho %s mesmo assinado', async n => expect(await lerAnuncio(anuncio({ ...bom, arquivos: [...bom.arquivos, { n, h }] }), pub)).toBeNull())
})

const valores = (): Data => ({ ...vazio(50000), compromissos: [{ id: 'aluguel', nome: 'Aluguel', direcao: 'pagar', valor: 90000, inicio: '2027-01-05', repete: 'mensal' }], envelopes: [{ id: 'e1', nome: 'Reserva', icone: '🛟', cor: '#fff' }], settings: { theme: 'cafe', userName: 'Duda', weekStart: 1 } }) as Data
const usado = (x: Partial<Data> = {}): Data => { const d = vazio(); return { ...d, ...x, settings: { ...d.settings, onboarded: true, theme: 'vinho', pinHash: 'p' } } }
const gasto = { id: 'g', criadoEm: '', tipo: 'gasto', valor: 1000, data: '2027-01-02', descricao: 'Pão', contaId: 'principal' } as Data['lancamentos'][number]
describe('valores que vêm no APK', () => {
  it('aparelho novo abre direto com eles', () => { const v = valores(), n = juntar(null, v); expect(situacao(null, v)).toBe('entrar'); expect(n.settings).toMatchObject({ onboarded: true, userName: 'Duda' }); expect(n.compromissos).toEqual(v.compromissos); expect(n.contas).toEqual(v.contas); expect(saldoTotal(n)).toBe(50000) })
  it('app aberto e ainda vazio, ou só com exemplos, também recebe', () => { expect(situacao(usado(), valores())).toBe('entrar'); const e = exemplos(); e.settings.onboarded = true; expect(situacao(e, valores())).toBe('entrar'); const n = juntar(e, valores()); expect(n.compromissos).toHaveLength(1); expect(n.contas.some(c => c.exemplo)).toBe(false) })
  it('quem já importou não recebe de novo', () => expect(situacao(juntar(null, valores()), valores())).toBe('ja-tem'))
  it('quem já anotou algo escolhe, e somar não muda o que é seu', () => {
    const d = usado({ lancamentos: [gasto] }); d.contas[0].saldoInicial = 7000
    expect(situacao(d, valores())).toBe('perguntar'); const n = juntar(d, valores())
    expect(n.lancamentos).toEqual([gasto]); expect(n.contas).toHaveLength(1); expect(n.contas[0].saldoInicial).toBe(7000); expect(n.settings).toMatchObject({ theme: 'vinho', pinHash: 'p' }); expect(juntar(n, valores()).compromissos).toHaveLength(1)
  })
})
