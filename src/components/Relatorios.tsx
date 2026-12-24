import { comIcones } from '../lib/comIcones'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from './editores'
import { agenda, liquidos, mesDe, noEnvelope, orcamento, patrimonio, raiz, saldoConta, somaMes, ultimoDia } from '../lib/contas'
import { resumoDoMes, retrospectiva } from '../lib/retro'
import { resumoFalado } from '../lib/resumo'
import { gerarIcs } from '../lib/agendaIcs'
import { fazerXlsx, folhas } from '../lib/planilha'
import { calar, falar, imprimirPainel } from '../lib/aparelho'
import { cartaoImagem, telaParaBlob } from '../lib/desenho'
import { entregarBlob } from '../lib/nativo'
import { MONTHS, fmt, today } from '../lib/date'
import { play } from '../lib/sound'
import { GibiFace, type Mood } from './Gibi'
import { Btn, Modal, Seg, plural } from './ui'

type P = { aberto: boolean; fechar: () => void }
const mesTexto = (m: string) => `${MONTHS[Number(m.slice(5)) - 1].toLowerCase()} de ${m.slice(0, 4)}`
const useMeses = () => { const { data } = useStore(); return useMemo(() => [...new Set([mesDe(today()), ...data.lancamentos.map(l => mesDe(l.data)).filter(m => m <= mesDe(today()))])].sort().reverse(), [data.lancamentos]) }
const EscolheMes = ({ v, f }: { v: string; f: (m: string) => void }) => <select className="select" aria-label="Mês" value={v} onChange={e => f(e.target.value)}>{useMeses().map(m => <option key={m} value={m}>{mesTexto(m)}</option>)}</select>

/** tudo que sai do app: ouvir, planilha, PDF, retrospectiva, imagem e agenda */
export function Relatorios({ aberto, fechar }: P) {
  const { data, toast } = useStore(), { abrir } = useEditores(), brl = useBrl(), [fala, setFala] = useState(false), [ics, setIcs] = useState(false), [valores, setValores] = useState(false)
  useEffect(() => { if (!aberto) { calar(); setFala(false) } }, [aberto]); useEffect(() => () => calar(), [])
  const excel = async () => { try { await entregarBlob(`algibeira-${today()}.xlsx`, fazerXlsx(folhas(data))); toast('Planilha pronta ✓') } catch { toast('Não consegui criar a planilha agora') } }
  const agendaIcs = async () => { try { await entregarBlob('algibeira-vencimentos.ics', new Blob([gerarIcs(data, { valores, vida: true })], { type: 'text/calendar' })) } catch { toast('Não consegui criar o arquivo agora') } }
  const L = ({ i, t, d, f, on }: { i: string; t: string; d: string; f: () => void; on?: boolean }) => <button className="rel-b" aria-expanded={on} onClick={f}><span aria-hidden>{i}</span><b>{t}</b><small>{d}</small></button>
  return <Modal open={aberto} onClose={fechar} title="📤 Relatórios"><div className="rel-g">
    <L i={fala ? '⏹️' : '🔊'} t={fala ? 'Parar' : 'Ouvir o resumo'} d="O Gibi conta como está o dia" f={() => { if (fala) { calar(); setFala(false) } else { falar(resumoFalado(data, brl)); setFala(true) } }} />
    <L i="📄" t="Relatório do mês" d="Bonito e pronto para salvar em PDF" f={() => abrir({ k: 'relatorio' })} />
    <L i="🎆" t="Retrospectiva" d="Seu ano contado pelo Gibi" f={() => abrir({ k: 'retro' })} />
    <L i="🖼️" t="Imagem para compartilhar" d="O mês num cartão, sem mostrar valores se quiser" f={() => abrir({ k: 'imagem' })} />
    <L i="📊" t="Planilha do Excel" d="Lançamentos, meses, contas, envelopes e carteira" f={() => void excel()} />
    <L i="📅" t="Vencimentos na agenda" d="Arquivo para o Kairotec ou o Google Agenda" on={ics} f={() => setIcs(v => !v)} /></div>
    {ics && <div className="pilha"><p className="muted" style={{ margin: 0 }}>São os próximos 6 meses de contas, recebimentos e datas da tela Vida. No Kairotec, importe em Ajustes, Lembretes e calendário. Quando algo mudar aqui, baixe de novo.</p><label className="marca"><input type="checkbox" checked={valores} onChange={e => setValores(e.target.checked)} />Mostrar os valores no nome</label><Btn variant="sm primary" onClick={() => void agendaIcs()}>Criar arquivo</Btn></div>}
  </Modal>
}

