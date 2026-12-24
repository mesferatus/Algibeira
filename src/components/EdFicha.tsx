import { comIcones } from '../lib/comIcones'
import { useEffect, useRef, useState } from 'react'
import type { Evento, Ficha, Passo } from '../lib/types'
import { contaPadrao, useBrl, useStore } from '../lib/store'
import { acabaEm, consumo, custoMensal, gastoNa, gastosDa, infoDe, kmDe, revisao, tomar, porDiaDe } from '../lib/fichas'
import { norm } from '../lib/mercado'
import { adivinharCategoria } from '../lib/frase'
import { somaMes, mesDe } from '../lib/contas'
import { fmt, today } from '../lib/date'
import { uid } from '../lib/padrao'
import { play } from '../lib/sound'
import { Btn, DoneToggle, Modal, plural } from './ui'
import { Campo, CampoValor } from './campos'
import { Barra } from './linhas'
import { Anexos } from './Anexos'
import { confirmar } from './Dialogo'

type P = { aberto: boolean; fechar: () => void }
const ano = (d: string) => `${fmt(d)}/${d.slice(2, 4)}`
const num = (s: string) => { const n = Number(s.replace(',', '.')); return n > 0 ? n : undefined }
const RUMO: Partial<Record<Ficha['tipo'], string>> = { bem: 'ex.: Geladeira', documento: 'ex.: CNH', aniversario: 'Nome da pessoa', remedio: 'Nome do remédio', saude: 'ex.: Dentista', veiculo: 'ex.: Moto', pet: 'Nome do pet', viagem: 'Para onde?', estudo: 'ex.: Inglês', passos: 'ex.: Manhã' }

