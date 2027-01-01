/*
 * Atualização sozinha no Android. O app baixa a versão nova de um endereço público, confere a assinatura e o
 * hash de cada arquivo, guarda na pasta dele e passa a abrir de lá. Só recebe arquivos: nada do aparelho é enviado.
 * A chave que assina fica fora do GitHub; aqui só está a parte pública. Se a versão nova não abrir, o MainActivity volta.
 */
import { registerPlugin } from '@capacitor/core'
import { nativo } from './nativo'
import { pc } from './pc'
import { logErro } from './diag'

const env = import.meta.env as Record<string, string | undefined>
export const VERSAO = Number(env.VITE_VERSAO ?? 0)
const CHAVE = env.VITE_ATUALIZA_CHAVE ?? 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEKkTBmNEtfUr0WRnmsIH/Rv1FpFPlIBTnDa2geUCdjrB0enDKmuVmAmgARTOXFSqUB0vNoN7UYKhB2gaVfDflYQ=='
const FONTES = env.VITE_ATUALIZA_URL ? [env.VITE_ATUALIZA_URL] : ['https://raw.githubusercontent.com/mesferatus/Algibeira/publicado/']
const PRONTA = 'algibeira:versao-pronta', SEM_AUTO = 'algibeira:atualiza-manual', PROCUREI = 'algibeira:procurei'

export interface Pacote { v: number; nativo: number; arquivos: { n: string; h: string }[] }
const Versao = registerPlugin<{ usar(o: { v: string }): Promise<void>; pronto(): Promise<{ ruim?: string }> }>('Versao')
const bytes = (b64: string) => Uint8Array.from(atob(b64), c => c.charCodeAt(0)), hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('')
const guarda = (v?: string | null) => { try { if (v === null) localStorage.removeItem(PRONTA); else if (v !== undefined) localStorage.setItem(PRONTA, v); return localStorage.getItem(PRONTA) } catch { return null } }

/** lê o anúncio de versão; devolve null se a assinatura não for a nossa ou se algo estiver fora do formato */
export async function lerAnuncio(txt: string, chave = CHAVE): Promise<Pacote | null> {
  try {
    const { dados, ass } = JSON.parse(txt) as { dados: string; ass: string }
    const k = await crypto.subtle.importKey('spki', bytes(chave), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
    if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, bytes(ass), new TextEncoder().encode(dados))) return null
    const p = JSON.parse(dados) as Pacote
    const ok = Number.isInteger(p.v) && p.v > 0 && Number.isInteger(p.nativo) && p.arquivos.some(a => a.n === 'index.html') && p.arquivos.every(a => /^[\w-][\w.-]*(\/[\w-][\w.-]*)*$/.test(a.n) && /^[0-9a-f]{64}$/.test(a.h))
    return ok ? p : null
  } catch { return null }
}

async function baixar(url: string, path: string, directory: 'DATA' | 'CACHE') {
  const { Filesystem, Directory } = await import('@capacitor/filesystem'), d = directory === 'DATA' ? Directory.Data : Directory.Cache
  await Filesystem.downloadFile({ url, path, directory: d, connectTimeout: 15_000, readTimeout: 60_000 })
  return (await Filesystem.readFile({ path, directory: d })).data as string
}

/** atualizar sozinho vem ligado; a escolha é deste aparelho */
export const sozinha = () => { try { return localStorage.getItem(SEM_AUTO) !== '1' } catch { return true } }
export const ligarAutomatica = (on: boolean) => { try { if (on) localStorage.removeItem(SEM_AUTO); else localStorage.setItem(SEM_AUTO, '1') } catch { /* sem acesso */ } }
export const ultimaProcura = () => { try { return Number(localStorage.getItem(PROCUREI)) || undefined } catch { return undefined } }
/** versão já baixada e conferida, esperando a troca */
export const versaoPronta = () => { const v = Number(guarda()); return nativo && v > VERSAO ? v : undefined }

/** a tela abriu: avisa o lado nativo que esta versão está boa */
let ruim: string | undefined, pcPronta = false
export const abriuBem = async () => { document.documentElement.dataset.versao = String(VERSAO); pc?.pronto(VERSAO); if (nativo) ruim = (await Versao.pronto()).ruim }

/** passa a usar a versão que já foi baixada (o app recarrega; os dados não mudam de lugar) */
export async function aplicar(): Promise<boolean> {
  if (pc) return pcPronta ? pc.aplicar() : false
  const v = guarda(); if (!nativo || !v || Number(v) <= VERSAO) return false
  guarda(null) // se der errado, tenta de novo na próxima busca, sem ficar em círculo
  // grava o que ainda estava na memória antes de recarregar
  window.dispatchEvent(new Event('pagehide')); try { localStorage.setItem('algibeira:trocada', v) } catch { /* sem acesso */ }
  try { await Versao.usar({ v }); return true } catch (e) { logErro('usar versão nova', e); return false }
}

