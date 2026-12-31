import { useState, type ReactNode } from 'react'
import { comIcones } from '../lib/comIcones'
import { today } from '../lib/date'
import { play } from '../lib/sound'
import { LUGAR_PADRAO, solDoDia } from '../lib/sol'
import { useStore } from '../lib/store'
import { sorteiaTema, trocaFavorito } from '../lib/surpresa'
import { LIGHT, PASTAS, THEMES, type Tema } from '../lib/temas'
import { GibiFace } from './Gibi'
import { Ic } from './Ic'
import { Btn, Seg } from './ui'

/** Pasta do seletor: o que tem dentro só é desenhado quando ela abre (são mais de 60 Gibis). */
function Pasta({ aberta, nome, temas, children }: { aberta: boolean; nome: ReactNode; temas: Tema[]; children: ReactNode }) {
  const [abriu, setAbriu] = useState(aberta)
  return <details className="pasta-tema" open={aberta} onToggle={e => { if (e.currentTarget.open) setAbriu(true) }}><summary><b>{nome}</b><small className="muted">{temas.length} {temas.length === 1 ? 'tema' : 'temas'}</small><span className="pasta-sw">{temas.slice(0, 5).map(t => <i key={t.id} style={{ background: `linear-gradient(135deg, ${t.c[1]}, ${t.c[2]})` }} />)}</span></summary>
    {(abriu || aberta) && <div className="themes">{children}</div>}</details>
}

/** Um tema, com o coração para marcar como favorito. */
function TemaItem({ t }: { t: Tema }) {
  const { data: { settings: s }, setSettings } = useStore(), fav = !!s.temasFav?.includes(t.id), on = s.theme === t.id
  return <div className="tsw-w"><button aria-pressed={on} aria-label={t.name} className={`tsw ${on ? 'on' : ''}`} onClick={() => setSettings({ theme: t.id, temaAuto: undefined })}>
    <div className="pv" style={{ background: t.c[0] }}><div style={{ background: t.c[1] }} /><div style={{ padding: 8, display: 'grid', gap: 5, alignContent: 'start' }}><i style={{ height: 6, width: '60%', borderRadius: 4, background: t.c[2] }} /><i style={{ height: 6, width: '80%', borderRadius: 4, background: t.c[1] }} /></div></div>
    <span className="tsw-n" data-theme={t.id}><GibiFace size={26} form={t.id} pura /><b style={{ fontSize: 13 }}>{t.name}</b></span></button>
    <button className={`tsw-fav ${fav ? 'on' : ''}`} aria-pressed={fav} aria-label={`${t.name}: favorito`} onClick={() => { setSettings({ temasFav: trocaFavorito(s.temasFav, t.id) }); play('pop') }}><Ic n="heart" /></button></div>
}

/** Surpresa, favoritos e as pastas de temas. */
export function EscolheTema() {
  const { data: { settings: s }, setSettings, toast } = useStore(), favs = (s.temasFav ?? []).map(id => THEMES.find(t => t.id === id)).filter(t => !!t)
  return <div className="pastas-tema">
    <div className="row wrap" style={{ gap: 10 }}><Btn variant="sm soft" onClick={() => { const n = sorteiaTema(s.theme, s.temasFav); setSettings({ theme: n, temaAuto: undefined }); play('chime'); toast(`🎁 ${THEMES.find(t => t.id === n)!.name}`) }}>{comIcones('🎁 ')}Tema surpresa</Btn>
      <label className="marca" style={{ margin: 0 }}><input type="checkbox" checked={!!s.temaSurpresa} onChange={e => setSettings(e.target.checked ? { temaSurpresa: today(), temaAuto: undefined } : { temaSurpresa: undefined })} />Um tema novo por dia</label>
      <small className="muted" style={{ flexBasis: '100%' }}>{favs.length >= 2 ? 'O sorteio é só entre os seus favoritos.' : 'Toque no coração de 2 ou mais temas para sortear só entre eles.'}</small></div>
    {favs.length > 0 && <Pasta aberta nome="Favoritos" temas={favs}>{favs.map(t => <TemaItem key={t.id} t={t} />)}</Pasta>}
    {PASTAS.map(g => <Pasta key={g.id} aberta={g.temas.some(t => t.id === s.theme)} nome={g.nome} temas={g.temas}>{g.temas.map(t => <TemaItem key={t.id} t={t} />)}</Pasta>)}</div>
}

