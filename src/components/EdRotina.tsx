import { useState } from 'react'
import { contaPadrao, useBrl, useStore } from '../lib/store'
import type { Cuidado, Habito } from '../lib/types'
import { FREQ, cadaTexto, gastoCom, marcarDia, quandoTexto, recorde, semCampos, sequenciaDe, tocar } from '../lib/rotina'
import { mesDe, somaMes } from '../lib/contas'
import { MONTHS, WD, fmt, iso, monthGrid, today } from '../lib/date'
import { uid } from '../lib/padrao'
import { adivinharCategoria } from '../lib/frase'
import { Btn, Modal, plural } from './ui'
import { Campo, CampoValor } from './campos'
import { confirmar } from './Dialogo'

type P = { aberto: boolean; fechar: () => void }
const ICONES = ['⭐', '💧', '🏃', '📚', '🧘', '🛌', '🍎', '🍱', '✍️', '🚫', '💊', '🦷', '🎸', '🧹', '🧺', '🛏️', '🚽', '🧊', '🚰', '🌬️', '🪴', '🐶', '🐱', '🚗', '🔧', '💡', '🔥', '🏠']
function Icones({ valor, onChange }: { valor: string; onChange: (i: string) => void }) {
  return <Campo rotulo="Ícone">{id => <><div className="icones" role="group" aria-label="Escolher ícone">{ICONES.map(i => <button key={i} type="button" className={i === valor ? 'on' : ''} aria-pressed={i === valor} aria-label={`Ícone ${i}`} onClick={() => onChange(i)}>{i}</button>)}</div><input id={id} className="input" value={valor} maxLength={8} aria-label="Outro emoji" onChange={e => onChange(e.target.value)} style={{ width: 90 }} /></>}</Campo>
}
function Mes({ feitos, tocarDia, nome }: { feitos: (d: string) => string; tocarDia: (d: string) => void; nome: string }) {
  const { data } = useStore(), ws = data.settings.weekStart, hoje = today(), [mes, setMes] = useState(mesDe(hoje)), [y, m] = mes.split('-').map(Number), dias = monthGrid(y, m - 1, ws).map(d => typeof d === 'string' ? d : iso(d))
  return <div className="hab-mes"><div className="row" style={{ justifyContent: 'space-between' }}><button type="button" className="btn ghost sm icon" aria-label="Mês anterior" onClick={() => setMes(somaMes(mes, -1))}>‹</button><b>{MONTHS[m - 1]} {y}</b><button type="button" className="btn ghost sm icon" aria-label="Próximo mês" disabled={mes >= mesDe(hoje)} onClick={() => setMes(somaMes(mes, 1))}>›</button></div>
    <div className="hab-g">{Array.from({ length: 7 }, (_, i) => <small key={i} className="muted" aria-hidden>{WD[(i + ws) % 7][0]}</small>)}{dias.map(d => { const f = feitos(d); return mesDe(d) !== mes ? <span key={d} /> : <button key={d} type="button" disabled={d > hoje} className={`${f === 'ok' ? 'on' : f ? 'meio' : ''} ${d === hoje ? 'hoje' : ''}`} aria-pressed={f === 'ok'} aria-label={`${nome} em ${fmt(d)}`} onClick={() => tocarDia(d)}>{Number(d.slice(8))}</button> })}</div></div>
}

