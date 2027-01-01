import { useEffect } from 'react'
import { useStore } from '../lib/store'
import { useEditores } from '../components/editores'
import { Btn, Page, Seg } from '../components/ui'
import { novoAqui } from '../lib/criar'
import { useLembrado } from '../lib/lembrar'
import { PARTE, type AbaContas, type AbaDinheiro } from '../lib/nav'
import { emAberto } from '../lib/contas'
import { today } from '../lib/date'
import Gastos from './Gastos'
import Contas from './Contas'
import Orcamento from './Orcamento'
import Carteira from './Carteira'

const K = 'algibeira:dinheiro', PARTES = { gastos: Gastos, contas: Contas, orcamento: Orcamento, carteira: Carteira }
const SUB: Record<AbaDinheiro, string> = { gastos: 'Tudo que entrou e saiu', contas: 'O que vence, o que entra e o que você deve', orcamento: 'Limite por categoria e dinheiro separado', carteira: 'Quanto vale hoje e quanto rendeu' }
const guardada = (): AbaDinheiro => { try { const v = localStorage.getItem(K) as AbaDinheiro; return v in PARTES ? v : 'gastos' } catch { return 'gastos' } }

/** Gastos, contas, orçamento e investimentos numa tela só. */
export default function Dinheiro() {
  const { data } = useStore(), { abrir } = useEditores(), [aba, setAba] = useLembrado<AbaDinheiro>(PARTE.dinheiro, guardada), [contas] = useLembrado<AbaContas>(PARTE.contas, 'pagar')
  useEffect(() => { try { localStorage.setItem(K, aba) } catch { /* sem acesso */ } }, [aba])
  const Parte = PARTES[aba], novo = novoAqui('dinheiro', aba, contas), venc = emAberto(data, 0).filter(v => v.ref < today()).length
  return <Page>
    <div className="head din-head"><div><h1>Dinheiro</h1><p>{SUB[aba]}</p></div><Btn variant="primary novo" onClick={() => abrir(novo.abre)}>+ {novo.rotulo}</Btn>
      <Seg value={aba} onChange={setAba} options={[{ v: 'gastos', l: 'Gastos' }, { v: 'contas', l: venc ? `Contas ${venc}` : 'Contas' }, { v: 'orcamento', l: 'Orçamento' }, { v: 'carteira', l: 'Investir' }]} /></div>
    <Parte /></Page>
}
