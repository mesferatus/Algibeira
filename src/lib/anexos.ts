/* Fotos de recibo e PDFs. Ficam no IndexedDB deste aparelho, fora dos dados: não pesam ao abrir o app e não vão para a sincronização. O arquivo de backup leva todos. */
import type { Anexo, Data } from './types'
import { kvDel, kvKeys } from './idb'
import { guardar, pegar } from './cofre'

const K = 'anexo:', LADO = 1600, MAX = 10 * 1024 * 1024, DIA = 864e5
const paraTexto = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(r.error ?? new Error('leitura')); r.readAsDataURL(b) })
/** data:tipo;base64,… → arquivo; só foto e PDF */
export function deTexto(s: string): Blob | null { const m = /^data:(image\/(?:jpeg|png|webp)|application\/pdf);base64,([A-Za-z0-9+/=]+)$/.exec(s); return m ? new Blob([Uint8Array.from(atob(m[2]), c => c.charCodeAt(0))], { type: m[1] }) : null }
/** foto grande vira JPEG de até 1600 px, que continua legível e cabe em uns 300 KB */
async function encolher(f: File): Promise<Blob> {
  const img = await createImageBitmap(f, { imageOrientation: 'from-image' }).catch(() => { throw new Error('Não consegui abrir essa imagem') }), e = Math.min(1, LADO / Math.max(img.width, img.height)), c = document.createElement('canvas')
  c.width = Math.round(img.width * e); c.height = Math.round(img.height * e); const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); img.close()
  return new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('Não consegui guardar essa imagem')), 'image/jpeg', .8))
}
export async function guardarAnexo(f: File): Promise<Anexo> {
  const pdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name); if (!pdf && !f.type.startsWith('image/')) throw new Error('Só dá para guardar foto ou PDF')
  if (pdf && f.size > MAX) throw new Error('Este PDF passa de 10 MB')
  const b = pdf ? new Blob([f], { type: 'application/pdf' }) : await encolher(f), id = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`
  await guardar(K + id, b); return { id, nome: pdf ? f.name : f.name.replace(/\.\w+$/, '') + '.jpg', tipo: b.type }
}
export const lerAnexo = (id: string) => pegar<Blob>(K + id)
const usados = (d: Data) => new Set(JSON.stringify([d.lancamentos, d.itens, d.fichas, d.lixeira]).match(/[a-z0-9]{8,9}-[0-9a-f]{8}(?=")/g))
/** apaga o que ninguém mais usa; espera 30 dias da foto por causa do desfazer, da lixeira e das cópias automáticas */
export async function limparAnexos(d: Data, agora = Date.now()) { const u = usados(d); for (const k of await kvKeys(K)) { const id = k.slice(K.length); if (!u.has(id) && agora - parseInt(id.split('-')[0], 36) > 30 * DIA) await kvDel(k) } }
/** tudo que os dados usam, em texto, para ir no arquivo de backup */
export async function exportarAnexos(d: Data): Promise<Record<string, string>> { const o: Record<string, string> = {}; for (const id of usados(d)) { const b = await lerAnexo(id); if (b) o[id] = await paraTexto(b) } return o }
export async function importarAnexos(txt: string): Promise<number> {
  let n = 0; const x = (JSON.parse(txt) as { anexos?: unknown }).anexos; if (!x || typeof x !== 'object') return 0
  for (const [id, s] of Object.entries(x)) { const b = /^[a-z0-9]{8,9}-[0-9a-f]{8}$/.test(id) && typeof s === 'string' ? deTexto(s) : null; if (b) { await guardar(K + id, b); n++ } }
  return n
}