/** Criar, ver e editar qualquer registro da tela Vida. O que é do dia a dia (dose, abastecimento, mala) salva na hora. */
export function EdFicha({ aberto, fechar, tipo, x }: P & { tipo: Ficha['tipo']; x?: Ficha }) {
  const { data, mudar, salvar, apagar, toast } = useStore(), hoje = today(), info = infoDe(tipo), vivo = data.fichas.find(f => f.id === x?.id)
  const [f, setF] = useState<Partial<Ficha>>({ tipo, nome: '', ...(tipo === 'saude' ? { data: hoje } : {}), ...(tipo === 'passos' ? { passos: [] } : {}), ...x }), m = (n: Partial<Ficha>) => setF(v => ({ ...v, ...n }))
  const [garantia, setGarantia] = useState(''), [horas, setHoras] = useState((x?.horas ?? ['08:00']).join(', ')), [semAno, setSemAno] = useState(!!x?.data?.startsWith('1904'))
  const ja = (fn: (v: Ficha) => Ficha) => mudar(d => ({ ...d, fichas: d.fichas.map(v => v.id === x!.id ? fn(v) : v) }))
  const lerHoras = () => [...new Set(horas.split(/[,; ]+/).map(h => /^(\d{1,2})(?::|h)?(\d{2})?$/.exec(h.trim())).filter(h => !!h && Number(h[1]) < 24 && Number(h[2] ?? 0) < 60).map(h => `${h![1].padStart(2, '0')}:${h![2] ?? '00'}`))].sort()
  const pode = !!f.nome?.trim() && (tipo !== 'aniversario' || !!f.data) && (tipo !== 'saude' || !!f.data) && (tipo !== 'documento' || !!f.ate) && (tipo !== 'viagem' || !f.data || !f.ate || f.ate >= f.data)
  const ok = () => {
    const nome = f.nome!.trim(), n: Partial<Ficha> = { ...f, nome }
    if (tipo === 'bem' && garantia && f.data) n.ate = `${somaMes(mesDe(f.data), Number(garantia))}-${String(Math.min(28, Number(f.data.slice(8)))).padStart(2, '0')}`
    if (tipo === 'remedio') { n.horas = lerHoras(); n.resta = f.resta }
    if (tipo === 'aniversario' && f.data) n.data = semAno ? `1904${f.data.slice(4)}` : f.data
    if ((tipo === 'viagem' || tipo === 'estudo') && !n.tag) n.tag = nome.toLowerCase()
    if (n.tag) n.tag = n.tag.replace(/[#,]/g, '').trim().toLowerCase()
    // o que muda na hora vem do registro vivo, e não de quando a janela abriu
    if (vivo) for (const k of ['tomou', 'eventos', 'passos', 'mala'] as const) if (tipo !== 'passos' || k !== 'passos') (n as Record<string, unknown>)[k] = vivo[k]
    if (vivo && tipo === 'remedio' && f.resta === x?.resta) n.resta = vivo.resta
    for (const k of Object.keys(n) as (keyof Ficha)[]) if (n[k] === '') delete n[k]
    if (x) mudar(d => ({ ...d, fichas: d.fichas.map(v => v.id === x.id ? { ...n, id: x.id } as Ficha : v) })); else salvar('fichas', n)
    toast('Salvo ✓'); fechar()
  }
  const D = (r: string, k: 'data' | 'ate', dica?: string) => <Campo rotulo={r} dica={dica}>{id => <input id={id} type="date" className="input" value={f[k] ?? ''} onChange={e => m({ [k]: e.target.value })} />}</Campo>
  const T = (r: string, k: 'obs' | 'loja' | 'local' | 'presente' | 'resultado' | 'tag' | 'un', ph = '') => <Campo rotulo={r}>{id => <input id={id} className="input" value={f[k] ?? ''} placeholder={ph} onChange={e => m({ [k]: e.target.value })} />}</Campo>
  const V = (r: string) => <Campo rotulo={r}>{id => <CampoValor id={id} valor={f.valor ?? 0} onChange={valor => m({ valor: valor || undefined })} />}</Campo>
  const N = (r: string, k: 'dose' | 'resta' | 'cadaKm' | 'cadaMeses', ph = '', dica?: string) => <Campo rotulo={r} dica={dica}>{id => <input id={id} className="input" type="number" inputMode="decimal" min={0} step="any" value={f[k] ?? ''} placeholder={ph} onChange={e => m({ [k]: e.target.value === '' ? undefined : Math.max(0, Number(e.target.value)) })} />}</Campo>
  return <Modal open={aberto} onClose={fechar} title={x ? `${info.icone} ${x.nome}` : `Novo registro: ${info.um.toLowerCase()}`} footer={<>{x && <Btn variant="ghost" style={{ marginRight: 'auto', color: 'var(--bad)' }} onClick={async () => { if (await confirmar(`Apagar “${x.nome}”?`, { ok: 'Apagar', perigo: true })) { apagar('fichas', x.id, `${x.nome} apagado`); fechar() } }}>Apagar</Btn>}<Btn variant="primary" disabled={!pode} onClick={ok}>Salvar</Btn></>}>
    {vivo && tipo === 'remedio' && <Doses f={vivo} mudar={ja} />}
    {vivo && (tipo === 'veiculo' || tipo === 'pet') && <Eventos f={vivo} ja={ja} />}
    {vivo && tipo === 'viagem' && <><Orcado f={vivo} /><Lista titulo="Mala" xs={vivo.mala ?? []} mudar={mala => ja(v => ({ ...v, mala }))} ph="ex.: Carregador" sug={['Documentos', 'Carregador', 'Remédios', 'Escova de dente', 'Roupas']} /><Lista titulo="Roteiro" comData xs={vivo.passos ?? []} mudar={passos => ja(v => ({ ...v, passos }))} ph="ex.: Praia de manhã" /></>}
    {vivo && tipo === 'estudo' && <><Orcado f={vivo} /><Lista titulo="Prazos e tarefas" comData xs={vivo.passos ?? []} mudar={passos => ja(v => ({ ...v, passos }))} ph="ex.: Entregar trabalho" /></>}
    <Campo rotulo="Nome">{id => <input id={id} className="input" autoFocus={!x} value={f.nome} placeholder={RUMO[tipo]} onChange={e => m({ nome: e.target.value })} />}</Campo>
    {tipo === 'saude' && <><div className="duas">{D('Dia', 'data')}<Campo rotulo="Hora">{id => <input id={id} type="time" className="input" value={f.hora ?? ''} onChange={e => m({ hora: e.target.value })} />}</Campo></div>{T('Onde', 'local', 'Clínica ou endereço')}{T('O que levar ou perguntar', 'obs')}{(f.data ?? '') <= hoje && <Campo rotulo="Como foi, resultado">{id => <textarea id={id} className="input" rows={3} value={f.resultado ?? ''} onChange={e => m({ resultado: e.target.value })} />}</Campo>}</>}
    {tipo === 'remedio' && <><Campo rotulo="Horários" dica={`Separe por vírgula. ${lerHoras().length ? `Entendi: ${lerHoras().join(', ')}` : 'Ex.: 08:00, 20:00'}`}>{id => <input id={id} className="input" value={horas} onChange={e => setHoras(e.target.value)} />}</Campo><div className="duas">{N('Quantos por vez', 'dose', '1')}{N('Quantos restam', 'resta', 'ex.: 30')}</div>{T('Para quê, como tomar', 'obs', 'Opcional')}<p className="muted" style={{ margin: 0 }}>É só um lembrete. Siga sempre a receita.</p></>}
    {tipo === 'aniversario' && <>{D('Dia', 'data')}<label className="marca"><input type="checkbox" checked={semAno} onChange={e => setSemAno(e.target.checked)} /> Não sei o ano de nascimento</label><div className="duas">{T('Ideia de presente', 'presente')}{V('Quanto separar')}</div></>}
    {tipo === 'documento' && <><div className="duas">{D('Vence em', 'ate')}{V('Quanto custa renovar')}</div>{T('Anotação', 'obs', 'ex.: onde renova')}</>}
    {tipo === 'bem' && <><div className="duas">{V('Quanto custou')}{D('Comprado em', 'data')}</div><div className="duas">{T('Loja', 'loja')}<Campo rotulo="Garantia">{id => <select id={id} className="select" value={garantia} onChange={e => setGarantia(e.target.value)}><option value="">{f.ate ? `Até ${ano(f.ate)}` : 'Sem garantia'}</option>{[3, 6, 12, 24, 36, 60].map(n => <option key={n} value={n} disabled={!f.data}>{n < 12 ? `${n} meses` : plural(n / 12, 'ano', 'anos')}</option>)}</select>}</Campo></div>{!f.data && <small className="muted">Ponha a data da compra para escolher a garantia.</small>}{T('Número de série, onde está', 'obs')}</>}
    {tipo === 'veiculo' && <div className="duas">{N('Revisão a cada (km)', 'cadaKm', 'ex.: 3000')}{N('ou a cada (meses)', 'cadaMeses', 'ex.: 6')}</div>}
    {tipo === 'pet' && <div className="duas">{D('Nasceu em', 'data')}{T('Anotação', 'obs', 'raça, peso, veterinário')}</div>}
    {(tipo === 'viagem' || tipo === 'estudo') && <><div className="duas">{D(tipo === 'viagem' ? 'Ida' : 'Começou em', 'data')}{D(tipo === 'viagem' ? 'Volta' : 'Termina em', 'ate')}</div><div className="duas">{V(tipo === 'viagem' ? 'Orçamento' : 'Custo total previsto')}{T('Etiqueta nos gastos', 'tag', norm(f.nome ?? '') || 'ex.: praia')}</div><small className="muted">Todo gasto com essa etiqueta entra na conta sozinho.</small></>}
    {tipo === 'passos' && <Lista titulo="Passos" comMin xs={f.passos ?? []} mudar={passos => m({ passos })} ph="ex.: Tomar café" sug={['Arrumar a cama', 'Tomar banho', 'Tomar café', 'Escovar os dentes']} />}
    {!['passos', 'aniversario', 'veiculo'].includes(tipo) && <Anexos xs={f.anexos} onChange={anexos => m({ anexos })} rotulo={tipo === 'bem' ? 'Nota fiscal e fotos' : tipo === 'saude' ? 'Pedido, receita ou resultado' : 'Foto ou PDF'} />}
  </Modal>
}

function Doses({ f, mudar }: { f: Ficha; mudar: (fn: (v: Ficha) => Ficha) => void }) {
  const hoje = today(), n = f.tomou?.[hoje] ?? 0, t = f.horas?.length ?? 0, fim = acabaEm(f)
  return <div className="bloco"><div className="pl-l"><b>{n} de {plural(t, 'dose', 'doses')} hoje</b>{f.resta !== undefined && <span>restam {f.resta}</span>}</div>
    {fim && <small className="muted">No ritmo de {porDiaDe(f)} por dia, dá até {ano(fim)}.</small>}
    <div className="row"><Btn variant="sm primary" disabled={n >= t} onClick={() => { play('pop'); mudar(v => tomar(v)) }}>Tomei</Btn>{n > 0 && <Btn variant="sm ghost" onClick={() => mudar(v => tomar(v, -1))}>Desfazer uma</Btn>}</div></div>
}
function Orcado({ f }: { f: Ficha }) {
  const { data } = useStore(), brl = useBrl(), g = gastoNa(data, f), xs = gastosDa(data, f)
  return <div className="bloco"><div className="pl-l"><b>{f.tipo === 'viagem' ? 'Já gastei' : 'Já investi'}</b><b className="num">{brl(g)}</b></div>{f.valor ? <><Barra pct={g / f.valor * 100} cor={g > f.valor ? 'var(--bad)' : 'var(--accent)'} /><small className="muted">{g > f.valor ? `Passou ${brl(g - f.valor)} do previsto` : `Faltam ${brl(f.valor - g)} dos ${brl(f.valor)}`}</small></> : null}
    {xs.length ? xs.slice(-4).reverse().map(l => <div key={l.id} className="pl-l"><span>{l.descricao || 'Gasto'} <small className="muted">{fmt(l.data)}</small></span><span className="num">{brl(l.valor)}</span></div>) : <small className="muted">Ponha a etiqueta “{f.tag}” nos gastos e eles aparecem aqui.</small>}</div>
}
function Lista({ titulo, xs, mudar, ph, comData, comMin, sug = [] }: { titulo: string; xs: Passo[]; mudar: (xs: Passo[]) => void; ph: string; comData?: boolean; comMin?: boolean; sug?: string[] }) {
  const [t, setT] = useState(''), [d, setD] = useState(''), [mi, setMi] = useState(''), por = (nome: string) => { if (!nome.trim()) return; mudar([...xs, { id: uid(), nome: nome.trim(), ...(comData && d ? { data: d } : {}), ...(comMin ? { min: num(mi) ?? 5 } : {}) }]); setT('') }
  const ord = comData ? [...xs].sort((a, b) => (a.data ?? '9').localeCompare(b.data ?? '9')) : xs, falta = sug.filter(s => !xs.some(x => norm(x.nome) === norm(s)))
  return <div className="bloco"><div className="pl-l"><b>{titulo}</b>{!comMin && xs.length > 0 && <small className="muted">{xs.filter(x => x.ok).length}/{xs.length}</small>}{comMin && xs.length > 0 && <small className="muted">{xs.reduce((s, x) => s + (x.min ?? 0), 0)} min</small>}</div>
    {ord.map((x, k) => <div key={x.id} className={`lista-p ${x.ok ? 'feito' : ''}`}>{!comMin && <DoneToggle done={!!x.ok} nome={x.nome} onToggle={() => mudar(xs.map(y => y.id === x.id ? { ...y, ok: !y.ok } : y))} />}<span>{x.nome}{x.data && <small className="muted"> · {fmt(x.data)}</small>}{comMin && <small className="muted"> · {x.min} min</small>}</span>
      {comMin && k > 0 && <button type="button" className="btn ghost sm icon" aria-label={`Subir ${x.nome}`} onClick={() => { const n = [...xs]; [n[k - 1], n[k]] = [n[k], n[k - 1]]; mudar(n) }}>↑</button>}<button type="button" className="btn ghost sm icon" aria-label={`Tirar ${x.nome}`} onClick={() => mudar(xs.filter(y => y.id !== x.id))}>×</button></div>)}
    <div className="linha-n"><input className="input" aria-label={`Novo em ${titulo}`} placeholder={ph} value={t} onChange={e => setT(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); por(t) } }} />{comData && <input type="date" className="input" aria-label={`Dia (${titulo})`} value={d} onChange={e => setD(e.target.value)} />}{comMin && <input type="number" inputMode="numeric" min={1} className="input curto" aria-label="Minutos" placeholder="min" value={mi} onChange={e => setMi(e.target.value)} />}<Btn variant="sm soft" aria-label={`Adicionar em ${titulo}`} disabled={!t.trim()} onClick={() => por(t)}>+</Btn></div>
    {falta.length > 0 && xs.length < 6 && <div className="row wrap">{falta.slice(0, 4).map(s => <button key={s} type="button" className="chip" onClick={() => por(s)}>+ {s}</button>)}</div>}</div>
}
/** abastecimento, revisão, vacina, ração: cada um pode virar gasto */
function Eventos({ f, ja }: { f: Ficha; ja: (fn: (v: Ficha) => Ficha) => void }) {
  const { mudar } = useStore(), brl = useBrl(), hoje = today(), moto = f.tipo === 'veiculo', TIPOS = moto ? ['Abastecer', 'Revisão', 'Troca de óleo', 'Pneu', 'Seguro', 'Outro'] : ['Vacina', 'Vermífugo', 'Ração', 'Veterinário', 'Banho', 'Outro']
  const [t, setT] = useState(TIPOS[0]), [o, setO] = useState(''), [dia, setDia] = useState(hoje), [valor, setValor] = useState(0), [km, setKm] = useState(''), [li, setLi] = useState(''), [volta, setVolta] = useState(''), [gasto, setGasto] = useState(true)
  const c = consumo(f), cm = custoMensal(f), r = moto ? revisao(f) : {}, nome = t === 'Outro' ? o.trim() || 'Outro' : t, kmN = num(km), kmRuim = !!kmN && (f.eventos ?? []).some(e => e.km && (e.data < dia && e.km > kmN || e.data > dia && e.km < kmN))
  const por = () => {
    const e: Evento = { id: uid(), data: dia, nome, ...(valor ? { valor } : {}), ...(moto && kmN ? { km: kmN } : {}), ...(moto && t === 'Abastecer' && num(li) ? { litros: num(li) } : {}), ...(volta ? { volta } : {}) }
    mudar(d => ({ ...d, fichas: d.fichas.map(v => v.id === f.id ? { ...v, eventos: [...(v.eventos ?? []), e] } : v), lancamentos: valor && gasto ? [...d.lancamentos, { id: uid(), tipo: 'gasto' as const, valor, data: dia, descricao: `${nome}: ${f.nome}`, contaId: contaPadrao(d), categoriaId: d.categorias.some(x => x.id === (moto ? 'transporte' : 'pets')) ? moto ? 'transporte' : 'pets' : adivinharCategoria(d, nome, 'gasto', nome), criadoEm: new Date().toISOString() }] : d.lancamentos }), 'Registrado ✓')
    play('pop'); setValor(0); setLi(''); setVolta(''); setKm('')
  }
  return <div className="bloco"><div className="nums-f">{moto && <span><small>Rodou até</small><b>{kmDe(f) ? `${kmDe(f).toLocaleString('pt-BR')} km` : 'sem km'}</b></span>}{moto && <span><small>Consumo</small><b>{c ? `${c.toFixed(1).replace('.', ',')} km/l` : 'com 2 tanques'}</b></span>}<span><small>Custo por mês</small><b>{cm ? brl(cm) : 'sem gastos'}</b></span></div>
    {(r.data || r.km) && <small className={r.faltaKm !== undefined && r.faltaKm <= 0 || r.data && r.data <= hoje ? 'erro' : 'muted'}>{comIcones('🔧 ')}Próxima revisão: {[r.data && ano(r.data), r.km && `${r.km.toLocaleString('pt-BR')} km`].filter(Boolean).join(' ou ')}</small>}
    <div className="contas-rap" role="group" aria-label="O que foi">{TIPOS.map(x => <button key={x} type="button" className={`chip ${x === t ? 'on' : ''}`} aria-pressed={x === t} onClick={() => setT(x)}>{x}</button>)}</div>
    {t === 'Outro' && <input className="input" aria-label="O que foi" placeholder="O que foi?" value={o} onChange={e => setO(e.target.value)} />}
    <div className="duas"><Campo rotulo="Dia">{id => <input id={id} type="date" className="input" max={hoje} value={dia} onChange={e => setDia(e.target.value || hoje)} />}</Campo><Campo rotulo="Valor">{id => <CampoValor id={id} valor={valor} onChange={setValor} />}</Campo></div>
    {moto ? <div className="duas"><Campo rotulo="Km no painel">{id => <input id={id} className="input" inputMode="numeric" value={km} onChange={e => setKm(e.target.value)} />}</Campo>{t === 'Abastecer' && <Campo rotulo="Litros">{id => <input id={id} className="input" inputMode="decimal" value={li} onChange={e => setLi(e.target.value)} />}</Campo>}</div>
      : <Campo rotulo="Repetir em (opcional)" dica="Aviso 3 dias antes.">{id => <input id={id} type="date" className="input" value={volta} onChange={e => setVolta(e.target.value)} />}</Campo>}
    {kmRuim && <p className="erro">Esse km não combina com os outros dias. Confira o painel.</p>}
    {valor > 0 && <label className="marca"><input type="checkbox" checked={gasto} onChange={e => setGasto(e.target.checked)} /> Pôr também em Gastos</label>}
    <Btn variant="sm primary" disabled={kmRuim || t === 'Abastecer' && !valor && !num(li)} onClick={por}>Registrar</Btn>
    {[...(f.eventos ?? [])].sort((a, b) => b.data.localeCompare(a.data)).slice(0, 10).map(e => <div key={e.id} className="pl-l"><span>{e.nome} <small className="muted">{[ano(e.data), e.km && `${e.km.toLocaleString('pt-BR')} km`, e.litros && `${String(e.litros).replace('.', ',')} l`, e.volta && `volta ${ano(e.volta)}`].filter(Boolean).join(' · ')}</small></span><span className="row"><span className="num">{e.valor ? brl(e.valor) : ''}</span><button type="button" className="btn ghost sm icon" aria-label={`Tirar ${e.nome} de ${fmt(e.data)}`} onClick={() => ja(v => ({ ...v, eventos: v.eventos?.filter(y => y.id !== e.id) }))}>×</button></span></div>)}</div>
}

