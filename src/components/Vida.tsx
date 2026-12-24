import { comIcones } from '../lib/comIcones'
import { useState } from 'react'
import type { Ficha, TipoFicha } from '../lib/types'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from './editores'
import { Btn, Card, Empty, Page, plural } from './ui'
import { HUMOR, VIDA, acabaEm, consumo, custoMensal, fichasDe, gastoNa, humorEDinheiro, infoDe, proximoAniversario, proximos, tomar } from '../lib/fichas'
import { clicavel } from '../lib/clicavel'
import { quando } from './linhas'
import { WD, fmt, parse, today } from '../lib/date'
import { play } from '../lib/sound'
import { porNaListaUrgente } from '../lib/despensa'

const ano = (d: string) => `${fmt(d)}/${d.slice(2, 4)}`
/** um assunto aberto: consultas, documentos, viagens… */
export function Assunto({ t, voltar }: { t: TipoFicha; voltar: () => void }) {
  const { abrir } = useEditores(), info = infoDe(t)
  return <Page><div className="head"><div><button className="link volta" onClick={voltar}>‹ Rotina</button><h1>{info.l}</h1><p>{info.dica}</p></div>{t !== 'diario' && <Btn variant="primary novo" onClick={() => abrir({ k: 'ficha', tipo: info.t })}>+ {info.um}</Btn>}</div><div className="estreita">{t === 'diario' ? <Diario /> : <Lista t={info.t} />}</div></Page>
}
/** o que tem data, papel ou cuidado e a gente esquece */
export function Lembrar({ abre }: { abre: (t: TipoFicha) => void }) {
  const { data, mudar } = useStore(), { abrir } = useEditores(), hoje = today()
  const px = proximos(data).slice(0, 6), rem = fichasDe(data, 'remedio').filter(f => (f.tomou?.[hoje] ?? 0) < (f.horas?.length ?? 0))
  return <>
    {rem.length > 0 && <Card title="Remédios de hoje">{rem.map(f => <div key={f.id} className="list-row linha"><span className="linha-t" {...clicavel(() => abrir({ k: 'ficha', tipo: 'remedio', x: f }))}><b>{comIcones('💊 ')}{f.nome}</b><small>próxima às {f.horas![f.tomou?.[hoje] ?? 0]} · {f.tomou?.[hoje] ?? 0}/{f.horas!.length}</small></span><button className="btn sm soft" aria-label={`Tomei ${f.nome}`} onClick={() => { play('pop'); mudar(d => ({ ...d, fichas: d.fichas.map(x => x.id === f.id ? tomar(x) : x) }), `💊 ${f.nome} anotado`) }}>Tomei</button></div>)}</Card>}
    {px.length > 0 && <Card title="Vem por aí">{px.map(p => <div key={p.chave} className="list-row linha"><span className="linha-t inteiro" {...clicavel(() => abrir({ k: 'ficha', tipo: p.f.tipo, x: p.f }))}><b>{comIcones(p.icone)} {p.nome}</b><small style={{ color: p.data <= hoje ? 'var(--warn)' : undefined }}>{quando(p.data) === fmt(p.data) ? '' : `${quando(p.data)} · `}{ano(p.data)}{p.hora ? `, às ${p.hora}` : ''}</small></span></div>)}</Card>}
    <Card title="Guardar e lembrar" sub="saúde, papéis, viagens"><div className="vida-g">{VIDA.map(v => { const n = fichasDe(data, v.t).length; return <button key={v.t} className="vida-b" onClick={() => abre(v.t)}><span aria-hidden>{comIcones(v.icone)}</span><b>{v.l}</b><small>{n ? v.t === 'diario' ? plural(n, 'dia', 'dias') : plural(n, 'registro', 'registros') : v.dica}</small></button> })}</div></Card></>
}

