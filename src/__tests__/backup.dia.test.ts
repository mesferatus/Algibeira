import { afterEach, describe, expect, it, vi } from 'vitest'
const caixa = new Map<string, unknown>()
vi.mock('../lib/cofre', () => ({ pegar: async (k: string) => caixa.get(k), guardar: async (k: string, v: unknown) => { caixa.set(k, v) } }))
import { listBackups, makeBackup } from '../lib/backup'
import { vazio } from '../lib/padrao'

afterEach(() => { vi.useRealTimers(); caixa.clear() })
describe('cópia do dia', () => {
  it('é uma por dia do calendário, mesmo abrindo mais cedo no dia seguinte', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2027, 0, 5, 18)); expect(await makeBackup(vazio())).not.toBeNull()
    vi.setSystemTime(new Date(2027, 0, 5, 22)); expect(await makeBackup(vazio())).toBeNull()
    vi.setSystemTime(new Date(2027, 0, 6, 8)); expect(await makeBackup(vazio())).not.toBeNull()
    expect(await listBackups()).toHaveLength(2)
  })
})
