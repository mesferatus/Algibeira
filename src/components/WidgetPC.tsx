import { comIcones } from '../lib/comIcones'
import { StoreProvider, useBrl, useStore } from '../lib/store'
import { emAberto, gastoAte, livreAgora, mesDe, nasContas, orcamento } from '../lib/contas'
import { pc } from '../lib/pc'
import { today } from '../lib/date'
import { Barra, quando } from './linhas'
import { GibiFace } from './Gibi'

/** cartõezinhos da área de trabalho do Windows. Com PIN ou valores escondidos, nenhum número aparece. */
export default function WidgetPC({ tipo }: { tipo: string }) { return <StoreProvider><Cartao tipo={tipo} /></StoreProvider> }
function Cartao({ tipo }: { tipo: string }) {
  const { data, mudar } = useStore(), fmtBrl = useBrl(), s = data.settings, brl = (v: number) => s.pinHash ? 'R$ ••••' : fmtBrl(v), hoje = today(), itens = data.itens.filter(i => i.lista !== 'desejos'), ab = emAberto(data, 15, hoje), o = orcamento(data, mesDe(hoje))
  return <div className="wpc"><header><GibiFace size={26} mood="happy" level={s.gibiXp} /><b>{{ saldo: 'Algibeira', contas: 'Próximas contas', compras: 'Comprar', mes: 'Limites do mês' }[tipo]}</b><button aria-label="Novo gasto" onClick={() => pc?.abrir('gasto')}>+</button><button aria-label="Abrir o Algibeira" onClick={() => pc?.abrir()}>{comIcones('↗')}</button><button aria-label="Fechar widget" onClick={() => void pc?.ajustes({ widget: tipo, on: false })}>✕</button></header>
    <div className="wpc-c">{tipo === 'contas' ? ab.length ? ab.slice(0, 12).map(v => <div key={v.c.id + v.chave} className="wpc-l"><span>{v.c.nome}<small>{quando(v.ref)}</small></span><b className="num">{brl(v.valor)}</b></div>) : <p>Nada vence em 15 dias ✿</p>
      : tipo === 'compras' ? itens.length ? itens.map(i => <label key={i.id} className={`wpc-l ${i.feito ? 'feito' : ''}`}><input type="checkbox" checked={!!i.feito} onChange={() => mudar(d => ({ ...d, itens: d.itens.map(x => x.id === i.id ? { ...x, feito: !x.feito } : x) }))} /><span>{i.lista === 'urgentes' ? '⏰ ' : ''}{i.nome}</span></label>) : <p>Lista vazia ✿</p>
        : tipo === 'mes' ? o.itens.length ? o.itens.map(i => <div key={i.cat.id} className="wpc-b"><span>{comIcones(i.cat.icone)} {i.cat.nome}<small className="num">{Math.round(i.pct)}%</small></span><Barra pct={i.pct} cor={i.nivel === 'passou' ? 'var(--bad)' : i.nivel === 'perto' ? 'var(--warn)' : 'var(--ok)'} /></div>) : <p>Defina limites em Orçamento.</p>
          : <><small>Livre até o próximo dinheiro</small><b className="wpc-g num">{brl(livreAgora(data, hoje).livre)}</b><div className="wpc-l"><span>Na conta</span><b className="num">{brl(nasContas(data, hoje))}</b></div><div className="wpc-l"><span>Gastei no mês</span><b className="num">{brl(gastoAte(data, mesDe(hoje), hoje))}</b></div></>}</div></div>
}
