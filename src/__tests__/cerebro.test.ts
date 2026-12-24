import { expect, it } from 'vitest'
import { contexto, lerResposta } from '../lib/cerebro'
import { conversar } from '../lib/conversa'
import { exemplos } from '../lib/padrao'

it('separa conversa de pedido e tira o pensamento em voz alta', () => {
  expect(lerResposta('<think>hum</think>Você está indo bem.')).toEqual({ texto: 'Você está indo bem.' })
  expect(lerResposta('FAZER: gastei 30 no mercado')).toEqual({ texto: '', fazer: 'gastei 30 no mercado' })
  expect(lerResposta('Claro!\n**FAZER: preciso comprar leite**')).toEqual({ texto: 'Claro!', fazer: 'preciso comprar leite' })
  expect(lerResposta('<think>sem fim')).toEqual({ texto: '' })
})
it('os exemplos que o modelo recebe são entendidos pelas regras e pedem confirmação', () => {
  const d = exemplos(), brl = (v: number) => String(v)
  for (const f of ['gastei 30 no mercado', 'recebi 200 de presente', 'preciso comprar leite e pão', 'me lembra de pagar a luz dia 10']) { const r = conversar(d, f, brl); expect(r.naoEntendi, f).toBeFalsy(); expect(r.acoes?.length, f).toBeGreaterThan(0) }
})
it('o resumo mandado ao modelo respeita o formato de valor recebido (modo escondido)', () => { const t = contexto(exemplos(), () => '••••'); expect(t).toContain('Tem nas contas: ••••'); expect(t).not.toMatch(/R\$/) })
