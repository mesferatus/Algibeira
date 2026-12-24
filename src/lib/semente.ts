/*
 * Valores pessoais que vêm dentro do APK. O arquivo entra só na hora de assinar, fora do GitHub:
 * o repositório, o site e os pacotes de atualização nunca têm dados de ninguém.
 */
import { COLECOES, type Data } from './types'
import { NOVIDADES } from './novidades'
import { lerBackup, semExemplos } from './padrao'

const MARCA = 'algibeira:valores', ler = () => { try { return localStorage.getItem(MARCA) } catch { return '1' } }
export const marcarValores = () => { try { localStorage.setItem(MARCA, '1') } catch { /* sem acesso */ } }

/** os valores que vieram no APK, se ainda não foram tratados neste aparelho */
export async function valoresDoApk(): Promise<Data | null> {
  if (ler()) return null
  try { const r = await fetch('/meus-dados.json'); return r.ok ? lerBackup(await r.text()) : null } catch { return null }
}

/** o que fazer com os valores: aparelho novo recebe direto; quem já anotou algo escolhe */
export function situacao(atual: Data | null, v: Data): 'entrar' | 'perguntar' | 'ja-tem' {
  if (!atual?.settings.onboarded) return 'entrar'
  const ids = new Set(atual.compromissos.map(c => c.id)); if (v.compromissos.some(c => ids.has(c.id))) return 'ja-tem'
  const meu = semExemplos(atual), vazio = COLECOES.every(c => c === 'categorias' || c === 'contas' || !meu[c].length) && meu.contas.every(c => !c.saldoInicial)
  return vazio ? 'entrar' : 'perguntar'
}

/** soma os valores ao que já existe: nada do que a pessoa criou muda, e nada entra duas vezes */
export function juntar(atual: Data | null, v: Data): Data {
  const base = atual?.settings.onboarded ? semExemplos(atual) : { ...v, ...Object.fromEntries(COLECOES.map(c => [c, []])) } as Data
  const n = { ...base } as Data
  for (const c of COLECOES) { const ids = new Set(base[c].map(x => x.id)); (n as unknown as Record<string, object[]>)[c] = [...base[c], ...v[c].filter(x => !ids.has(x.id))] }
  // a conta principal vazia recebe o saldo; se já tinha saldo, vale o que a pessoa pôs
  n.contas = n.contas.map(c => { const w = v.contas.find(x => x.id === c.id); return w && !c.saldoInicial && !base.lancamentos.some(l => l.contaId === c.id || l.paraContaId === c.id) ? { ...c, saldoInicial: w.saldoInicial } : c })
  const s = atual?.settings
  n.settings = { ...v.settings, ...s, userName: s?.userName || v.settings.userName, onboarded: true, exemplosVistos: true, pinHash: s?.pinHash, novidadesVista: s?.onboarded ? s.novidadesVista : NOVIDADES[0].id }
  return { ...n, updatedAt: new Date().toISOString() }
}
