import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useId, useRef, useState } from 'react'

export function Donut({ parts, size = 150, label, sub, fmt }: { parts: { v: number; c: string; l: string }[]; size?: number; label: string; sub: string; fmt: (v: number) => string }) {
  const total = parts.reduce((s, p) => s + p.v, 0) || 1, r = size / 2 - 12, C = 2 * Math.PI * r
  let acc = 0
  return <div className="row donut" style={{ gap: 20 }}>
    <svg viewBox={`0 0 ${size} ${size}`} style={{ width: size, height: size }} className="donut-svg">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--hover)" strokeWidth={14} />
      {parts.map((p, i) => {
        const len = (p.v / total) * C, off = acc; acc += len
        return <motion.circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={p.c} strokeWidth={14} strokeLinecap="butt"
          transform={`rotate(-90 ${size / 2} ${size / 2})`} strokeDasharray={`${len} ${C}`} initial={{ strokeDashoffset: len }} animate={{ strokeDashoffset: -off }} transition={{ duration: .9, delay: i * .08, ease: [.2, .8, .2, 1] }} />
      })}
      <text x="50%" y="48%" textAnchor="middle" fontSize={label.length > 7 ? 17 : 22} fontWeight="800" fill="var(--text)">{label}</text>
      <text x="50%" y="63%" textAnchor="middle" fontSize="11" fill="var(--muted)">{sub}</text>
    </svg>
    <div style={{ display: 'grid', gap: 6 }}>{parts.map(p => <div key={p.l} className="row" style={{ gap: 8, fontSize: 12 }}><span className="dot" style={{ background: p.c }} /> {p.l} <b style={{ marginLeft: 'auto', paddingLeft: 12, whiteSpace: 'nowrap' }}>{fmt(p.v)}</b></div>)}</div>
  </div>
}

/** Área suave com linha secundária e dica ao passar o mouse. Aceita valores negativos. */
export function Area({ data, nomes, fmt }: { data: { label: string; a: number; b: number }[]; /** nome da linha tracejada (a) e da principal (b) */ nomes: [string, string]; fmt: (v: number) => string }) {
  const [hover, setHover] = useState<number | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const [h, setH] = useState(130)
  useEffect(() => {
    const el = box.current; if (!el) return
    const ro = new ResizeObserver(() => setH(Math.max(80, Math.min(240, el.clientHeight - 22))))
    ro.observe(el); return () => ro.disconnect()
  }, [])
  const w = 560, pad = 14, todos = data.flatMap(d => [d.a, d.b]), min = Math.min(0, ...todos), max = Math.max(min + 1, ...todos)
  const x = (i: number) => pad + (i / Math.max(1, data.length - 1)) * (w - pad * 2)
  const y = (v: number) => h - 22 - ((v - min) / (max - min)) * (h - 44)
  const smooth = (vals: number[]) => vals.map((v, i) => {
    if (!i) return `M${x(0)},${y(v)}`
    const cx = (x(i - 1) + x(i)) / 2
    return `C${cx},${y(vals[i - 1])} ${cx},${y(v)} ${x(i)},${y(v)}`
  }).join('')
  const lb = smooth(data.map(d => d.b)), la = smooth(data.map(d => d.a))
  const id = useId().replace(/:/g, '')
  return <div ref={box} style={{ position: 'relative', height: '100%', minHeight: 110 }} onMouseLeave={() => setHover(null)}>
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} preserveAspectRatio="none" role="img" aria-label={`${nomes[1]}: ${data.map(d => `${d.label} ${fmt(d.b)}`).join(', ')}`}
      onMouseMove={e => { const r = e.currentTarget.getBoundingClientRect(); const i = Math.round(((e.clientX - r.left) / r.width * w - pad) / ((w - pad * 2) / Math.max(1, data.length - 1))); setHover(Math.max(0, Math.min(data.length - 1, i))) }}>
      <defs><linearGradient id={`a${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--accent)" stopOpacity=".35" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></linearGradient></defs>
      {[.25, .5, .75, 1].map(f => <line key={f} x1={pad} x2={w - pad} y1={y(min + (max - min) * f)} y2={y(min + (max - min) * f)} stroke="var(--line)" strokeDasharray="2 6" vectorEffect="non-scaling-stroke" />)}
      <motion.path d={`${lb}L${x(data.length - 1)},${y(min)}L${x(0)},${y(min)}Z`} fill={`url(#a${id})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .8 }} />
      <motion.path d={lb} fill="none" stroke="var(--accent)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease: [.2, .8, .2, 1] }} />
      <motion.path d={la} fill="none" stroke="var(--c4)" strokeWidth="2" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .6 }} />
      {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={10} y2={h - 22} stroke="var(--muted)" strokeOpacity=".4" vectorEffect="non-scaling-stroke" />}
    </svg>
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: `0 ${pad / w * 100}%` }}>{data.map((d, i) => <span key={i} className="mono muted" style={{ fontSize: 10, opacity: hover === i ? 1 : .7 }}>{d.label}</span>)}</div>
    <AnimatePresence>{hover !== null && <motion.div className="tip" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
      style={{ left: `${x(hover) / w * 100}%`, top: Math.max(56, y(data[hover].b) - 8) }}>
      <b>{data[hover].label}</b><span><i style={{ background: 'var(--accent)' }} />{nomes[1]}: {fmt(data[hover].b)}</span><span><i style={{ background: 'var(--c4)' }} />{nomes[0]}: {fmt(data[hover].a)}</span>
    </motion.div>}</AnimatePresence>
  </div>
}