export function RelatorioMes({ aberto, fechar }: P) {
  const { data } = useStore(), brl = useBrl(), ms = useMeses(), [mes, setMes] = useState(ms[1] && today().slice(8) < '06' ? ms[1] : ms[0]), r = useMemo(() => resumoDoMes(data, mes), [data, mes]), a = useMemo(() => resumoDoMes(data, somaMes(mes, -1)), [data, mes]), o = orcamento(data, mes), fim = [`${mes}-${ultimoDia(mes)}`, today()].sort()[0]
  const maiores = liquidos(data).filter(l => l.tipo === 'gasto' && mesDe(l.data) === mes && l.data <= fim).sort((x, y) => y.valor - x.valor).slice(0, 10), vs = agenda(data, `${mes}-01`, `${mes}-31`, 'pagar'), pagas = vs.filter(v => v.pago).length, antes = MONTHS[Number(somaMes(mes, -1).slice(5)) - 1].toLowerCase(), dif = (x: number, y: number) => y ? (p => p ? `${Math.abs(p)}% a ${p > 0 ? 'mais' : 'menos'} que ${antes}` : `igual a ${antes}`)(Math.round((x - y) / y * 100)) : ''
  return <Modal open={aberto} onClose={fechar} title="📄 Relatório do mês" footer={<Btn variant="primary" onClick={() => imprimirPainel(`Algibeira ${mes}`)}>Salvar em PDF ou imprimir</Btn>}><div className="no-print"><EscolheMes v={mes} f={setMes} /></div>
    <article className="relatorio" id="relatorio"><header><GibiFace size={56} mood={r.sobrou >= 0 ? 'happy' : 'idle'} level={data.settings.gibiXp} /><div><h2>{mesTexto(mes)}</h2><small>{data.settings.userName ? `Relatório de ${data.settings.userName}` : 'Relatório do Algibeira'} · até {fmt(fim)}</small></div></header>
      <div className="rel-k">{([['Entrou', r.entrou, dif(r.entrou, a.entrou)], ['Saiu', r.saiu, dif(r.saiu, a.saiu)], ['Sobrou', r.sobrou, r.entrou ? `${Math.round(r.sobrou / r.entrou * 100)}% do que entrou` : ''], ['Patrimônio', patrimonio(data, fim), `em ${fmt(fim)}`]] as const).map(([l, v, s]) => <div key={l}><small>{l}</small><b className="num">{brl(v)}</b><small>{s || '\u00a0'}</small></div>)}</div>
      <h3>Para onde foi</h3>{r.cats.length ? <div className="rel-cats">{r.cats.map(c => { const lim = o.itens.find(i => i.cat.id === c.id); return <div key={c.id}><span>{comIcones(c.cat?.icone ?? '💸')} {c.cat?.nome ?? 'Sem categoria'}</span><i><u style={{ width: `${c.total / r.cats[0].total * 100}%`, background: c.cat?.cor ?? 'var(--muted)' }} /></i><b className="num">{brl(c.total)}</b><small>{lim ? `${Math.round(lim.pct)}% do limite` : `${Math.round(c.total / r.saiu * 100)}%`}</small></div> })}</div> : <p>Nenhum gasto anotado.</p>}
      <div className="rel-2"><section><h3>Maiores gastos</h3><table><tbody>{maiores.map(l => <tr key={l.id}><td>{fmt(l.data)}</td><td>{l.descricao}</td><td className="num">{brl(l.valor)}</td></tr>)}</tbody></table></section>
        <section><h3>Contas e reservas</h3><table><tbody>{data.contas.filter(c => !c.arquivada).map(c => <tr key={c.id}><td>{comIcones(c.icone)}</td><td>{c.nome}</td><td className="num">{brl(saldoConta(data, c.id, fim))}</td></tr>)}{data.envelopes.filter(e => !e.arquivado).map(e => <tr key={e.id}><td>{comIcones(e.icone)}</td><td>{e.nome} (envelope, hoje)</td><td className="num">{brl(noEnvelope(data, e.id))}</td></tr>)}</tbody></table>{vs.length > 0 && <p>{pagas} de {plural(vs.length, 'conta paga', 'contas pagas')} no mês.</p>}</section></div></article></Modal>
}

