/* A parte divertida: prêmios por bons hábitos, missões da semana, desafios, moedinhas e o quarto do Gibi. Tudo sai das anotações; nada disso mexe nos números de dinheiro. */
import type { Data, Desafio, Lancamento } from './types'
import { agenda, entrouNoMes, gastoAte, mais, mesDe, noEnvelope, orcamento, raiz, somaMes, totalInvestido } from './contas'
import { daysBetween, parse, today } from './date'
import { norm } from './mercado'

const segunda = (d: string) => mais(d, -((parse(d).getDay() + 6) % 7))
const meus = (d: Data) => d.lancamentos.filter(l => !l.exemplo)
export interface Premio { id: string; pts: number; texto: string }

// ---------------- missões ----------------
export interface Missao { id: string; icone: string; nome: string; feito: number; alvo: number; pts: number }
/** três por semana, sorteadas pela data: as mesmas em todos os aparelhos */
export function missoes(d: Data, hoje = today()): Missao[] {
  const s = segunda(hoje), na = (x: string) => x >= s && x <= hoje, ls = meus(d).filter(l => na(l.data)), gastos = ls.filter(l => l.tipo === 'gasto' && !l.compromissoId), diasG = new Set(gastos.map(l => l.data)), passados = daysBetween(s, hoje), usa = d.lancamentos.some(l => !l.exemplo && l.data < s)
  let semGasto = 0; if (usa || ls.length) for (let i = 0; i < passados; i++) if (!diasG.has(mais(s, i))) semGasto++
  const m = (id: string, icone: string, nome: string, feito: number, alvo: number, pts = 15): Missao => ({ id: `${s}:${id}`, icone, nome, feito: Math.min(feito, alvo), alvo, pts })
  const todas = [
    m('anotar', '✍️', 'Anotar em 5 dias', new Set(ls.map(l => l.data)).size, 5, 20),
    m('guardar', '✉️', 'Guardar dinheiro num envelope', d.movs.filter(x => !x.exemplo && x.valor > 0 && na(x.data)).length, 1),
    m('leve', '🌿', 'Ter 2 dias sem gastar', semGasto, 2),
    m('habitos', '🔥', 'Marcar hábitos 5 vezes', d.habitos.filter(h => !h.exemplo).reduce((n, h) => n + h.dias.filter(na).length, 0), 5),
    m('contas', '✅', 'Pagar uma conta até o vencimento', ls.filter(l => l.tipo === 'gasto' && l.compromissoId && l.ref && l.data <= l.ref).length, 1),
    m('mercado', '🛒', 'Fazer o mercado com lista', new Set(d.compras.filter(c => !c.exemplo && c.lista !== 'desejos' && na(c.data)).map(c => c.data)).size, 1),
    m('casa', '🧹', 'Cuidar de 2 coisas da casa', d.cuidados.filter(c => !c.exemplo).reduce((n, c) => n + c.feitos.filter(na).length, 0), 2),
    m('diario', '📔', 'Escrever 3 dias no diário', d.fichas.filter(f => f.tipo === 'diario' && f.data && na(f.data)).length, 3),
  ], w = Math.floor(parse(s).getTime() / (7 * 864e5))
  // a primeira é sempre anotar; as outras duas rodam sem repetir a da semana anterior
  return [todas[0], todas[1 + w % 7], todas[1 + (w + 3) % 7]]
}

