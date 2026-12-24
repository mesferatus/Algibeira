/* Vencimentos num arquivo de agenda (.ics): o Kairotec, o Google Agenda e o celular sabem ler. Vai só nome e dia; o valor é escolha da pessoa. */
import type { Data } from './types'
import { agenda, mais } from './contas'
import { proximos } from './fichas'
import { brl } from './dinheiro'
import { today } from './date'

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
/** linha do .ics tem no máximo 75 bytes; o resto continua na linha de baixo */
const dobra = (l: string) => { const enc = new TextEncoder(); let out = '', n = 0; for (const c of l) { const t = enc.encode(c).length; if (n + t > 73) { out += '\r\n '; n = 1 } out += c; n += t } return out }
export function gerarIcs(d: Data, o: { valores?: boolean; vida?: boolean } = {}, agora = new Date(), hoje = today()): string {
  const st = `${agora.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Algibeira//Vencimentos//PT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Algibeira']
  const por = (uid: string, dia: string, nome: string) => L.push('BEGIN:VEVENT', `UID:${uid.replace(/[^\w:.-]/g, '')}@algibeira`, `DTSTAMP:${st}`, `DTSTART;VALUE=DATE:${dia.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${mais(dia, 1).replace(/-/g, '')}`, `SUMMARY:${esc(nome)}`, 'TRANSP:TRANSPARENT', 'END:VEVENT')
  for (const v of agenda(d, mais(hoje, -7), mais(hoje, 180))) if (!v.pago) por(`${v.c.id}:${v.chave}`, v.ref, `${v.c.direcao === 'pagar' ? '💸' : '💰'} ${v.c.nome}${o.valores ? ` · ${brl(v.valor)}` : ''}`)
  if (o.vida) for (const p of proximos(d, hoje)) if (p.data >= hoje) por(p.chave, p.data, `${p.icone} ${p.nome}`)
  return [...L, 'END:VCALENDAR', ''].map(dobra).join('\r\n')
}
