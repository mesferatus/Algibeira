/* O que muda quando o app roda como APK: guardar arquivo, botão voltar. No navegador nada disso é usado. */
import { Capacitor } from '@capacitor/core'

export const nativo = Capacitor.isNativePlatform()

/** Entrega um arquivo de texto: baixa no navegador; no Android abre "Compartilhar" (Drive, Arquivos, WhatsApp…). Devolve false se a pessoa desistiu. */
export async function entregarArquivo(nome: string, texto: string): Promise<boolean> {
  if (!nativo) {
    const u = URL.createObjectURL(new Blob([texto], { type: 'application/json' })), a = document.createElement('a')
    a.href = u; a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000)
    return true
  }
  const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')])
  const { uri } = await Filesystem.writeFile({ path: nome, data: texto, directory: Directory.Cache, encoding: Encoding.UTF8 })
  try { await Share.share({ title: nome, files: [uri] }); return true } catch (e) { if (/cancel/i.test(String((e as Error).message))) return false; throw e }
}

/** Entrega uma foto ou um PDF: abre em outra aba no navegador; no Android oferece os apps que abrem o arquivo. */
export async function entregarBlob(nome: string, b: Blob): Promise<void> {
  if (!nativo) { const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); return }
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')])
  const data = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(r.error ?? new Error('leitura')); r.readAsDataURL(b) })
  const { uri } = await Filesystem.writeFile({ path: nome.replace(/[^\w.\- ]/g, '_'), data, directory: Directory.Cache })
  try { await Share.share({ title: nome, files: [uri] }) } catch (e) { if (!/cancel/i.test(String((e as Error).message))) throw e }
}

/** Botão voltar do Android: fecha a janela aberta; se não tem, `voltar` decide; se ela não fez nada, o app vai para segundo plano. */
export function ouvirVoltar(voltar: () => boolean) {
  if (!nativo) return () => { /* só no Android */ }
  let sair = () => { /* ainda não ligou */ }, vivo = true
  void import('@capacitor/app').then(async ({ App }) => {
    const h = await App.addListener('backButton', () => {
      const janela = [...document.querySelectorAll('.overlay:not(.ob), .tour2')].at(-1)
      if (janela) janela.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      else if (!voltar()) void App.minimizeApp()
    })
    sair = () => void h.remove(); if (!vivo) sair()
  })
  return () => { vivo = false; sair() }
}

/** Abre "Compartilhar" com um texto (WhatsApp, mensagem…). No computador, copia. Devolve o que aconteceu. */
export async function compartilharTexto(text: string): Promise<'enviado' | 'copiado' | 'desistiu'> {
  try {
    if (nativo) { await (await import('@capacitor/share')).Share.share({ text }); return 'enviado' }
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ text }); return 'enviado' }
  } catch { return 'desistiu' }
  await navigator.clipboard.writeText(text); return 'copiado'
}
