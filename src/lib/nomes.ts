import type { TipoConta, TipoInvest } from './types'
export const TIPOS_CONTA: Record<TipoConta, { nome: string; icone: string }> = {
  corrente: { nome: 'Conta corrente', icone: '🏦' }, poupanca: { nome: 'Poupança', icone: '🐷' }, dinheiro: { nome: 'Dinheiro vivo', icone: '👛' },
  vale: { nome: 'Vale-refeição', icone: '🍽️' }, cartao: { nome: 'Cartão de crédito', icone: '💳' },
}
export const TIPOS_INVEST: Record<TipoInvest, { nome: string; cor: string }> = {
  cdb: { nome: 'CDB', cor: '#7fb4ff' }, tesouro: { nome: 'Tesouro', cor: '#7cc68a' }, lci: { nome: 'LCI / LCA', cor: '#8fd3c8' }, acoes: { nome: 'Ações', cor: '#ff9f6b' },
  fii: { nome: 'FIIs', cor: '#c9a7ff' }, fundo: { nome: 'Fundos', cor: '#ffd36b' }, cripto: { nome: 'Cripto', cor: '#ff8fab' }, previdencia: { nome: 'Previdência', cor: '#d9b48f' }, outro: { nome: 'Outro', cor: '#a8a29e' },
}
export const CORES_NIVEL = { ok: 'var(--ok)', perto: 'var(--warn)', passou: 'var(--bad)' }