/** Toca a rotina passo a passo, com o relógio de cada um. */
export function Tocar({ aberto, fechar, f }: P & { f: Ficha }) {
  const xs = f.passos ?? [], [k, setK] = useState(0), [fim, setFim] = useState(() => Date.now() + (xs[0]?.min ?? 5) * 60_000), [parado, setParado] = useState<number | null>(null), [agora, setAgora] = useState(Date.now()), tocou = useRef(-1)
  const falta = parado ?? fim - agora, p = xs[k], s = Math.abs(Math.ceil(falta / 1000)), tot = xs.slice(k + 1).reduce((t, x) => t + (x.min ?? 0), 0)
  useEffect(() => { const i = setInterval(() => setAgora(Date.now()), 500); return () => clearInterval(i) }, [])
  useEffect(() => { if (falta <= 0 && tocou.current !== k && p) { tocou.current = k; play('ding'); navigator.vibrate?.([80, 60, 80]) } }, [falta, k, p])
  const ir = (n: number) => { if (n >= xs.length) { play('fanfare'); fechar(); return } setK(n); setParado(null); setAgora(Date.now()); setFim(Date.now() + (xs[n].min ?? 5) * 60_000); play('pop') }
  return <Modal open={aberto} onClose={fechar} title={`⏱️ ${f.nome}`} footer={<><Btn variant="ghost" disabled={!k} onClick={() => ir(k - 1)}>Voltar</Btn><Btn variant="soft" onClick={() => { if (parado !== null) { setFim(Date.now() + parado); setAgora(Date.now()); setParado(null) } else setParado(fim - Date.now()) }}>{parado !== null ? 'Continuar' : 'Pausar'}</Btn><Btn variant="primary" onClick={() => ir(k + 1)}>{k === xs.length - 1 ? 'Terminar' : 'Próximo'}</Btn></>}>
    {p && <div className="tocar"><small className="muted">Passo {k + 1} de {xs.length}</small><b>{p.nome}</b><span className="relogio" style={{ color: falta < 0 ? 'var(--warn)' : undefined }}>{falta < 0 ? '+' : ''}{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</span><Barra pct={Math.min(100, 100 - falta / ((p.min ?? 5) * 600))} cor="var(--accent)" /><small className="muted">{xs[k + 1] ? `Depois: ${xs[k + 1].nome}. Faltam uns ${tot + Math.max(0, Math.ceil(falta / 60_000))} min ao todo.` : 'É o último passo'}</small></div>}
  </Modal>
}
