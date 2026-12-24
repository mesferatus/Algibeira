/* Junta os dados de dois aparelhos, item a item, sem perder nada. */
import { COLECOES, type Data, type Settings } from './types'
import { semExemplos } from './padrao'

type Item = { id: string; editadoEm?: string; dias?: string[]; feitos?: string[]; qtd?: Record<string, number>; custos?: Record<string, number> }
/** ajustes que são só de cada aparelho: não viajam */
const DAQUI: (keyof Settings)[] = ['pinHash', 'digital', 'esconder', 'travaEm', 'letra', 'discreto', 'larguraMenu', 'densidade', 'avisos', 'abas', 'ultimoBackup', 'nuvemLigada', 'tourVisto', 'novidadesVista']
export function semOsDaqui(d: Data): Data { const settings = { ...d.settings }; for (const k of DAQUI) delete settings[k]; return { ...d, settings, lixeira: undefined } }
/** como estava na última vez que os aparelhos se falaram: mostra quem mudou o quê */
export interface Base { settings: Settings; dias: Record<string, string[]> }
export const baseDe = (d: Data): Base => ({ settings: semOsDaqui(d).settings, dias: Object.fromEntries([...d.habitos.map(h => [h.id, h.dias]), ...d.cuidados.map(c => [c.id, c.feitos])]) })
/** soma os dias marcados nos dois; some o que já existia e um deles desmarcou */
const juntarDias = (a: string[] = [], b: string[] = [], antes: string[] = []) => [...new Set([...a, ...b])].filter(x => !antes.includes(x) || a.includes(x) && b.includes(x)).sort()
const maior = (a: Record<string, number>, b: Record<string, number>) => { const r = { ...a }; for (const [k, v] of Object.entries(b)) r[k] = Math.max(r[k] ?? 0, v); return r }
const tamanho = (d: Data) => d.lancamentos.length + d.compromissos.length + d.envelopes.length + d.itens.length

/**
 * Item novo de um lado entra; mudado nos dois, vale a edição mais recente; apagado num aparelho some nos dois,
 * a não ser que tenha sido mudado depois de apagado. A mesma conta paga nos dois aparelhos conta uma vez só.
 */
export function juntarAparelhos(aqui: Data, la: Data, base?: Base, agora = new Date().toISOString()): Data {
  const a = aqui.lancamentos.some(l => l.exemplo) || aqui.contas.some(c => c.exemplo) ? semExemplos(aqui) : aqui
  // na primeira vez, um aparelho recém-aberto não pode apagar o saldo e os ajustes de quem já usava
  const mandaAqui = base ? a.updatedAt > la.updatedAt : tamanho(a) > tamanho(la)
  const morto = new Map<string, string>()
  for (const x of [...a.apagados, ...la.apagados]) if ((morto.get(x.id) ?? '') < x.at) morto.set(x.id, x.at)
  const vivo = (x: Item) => { const at = morto.get(x.id); if (!at) return true; if ((x.editadoEm ?? '') > at) { morto.delete(x.id); return true } return false }
  const n = { ...la, ...a } as Data
  for (const c of COLECOES) {
    const m = new Map((la[c] as Item[]).map(x => [x.id, x]))
    for (const x of a[c] as Item[]) {
      const y = m.get(x.id); if (!y) { m.set(x.id, x); continue }
      const ex = x.editadoEm ?? '', ey = y.editadoEm ?? '', v = ex === ey ? (mandaAqui ? x : y) : ey > ex ? y : x
      m.set(x.id, x.dias ? { ...v, dias: juntarDias(x.dias, y.dias, base?.dias[x.id]), ...(x.qtd && y.qtd ? { qtd: maior(x.qtd, y.qtd) } : {}) } : x.feitos ? { ...v, feitos: juntarDias(x.feitos, y.feitos, base?.dias[x.id]), ...(x.custos && y.custos ? { custos: { ...(v === x ? y : x).custos, ...v.custos } } : {}) } : v)
    }
    ;(n as unknown as Record<string, Item[]>)[c] = [...m.values()].filter(vivo)
  }
  // conta marcada como paga nos dois aparelhos: fica o pagamento anotado primeiro
  const pagos = new Map<string, string>(), sobra = new Set<string>()
  for (const l of [...n.lancamentos].sort((p, q) => p.criadoEm.localeCompare(q.criadoEm))) if (l.compromissoId && l.ref && !l.parcial) { const k = `${l.compromissoId}|${l.ref}`; if (pagos.has(k)) sobra.add(l.id); else pagos.set(k, l.id) }
  if (sobra.size) { n.lancamentos = n.lancamentos.filter(l => !sobra.has(l.id)); n.movs = n.movs.filter(m => !m.lancId || !sobra.has(m.lancId)); sobra.forEach(id => morto.set(id, agora)) }
  // cada ajuste vale de quem o mudou desde a última vez
  const s = { ...a.settings, ...la.settings } as unknown as Record<string, unknown>, A = a.settings as unknown as Record<string, unknown>, L = la.settings as unknown as Record<string, unknown>, B = base?.settings as unknown as Record<string, unknown> | undefined
  for (const k of new Set([...Object.keys(A), ...Object.keys(L)])) { const mudouAqui = !B || !igual(A[k], B[k]), mudouLa = !B || !igual(L[k], B[k]); s[k] = mudouAqui && (!mudouLa || mandaAqui) ? A[k] : L[k]; if (s[k] === undefined && !B) s[k] = A[k] ?? L[k] }
  for (const k of DAQUI) s[k] = A[k]
  for (const k of Object.keys(s)) if (s[k] === undefined) delete s[k]
  // prêmios pagos e enfeites comprados somam: um aparelho não desfaz o outro
  for (const k of ['premios', 'loja'] as const) { const u = [...new Set([...(a.settings[k] ?? []), ...(la.settings[k] ?? [])])]; if (u.length) s[k] = u }
  s.gibiXp = Math.max(a.settings.gibiXp ?? 0, la.settings.gibiXp ?? 0); s.onboarded = true
  if (!n.contas.length) n.contas = a.contas
  return { ...n, settings: s as unknown as Settings, apagados: [...morto].map(([id, at]) => ({ id, at })).sort((x, y) => y.at.localeCompare(x.at)).slice(0, 2000), updatedAt: agora }
}
/** texto sempre igual para o mesmo conteúdo, seja qual for a ordem dos campos */
const estavel = (x: unknown): string => JSON.stringify(x, (_, v: unknown) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([p], [q]) => p < q ? -1 : 1)) : v)
const igual = (x: unknown, y: unknown) => estavel(x) === estavel(y)
/** o conteúdo que importa para saber se algo mudou */
export const resumo = (d: Data) => { const x = semOsDaqui(d); return estavel([...COLECOES.map(c => [...x[c]].sort((p, q) => p.id < q.id ? -1 : 1)), { ...x.settings, onboarded: undefined, exemplosVistos: undefined }]) }