export function EdHabito({ aberto, fechar, h, nome = '' }: P & { h?: Habito; nome?: string }) {
  const { data, mudar, salvar, apagar, toast } = useStore(), vivo = data.habitos.find(x => x.id === h?.id), [f, setF] = useState<Partial<Habito>>({ nome, icone: '⭐', dias: [], ...h }), m = (x: Partial<Habito>) => setF(v => ({ ...v, ...x }))
  const [modo, setModo] = useState<'todo' | 'dias' | 'vezes'>(h?.semana?.length ? 'dias' : h?.vezes ? 'vezes' : 'todo'), s = vivo && sequenciaDe(vivo)
  const ok = () => { salvar('habitos', { ...semCampos(f, 'dias', 'qtd'), ...(h ? {} : { dias: [] }), nome: f.nome!.trim(), icone: f.icone?.trim() || '⭐', semana: modo === 'dias' && f.semana?.length ? f.semana : undefined, vezes: modo === 'vezes' ? f.vezes || 3 : undefined, meta: f.meta && f.meta > 1 ? f.meta : undefined, hora: f.hora || undefined }); if (f.hora && !data.settings.avisos) toast('Para eu lembrar, ligue os lembretes em Ajustes'); fechar() }
  return <Modal open={aberto} onClose={fechar} title={h ? `${h.icone} ${h.nome}` : 'Novo hábito'} footer={<>{h && <Btn variant="ghost" style={{ marginRight: 'auto' }} onClick={() => { apagar('habitos', h.id, `${h.nome} apagado`); fechar() }}>Apagar</Btn>}<Btn variant="primary" disabled={!f.nome?.trim()} onClick={ok}>Salvar</Btn></>}>
    {vivo && s && <><p className="muted" style={{ margin: 0 }}>{s.n ? `Sequência: ${plural(s.n, s.semanas ? 'semana seguida' : 'vez seguida', s.semanas ? 'semanas seguidas' : 'vezes seguidas')} · ` : ''}{quandoTexto(vivo)} · {plural(vivo.dias.length, 'dia marcado', 'dias marcados')} · recorde de {recorde(vivo.dias)} dias</p>
      <Mes nome={vivo.nome} feitos={d => vivo.dias.includes(d) ? 'ok' : vivo.qtd?.[d] ? 'meio' : ''} tocarDia={dia => mudar(d => ({ ...d, habitos: d.habitos.map(x => x.id === vivo.id ? tocar(x, dia) : x) }))} /></>}
    <Campo rotulo="Nome">{id => <input id={id} className="input" value={f.nome} autoFocus={!h} onChange={e => m({ nome: e.target.value })} />}</Campo>
    <Campo rotulo="Quando">{id => <select id={id} className="select" value={modo} onChange={e => setModo(e.target.value as typeof modo)}><option value="todo">Todo dia</option><option value="dias">Em dias certos</option><option value="vezes">Tantas vezes por semana</option></select>}</Campo>
    {modo === 'dias' && <div className="row wrap" role="group" aria-label="Dias da semana">{WD.map((n, i) => { const on = !!f.semana?.includes(i); return <button key={n} type="button" className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => m({ semana: on ? f.semana!.filter(x => x !== i) : [...(f.semana ?? []), i] })}>{n}</button> })}</div>}
    {modo === 'vezes' && <Campo rotulo="Vezes por semana">{id => <select id={id} className="select" value={f.vezes ?? 3} onChange={e => m({ vezes: Number(e.target.value) })}>{[1, 2, 3, 4, 5, 6].map(n => <option key={n}>{n}</option>)}</select>}</Campo>}
    <div className="duas"><Campo rotulo="Quantidade por dia (opcional)" dica="Cada toque soma 1.">{id => <input id={id} className="input" type="number" inputMode="numeric" min={0} max={99} value={f.meta || ''} onChange={e => m({ meta: Math.min(99, Number(e.target.value) || 0) })} placeholder="ex.: 8" />}</Campo><Campo rotulo="De quê">{id => <input id={id} className="input" value={f.unidade ?? ''} onChange={e => m({ unidade: e.target.value })} placeholder="ex.: copos" />}</Campo></div>
    <Campo rotulo="Lembrar às (opcional)">{id => <input id={id} type="time" className="input" value={f.hora ?? ''} onChange={e => m({ hora: e.target.value })} />}</Campo>
    <Icones valor={f.icone ?? ''} onChange={icone => m({ icone })} />
  </Modal>
}