function Lista({ t }: { t: TipoFicha }) {
  const { data, mudar, toast } = useStore(), { abrir } = useEditores(), brl = useBrl(), hoje = today(), info = infoDe(t)
  const chave = (f: Ficha) => t === 'aniversario' && f.data ? proximoAniversario(f.data) : t === 'documento' ? f.ate ?? '9' : t === 'saude' ? (f.data! >= hoje ? `0${f.data}` : `1${String(99999999 - Number(f.data!.replace(/-/g, '')))}`) : t === 'viagem' ? f.data ?? '9' : f.nome.toLowerCase()
  const xs = fichasDe(data, t).sort((a, b) => chave(a).localeCompare(chave(b))), total = t === 'bem' ? xs.reduce((s, f) => s + (f.valor ?? 0), 0) : 0
  const sub = (f: Ficha): (string | false | undefined | 0)[] => {
    const px = proximos({ ...data, fichas: [f] })[0]
    if (t === 'saude') return [ano(f.data!), f.hora, f.local, f.data! < hoje && !f.resultado && !f.anexos && 'toque para anotar o resultado']
    if (t === 'remedio') { const q = acabaEm(f); return [f.horas?.join(', '), f.resta !== undefined && `restam ${f.resta}`, q && `acaba ${ano(q)}`] }
    if (t === 'aniversario') return [px && `${px.nome.replace(`${f.nome} `, '')} ${quando(px.data).replace(/^vence /, '')}`, f.presente && `presente: ${f.presente}`, f.valor && brl(f.valor)]
    if (t === 'documento') return [f.ate && (f.ate < hoje ? `venceu em ${ano(f.ate)}` : `vence em ${ano(f.ate)}`), f.valor && `renovar: ${brl(f.valor)}`]
    if (t === 'bem') return [f.valor && brl(f.valor), f.data && `de ${ano(f.data)}`, f.ate && (f.ate >= hoje ? `garantia até ${ano(f.ate)}` : 'garantia acabou')]
    if (t === 'veiculo') { const c = consumo(f), m = custoMensal(f); return [c && `${c.toFixed(1).replace('.', ',')} km/l`, m && `${brl(m)} por mês`, px && `revisão ${ano(px.data)}`] }
    if (t === 'pet') { const m = custoMensal(f); return [m && `${brl(m)} por mês`, px && `${px.nome.split(': ')[1]} em ${ano(px.data)}`] }
    if (t === 'viagem' || t === 'estudo') return [f.data && `${ano(f.data)}${f.ate ? ` a ${ano(f.ate)}` : ''}`, `${brl(gastoNa(data, f))}${f.valor ? ` de ${brl(f.valor)}` : ' gastos'}`, f.mala?.length && `mala ${f.mala.filter(x => x.ok).length}/${f.mala.length}`]
    return [plural(f.passos?.length ?? 0, 'passo', 'passos'), `${(f.passos ?? []).reduce((s, p) => s + (p.min ?? 0), 0)} min`]
  }
  if (!xs.length) return <Card><Empty icon="heart" text={info.dica} action={info.um} onAction={() => abrir({ k: 'ficha', tipo: t })} /></Card>
  return <Card title={t === 'bem' && total ? 'O que há em casa' : undefined} sub={t === 'bem' && total ? brl(total) : undefined}>{xs.map(f => <div key={f.id} className="list-row linha"><span className="linha-t inteiro" {...clicavel(() => abrir({ k: 'ficha', tipo: t, x: f }))}><b>{f.nome}{comIcones(f.anexos?.length ? ' 📎' : '')}</b><small style={{ color: t === 'documento' && f.ate && f.ate < hoje ? 'var(--bad)' : undefined }}>{sub(f).filter(Boolean).join(' · ') || 'toque para completar'}</small></span>
    {t === 'passos' && !!f.passos?.length && <button className="btn sm soft" aria-label={`Começar ${f.nome}`} onClick={() => abrir({ k: 'tocar', f })}>▶ Começar</button>}
    {t === 'remedio' && f.resta !== undefined && (acabaEm(f) ?? '9') <= somaDias(hoje, 7) && <button className="btn sm soft" aria-label={`Pôr ${f.nome} em Urgentes`} onClick={() => { const ok = !data.itens.some(i => i.lista === 'urgentes' && i.nome === f.nome); if (ok) mudar(d => porNaListaUrgente(d, f.nome, acabaEm(f)), `${f.nome} foi para Urgentes ✓`); else toast('Já está em Urgentes') }}>{comIcones('🛍️ ')}Comprar</button>}</div>)}</Card>
}
const somaDias = (d: string, n: number) => { const q = parse(d); q.setDate(q.getDate() + n); return `${q.getFullYear()}-${String(q.getMonth() + 1).padStart(2, '0')}-${String(q.getDate()).padStart(2, '0')}` }

