/* Tira uma foto de um desenho do Gibi (SVG da tela) para virar figurinha ou entrar numa imagem. */
const PROPS = ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'opacity', 'fill-opacity', 'stroke-opacity', 'transform', 'transform-origin', 'transform-box', 'font-size', 'font-family', 'font-weight', 'text-anchor', 'stop-color', 'stop-opacity', 'display', 'visibility']
/** as cores vêm do tema por variáveis; fora da página elas não existem, então vão escritas em cada pedaço */
export async function svgParaImagem(svg: SVGSVGElement): Promise<HTMLImageElement> {
  const c = svg.cloneNode(true) as SVGSVGElement, de = [svg, ...svg.querySelectorAll<SVGElement>('*')], para = [c, ...c.querySelectorAll<SVGElement>('*')]
  de.forEach((e, i) => { if (!i) return; const cs = getComputedStyle(e); para[i].setAttribute('style', PROPS.map(p => `${p}:${cs.getPropertyValue(p)}`).join(';')) })
  c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('viewBox', '-14 -18 92 92'); c.setAttribute('width', '512'); c.setAttribute('height', '512'); c.removeAttribute('class')
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c)); await img.decode(); return img
}
export const telaParaBlob = (c: HTMLCanvasElement, tipo = 'image/png', q?: number) => new Promise<Blob>((ok, nao) => c.toBlob(b => b ? ok(b) : nao(new Error('imagem')), tipo, q))
/** figurinha de 512 × 512 com contorno branco, como as do WhatsApp */
export async function figurinha(svg: SVGSVGElement, frase?: string): Promise<Blob> {
  const img = await svgParaImagem(svg), c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d')!, m = document.createElement('canvas'); m.width = m.height = 512; const h = m.getContext('2d')!, t = frase ? 410 : 480, x = (512 - t) / 2
  h.drawImage(img, x, frase ? 26 : 16, t, t)
  if (frase) { h.font = '800 46px system-ui, sans-serif'; while (h.measureText(frase).width > 470) h.font = `800 ${parseInt(h.font.slice(4)) - 2}px system-ui, sans-serif`; h.textAlign = 'center'; h.fillStyle = '#2b2622'; h.fillText(frase, 256, 440) }
  // o contorno: a silhueta em branco, desenhada em volta
  const s = document.createElement('canvas'); s.width = s.height = 512; const k = s.getContext('2d')!; k.drawImage(m, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = '#fff'; k.fillRect(0, 0, 512, 512)
  for (let a = 0; a < 24; a++) g.drawImage(s, Math.cos(a / 12 * Math.PI) * 9, Math.sin(a / 12 * Math.PI) * 9)
  g.drawImage(m, 0, 0); return telaParaBlob(c)
}
export interface Cartao { titulo: string; sub: string; linhas: { nome: string; valor: string; cor?: string; pct?: number }[]; destaque: string; rodape: string }
/** cartão de 1080 × 1350 com as cores do tema */
export async function cartaoImagem(x: Cartao, gibi?: SVGSVGElement | null): Promise<HTMLCanvasElement> {
  const cs = getComputedStyle(document.documentElement), v = (k: string, r: string) => cs.getPropertyValue(k).trim() || r, bg = v('--bg', '#101418'), card = v('--card', '#1a2026'), txt = v('--text', '#fff'), mut = v('--muted', '#aaa'), acc = v('--accent', '#8fd1c4')
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d')!, F = 'system-ui, -apple-system, Roboto, sans-serif'
  const corta = (t: string, w: number) => { let s = t; while (g.measureText(s).width > w && s.length > 1) s = s.slice(0, -1); return s === t ? t : s.trimEnd() + '…' }
  g.fillStyle = bg; g.fillRect(0, 0, 1080, 1350); g.fillStyle = card; g.beginPath(); g.roundRect(50, 50, 980, 1250, 56); g.fill()
  if (gibi) g.drawImage(await svgParaImagem(gibi), 760, 70, 240, 240)
  g.textBaseline = 'alphabetic'; g.fillStyle = mut; g.font = `600 34px ${F}`; g.fillText(corta(x.sub, 620), 110, 150); g.fillStyle = txt; g.font = `800 66px ${F}`; g.fillText(corta(x.titulo, 640), 110, 228)
  g.fillStyle = acc; g.font = `800 54px ${F}`; const ps = x.destaque.split(' '); let l = '', y = 390; for (const p of ps) { if (g.measureText(`${l} ${p}`).width > 860) { g.fillText(l, 110, y); y += 66; l = p } else l = l ? `${l} ${p}` : p } g.fillText(l, 110, y); y += 90
  const passo = Math.min(124, (1190 - y) / Math.max(1, x.linhas.length))
  for (const i of x.linhas) {
    g.font = `800 40px ${F}`; const w = g.measureText(i.valor).width; g.fillStyle = txt; g.textAlign = 'right'; g.fillText(i.valor, 970, y); g.textAlign = 'left'; g.font = `600 38px ${F}`; g.fillText(corta(i.nome, 820 - w), 110, y)
    if (i.pct !== undefined) { g.fillStyle = mut; g.globalAlpha = .22; g.beginPath(); g.roundRect(110, y + 20, 860, 16, 8); g.fill(); g.globalAlpha = 1; g.fillStyle = i.cor ?? acc; g.beginPath(); g.roundRect(110, y + 20, Math.max(16, 860 * Math.min(1, i.pct / 100)), 16, 8); g.fill() }
    y += passo
  }
  g.fillStyle = mut; g.font = `600 30px ${F}`; g.fillText(x.rodape, 110, 1246); return c
}
