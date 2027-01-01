/* Cópia diária cifrada numa pasta que a pessoa escolheu no celular (pode ser do Drive, do cartão ou da memória). */
import type { Data } from './types'
import { Aparelho } from './aparelho'
import { chaveDe, cifrar, type Chave } from './cifra'
import { kvDel, kvGet, kvSet } from './idb'
import { semOsDaqui } from './juntarAparelhos'
import { iso } from './date'

const K = 'pasta'
export interface Pasta { uri: string; nome: string; chave: Chave; ok?: string; erro?: string }
export const pastaAtual = () => kvGet<Pasta>(K).catch(() => undefined)
export async function escolherPasta(senha: string, d: Data): Promise<Pasta | null> {
  const { uri, nome } = await Aparelho.escolherPasta(); if (!uri) return null
  const p: Pasta = { uri, nome: nome || 'pasta escolhida', chave: await chaveDe(senha) }
  await kvSet(K, p); await copiarNaPasta(d, true); return (await pastaAtual()) ?? p
}
export const esquecerPasta = () => kvDel(K)
/** um arquivo por dia da semana: ficam as 7 últimas cópias sem encher a pasta */
export async function copiarNaPasta(d: Data, ja = false) {
  const p = await pastaAtual(), dia = iso(new Date()); if (!p || !ja && p.ok === dia) return
  try { await Aparelho.gravarNaPasta({ uri: p.uri, nome: `algibeira-${['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'][new Date().getDay()]}.algibeira`, texto: await cifrar(JSON.stringify(semOsDaqui(d)), p.chave) }); await kvSet(K, { ...p, ok: dia, erro: undefined }) }
  catch (e) { await kvSet(K, { ...p, erro: String((e as Error).message ?? e) }) }
}
