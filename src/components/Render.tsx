import { comIcones } from '../lib/comIcones'
import { useState } from 'react'
import type { TipoInvest } from '../lib/types'
import { useBrl, useStore } from '../lib/store'
import { aportouNoMes, buscarTaxas, contraCDI, divisao, proventos, resumoIR } from '../lib/render'
import { mesDe } from '../lib/contas'
import { TIPOS_INVEST } from '../lib/nomes'
import { MONTHS, fmt, today } from '../lib/date'
import { pct } from '../lib/dinheiro'
import { compartilharTexto } from '../lib/nativo'
import { brl as texto } from '../lib/dinheiro'
import { Btn, Card, Modal } from './ui'
import { Campo, CampoValor } from './campos'
import { Barra } from './linhas'
import { Dobra } from './Dobra'
import { Cotacoes } from './Cotacoes'

type P = { aberto: boolean; fechar: () => void }
const num = (s: string) => { const n = Number(s.replace(',', '.')); return s.trim() && Number.isFinite(n) ? n : undefined }, mostra = (n?: number) => n === undefined ? '' : String(n).replace('.', ',')

/** cartões de baixo de Dinheiro, Investir */
export function MaisDaCarteira({ abrir }: { abrir: (o: 'planoInvest' | 'ir') => void }) {
  const { data } = useStore(), brl = useBrl(), s = data.settings, c = contraCDI(data), t = s.taxas, dv = divisao(data), tem = Object.values(s.alvos ?? {}).some(Boolean), ap = aportouNoMes(data, mesDe(today())), pv = proventos(data), tot = pv.reduce((a, x) => a + x.v, 0), topo = Math.max(1, ...pv.map(x => x.v)), fora = dv.filter(x => x.fora)
  return <><Cotacoes /><Dobra id="inv.cdi" titulo="Contra o CDI e a inflação">{c.ano !== undefined ? <><div className="pl-l"><b>Sua carteira, ao ano</b><b className="num">{pct(c.ano, true)}</b></div>{t?.cdi !== undefined && <div className="pl-l"><span>CDI</span><span className="num">{pct(t.cdi, true)}</span></div>}{t?.ipca !== undefined && <div className="pl-l"><span>Inflação (IPCA)</span><span className="num">{pct(t.ipca, true)}</span></div>}{t?.cdi !== undefined && <p className="muted" style={{ margin: 0 }}>{c.ano >= t.cdi ? 'Está rendendo mais que o CDI.' : `Está rendendo ${Math.round(c.ano / t.cdi * 100)}% do CDI.`} Antes do imposto.</p>}</> : <p className="muted" style={{ margin: 0 }}>Preciso de dois valores do mesmo investimento com um mês entre eles.</p>}<Btn variant="sm soft" onClick={() => abrir('planoInvest')}>{t?.cdi ? `CDI ${mostra(t.cdi)}%${t.em ? ` em ${fmt(t.em)}` : ''} · mudar` : 'Pôr o CDI de hoje'}</Btn></Dobra>
    <Dobra id="inv.plano" titulo="Meu plano">{s.metaAporte ? <><div className="pl-l"><span>Aporte do mês</span><b className="num">{brl(Math.max(0, ap))} de {brl(s.metaAporte)}</b></div><Barra pct={ap / s.metaAporte * 100} cor="var(--accent)" /></> : null}{tem && dv.map(x => <div key={x.t} className="pl-l"><span>{comIcones(x.fora ? '⚠️ ' : '')}{TIPOS_INVEST[x.t].nome} <small className="muted">{Math.round(x.pct)}% de {x.alvo}%</small></span><span className="num" style={{ color: x.fora ? 'var(--warn)' : undefined }}>{Math.abs(x.falta) < 100 ? 'certo' : x.falta > 0 ? `faltam ${brl(x.falta)}` : `${brl(-x.falta)} a mais`}</span></div>)}{tem && fora.length > 0 && <p className="muted" style={{ margin: 0 }}>Dá para acertar só com os próximos aportes, sem vender nada.</p>}{!tem && !s.metaAporte && <p className="muted" style={{ margin: 0 }}>Escolha quanto aportar por mês e quanto cada tipo deve pesar.</p>}<Btn variant="sm soft" onClick={() => abrir('planoInvest')}>{tem || s.metaAporte ? 'Mudar o plano' : 'Fazer o plano'}</Btn></Dobra>
    {tot > 0 && <Card title="Proventos" sub={`${brl(tot)} em 12 meses`}><div className="barrinhas" role="img" aria-label={pv.map(x => `${MONTHS[Number(x.mes.slice(5)) - 1]}: ${brl(x.v)}`).join(', ')}>{pv.map(x => <span key={x.mes}><i style={{ height: `${x.v / topo * 100}%` }} /><small>{MONTHS[Number(x.mes.slice(5)) - 1][0]}</small></span>)}</div><small className="muted">Média de {brl(Math.round(tot / 12))} por mês.</small></Card>}
    <Dobra id="inv.ir" titulo="Imposto de Renda"><p className="muted" style={{ margin: 0 }}>Para conferir com os informes dos bancos.</p><Btn variant="sm soft" onClick={() => abrir('ir')}>Ver o resumo</Btn></Dobra></>
}