const opcoesTema = () => PASTAS.map(p => <optgroup key={p.id} label={p.nome}>{p.temas.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</optgroup>)
const HORAS = Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{h}h</option>)
const horaMin = (h: number) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` }

/** Um tema de dia e outro de noite: pelo relógio, pelo sol ou junto com o aparelho. */
export function TemaDiaNoite() {
  const { data: { settings: s }, setSettings } = useStore(), a = s.temaAuto, claro = LIGHT.includes(s.theme), sol = a?.sol ? solDoDia(new Date(), LUGAR_PADRAO.lat, LUGAR_PADRAO.lon) : undefined
  const muda = (p: Partial<NonNullable<typeof a>>) => setSettings({ temaAuto: { ...a!, ...p } })
  const tema = (id: string, rotulo: string, k: 'dia' | 'noite') => <div className="field"><label htmlFor={id}>{comIcones(rotulo)}</label><select id={id} className="select" value={a![k]} onChange={e => muda({ [k]: e.target.value })}>{opcoesTema()}</select></div>
  const hora = (id: string, rotulo: string, k: 'de' | 'ate') => <div className="field"><label htmlFor={id}>{rotulo}</label><select id={id} className="select" value={a![k]} onChange={e => muda({ [k]: Number(e.target.value) })}>{HORAS}</select></div>
  return <><label className="marca"><input type="checkbox" checked={!!a} onChange={e => setSettings(e.target.checked ? { temaSurpresa: undefined, temaAuto: { dia: claro ? s.theme : 'creme', noite: claro ? 'lua' : s.theme, de: 7, ate: 19 } } : { temaAuto: undefined })} />{comIcones('🌗 ')}Trocar sozinho entre dia e noite</label>
    {a && <div className="grid ajuste-grid">{tema('aj-dia', '☀️ De dia', 'dia')}{tema('aj-noite', '🌙 De noite', 'noite')}
      <div className="field"><span className="rot">Quando trocar</span><Seg value={a.sistema ? 'sis' : a.sol ? 'sol' : 'hora'} onChange={v => muda({ sistema: v === 'sis' || undefined, sol: v === 'sol' || undefined })} options={[{ v: 'hora', l: 'Horário' }, { v: 'sol', l: 'Sol' }, { v: 'sis', l: 'Aparelho' }]} />
        {sol && <small className="muted">Hoje o sol nasce {horaMin(sol.nasce)} e se põe {horaMin(sol.poe)}, em São Paulo.</small>}</div>
      {!a.sistema && !a.sol && <>{hora('aj-de', 'O dia começa às', 'de')}{hora('aj-ate', 'A noite começa às', 'ate')}</>}</div>}</>
}

/** Letra, cores e alcance do polegar. */
export function Conforto() {
  const { data: { settings: s }, setSettings } = useStore()
  const marca = (on: boolean, muda: (v: boolean) => void, nome: string, dica?: string) => <label className="marca"><input type="checkbox" checked={on} onChange={e => muda(e.target.checked)} /><span>{comIcones(nome)}{dica && <small className="muted" style={{ display: 'block' }}>{dica}</small>}</span></label>
  return <details className="pasta-tema conforto"><summary><b>Leitura e conforto</b></summary><div className="pilha" style={{ padding: '4px 12px 14px' }}>
    {marca(!!s.fonteDislexia, v => setSettings({ fonteDislexia: v || undefined }), 'Letra para dislexia', 'A base das letras é mais pesada, para não confundir b com d.')}
    {marca(!!s.daltonico, v => setSettings({ daltonico: v || undefined }), 'Cores para daltonismo', 'Azul e laranja no lugar de verde e vermelho.')}
    {marca(!!s.umaMao, v => setSettings({ umaMao: v || undefined }), 'Usar com uma mão', 'As telas começam mais embaixo, perto do polegar.')}
    {marca(s.vibrar !== false, v => setSettings({ vibrar: v ? undefined : false }), 'Vibrar de leve ao tocar')}</div></details>
}