export function EdCuidado({ aberto, fechar, c, nome = '' }: P & { c?: Cuidado; nome?: string }) {
  const { data, mudar, salvar, apagar } = useStore(), brl = useBrl(), hoje = today(), vivo = data.cuidados.find(x => x.id === c?.id), [f, setF] = useState<Partial<Cuidado>>({ nome, icone: '🏠', cada: 30, inicio: hoje, feitos: [], ...c }), m = (x: Partial<Cuidado>) => setF(v => ({ ...v, ...x }))
  const [dia, setDia] = useState(hoje), [custo, setCusto] = useState(0), [gasto, setGasto] = useState(true), [quem, setQuem] = useState((c?.pessoas ?? []).join(', '))
  const registrar = () => mudar(d => ({ ...d, cuidados: d.cuidados.map(x => x.id === c!.id ? { ...x, feitos: x.feitos.includes(dia) ? x.feitos : [...x.feitos, dia], custos: custo ? { ...x.custos, [dia]: custo } : x.custos } : x), lancamentos: custo && gasto ? [...d.lancamentos, { id: uid(), tipo: 'gasto' as const, valor: custo, data: dia, descricao: c!.nome, contaId: contaPadrao(d), categoriaId: adivinharCategoria(d, c!.nome, 'gasto', c!.nome) ?? d.categorias.find(x => x.id === 'casa')?.id, criadoEm: new Date().toISOString() }] : d.lancamentos }), 'Guardado ✓')
  const tirar = async (d0: string) => { if (await confirmar(`Tirar o registro de ${fmt(d0)}?`, { ok: 'Tirar' })) mudar(d => ({ ...d, cuidados: d.cuidados.map(x => x.id === c!.id ? { ...x, feitos: marcarDia(x.feitos, d0), custos: semCampos(x.custos ?? {}, d0) } : x) })) }
  return <Modal open={aberto} onClose={fechar} title={c ? `${c.icone} ${c.nome}` : 'Novo cuidado'} footer={<>{c && <Btn variant="ghost" style={{ marginRight: 'auto' }} onClick={async () => { if (await confirmar(`Apagar “${c.nome}”?`, { ok: 'Apagar', perigo: true })) { apagar('cuidados', c.id, `${c.nome} apagado`); fechar() } }}>Apagar</Btn>}<Btn variant="primary" disabled={!f.nome?.trim()} onClick={() => { salvar('cuidados', { ...semCampos(f, 'feitos', 'custos'), ...(c ? {} : { feitos: [] }), nome: f.nome!.trim(), icone: f.icone?.trim() || '🏠' }); fechar() }}>Salvar</Btn></>}>
    {vivo && <><b>Histórico</b>{vivo.feitos.length ? <div>{[...vivo.feitos].sort().reverse().slice(0, 12).map(d => <div key={d} className="pl-l"><span>{fmt(d)}/{d.slice(2, 4)}</span><span className="row"><span className="num">{vivo.custos?.[d] ? brl(vivo.custos[d]) : ''}</span><button type="button" className="btn ghost sm icon" aria-label={`Tirar ${fmt(d)}`} onClick={() => void tirar(d)}>×</button></span></div>)}{gastoCom(vivo) > 0 && <div className="pl-l livre"><span>Já gastou com isso</span><b className="num">{brl(gastoCom(vivo))}</b></div>}</div> : <p className="muted" style={{ margin: 0 }}>Ainda não foi feito nenhuma vez.</p>}
      <div className="duas"><Campo rotulo="Feito em">{id => <input id={id} type="date" className="input" max={hoje} value={dia} onChange={e => setDia(e.target.value || hoje)} />}</Campo><Campo rotulo="Custou (opcional)">{id => <CampoValor id={id} valor={custo} onChange={setCusto} />}</Campo></div>
      {custo > 0 && <label className="marca"><input type="checkbox" checked={gasto} onChange={e => setGasto(e.target.checked)} /> Pôr também em Gastos</label>}<Btn variant="sm soft" onClick={registrar}>Registrar</Btn></>}
    <Campo rotulo="Nome">{id => <input id={id} className="input" value={f.nome} autoFocus={!c} onChange={e => m({ nome: e.target.value })} />}</Campo>
    <div className="duas"><Campo rotulo="Repete">{id => <select id={id} className="select" value={f.cada} onChange={e => m({ cada: Number(e.target.value) })}>{[...new Set([...FREQ, f.cada!])].sort((a, b) => a - b).map(n => <option key={n} value={n}>{cadaTexto(n)}</option>)}</select>}</Campo>
      {!vivo?.feitos.length && <Campo rotulo="Primeira vez">{id => <input id={id} type="date" className="input" value={f.inicio} onChange={e => m({ inicio: e.target.value || hoje })} />}</Campo>}</div>
    <Campo rotulo="Quem faz? (opcional)" dica={(f.pessoas?.length ?? 0) > 1 ? 'Uma vez de cada, nessa ordem.' : 'Com vários nomes, separados por vírgula, eu faço o rodízio.'}>{id => <input id={id} className="input" value={quem} onChange={e => { setQuem(e.target.value); const xs = e.target.value.split(',').map(x => x.trim()).filter(Boolean); m({ pessoas: xs.length ? xs : undefined }) }} placeholder="ex.: Ana, Leo" />}</Campo>
    <Campo rotulo="Anotação (opcional)">{id => <input id={id} className="input" value={f.obs ?? ''} onChange={e => m({ obs: e.target.value })} placeholder="ex.: modelo do filtro" />}</Campo>
    <Icones valor={f.icone ?? ''} onChange={icone => m({ icone })} />
  </Modal>
}