export function PlanoInvest({ aberto, fechar }: P) {
  const { data, setSettings, toast } = useStore(), s = data.settings, [cdi, setCdi] = useState(mostra(s.taxas?.cdi)), [ipca, setIpca] = useState(mostra(s.taxas?.ipca)), [meta, setMeta] = useState(s.metaAporte ?? 0), [al, setAl] = useState<Partial<Record<TipoInvest, string>>>(() => Object.fromEntries(Object.entries(s.alvos ?? {}).map(([k, v]) => [k, mostra(v)]))), [busca, setBusca] = useState('')
  const soma = Object.values(al).reduce((t, v) => t + (num(v ?? '') ?? 0), 0), certo = !soma || Math.abs(soma - 100) < .5, c = num(cdi), cdiRuim = c !== undefined && (c < 0 || c > 60)
  const pega = async () => { setBusca('buscando…'); try { const t = await buscarTaxas(); setCdi(mostra(t.cdi)); setIpca(mostra(t.ipca)); setBusca('Taxas do Banco Central. Confira e salve.') } catch { setBusca('Não consegui buscar agora. Digite o CDI que aparece no app do seu banco.') } }
  const ok = () => { const t = { cdi: c, ipca: num(ipca) }; setSettings({ taxas: t.cdi === undefined && t.ipca === undefined ? undefined : { ...t, em: today() }, metaAporte: meta || undefined, alvos: soma ? Object.fromEntries(Object.entries(al).map(([k, v]) => [k, num(v ?? '') ?? 0]).filter(([, v]) => v)) as Partial<Record<TipoInvest, number>> : undefined }); toast('Plano salvo ✓'); fechar() }
  return <Modal open={aberto} onClose={fechar} title="Taxas e plano" footer={<Btn variant="primary" disabled={!certo || cdiRuim} onClick={ok}>Salvar</Btn>}>
    <div className="duas"><Campo rotulo="CDI ao ano, em %">{id => <input id={id} className="input" inputMode="decimal" value={cdi} onChange={e => setCdi(e.target.value)} />}</Campo><Campo rotulo="IPCA em 12 meses, em %">{id => <input id={id} className="input" inputMode="decimal" value={ipca} onChange={e => setIpca(e.target.value)} />}</Campo></div>
    {cdiRuim && <p className="erro">Esse CDI parece errado. Use a taxa ao ano.</p>}
    <div className="row wrap"><Btn variant="sm soft" onClick={() => void pega()}>{comIcones('🌐 ')}Buscar no Banco Central</Btn><small className="muted">{busca || 'Só acessa a internet quando você toca. Nada seu é enviado.'}</small></div>
    <Campo rotulo="Quanto quero aportar por mês">{id => <CampoValor id={id} valor={meta} onChange={setMeta} />}</Campo>
    <div className="field"><span className="rot">Quanto cada tipo deve pesar, em %</span><div className="alvos">{(Object.keys(TIPOS_INVEST) as TipoInvest[]).map(t => <label key={t}><span>{TIPOS_INVEST[t].nome}</span><input className="input" inputMode="decimal" value={al[t] ?? ''} placeholder="0" onChange={e => setAl({ ...al, [t]: e.target.value })} /></label>)}</div>{soma > 0 && <small className={certo ? 'muted' : 'erro'}>{certo ? 'Soma 100% ✓' : `Soma ${mostra(Math.round(soma * 10) / 10)}%, precisa dar 100%`}</small>}</div></Modal>
}

export function ResumoIR({ aberto, fechar }: P) {
  const { data, toast } = useStore(), brl = useBrl(), este = Number(today().slice(0, 4)), anos = [...new Set([este - 1, este, ...data.lancamentos.map(l => Number(l.data.slice(0, 4)))])].filter(a => a <= este).sort((a, b) => b - a).slice(0, 6), [ano, setAno] = useState(Number(today().slice(5, 7)) > 5 ? este : este - 1), r = resumoIR(data, ano)
  const blocos = (f: (v: number) => string): [string, string[]][] => [
    [`Investimentos, pelo que foi pago (31/12/${ano - 1} e 31/12/${ano})`, r.bens.map(b => `${b.nome} (${b.tipo}): ${f(b.antes)} e ${f(b.fim)}`)], [`Saldo nas contas (31/12/${ano - 1} e 31/12/${ano})`, r.contas.map(c => `${c.nome}: ${f(c.antes)} e ${f(c.fim)}`)],
    ['O que entrou', r.recebidos.map(x => `${x.nome}: ${f(x.valor)}`)], ['Dividendos e rendimentos anotados', r.proventos.map(x => `${x.nome}: ${f(x.valor)}`)], ['Saúde e estudo (podem dar dedução)', r.pagamentos.map(x => `${x.nome}: ${f(x.valor)}`)]]
  const enviar = async () => { const q = await compartilharTexto(`Resumo ${ano} para o Imposto de Renda\n\n${blocos(texto).filter(b => b[1].length).map(([t, xs]) => `${t}\n${xs.map(x => `- ${x}`).join('\n')}`).join('\n\n')}\n\nFeito a partir das minhas anotações no Algibeira. Conferir com os informes oficiais.`); if (q === 'copiado') toast('Resumo copiado ✓') }
  return <Modal open={aberto} onClose={fechar} title="Resumo para o Imposto de Renda" footer={<Btn variant="primary" onClick={() => void enviar()}>Compartilhar</Btn>}>
    <Campo rotulo="Ano dos rendimentos">{id => <select id={id} className="select" value={ano} onChange={e => setAno(Number(e.target.value))}>{anos.map(a => <option key={a} value={a}>{a}</option>)}</select>}</Campo>
    {ano === este && <p className="muted" style={{ margin: 0 }}>O ano ainda não acabou: os valores de 31/12 são os de hoje.</p>}
    {blocos(brl).filter(b => b[1].length).map(([t, xs]) => <div key={t} className="bloco"><b>{t}</b>{xs.slice(0, 40).map((x, i) => <small key={i}>{x}</small>)}</div>)}
    <p className="muted" style={{ margin: 0 }}>É só o que está anotado aqui, e eu não calculo o imposto. Na declaração valem os informes dos bancos, da corretora e da empresa. CDB e LCI também precisam do informe por causa do rendimento.</p></Modal>
}
