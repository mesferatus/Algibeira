import { lembrarDe } from './lembrar'

/** Qual parte está aberta em Dinheiro, em Contas e em Insights. */
export const PARTE = { dinheiro: 'din.aba', contas: 'contas.aba', insights: 'ins.aba' } as const
export type AbaDinheiro = 'gastos' | 'contas' | 'orcamento' | 'carteira'
export type AbaContas = 'pagar' | 'receber' | 'assinaturas' | 'dividas'
export type AbaInsights = 'graficos' | 'mes' | 'futuro'

/** Telas que já foram uma aba própria: hoje moram dentro de outra. Avisos, atalhos e preferências antigas continuam chegando no lugar certo. */
const DENTRO: Record<string, [tela: string, parte?: string, aba?: string]> = {
  gastos: ['dinheiro', PARTE.dinheiro, 'gastos'], contas: ['dinheiro', PARTE.dinheiro, 'contas'], orcamento: ['dinheiro', PARTE.dinheiro, 'orcamento'], envelopes: ['dinheiro', PARTE.dinheiro, 'orcamento'], carteira: ['dinheiro', PARTE.dinheiro, 'carteira'],
  planejar: ['insights', PARTE.insights, 'futuro'], vida: ['rotina'],
}
/** Abre a parte certa e devolve a tela que a contém. */
export function telaDe(id: string): string {
  const d = DENTRO[id]; if (!d) return id
  if (d[1]) lembrarDe(d[1], d[2])
  return d[0]
}
/** As 4 da barra de baixo: troca as telas antigas pelas de hoje; se sobrar buraco, completa com as de sempre. */
export const BARRA = ['inicio', 'calendario', 'dinheiro', 'compras']
export const barraDe = (abas: string[] | undefined): string[] => abas?.length === 4 ? [...new Set([...abas.map(a => DENTRO[a]?.[0] ?? a), ...BARRA])].slice(0, 4) : BARRA

/** Troca de tela de qualquer lugar: irPara('compras') */
export const irPara = (tela: string) => window.dispatchEvent(new CustomEvent('algibeira:ir', { detail: tela }))
