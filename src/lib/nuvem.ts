/*
 * Celular e PC com os mesmos dados, no modelo do Kairotec: um Gist secreto na conta do GitHub da pessoa.
 * Aqui a senha é obrigatória: o que sai do aparelho já vai cifrado e nem o GitHub consegue ler.
 * A chave de acesso e a chave da senha ficam só no aparelho (IndexedDB), fora do backup.
 */
import type { Data } from './types'
import { chaveDe, cifrar, decifrar, salDe, type Chave } from './cifra'
import { kvDel, kvGet, kvSet } from './idb'
import { baseDe, juntarAparelhos, resumo, semOsDaqui, type Base } from './juntarAparelhos'
import { lerBackup } from './padrao'
import { iso } from './date'

const K = 'nuvem', ARQ = 'algibeira-dados.txt', API = 'https://api.github.com', NOME = 'Algibeira · dados cifrados (não apague)', NOME_BK = 'Algibeira · backups cifrados', MANTER = 14
interface Liga { token: string; gist: string; chave: Chave; backup?: string; backupDia?: string; /** como estava na última conversa com a nuvem */ base?: Base }
type Gist = { id: string; description: string; files: Record<string, { content?: string; truncated?: boolean; raw_url?: string } | undefined> }
export interface Estado { ligada: boolean; ok?: string; erro?: string; ocupada?: boolean }

let liga: Liga | null | undefined, estado: Estado = { ligada: false }, etag: string | undefined
const ouvintes = new Set<(e: Estado) => void>()
const mostra = (e: Partial<Estado>) => { estado = { ...estado, ...e }; ouvintes.forEach(f => f(estado)) }
export const estadoNuvem = () => estado
export const ouvirNuvem = (f: (e: Estado) => void) => { ouvintes.add(f); return () => { ouvintes.delete(f) } }
async function abrir() { if (liga === undefined) { liga = await kvGet<Liga>(K).catch(() => undefined) ?? null; mostra({ ligada: !!liga }) } return liga }

