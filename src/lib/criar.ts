/* O botão de criar entende a tela (e a parte dela) em que a pessoa está. */
import type { Janela } from '../components/editores'
import type { AbaContas, AbaDinheiro } from './nav'

export function novoAqui(view: string, din: AbaDinheiro, contas: AbaContas): { rotulo: string; abre: Janela } {
  const conta = { rotulo: 'Conta', abre: { k: 'compromisso', pre: { direcao: 'pagar' } } as Janela }
  if (view === 'calendario') return conta
  if (view !== 'dinheiro') return { rotulo: 'Lançamento', abre: { k: 'lancar' } }
  if (din === 'orcamento') return { rotulo: 'Envelope', abre: { k: 'envelope' } }
  if (din === 'carteira') return { rotulo: 'Investimento', abre: { k: 'invest' } }
  if (din === 'gastos') return { rotulo: 'Lançamento', abre: { k: 'lancar' } }
  if (contas === 'receber') return { rotulo: 'Recebimento', abre: { k: 'compromisso', pre: { direcao: 'receber' } } }
  if (contas === 'assinaturas') return { rotulo: 'Assinatura', abre: { k: 'compromisso', pre: { direcao: 'pagar', assinatura: true } } }
  if (contas === 'dividas') return { rotulo: 'Dívida', abre: { k: 'divida', quem: 'eu' } }
  return conta
}