type Achado = { r: 'pronta' | 'apk' | 'atual' | 'erro'; v?: number; url?: string }
let emCurso: Promise<Achado> | undefined
/** procura versão nova. 'pronta': baixada e conferida; 'apk': precisa instalar; 'atual': nada novo; 'erro': sem internet ou fonte fora do ar */
export function procurar(): Promise<Achado> {
  // quem toca no botão durante a busca automática espera a mesma resposta
  return emCurso ??= buscar().then(x => { if (x.r !== 'erro') try { localStorage.setItem(PROCUREI, String(Date.now())) } catch { /* sem acesso */ } return x }).finally(() => { emCurso = undefined })
}
async function buscar(): Promise<Achado> {
  if (pc) { try { const x = await pc.procurar(); pcPronta = x.r === 'pronta'; return x } catch (e) { logErro('buscar versão nova', e); return { r: 'erro' } } }
  if (!nativo) return { r: 'atual' }
  try {
    const achados = await Promise.all(FONTES.map(async f => { try { const p = await lerAnuncio(new TextDecoder().decode(bytes(await baixar(`${f}versao.json?t=${Date.now()}`, `versao-${FONTES.indexOf(f)}.json`, 'CACHE')))); return p && { p, f } } catch { return null } }))
    const novo = achados.filter(a => a !== null).sort((a, b) => b.p.v - a.p.v)[0]
    if (!novo) return { r: 'erro' }
    const { p, f } = novo, { Filesystem, Directory } = await import('@capacitor/filesystem')
    if (p.v <= VERSAO || String(p.v) === ruim) { await limpar(String(VERSAO)); return { r: 'atual' } }
    if (p.nativo > Number((await (await import('@capacitor/app')).App.getInfo()).build)) return { r: 'apk', v: p.v, url: `${f}Algibeira.apk` }
    if (guarda() === String(p.v)) return { r: 'pronta', v: p.v }
    const pasta = `versoes/${p.v}`
    await Filesystem.rmdir({ path: pasta, directory: Directory.Data, recursive: true }).catch(() => { /* ainda não existe */ })
    // o download não cria pastas
    for (const d of new Set(p.arquivos.map(a => `${pasta}/${a.n}`.replace(/\/[^/]+$/, '')))) await Filesystem.mkdir({ path: d, directory: Directory.Data, recursive: true }).catch(() => { /* já existe */ })
    for (let i = 0; i < p.arquivos.length; i += 4) await Promise.all(p.arquivos.slice(i, i + 4).map(async a => {
      if (hex(await crypto.subtle.digest('SHA-256', bytes(await baixar(`${f}arquivos/${a.h}`, `${pasta}/${a.n}`, 'DATA')))) !== a.h) throw new Error(`arquivo ${a.n} veio diferente`)
    }))
    guarda(String(p.v)); return { r: 'pronta', v: p.v }
  } catch (e) { logErro('buscar versão nova', e); return { r: 'erro' } }
}
/** apaga versões baixadas que não estão em uso */
async function limpar(fica: string) {
  const { Filesystem, Directory } = await import('@capacitor/filesystem')
  try { for (const x of (await Filesystem.readdir({ path: 'versoes', directory: Directory.Data })).files) if (x.name !== fica) await Filesystem.rmdir({ path: `versoes/${x.name}`, directory: Directory.Data, recursive: true }) } catch { /* nenhuma baixada */ }
}

/** liga a busca: ao abrir, ao voltar e a cada 10 min. Com a versão pronta, troca logo na abertura (se ninguém tocou em nada), ao voltar para o app ou quando ele sai da tela. */
export function atualizarSozinho(aviso: (r: { r: 'pronta' | 'apk'; v?: number; url?: string }) => void) {
  if (!nativo && !pc) return () => { /* no navegador quem cuida é o service worker */ }
  let ultima = 0, avisada = 0, fora: number | undefined, saiu = 0, toque = 0; const abriu = Date.now(), tocou = () => { toque = Date.now() }
  // com janela aberta (algo pela metade) espera
  const livre = () => sozinha() && !document.querySelector('.overlay, .tour2, .leque-bg, .dlg, .ob') && !(document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement)
  const ver = async () => { if (!sozinha() || Date.now() - ultima < 600_000) return; ultima = Date.now(); const x = await procurar(); if (x.r === 'erro') ultima = Date.now() - 540_000; if (x.r === 'pronta' && nativo && !toque && Date.now() - abriu < 60_000 && !document.hidden && livre() && await aplicar()) return; if ((x.r === 'pronta' || x.r === 'apk') && x.v !== avisada) { avisada = x.v!; aviso({ ...x, r: x.r }) } }
  const muda = () => {
    clearTimeout(fora)
    // o Android costuma congelar o app fora da tela: se a troca não aconteceu lá, acontece na volta
    if (!document.hidden) { if (nativo && versaoPronta() && Date.now() - saiu > 5000 && livre()) void aplicar(); else void ver() }
    else { saiu = Date.now(); fora = window.setTimeout(() => { if (document.hidden && livre()) void aplicar() }, 15_000) }
  }
  const t = setTimeout(() => void ver(), 1500), i = setInterval(() => { if (!document.hidden) void ver() }, 300_000); document.addEventListener('visibilitychange', muda); document.addEventListener('pointerdown', tocou, true)
  return () => { clearTimeout(t); clearInterval(i); clearTimeout(fora); document.removeEventListener('visibilitychange', muda); document.removeEventListener('pointerdown', tocou, true) }
}