/** humor e uma frase do dia; o mesmo cartão serve para outro dia no diário */
export function Hoje({ dia = today() }: { dia?: string }) {
  const { data, mudar } = useStore(), f = data.fichas.find(x => x.tipo === 'diario' && x.data === dia), [txt, setTxt] = useState(f?.nome ?? '')
  const por = (n: Partial<Ficha>) => mudar(d => { const a = d.fichas.find(x => x.tipo === 'diario' && x.data === dia); return { ...d, fichas: a ? d.fichas.map(x => x.id === a.id ? { ...x, ...n } : x) : [...d.fichas, { id: `diario:${dia}`, tipo: 'diario' as const, nome: '', data: dia, ...n }], apagados: d.apagados.filter(x => x.id !== `diario:${dia}`) } })
  return <Card title={dia === today() ? 'Como você está hoje?' : `Dia ${ano(dia)}`}><div className="humor" role="group" aria-label="Humor">{HUMOR.map((h, i) => <button key={h} type="button" className={f?.humor === i + 1 ? 'on' : ''} aria-pressed={f?.humor === i + 1} aria-label={['Difícil', 'Meio ruim', 'Normal', 'Bom', 'Ótimo'][i]} onClick={() => { play('pop'); por({ humor: f?.humor === i + 1 ? undefined : i + 1 }) }}>{h}</button>)}</div>
    <input className="input" aria-label="Uma frase sobre o dia" placeholder="Uma frase, se quiser" maxLength={280} value={txt} onChange={e => setTxt(e.target.value)} onBlur={() => { if (txt.trim() !== (f?.nome ?? '')) por({ nome: txt.trim() }) }} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }} /></Card>
}
function Diario() {
  const { data, apagar } = useStore(), brl = useBrl(), hoje = today(), [dia, setDia] = useState(hoje), xs = fichasDe(data, 'diario').filter(f => f.humor || f.nome).sort((a, b) => b.data!.localeCompare(a.data!)), h = humorEDinheiro(data), topo = Math.max(1, ...h.g.map(x => x.media))
  return <><Hoje key={dia} dia={dia} /><label className="row wrap muted">Outro dia <input type="date" className="input sm" max={hoje} value={dia} onChange={e => setDia(e.target.value || hoje)} style={{ width: 'auto' }} /></label>
    <Card title="Humor e dinheiro" sub="gasto médio no dia, sem as contas fixas">{h.n < 7 ? <p className="muted" style={{ margin: 0 }}>Com 7 dias anotados eu mostro se o humor mexe com o bolso. Faltam {7 - h.n}.</p> : <>{h.g.filter(x => x.n).map(x => <div key={x.h} className="hist-l"><span>{HUMOR[x.h - 1]} <small className="muted">{plural(x.n, 'dia', 'dias')}</small></span><i aria-hidden><b style={{ width: `${x.media / topo * 100}%` }} /></i><span className="num">{brl(x.media)}</span></div>)}
      {h.ruins !== undefined && h.bons !== undefined && <p className="muted" style={{ margin: '8px 0 0' }}>{Math.abs(h.ruins - h.bons) < Math.max(h.ruins, h.bons) * .15 ? 'Nos dias bons e nos ruins você gasta parecido.' : h.ruins > h.bons ? `Nos dias difíceis você gasta ${brl(h.ruins - h.bons)} a mais, em média.` : `Nos dias bons você gasta ${brl(h.bons - h.ruins)} a mais, em média.`}</p>}</>}</Card>
    {xs.length > 0 && <Card title="Dias anotados">{xs.slice(0, 60).map(f => <div key={f.id} className="list-row linha"><span className="linha-t inteiro" {...clicavel(() => { setDia(f.data!); document.querySelector('.page')?.scrollIntoView() })}><b>{f.humor ? HUMOR[f.humor - 1] : '📔'} {f.nome || 'Sem frase'}</b><small>{WD[parse(f.data!).getDay()]}, {ano(f.data!)}</small></span><button className="btn ghost sm icon" aria-label={`Apagar o dia ${fmt(f.data!)}`} onClick={() => apagar('fichas', f.id, 'Dia apagado')}>×</button></div>)}</Card>}</>
}
