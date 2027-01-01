/* Foto de boleto, nota, recibo ou produto: descobre o que é. Tudo no aparelho. */
import { encolher, lerCodigos } from './camera'
import { ehProduto, lerBoleto, lerCupom, lerNota, type Boleto, type Nota } from './codigos'
import { lerTextoDaFoto } from './aparelho'
import { logErro } from './diag'

export type Lido = { boleto: Boleto } | { nota: Nota } | { ean: string } | { cupom: { valor?: number; data?: string; descricao: string; link?: string } } | null
/** nos códigos lidos pela câmera: boleto, nota ou produto, nessa ordem */
export function dosCodigos(xs: string[]): Lido {
  const boleto = xs.map(x => lerBoleto(x)).find(Boolean), nota = xs.map(lerNota).find(Boolean), ean = xs.find(ehProduto)
  return boleto ? { boleto } : nota ? { nota } : ean ? { ean } : null
}
/** `semLeitor`: este aparelho não sabe ler texto de foto (só códigos) */
export async function lerImagem(f: Blob): Promise<{ lido: Lido; semLeitor: boolean }> {
  const img = await encolher(f); let xs = await lerCodigos(img); if (!xs.length && f !== img) xs = await lerCodigos(f)
  const lido = dosCodigos(xs), nota = xs.map(lerNota).find(Boolean)
  if (lido && ('boleto' in lido || 'ean' in lido)) return { lido, semLeitor: false }
  const texto = await lerTextoDaFoto(img).catch(e => { logErro('ler texto da foto', e); return '' }), c = texto ? lerCupom(texto) : null
  if (c) return { lido: { cupom: { valor: nota?.valor ?? c.valor, data: nota?.data ?? c.data, descricao: c.descricao, link: nota?.link } }, semLeitor: false }
  return { lido, semLeitor: texto === null }
}