// ---------------- desafios ----------------
const DELIVERY = /ifood|rappi|delivery|entrega|zedelivery|aiqfome/
export const DESAFIOS: { id: Desafio['tipo']; icone: string; nome: string; dica: string; dias: number; pts: number; quebra?: (d: Data, l: Lancamento) => boolean }[] = [
  { id: 'delivery', icone: '🛵', nome: 'Semana sem delivery', dica: '7 dias cozinhando ou comendo do que tem', dias: 7, pts: 40, quebra: (d, l) => DELIVERY.test(norm(l.descricao)) || l.categoriaId === 'delivery' || raiz(d.categorias, l.categoriaId)?.id === 'delivery' },
  { id: 'fora', icone: '🍱', nome: '5 dias de marmita', dica: 'Sem comer fora nem pedir', dias: 5, pts: 30, quebra: (d, l) => DELIVERY.test(norm(l.descricao)) || ['delivery', 'comer-fora', 'restaurante', 'comida'].includes(raiz(d.categorias, l.categoriaId)?.id ?? '') || /comer fora|restaurante|lanche/.test(norm(raiz(d.categorias, l.categoriaId)?.nome ?? '')) },
  { id: 'compras', icone: '🛍️', nome: 'Mês sem compras', dica: '30 dias sem roupa, eletrônico ou mimo', dias: 30, pts: 100, quebra: (d, l) => raiz(d.categorias, l.categoriaId)?.id === 'compras' },
  { id: 'semanas52', icone: '🐷', nome: '52 semanas guardando', dica: 'Começa pequeno e aumenta um pouco por semana', dias: 364, pts: 300 },
]
export const infoDesafio = (t: Desafio['tipo']) => DESAFIOS.find(x => x.id === t)!
/** quanto já deveria estar guardado na semana k (1 a 52): passo × (1 + 2 + … + k) */
export const juntou52 = (passo: number, k: number) => passo * k * (k + 1) / 2
export function estadoDesafio(d: Data, x: Desafio, hoje = today()) {
  const i = infoDesafio(x.tipo), dia = Math.max(0, daysBetween(x.inicio, hoje))
  if (x.tipo === 'semanas52') {
    const k = Math.min(52, Math.floor(dia / 7) + 1), tem = Math.max(0, noEnvelope(d, x.envelopeId ?? '') - (x.base ?? 0)), passo = x.passo ?? 100, deve = juntou52(passo, k)
    return { pct: Math.min(100, tem / juntou52(passo, 52) * 100), acabou: tem >= juntou52(passo, 52), quebrou: undefined, texto: tem >= deve ? `Semana ${k} em dia` : `Semana ${k}`, falta: Math.max(0, deve - tem), semana: k }
  }
  const quebrou = meus(d).filter(l => l.tipo === 'gasto' && l.data >= x.inicio && l.data < mais(x.inicio, i.dias) && i.quebra!(d, l)).sort((a, b) => a.data.localeCompare(b.data))[0]
  // o último dia só conta depois que ele termina
  return { pct: Math.min(100, dia / i.dias * 100), acabou: !quebrou && dia >= i.dias, quebrou, texto: `Dia ${Math.min(dia + 1, i.dias)} de ${i.dias}`, falta: 0, semana: 0 }
}

// ---------------- prêmios ----------------
/** tudo que merece pontos agora; quem já foi pago fica em settings.premios */
export function premios(d: Data, hoje = today()): Premio[] {
  const out: Premio[] = [], ant = somaMes(mesDe(hoje), -1), real = { ...d, lancamentos: meus(d) }, entrou = entrouNoMes(real, ant)
  for (const m of missoes(d, hoje)) if (m.feito >= m.alvo) out.push({ id: `m:${m.id}`, pts: m.pts, texto: `Missão cumprida: ${m.nome.toLowerCase()}` })
  for (const x of d.settings.desafios ?? []) if (estadoDesafio(d, x, hoje).acabou) out.push({ id: `d:${x.tipo}:${x.inicio}`, pts: infoDesafio(x.tipo).pts, texto: `Desafio vencido: ${infoDesafio(x.tipo).nome}!` })
  if (real.lancamentos.length) {
    if (entrou > 0 && gastoAte(real, ant) < entrou) out.push({ id: `azul:${ant}`, pts: 50, texto: 'Você fechou o mês no azul' })
    const o = orcamento(real, ant); if (o.itens.length >= 2 && gastoAte(real, ant) > 0 && o.itens.every(i => i.nivel !== 'passou')) out.push({ id: `limite:${ant}`, pts: 40, texto: 'Nenhum limite estourou no mês passado' })
    const vs = agenda(real, `${ant}-01`, `${ant}-31`, 'pagar').filter(v => !v.c.exemplo), pg = new Map(real.lancamentos.filter(l => l.compromissoId && l.ref).map(l => [`${l.compromissoId}|${l.ref}`, l.data]))
    if (vs.length >= 2 && vs.every(v => { const q = pg.get(`${v.c.id}|${v.chave}`); return !!q && q <= v.ref })) out.push({ id: `emdia:${ant}`, pts: 40, texto: 'Todas as contas do mês passado pagas em dia' })
  }
  const pagos = new Set(d.settings.premios ?? []); return out.filter(p => !pagos.has(p.id))
}

