/* Conquistas: cada uma libera uma roupinha do Gibi. Dados de exemplo não contam. */
import type { Data } from './types'
import { entrouNoMes, gastoAte, mesDe, noEnvelope, somaMes } from './contas'
import { recorde } from './rotina'
import { gibiLevel } from './niveis'
import { today } from './date'

export interface Conquista { id: string; roupa: string; icone: string; nome: string; como: string; ganhou: boolean }
export function conquistas(d: Data, hoje = today()): Conquista[] {
  const meu = <T extends { exemplo?: boolean }>(xs: T[]) => xs.filter(x => !x.exemplo), lanc = meu(d.lancamentos).length, ant = somaMes(mesDe(hoje), -1), real = { ...d, lancamentos: meu(d.lancamentos) }
  const c = (id: string, roupa: string, icone: string, nome: string, como: string, ganhou: boolean): Conquista => ({ id, roupa, icone, nome, como, ganhou })
  return [
    c('anotar10', 'fone', '🎧', 'No ritmo', 'Anote 10 lançamentos', lanc >= 10),
    c('orcamento', 'gravata', '👔', 'Tudo planejado', 'Dê limite a 3 categorias', !d.lancamentos.some(l => l.exemplo) && d.categorias.filter(x => x.orcamento).length >= 3),
    c('envelope', 'oculos', '😎', 'De boa', 'Guarde dinheiro num envelope', meu(d.envelopes).some(e => noEnvelope(d, e.id) > 0)),
    c('mercado', 'chef', '👩‍🍳', 'Despensa cheia', 'Termine 3 compras de mercado', meu(d.compras).length >= 3),
    c('meta', 'festa', '🥳', 'Meta batida', 'Encha um envelope até a meta', meu(d.envelopes).some(e => !!e.meta && noEnvelope(d, e.id) >= e.meta)),
    c('habito7', 'flor', '🌼', 'Floresceu', 'Faça um hábito 7 dias seguidos', meu(d.habitos).some(h => recorde(h.dias) >= 7)),
    c('investir', 'astronauta', '🚀', 'Para o alto', 'Cadastre um investimento', meu(d.investimentos).length > 0),
    c('azul', 'coroa', '👑', 'Mês no azul', 'Feche um mês gastando menos do que entrou', entrouNoMes(real, ant) > 0 && gastoAte(real, ant) < entrouNoMes(real, ant)),
    c('anotar100', 'boina', '🎨', 'Obra completa', 'Anote 100 lançamentos', lanc >= 100),
    c('nivel5', 'mago', '🧙', 'Amizade mágica', 'Chegue ao nível 5 com o Gibi', gibiLevel(d.settings.gibiXp).n >= 5),
  ]
}
