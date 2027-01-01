import { comIcones } from '../lib/comIcones'
/* Linhas que aparecem em mais de uma tela. */
import type { Data, Lancamento } from '../lib/types'
import { useBrl, useStore } from '../lib/store'
import { falta, noEnvelope, type Vencimento } from '../lib/contas'
import { daysBetween, fmt, today } from '../lib/date'
import { clicavel } from '../lib/clicavel'
import { useRef } from 'react'
import { motion } from 'framer-motion'
import { remover } from '../lib/remover'
import { useIsMobile } from './ui'
import { useEditores } from './editores'
import { Bolinha } from './campos'

export const quando = (ref: string, hoje = today()) => { const n = daysBetween(hoje, ref); return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n === -1 ? 'venceu ontem' : n < 0 ? `venceu há ${-n} dias` : n < 7 ? `em ${n} dias` : fmt(ref) }

export function LinhaVenc({ v, semDia }: { v: Vencimento; /** o título da lista já diz o dia */ semDia?: boolean }) {
  const { data } = useStore(), { abrir } = useEditores(), brl = useBrl(), hoje = today(), { c } = v
  const cat = data.categorias.find(x => x.id === c.categoriaId), cartao = data.contas.find(x => x.id === c.cartaoId), f = falta(data, c, v.valor), n = daysBetween(hoje, v.ref), paga = c.direcao === 'pagar'
  return <div className="list-row linha">
    <div className="linha-c" {...clicavel(() => c.auto && cartao ? abrir({ k: 'fatura', conta: cartao }) : abrir({ k: 'compromisso', c, v }))}>
      <Bolinha icone={cartao?.icone ?? cat?.icone ?? (paga ? '📄' : '💰')} cor={cartao?.cor ?? cat?.cor ?? '#a8a29e'} />
      <span className="linha-t"><b>{c.nome}</b><small style={{ color: !v.pago && n < 0 && paga ? 'var(--bad)' : !v.pago && n <= 1 && paga ? 'var(--warn)' : undefined }}>{v.pago ? `${paga ? 'paga' : 'recebido'} em ${fmt(v.pago.data)}` : semDia && !n ? '' : paga ? quando(v.ref) : n < 0 ? `era para ${fmt(v.ref)}` : quando(v.ref)}
        {!v.pago && v.partes > 0 && ' · falta uma parte'}{!v.pago && c.varia && ' · estimado'}
        {!v.pago && c.envelopeId && <> · {f ? `faltam ${brl(f)}` : 'separado ✓'}</>}</small>
        {!v.pago && c.envelopeId && f > 0 && <span className="bar fina" aria-hidden><i style={{ width: `${Math.min(100, (Math.max(0, noEnvelope(data, c.envelopeId)) / v.valor) * 100)}%`, background: 'var(--accent)' }} /></span>}</span>
      <b className="num">{brl(v.pago?.valor ?? v.valor)}</b></div>
    {v.pago ? <span className="chip" style={{ color: 'var(--ok)' }}>✓</span> : <button className="btn sm soft" aria-label={`${paga ? 'Pagar' : 'Receber'} ${c.nome}, ${fmt(v.ref)}`} onClick={() => abrir({ k: 'pagar', v })}>{paga ? 'Pagar' : 'Recebi'}</button>}
  </div>
}
export function LinhaLanc({ l, d, comData }: { l: Lancamento; d: Data; comData?: boolean }) {
  const { abrir } = useEditores(), brl = useBrl(), cat = d.categorias.find(c => c.id === l.categoriaId), de = d.contas.find(c => c.id === l.contaId), para = d.contas.find(c => c.id === l.paraContaId), inv = d.investimentos.find(i => i.id === l.investimentoId)
  const onde = l.tipo === 'transferencia' ? `${de?.nome ?? inv?.nome ?? 'Investimentos'} → ${para?.nome ?? inv?.nome ?? 'Investimentos'}` : [cat?.nome, de?.nome].filter((x, i) => x && (i || x !== l.descricao)).join(' · ')
  const { mudar } = useStore(), mob = useIsMobile(), arrastou = useRef(false), caixa = useRef<HTMLDivElement>(null)
  const linha = <div className="list-row linha"><div className="linha-c" {...clicavel(() => { if (!arrastou.current) abrir({ k: 'lancar', lanc: d.lancamentos.find(x => x.id === l.id) ?? l }) })}>
    <Bolinha icone={l.tipo === 'transferencia' ? (l.investimentoId ? '📈' : '🔁') : cat?.icone ?? (l.tipo === 'entrada' ? '💰' : '💸')} cor={cat?.cor ?? '#a8a29e'} />
    <span className="linha-t"><b>{l.descricao}</b><small>{comData && `${fmt(l.data)} · `}{onde}{l.parcela && ` · ${l.parcela.i}/${l.parcela.n}`}{l.reembolsoDe && ' · reembolso'}{!!l.rendeu && l.tipo === 'transferencia' && ` · rendeu ${brl(l.rendeu)}`}{l.tipo === 'entrada' && l.rendeu ? ' · só o rendimento' : ''}{l.fora ? ' · não conta' : d.settings.faturaPaga && l.tipo === 'gasto' && de?.tipo === 'cartao' && ' · conta na fatura'}{l.tags?.map(t => ` · #${t}`)}{l.obs && ` · ${l.obs}`}</small></span>
    <b className="num" style={{ color: l.fora || d.settings.faturaPaga && l.tipo === 'gasto' && de?.tipo === 'cartao' ? 'var(--muted)' : l.tipo === 'entrada' ? 'var(--ok)' : l.tipo === 'transferencia' ? 'var(--muted)' : undefined }}>{l.tipo === 'entrada' ? '+' : l.tipo === 'gasto' ? '−' : ''}{brl(l.valor)}</b></div></div>
  if (!mob) return linha
  // no celular: para a direita edita, para a esquerda apaga (com Desfazer)
  return <div className="lanc-d noswipe" ref={caixa}><div className="fundo" aria-hidden><span>{comIcones('✏️ ')}Editar</span><span>Apagar 🗑</span></div>
    <motion.div className="frente" drag="x" dragDirectionLock dragSnapToOrigin dragConstraints={{ left: 0, right: 0 }} dragElastic={.55} onDragStart={() => { arrastou.current = true; caixa.current?.classList.add('mexe') }} onDragTransitionEnd={() => caixa.current?.classList.remove('mexe')} onDragEnd={(_, i) => { setTimeout(() => { arrastou.current = false }, 60); if (i.offset.x > 110) abrir({ k: 'lancar', lanc: d.lancamentos.find(x => x.id === l.id) ?? l }); else if (i.offset.x < -110) { navigator.vibrate?.(12); mudar(d => remover(d, 'lancamentos', l.id), `"${l.descricao}" apagado`) } }}>{linha}</motion.div></div>
}
export function Barra({ pct, cor }: { pct: number; cor: string }) { return <div className="bar" aria-hidden><i style={{ width: `${Math.max(0, Math.min(100, pct))}%`, background: cor, transition: 'width .6s cubic-bezier(.2,.8,.2,1)' }} /></div> }
