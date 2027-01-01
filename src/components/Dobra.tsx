import { comIcones } from '../lib/comIcones'
import type { ReactNode } from 'react'
import { useStore } from '../lib/store'

/** Cartão que abre e fecha (a escolha fica salva). Fechado, o conteúdo nem é desenhado. */
export function Dobra({ id, titulo, sub, children }: { id: string; titulo: ReactNode; sub?: ReactNode; children: ReactNode }) {
  const { data, setSettings } = useStore(), xs = data.settings.abertas ?? [], aberta = xs.includes(id)
  return <section className="card dobra"><button className="dobra-h" aria-expanded={aberta} onClick={() => setSettings({ abertas: aberta ? xs.filter(x => x !== id) : [...xs, id] })}><span><b>{comIcones(titulo)}</b>{sub && <small>{sub}</small>}</span><i aria-hidden>›</i></button>{aberta && <div className="card-b">{children}</div>}</section>
}
