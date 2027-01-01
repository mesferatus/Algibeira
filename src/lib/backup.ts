/*
 * Backup automático diário.
 *  • Guarda as cópias dos últimos 7 dias no próprio aparelho (IndexedDB), uma por dia.
 * Assim dá para voltar atrás mesmo depois de um engano.
 */
import type { Data } from './types'
import { guardar, pegar } from './cofre'

export interface Backup { at: string; size: number; data: Data }
const KEY = 'backups', KEEP = 7

export const listBackups = async () => ((await pegar<Backup[]>(KEY).catch(() => undefined)) ?? [])

export async function makeBackup(d: Data, force = false): Promise<Backup | null> {
  const all = await listBackups()
  if (!force && all[0] && new Date(all[0].at).toDateString() === new Date().toDateString()) return null
  const json = JSON.stringify(d), b: Backup = { at: new Date().toISOString(), size: json.length, data: JSON.parse(json) }
  await guardar(KEY, [b, ...all].slice(0, KEEP))
  return b
}
