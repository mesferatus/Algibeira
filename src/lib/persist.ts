/*
 * Onde os dados ficam guardados no aparelho.
 *  • Cópia principal no IndexedDB (cabe centenas de MB).
 *  • Cópia rápida no localStorage (lida na hora ao abrir), enquanto couber nos ~5 MB dele.
 *  • Se o localStorage encher, o app passa a ler só do IndexedDB e avisa uma vez, em vez de deixar de salvar em silêncio.
 */
import type { Data } from './types'
import { kvDel, kvGet, kvSet } from './idb'
import { COFRE, apagarCofre, cofreAberto, doCofre, gravarCofre } from './cofre'

export const KEY = 'algibeira:data'
/** marca que o localStorage encheu: a cópia completa está só no IndexedDB */
export const IDB_ONLY = 'algibeira:data-idb'
const IDB_KEY = 'data'

export const isQuotaError = (e: unknown) => {
  const x = e as { name?: string; code?: number } | null
  return !!x && (x.name === 'QuotaExceededError' || x.name === 'NS_ERROR_DOM_QUOTA_REACHED' || x.code === 22 || x.code === 1014)
}

const ls = {
  get: (k: string) => { try { return localStorage.getItem(k) } catch { return null } },
  del: (k: string) => { try { localStorage.removeItem(k) } catch { /* sem acesso */ } },
}

/** cópia rápida do localStorage, se for confiável (null = é preciso esperar o IndexedDB) */
export const readLocal = (): string | null => cofreAberto() ? doCofre() : ls.get(IDB_ONLY) === '1' ? null : ls.get(KEY)

/** lê a cópia do IndexedDB */
export const readIdb = async (): Promise<string | undefined> => {
  if (cofreAberto()) return doCofre() ?? undefined
  try { return await kvGet<string>(IDB_KEY) } catch { return undefined }
}

/** a mais recente entre duas cópias (pelo updatedAt) */
export function newest(a: Data | null | undefined, b: Data | null | undefined): Data | null {
  if (!a) return b ?? null
  if (!b) return a
  return (b.updatedAt ?? '') > (a.updatedAt ?? '') ? b : a
}

export type SaveResult = { local: boolean; idb: boolean; full: boolean; error?: string }

// grava no IndexedDB uma de cada vez; se chegar uma versão nova no meio, só a última é gravada
let pending: string | null = null, running: Promise<boolean> | null = null
function writeIdb(json: string): Promise<boolean> {
  pending = json
  if (running) return running.then(ok => pending === null ? ok : writeIdb(pending as string))
  const run = async () => {
    let ok = true
    while (pending !== null) {
      const v = pending; pending = null
      try { await kvSet(IDB_KEY, v) } catch { ok = false }
    }
    return ok
  }
  running = run().finally(() => { running = null })
  return running
}

/**
 * Salva os dados. O localStorage é gravado na hora (síncrono); o IndexedDB logo em seguida.
 * Quando o localStorage enche, a cópia velha dele só é apagada depois que o IndexedDB confirmou a nova.
 */
export async function saveData(d: Data, store: Pick<Storage, 'setItem' | 'removeItem'> = localStorage, tirandoCifra = false): Promise<SaveResult> {
  if (apagado) return { local: false, idb: false, full: false }
  const json = JSON.stringify(d)
  if (cofreAberto()) { const r = await gravarCofre(json).catch(() => ({ local: false, idb: false })); return { ...r, full: !r.local && r.idb, error: !r.local && !r.idb ? 'não consegui gravar os dados no aparelho' : undefined } }
  // a cifra foi ligada em outra janela: esta não pode gravar os dados em claro
  if (!tirandoCifra && ls.get(COFRE)) return { local: false, idb: false, full: false }
  let local = true, full = false
  try { store.setItem(KEY, json); store.removeItem(IDB_ONLY) } catch (e) { local = false; full = isQuotaError(e) }
  const idb = await writeIdb(json)
  if (!local && idb) {
    // a versão nova está segura no IndexedDB: tira a cópia velha para ela não ser lida ao abrir
    try { store.removeItem(KEY); store.setItem(IDB_ONLY, '1') } catch { /* sem acesso */ }
  }
  return { local, idb, full, error: !local && !idb ? 'não consegui gravar os dados no aparelho' : undefined }
}

/** apaga todos os dados locais (Ajustes → Resetar app) */
let apagado = false
export async function clearData() {
  apagado = true // nada mais é gravado até recarregar
  ls.del(KEY); ls.del(IDB_ONLY)
  await apagarCofre()
  try { await kvDel(IDB_KEY) } catch { /* nada a apagar */ }
}
/** tira só a cópia em claro, depois que a cifrada já foi conferida */
export async function apagarAberta() { if (running) await running; ls.del(KEY); ls.del(IDB_ONLY); await kvDel(IDB_KEY) }

/** pede ao navegador para não apagar os dados quando faltar espaço no disco e diz quanto já foi usado */
export async function storageInfo(): Promise<{ usage: number; quota: number; persisted: boolean } | null> {
  const s = typeof navigator !== 'undefined' ? navigator.storage : undefined
  if (!s?.estimate) return null
  let persisted = false
  try { persisted = (await s.persisted?.()) || (await s.persist?.()) || false } catch { /* não suportado */ }
  try { const e = await s.estimate(); return { usage: e.usage ?? 0, quota: e.quota ?? 0, persisted } } catch { return null }
}

/** true quando o uso passa de 80% do espaço liberado para o app */
export const nearlyFull = (i: { usage: number; quota: number } | null) => !!i && i.quota > 0 && i.usage / i.quota > 0.8