export function Retro({ aberto, fechar }: P) {
  const { data } = useStore(), brl = useBrl(), hoje = today(), anos = useMemo(() => [...new Set([hoje.slice(0, 4), ...data.lancamentos.map(l => l.data.slice(0, 4)).filter(a => a <= hoje.slice(0, 4))])].sort().reverse().map(Number), [data.lancamentos, hoje])
  const [ano, setAno] = useState(hoje.slice(5) < '02-01' && anos[1] ? anos[1] : anos[0]), [i, setI] = useState(0), r = useMemo(() => retrospectiva(data, ano), [data, ano]), c = r.cats[0]
  const telas = [
    { m: 'happy' as Mood, g: String(ano), t: hoje.startsWith(String(ano)) ? 'Seu ano até aqui' : 'Seu ano em números', s: `${plural(r.n, 'anotação', 'anotações')} em ${plural(r.meses, 'mês', 'meses')}. Vem ver comigo!` },
    r.entrou + r.saiu > 0 && { m: (r.sobrou >= 0 ? 'wow' : 'sad') as Mood, g: brl(Math.abs(r.sobrou)), t: r.sobrou >= 0 ? 'foi o que sobrou' : 'saíram a mais do que entrou', s: `Entraram ${brl(r.entrou)} e saíram ${brl(r.saiu)}. ${r.azuis ? `${plural(r.azuis, 'mês fechou', 'meses fecharam')} no azul.` : ''}` },
    c && { m: 'think' as Mood, g: `${c.cat?.icone ?? '💸'} ${c.cat?.nome ?? 'Sem categoria'}`, t: 'foi para onde mais foi dinheiro', s: `${brl(c.total)}, ou ${Math.round(c.total / r.saiu * 100)}% do que saiu.${r.cats[1] ? ` Depois veio ${r.cats[1].cat?.nome ?? 'Sem categoria'}.` : ''}` },
    r.lugar && r.lugar.n > 1 && { m: 'love' as Mood, g: r.lugar.nome, t: `apareceu ${r.lugar.n} vezes`, s: `Somou ${brl(r.lugar.total)}. Já são de casa!` },
    r.semGasto > 0 && { m: 'happy' as Mood, g: plural(r.semGasto, 'dia', 'dias'), t: 'sem gastar nada', s: r.maiorDia ? `Já o dia mais caro foi ${fmt(r.maiorDia[0])}, com ${brl(r.maiorDia[1])}.` : 'Que calma!' },
    r.melhor && r.melhor.entrou > r.melhor.saiu && { m: 'wow' as Mood, g: MONTHS[Number(r.melhor.mes.slice(5)) - 1], t: 'foi seu melhor mês', s: `Sobraram ${brl(r.melhor.entrou - r.melhor.saiu)}.` },
    (r.guardou > 0 || (r.habito?.r ?? 0) > 2) && { m: 'love' as Mood, g: r.guardou > 0 ? brl(r.guardou) : `${r.habito.r} dias`, t: r.guardou > 0 ? 'foram para os envelopes' : `seguidos de ${r.habito.h.nome.toLowerCase()}`, s: r.guardou > 0 && (r.habito?.r ?? 0) > 2 ? `E você fez ${r.habito.h.icone} ${r.habito.h.nome.toLowerCase()} por ${r.habito.r} dias seguidos.` : 'De pouquinho em pouquinho.' },
    { m: 'love' as Mood, g: 'Obrigado 💛', t: 'por cuidar das moedas comigo', s: 'Bora para as próximas!' },
  ].filter((x): x is { m: Mood; g: string; t: string; s: string } => !!x), x = telas[Math.min(i, telas.length - 1)]
  const vai = (n: number) => { setI(Math.max(0, Math.min(telas.length - 1, n))); play('pop') }
  return <Modal open={aberto} onClose={fechar} title="🎆 Retrospectiva">{anos.length > 1 && <Seg value={String(ano)} onChange={v => { setAno(Number(v)); setI(0) }} options={anos.slice(0, 4).map(a => ({ v: String(a), l: String(a) }))} />}
    <div className="retro-p" aria-hidden>{telas.map((_, k) => <i key={k} className={k <= i ? 'on' : ''} />)}</div>
    <div className="retro noswipe" aria-live="polite"><AnimatePresence mode="wait"><motion.div key={`${ano}-${i}`} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: .22 }}><GibiFace size={110} mood={x.m} level={data.settings.gibiXp} /><b className="retro-g">{x.g}</b><b>{x.t}</b><p>{x.s}</p></motion.div></AnimatePresence></div>
    <div className="row" style={{ justifyContent: 'space-between' }}><Btn variant="ghost" disabled={!i} onClick={() => vai(i - 1)}>Voltar</Btn>{i < telas.length - 1 ? <Btn variant="primary" onClick={() => vai(i + 1)}>Próximo</Btn> : <Btn variant="primary" onClick={() => vai(0)}>Ver de novo</Btn>}</div></Modal>
}

