import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from './editores'
import { norm } from '../lib/mercado'
import { VIDA, infoDe } from '../lib/fichas'
import { FERRAMENTAS } from './Mercado'
import { fmt } from '../lib/date'
import { spring } from './ui'

/** Ctrl+K: ações, telas, lançamentos, contas, itens das listas, envelopes e investimentos (sem precisar de acento). */
export function Busca({ aberta, fechar, ir, nav }: { aberta: boolean; fechar: () => void; ir: (v: string) => void; nav: { id: string; l: string }[] }) {
  return <AnimatePresence>{aberta && <Janela fechar={fechar} ir={ir} nav={nav} />}</AnimatePresence>
}
function Janela({ fechar, ir, nav }: { fechar: () => void; ir: (v: string) => void; nav: { id: string; l: string }[] }) {
  const { data } = useStore(), { abrir } = useEditores(), brl = useBrl(), [q, setQ] = useState(''), [i, setI] = useState(0)
  const indice = useMemo(() => [
    { l: 'Anotar gasto', h: 'N', run: () => abrir({ k: 'lancar', tipo: 'gasto' }) }, { l: 'Anotar entrada', h: 'ação', run: () => abrir({ k: 'lancar', tipo: 'entrada' }) },
    { l: 'Transferir entre contas', h: 'ação', run: () => abrir({ k: 'lancar', tipo: 'transferencia' }) }, { l: 'Item de compra', h: 'ação', run: () => abrir({ k: 'item', lista: 'mercado' }) },
    { l: 'Nova conta a pagar', h: 'ação', run: () => abrir({ k: 'compromisso' }) },
    { l: 'Conversar com o Gibi', h: 'ação', run: () => ir('gibi') }, { l: 'Recibo do dia', h: 'R', run: () => window.dispatchEvent(new Event('algibeira:recibo')) },
    ...nav.map(n => ({ l: `Ir para ${n.l}`, h: 'tela', run: () => ir(n.id) })),
    ...data.compromissos.map(c => ({ l: c.nome, h: `${c.direcao === 'pagar' ? 'conta' : 'recebimento'} · ${brl(c.valor)}`, run: () => abrir({ k: 'compromisso', c }) })),
    ...data.itens.map(x => ({ l: x.nome, h: `lista ${x.lista}`, run: () => abrir({ k: 'item', lista: x.lista, i: x }) })),
    ...data.habitos.map(h => ({ l: `${h.icone} ${h.nome}`, h: 'hábito', run: () => ir('rotina') })), ...data.cuidados.map(c => ({ l: `${c.icone} ${c.nome}`, h: 'casa', run: () => ir('rotina') })),
    ...data.envelopes.map(e => ({ l: `${e.icone} ${e.nome}`, h: 'envelope', run: () => ir('envelopes') })), ...data.investimentos.map(x => ({ l: x.nome, h: 'investimento', run: () => ir('carteira') })),
    ...data.fichas.filter(f => f.nome && VIDA.some(v => v.t === f.tipo) && f.tipo !== 'diario').map(f => ({ l: `${infoDe(f.tipo).icone} ${f.nome}`, h: infoDe(f.tipo).l.toLowerCase(), run: () => abrir({ k: 'ficha', tipo: f.tipo, x: f }) })), ...FERRAMENTAS.map(f => ({ l: f.l, h: 'mercado', run: () => abrir({ k: 'mercado', q: f.v }) })),
    ...[...data.lancamentos].sort((a, b) => b.data.localeCompare(a.data)).map(x => ({ l: x.descricao, h: `${fmt(x.data)} · ${brl(x.valor)}`, run: () => abrir({ k: 'lancar', lanc: x }) })),
  ].map(o => ({ ...o, n: norm(o.l) })), [data, abrir, brl, ir, nav])
  const s = norm(q), ops = (s ? indice.filter(o => o.n.includes(s)) : indice).slice(0, 10)
  const escolhe = (k: number) => { const o = ops[k]; if (!o) return; fechar(); o.run() }
  useEffect(() => { const h = (e: KeyboardEvent) => { if (e.key === 'Escape') fechar() }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h) }, [fechar])
  return <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={fechar}>
    <motion.div className="modal pal" role="dialog" aria-modal="true" aria-label="Buscar" initial={{ opacity: 0, scale: .96, y: -8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0 }} transition={spring} onMouseDown={e => e.stopPropagation()}>
      <input autoFocus aria-label="Buscar ou executar" placeholder="Buscar um gasto, conta, item…" value={q} onChange={e => { setQ(e.target.value); setI(0) }} onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); setI(x => Math.min(x + 1, ops.length - 1)) } if (e.key === 'ArrowUp') { e.preventDefault(); setI(x => Math.max(0, x - 1)) } if (e.key === 'Enter') { e.preventDefault(); escolhe(i) } }} />
      <div style={{ padding: '6px 0 8px', maxHeight: '55vh', overflow: 'auto' }}>{ops.map((o, k) => <div key={k} className={`opt ${k === i ? 'on' : ''}`} onMouseEnter={() => setI(k)} onClick={() => escolhe(k)}>{o.l}<small>{o.h}</small></div>)}{!ops.length && <div className="opt muted">Nada encontrado</div>}</div>
    </motion.div></motion.div>
}