async function gh<T>(token: string, path: string, init: RequestInit = {}): Promise<{ r: Response; j: T }> {
  let r: Response
  try { r = await fetch(API + path, { ...init, cache: 'no-store', headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', ...init.headers } }) } catch { throw new Error('Sem internet') }
  if (r.status === 304) return { r, j: undefined as T }
  if (r.status === 401) throw new Error('O GitHub não aceitou a chave de acesso (vencida ou errada)')
  if (r.status === 403 || r.status === 404) throw new Error('A chave de acesso não tem permissão de Gists, ou o arquivo foi apagado')
  if (!r.ok) throw new Error(`O GitHub respondeu ${r.status}`)
  return { r, j: await r.json() as T }
}
const conteudo = async (g: Gist) => { const f = g.files[ARQ]; if (!f) throw new Error('O arquivo do Algibeira sumiu do GitHub'); return f.truncated && f.raw_url ? (await fetch(f.raw_url, { cache: 'no-store' })).text() : f.content ?? '' }
const envia = async (l: Liga, d: Data) => gh<Gist>(l.token, `/gists/${l.gist}`, { method: 'PATCH', body: JSON.stringify({ files: { [ARQ]: { content: await cifrar(JSON.stringify(semOsDaqui(d)), l.chave) } } }) })

/** Liga este aparelho: usa o arquivo que outro aparelho já criou ou cria um. Devolve os dados juntos. */
export async function ligarNuvem(token: string, senha: string, aqui: Data): Promise<Data> {
  token = token.trim(); if (senha.length < 8) throw new Error('A senha precisa de pelo menos 8 caracteres')
  const { j: lista } = await gh<Gist[]>(token, '/gists?per_page=100'), achado = lista.find(g => g.files[ARQ])
  let d = aqui, l: Liga
  if (achado) {
    const txt = await conteudo((await gh<Gist>(token, `/gists/${achado.id}`)).j), chave = await chaveDe(senha, salDe(txt)), la = lerBackup(await decifrar(txt, chave))
    l = { token, gist: achado.id, chave }; d = juntarAparelhos(aqui, la); await envia(l, d)
  } else {
    const chave = await chaveDe(senha), { j } = await gh<Gist>(token, '/gists', { method: 'POST', body: JSON.stringify({ description: NOME, public: false, files: { [ARQ]: { content: await cifrar(JSON.stringify(semOsDaqui(aqui)), chave) } } }) })
    l = { token, gist: j.id, chave }
  }
  l.base = baseDe(d); await kvSet(K, l); liga = l; etag = undefined; ultimo = ''; mostra({ ligada: true, ok: new Date().toISOString(), erro: undefined }); return d
}
/** desliga só neste aparelho; o arquivo cifrado continua no GitHub para os outros */
export async function desligarNuvem() { await kvDel(K); liga = null; etag = undefined; mostra({ ligada: false, ok: undefined, erro: undefined }) }

let fila: Promise<unknown> = Promise.resolve(), ultimo = ''
/** Busca, junta e envia, sempre um de cada vez. `aplicar` recebe os dados juntos quando algo veio de fora. */
export function sincronizar(ler: () => Data, aplicar: (junta: (d: Data) => Data) => void): Promise<void> {
  const vez = fila.then(async () => {
    const l = await abrir(); if (!l) return
    mostra({ ocupada: true })
    try {
      const { r, j } = await gh<Gist>(l.token, `/gists/${l.gist}`, etag ? { headers: { 'If-None-Match': etag } } : {})
      if (r.status !== 304) {
        const la = lerBackup(await decifrar(await conteudo(j), l.chave))
        if (resumo(la) !== resumo(ler())) { const base = l.base; aplicar(d => juntarAparelhos(d, la, base)) }
        ultimo = resumo(la); etag = r.headers.get('ETag') ?? undefined
      }
      const d = ler()
      if (resumo(d) !== ultimo) { const res = await envia(l, d); ultimo = resumo(d); etag = res.r.headers.get('ETag') ?? undefined }
      l.base = baseDe(d); await kvSet(K, l)
      await backupDoDia(l, d); mostra({ ok: new Date().toISOString(), erro: undefined })
    } catch (e) { etag = undefined; mostra({ erro: (e as Error).message }) } finally { mostra({ ocupada: false }) }
  })
  fila = vez.catch(() => { /* já está no estado */ }); return vez
}

// ---------------- um backup cifrado por dia, os 14 últimos ----------------
async function backupDoDia(l: Liga, d: Data) {
  const dia = iso(new Date()); if (l.backupDia === dia) return
  const nome = `backup-${dia}.txt`, content = await cifrar(JSON.stringify(semOsDaqui(d)), l.chave)
  if (!l.backup) l.backup = (await gh<Gist[]>(l.token, '/gists?per_page=100')).j.find(g => g.description === NOME_BK)?.id
  if (!l.backup) l.backup = (await gh<Gist>(l.token, '/gists', { method: 'POST', body: JSON.stringify({ description: NOME_BK, public: false, files: { [nome]: { content } } }) })).j.id
  else {
    const velhos = Object.keys((await gh<Gist>(l.token, `/gists/${l.backup}`)).j.files).filter(n => n !== nome).sort().reverse().slice(MANTER - 1)
    await gh(l.token, `/gists/${l.backup}`, { method: 'PATCH', body: JSON.stringify({ files: { [nome]: { content }, ...Object.fromEntries(velhos.map(n => [n, null])) } }) })
  }
  l.backupDia = dia; await kvSet(K, l)
}
export async function backupsDaNuvem(): Promise<string[]> { const l = await abrir(); return l?.backup ? Object.keys((await gh<Gist>(l.token, `/gists/${l.backup}`)).j.files).sort().reverse() : [] }
export async function abrirBackupDaNuvem(nome: string): Promise<Data> {
  const l = await abrir(); if (!l?.backup) throw new Error('Nenhum backup na nuvem')
  const f = (await gh<Gist>(l.token, `/gists/${l.backup}`)).j.files[nome]; if (!f) throw new Error('Esse backup não existe mais')
  return lerBackup(await decifrar(f.truncated && f.raw_url ? await (await fetch(f.raw_url)).text() : f.content ?? '', l.chave))
}
export const __zerar = () => { liga = undefined; etag = undefined; ultimo = '' }
export const chaveDeAcesso = () => abrir().then(l => l?.token)
export const conferirNuvem = () => abrir().then(l => !!l)