export function Imagem({ aberto, fechar }: P) {
  const { data, toast } = useStore(), brl = useBrl(), ms = useMeses(), [mes, setMes] = useState(ms[0]), [mostra, setMostra] = useState<'nao' | 'sim'>('nao'), gibi = useRef<HTMLSpanElement>(null), [url, setUrl] = useState(''), tela = useRef<HTMLCanvasElement | null>(null), r = useMemo(() => resumoDoMes(data, mes), [data, mes])
  useEffect(() => {
    if (!aberto) return
    let vivo = true; const v = mostra === 'sim' ? brl : undefined, p = r.entrou ? Math.round(r.sobrou / r.entrou * 100) : null
    void cartaoImagem({ titulo: MONTHS[Number(mes.slice(5)) - 1], sub: `Meu mês · ${mes.slice(0, 4)}`, destaque: p === null ? `${plural(r.cats.length, 'categoria', 'categorias')} de gastos` : p > 0 ? `Guardei ${p}% do que entrou` : p === 0 ? 'Fechei no zero a zero' : 'Gastei mais do que entrou, mas anotei tudo', rodape: 'feito com o Algibeira',
      linhas: [...(v ? [{ nome: 'Entrou', valor: v(r.entrou) }, { nome: 'Saiu', valor: v(r.saiu) }] : []), ...r.cats.slice(0, v ? 4 : 6).map(c => ({ nome: `${c.cat?.icone ?? '💸'} ${c.cat?.nome ?? 'Sem categoria'}`, valor: v ? v(c.total) : `${Math.round(c.total / r.saiu * 100)}%`, cor: c.cat?.cor, pct: c.total / r.saiu * 100 }))] }, gibi.current?.querySelector('svg')).then(c => { if (vivo) { tela.current = c; setUrl(c.toDataURL('image/jpeg', .85)) } }).catch(() => vivo && toast('Não consegui desenhar a imagem neste aparelho'))
    return () => { vivo = false }
  }, [aberto, mes, mostra, r, brl, toast])
  const mandar = async () => { if (tela.current) try { await entregarBlob(`meu-mes-${mes}.png`, await telaParaBlob(tela.current)) } catch { toast('Não consegui compartilhar agora') } }
  return <Modal open={aberto} onClose={fechar} title="🖼️ Imagem do mês" footer={<Btn variant="primary" disabled={!url} onClick={() => void mandar()}>Compartilhar</Btn>}><div className="duas"><EscolheMes v={mes} f={setMes} /><Seg value={mostra} onChange={setMostra} options={[{ v: 'nao', l: 'Só %' }, { v: 'sim', l: 'Com valores' }]} /></div>
    <span ref={gibi} className="fora-tela" aria-hidden><GibiFace size={120} mood="happy" level={data.settings.gibiXp} /></span>
    {url ? <img className="previa" src={url} alt={`Resumo de ${mesTexto(mes)}${mostra === 'nao' ? ', só com porcentagens' : ''}`} /> : <div className="previa vazia" />}</Modal>
}