/** saldo dia a dia; a linha fina é como seria sem a mudança */
export function LinhaSaldo({ xs, fmt }: { xs: { data: string; v: number; antes?: number }[]; fmt: (v: number) => string }) {
  const [i, setI] = useState<number | null>(null), w = 640, h = 190, todos = xs.flatMap(x => x.antes === undefined ? [x.v] : [x.v, x.antes]), min = Math.min(0, ...todos), max = Math.max(1, ...todos)
  const X = (k: number) => k / Math.max(1, xs.length - 1) * w, Y = (v: number) => h - 8 - (v - min) / (max - min || 1) * (h - 16), passo = (f: (x: typeof xs[number]) => number) => xs.map((x, k) => k ? `H${X(k).toFixed(1)}V${Y(f(x)).toFixed(1)}` : `M0 ${Y(f(x)).toFixed(1)}`).join('')
  const s = xs[i ?? xs.length - 1], dia = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`
  return <div className="linha-s"><div className="row" style={{ justifyContent: 'space-between' }}><small className="muted">{dia(s.data)}</small><b className="num" style={{ color: s.v < 0 ? 'var(--bad)' : undefined }}>{fmt(s.v)}</b></div>
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label={`Saldo de ${dia(xs[0].data)} a ${dia(xs.at(-1)!.data)}: começa em ${fmt(xs[0].v)} e termina em ${fmt(xs.at(-1)!.v)}`}
      onPointerMove={e => { const r = e.currentTarget.getBoundingClientRect(); setI(Math.max(0, Math.min(xs.length - 1, Math.round((e.clientX - r.left) / r.width * (xs.length - 1))))) }} onPointerLeave={() => setI(null)}>
      <path d={`${passo(x => x.v)}V${Y(0)}H0Z`} fill="var(--accent)" opacity=".14" /><path d={`M0 ${Y(0)}H${w}`} stroke="var(--line)" vectorEffect="non-scaling-stroke" />
      {xs[0].antes !== undefined && <path d={passo(x => x.antes!)} fill="none" stroke="var(--muted)" strokeDasharray="4 4" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />}
      <path d={passo(x => x.v)} fill="none" stroke="var(--accent)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />{i !== null && <path d={`M${X(i)} 0V${h}`} stroke="var(--text)" opacity=".4" vectorEffect="non-scaling-stroke" />}</svg>
    <div className="row muted" style={{ justifyContent: 'space-between', fontSize: 12 }}><span>hoje</span><span>{dia(xs[Math.floor(xs.length / 2)].data)}</span><span>{dia(xs.at(-1)!.data)}</span></div></div>
}
