/*
 * Dados cifrados com uma senha (opcional). Ligado, o que fica no aparelho só abre com ela.
 *  • A chave vive na memória enquanto o app está aberto; nem ela nem a senha são guardadas.
 *  • Os dados cifrados usam um lugar próprio (COFRE). Uma versão antiga do app não os enxerga e, por isso, não escreve por cima.
 *  • As cópias diárias e as fotos passam pela mesma chave (guardar/abrir).
 */
import { chaveDe, cifrar, decifrar, salDe, type Chave } from './cifra'
import { kvDel, kvGet, kvKeys, kvSet } from './idb'

/** cópia rápida no localStorage e, com o mesmo nome, a principal no IndexedDB */
export const COFRE = 'algibeira:cofre'
let chave: Chave | null = null, aberto: string | null = null
const lsCofre = () => { try { return localStorage.getItem(COFRE) } catch { return null } }
const EU = Math.random().toString(36)
const canal = () => typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('algibeira-cofre')

/** a cifra está ligada e a senha já foi dada nesta abertura */
export const cofreAberto = () => !!chave
/** os dados em claro, logo depois de abrir com a senha */
export const doCofre = () => aberto
/** há dados cifrados esperando a senha? Sem conseguir olhar o IndexedDB, vale o que o localStorage diz. */
export async function trancado(): Promise<boolean> { return !chave && !!(lsCofre() || await kvGet<string>(COFRE).catch(() => undefined)) }

const quando = (t: string) => { try { return String((JSON.parse(t) as { updatedAt?: string }).updatedAt ?? '') } catch { return '' } }
/** SenhaErrada quando não abre. Entre as duas cópias, fica a mais nova que abrir. */
export async function destrancar(senha: string): Promise<void> {
  const copias = [lsCofre(), await kvGet<string>(COFRE).catch(() => undefined)].filter((x): x is string => !!x && x.length > 60), chaves = new Map<string, Chave>(); let melhor: { t: string; c: Chave } | null = null, erro: unknown = new Error('Não achei os dados cifrados')
  for (const x of copias) try { const sal = salDe(x), c = chaves.get(sal) ?? await chaveDe(senha, sal); chaves.set(sal, c); const t = await decifrar(x, c); if (!melhor || quando(t) > quando(melhor.t)) melhor = { t, c } } catch (e) { erro = e }
  if (!melhor) throw erro
  chave = melhor.c; aberto = melhor.t
}
/** cifra e grava nos dois lugares, sempre na ordem em que foi pedido */
let fila: Promise<unknown> = Promise.resolve()
export function gravarCofre(json: string): Promise<{ local: boolean; idb: boolean }> {
  const c = chave!, r = fila.then(async () => {
    if (chave !== c) return { local: true, idb: true } // desligou no meio: quem desligou já gravou em claro
    const x = await cifrar(json, c); let local = true, idb = true
    try { localStorage.setItem(COFRE, x) } catch { local = false }
    try { await kvSet(COFRE, x) } catch { idb = false }
    // a cópia rápida velha não pode ficar no lugar da nova
    if (!local && idb) try { localStorage.removeItem(COFRE) } catch { /* sem acesso */ }
    aberto = json; return { local, idb }
  }); fila = r.catch(() => { /* quem pediu recebe o erro */ }); return r
}

type Cifrado = { cif: string }
const eCifrado = (v: unknown): v is Cifrado => !!v && typeof v === 'object' && typeof (v as Cifrado).cif === 'string'
const texto = (b: Blob) => new Promise<string>((ok, nao) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => nao(r.error ?? new Error('leitura')); r.readAsDataURL(b) })
const embrulhar = async (v: unknown, c: Chave): Promise<Cifrado> => ({ cif: await cifrar(JSON.stringify(v instanceof Blob ? { blob: await texto(v) } : { v }), c) })
async function desembrulhar(v: Cifrado, c: Chave): Promise<unknown> {
  const x = JSON.parse(await decifrar(v.cif, c)) as { v?: unknown; blob?: string }; if (x.blob === undefined) return x.v
  const [cab, dados] = x.blob.split(','); return new Blob([Uint8Array.from(atob(dados), l => l.charCodeAt(0))], { type: /^data:([^;]*)/.exec(cab)![1] })
}
export const guardar = async (k: string, v: unknown) => kvSet(k, chave ? await embrulhar(v, chave) : v)
export async function pegar<T>(k: string): Promise<T | undefined> { const v = await kvGet<unknown>(k); if (!eCifrado(v)) return v as T | undefined; return chave ? await desembrulhar(v, chave) as T : undefined }
const extras = async () => ['backups', 'banco', ...await kvKeys('anexo:')]

/** Liga a cifra. Só apaga a cópia sem senha depois de ler a cifrada de volta e conferir que é igual. */
export async function ligarCofre(senha: string, json: string, apagarAberta: () => Promise<void>): Promise<void> {
  const c = await chaveDe(senha), x = await cifrar(json, c)
  await kvSet(COFRE, x)
  try { const volta = await kvGet<string>(COFRE); if (!volta || await decifrar(volta, await chaveDe(senha, salDe(volta))) !== json) throw new Error('A cópia cifrada não conferiu') } catch (e) { await kvDel(COFRE); throw e }
  chave = c; aberto = json; try { localStorage.setItem(COFRE, x) } catch { /* cheio: fica no IndexedDB */ }
  await apagarAberta()
  for (const k of await extras()) { const v = await kvGet<unknown>(k); if (v !== undefined && !eCifrado(v)) await kvSet(k, await embrulhar(v, c)) }
  const b = canal(); b?.postMessage(EU); b?.close()
}
export async function conferirSenha(senha: string): Promise<boolean> { const x = lsCofre() ?? await kvGet<string>(COFRE); if (!x) return false; try { await decifrar(x, await chaveDe(senha, salDe(x))); return true } catch { return false } }
/** Desliga: primeiro tudo volta a ficar em claro, só então a cópia cifrada sai. */
export async function desligarCofre(gravarAberta: () => Promise<boolean>): Promise<void> {
  const c = chave; if (!c) return
  await fila
  for (const k of await extras()) { const v = await kvGet<unknown>(k); if (eCifrado(v)) await kvSet(k, await desembrulhar(v, c)) }
  chave = null
  if (!await gravarAberta()) { chave = c; throw new Error('Não consegui gravar os dados sem senha') }
  await apagarCofre(); aberto = null; const b = canal(); b?.postMessage(EU); b?.close()
}
export async function apagarCofre() { try { localStorage.removeItem(COFRE) } catch { /* sem acesso */ } await kvDel(COFRE).catch(() => { /* nada a apagar */ }) }
/** ligou ou desligou em outra janela: esta recarrega, senão gravaria do jeito antigo */
export function ouvirCofre(f: () => void) { const b = canal(); if (b) b.onmessage = e => { if (e.data !== EU) f() } }
