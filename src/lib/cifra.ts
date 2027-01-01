/* Cifra com senha (AES-GCM, chave derivada por PBKDF2). Sem a senha, o arquivo é ilegível para qualquer pessoa. */
const MARCA = 'ALGB1.'
const b64 = (u: Uint8Array) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s) }
const deB64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0))
const passar = async (u: Uint8Array, por: GenericTransformStream) => new Uint8Array(await new Response(new Blob([u as BlobPart]).stream().pipeThrough(por as ReadableWritablePair<Uint8Array, Uint8Array>)).arrayBuffer())

/** a chave pronta pode ficar guardada no aparelho (não dá para extrair); a senha em si nunca é guardada */
export interface Chave { sal: string; k: CryptoKey }
export async function chaveDe(senha: string, sal = b64(crypto.getRandomValues(new Uint8Array(16)))): Promise<Chave> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha.normalize('NFC')), 'PBKDF2', false, ['deriveKey'])
  return { sal, k: await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: deB64(sal), iterations: 310_000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']) }
}
export const estaCifrado = (t: string) => t.startsWith(MARCA)
export const salDe = (t: string) => t.slice(MARCA.length).split('.')[0]
/** texto → comprimido e cifrado: "ALGB1.sal.iv.dados" */
export async function cifrar(texto: string, c: Chave): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12)), z = await passar(new TextEncoder().encode(texto), new CompressionStream('gzip'))
  return `${MARCA}${c.sal}.${b64(iv)}.${b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, c.k, z as BufferSource)))}`
}
export class SenhaErrada extends Error { constructor() { super('Senha errada') } }
export async function decifrar(t: string, c: Chave): Promise<string> {
  const [, iv, dados] = t.slice(MARCA.length).split('.')
  let z: ArrayBuffer
  try { z = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(iv) }, c.k, deB64(dados)) } catch { throw new SenhaErrada() }
  return new TextDecoder().decode(await passar(new Uint8Array(z), new DecompressionStream('gzip')))
}