// ---------------- lojinha e quarto ----------------
export type Lugar = 'parede' | 'janela' | 'chao' | 'mesa' | 'bicho'
export interface Enfeite { id: string; lugar: Lugar; icone: string; nome: string; preco: number }
export const LUGARES: Record<Lugar, string> = { janela: 'Janela', parede: 'Parede', mesa: 'Mesinha', chao: 'Chão', bicho: 'Bichinho' }
export const ENFEITES: Enfeite[] = [
  { id: 'j-sol', lugar: 'janela', icone: '🌅', nome: 'Nascer do sol', preco: 20 }, { id: 'j-noite', lugar: 'janela', icone: '🌃', nome: 'Cidade à noite', preco: 40 }, { id: 'j-praia', lugar: 'janela', icone: '🏖️', nome: 'Vista para a praia', preco: 80 }, { id: 'j-galaxia', lugar: 'janela', icone: '🌌', nome: 'Galáxia', preco: 150 },
  { id: 'p-quadro', lugar: 'parede', icone: '🖼️', nome: 'Quadro', preco: 20 }, { id: 'p-relogio', lugar: 'parede', icone: '🕰️', nome: 'Relógio antigo', preco: 45 }, { id: 'p-luzes', lugar: 'parede', icone: '🎏', nome: 'Bandeirinhas', preco: 60 }, { id: 'p-guitarra', lugar: 'parede', icone: '🎸', nome: 'Guitarra', preco: 110 },
  { id: 'm-planta', lugar: 'mesa', icone: '🪴', nome: 'Plantinha', preco: 15 }, { id: 'm-cafe', lugar: 'mesa', icone: '☕', nome: 'Cafezinho', preco: 25 }, { id: 'm-lava', lugar: 'mesa', icone: '🔮', nome: 'Bola de cristal', preco: 70 }, { id: 'm-pc', lugar: 'mesa', icone: '🖥️', nome: 'Computador', preco: 130 },
  { id: 'c-puff', lugar: 'chao', icone: '🛋️', nome: 'Sofá', preco: 50 }, { id: 'c-bola', lugar: 'chao', icone: '⚽', nome: 'Bola', preco: 25 }, { id: 'c-livros', lugar: 'chao', icone: '📚', nome: 'Pilha de livros', preco: 35 }, { id: 'c-bau', lugar: 'chao', icone: '🧰', nome: 'Baú de tesouro', preco: 120 },
  { id: 'b-gato', lugar: 'bicho', icone: '🐈', nome: 'Gatinho', preco: 60 }, { id: 'b-cao', lugar: 'bicho', icone: '🐕', nome: 'Cachorrinho', preco: 60 }, { id: 'b-pinto', lugar: 'bicho', icone: '🐥', nome: 'Pintinho', preco: 40 }, { id: 'b-dino', lugar: 'bicho', icone: '🦕', nome: 'Dino', preco: 160 },
]
/** moedinhas para a lojinha: os pontos do Gibi menos o que já foi trocado (o nível não cai) */
export const gastoLoja = (d: Data) => (d.settings.loja ?? []).reduce((s, id) => s + (ENFEITES.find(e => e.id === id)?.preco ?? 0), 0)
export const moedinhas = (d: Data) => Math.max(0, (d.settings.gibiXp ?? 0) - gastoLoja(d))
export const comprarEnfeite = (d: Data, id: string): Data => { const e = ENFEITES.find(x => x.id === id); return !e || d.settings.loja?.includes(id) || moedinhas(d) < e.preco ? d : { ...d, settings: { ...d.settings, loja: [...(d.settings.loja ?? []), id], quarto: { ...d.settings.quarto, [e.lugar]: id } } } }
/** o cofre: quanto das metas já foi guardado */
export function cofre(d: Data) { const es = d.envelopes.filter(e => !e.arquivado), guardado = es.reduce((s, e) => s + Math.max(0, noEnvelope(d, e.id)), 0) + totalInvestido(d), metas = es.reduce((s, e) => s + (e.meta ?? 0), 0); return { guardado, metas, pct: metas ? Math.min(100, guardado / metas * 100) : guardado ? Math.min(90, Math.log10(guardado / 100 + 1) * 18) : 0 } }

// ---------------- antes de comprar ----------------
/** quanto vale uma hora de trabalho: o que entra fixo por mês dividido pelas horas */
export function porHora(d: Data) { const horas = d.settings.horasMes, renda = d.compromissos.filter(c => c.direcao === 'receber' && !c.pausado && (c.repete === 'mensal' || c.repete === 'quinzenal' || c.repete === 'semanal')).reduce((s, c) => s + c.valor * (c.repete === 'mensal' ? 1 : c.repete === 'quinzenal' ? 2 : 52 / 12), 0); return horas && renda ? renda / horas : undefined }
export function emHoras(d: Data, valor: number) { const h = porHora(d); if (!h || !valor) return undefined; const n = valor / h, m = Math.max(1, Math.round(n * 60)); return n < 1 ? `${m} min de trabalho` : `${n < 10 ? (Math.round(n * 2) / 2).toString().replace('.', ',') : Math.round(n)} ${n < 1.25 ? 'hora' : 'horas'} de trabalho` }