/** caminho do dinheiro: de onde entrou, para onde foi e o que sobrou */
export function MapaDinheiro({ de, ate }: { de: string; ate: string }) {
  const { data } = useStore(), brl = useBrl()
  const { esq, dir, total } = useMemo(() => {
    const junta = (tipo: 'gasto' | 'entrada', n: number) => { const m = new Map<string, { nome: string; cor: string; v: number }>(); for (const l of liquidos(data)) if (l.tipo === tipo && l.data >= de && l.data <= ate && l.valor > 0) { const c = raiz(data.categorias, l.categoriaId), k = c?.id ?? '', x = m.get(k) ?? { nome: c?.nome ?? 'Sem categoria', cor: c?.cor ?? '#a8a29e', v: 0 }; x.v += l.valor; m.set(k, x) } const xs = [...m.values()].sort((a, b) => b.v - a.v); return xs.length > n ? [...xs.slice(0, n - 1), { nome: 'O resto', cor: '#a8a29e', v: xs.slice(n - 1).reduce((s, x) => s + x.v, 0) }] : xs }
    const esq = junta('entrada', 4), dir = junta('gasto', 7), e = esq.reduce((s, x) => s + x.v, 0), g = dir.reduce((s, x) => s + x.v, 0)
    if (g > e) esq.push({ nome: 'Do que já tinha', cor: '#a8a29e', v: g - e }); else if (e > g) dir.push({ nome: 'Sobrou', cor: 'var(--ok)', v: e - g }); return { esq, dir, total: Math.max(e, g) }
  }, [data, de, ate])
  if (!total) return <p className="muted">Nada anotado neste período.</p>
  const H = Math.max(200, dir.length * 34), folga = 6, por = (xs: typeof esq) => { const util = H - folga * (xs.length - 1); let y = 0; return xs.map(x => { const h = Math.max(2, x.v / total * util), r = { ...x, y, h }; y += h + folga; return r }) }, E = por(esq), D = por(dir), soma = (xs: { h: number }[]) => xs.reduce((s, x) => s + x.h, 0), fita = (x1: number, y1: number, h1: number, x2: number, y2: number, h2: number) => `M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}V${y2 + h2}C${(x1 + x2) / 2} ${y2 + h2} ${(x1 + x2) / 2} ${y1 + h1} ${x1} ${y1 + h1}Z`
  // nomes das fatias finas se afastam para não ficar um em cima do outro
  const ly = D.map(x => x.y + x.h / 2 + 4); for (let i = 1; i < ly.length; i++) ly[i] = Math.max(ly[i], ly[i - 1] + 14)
  for (let i = ly.length - 1, m = H; i >= 0; i--, m -= 14) ly[i] = Math.min(ly[i], m)
  const topo = (H - Math.max(soma(E), soma(D))) / 2; let ye = topo, yd = topo
  return <svg className="mapa" viewBox={`0 0 400 ${H + 4}`} role="img" aria-label={`Entrou: ${E.map(x => `${x.nome} ${brl(x.v)}`).join(', ')}. Foi para: ${D.map(x => `${x.nome} ${brl(x.v)}`).join(', ')}`}>
    {E.map(x => { const y = ye; ye += x.h; return <g key={x.nome}><path d={fita(8, x.y, x.h, 170, y, x.h)} style={{ fill: x.cor }} opacity=".35" /><rect x="0" y={x.y} width="8" height={x.h} rx="2" style={{ fill: x.cor }} /></g> })}
    {D.map(x => { const y = yd; yd += x.h; return <g key={x.nome}><path d={fita(178, y, x.h, 392, x.y, x.h)} style={{ fill: x.cor }} opacity=".35" /><rect x="392" y={x.y} width="8" height={x.h} rx="2" style={{ fill: x.cor }} /></g> })}
    <rect x="170" y={topo} width="8" height={Math.max(soma(E), soma(D))} rx="2" fill="var(--text)" />
    {E.map(x => <text key={x.nome} x="14" y={x.y + x.h / 2 + 4}>{x.nome}<tspan x="14" dy="13" className="v">{brl(x.v)}</tspan></text>)}
    {D.map((x, i) => <text key={x.nome} x="386" y={ly[i]} textAnchor="end">{x.nome} <tspan className="v">{brl(x.v)}</tspan></text>)}</svg>
}
