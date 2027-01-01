/* Lê códigos de barras e QR numa foto. O leitor roda aqui no aparelho; a foto não sai e não fica guardada. */
import wasm from 'zxing-wasm/reader/zxing_reader.wasm?url'

let leitor: Promise<typeof import('zxing-wasm/reader')> | null = null
const pegar = () => leitor ??= import('zxing-wasm/reader').then(m => { m.prepareZXingModule({ overrides: { locateFile: (p: string, pre: string) => p.endsWith('.wasm') ? new URL(wasm, location.href).href : pre + p } }); return m }).catch(e => { leitor = null; throw e })
/** todos os códigos da imagem, já como texto */
export async function lerCodigos(img: Blob | ImageData): Promise<string[]> {
  const m = await pegar(), r = await m.readBarcodes(img, { formats: ['QRCode', 'ITF', 'EAN13', 'EAN8', 'UPCA', 'Code128'], tryHarder: true, tryRotate: true, maxNumberOfSymbols: 6 })
  return [...new Set(r.filter(x => x.isValid).map(x => x.text.trim()).filter(Boolean))]
}
/** foto grande demais atrasa e atrapalha: diminui antes */
export async function encolher(f: Blob, max = 2200): Promise<Blob> {
  const b = await createImageBitmap(f), k = Math.min(1, max / Math.max(b.width, b.height)); if (k === 1) { b.close(); return f }
  const c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d')!.drawImage(b, 0, 0, c.width, c.height); b.close()
  return new Promise((ok, nao) => c.toBlob(x => x ? ok(x) : nao(new Error('imagem')), 'image/jpeg', .92))
}
