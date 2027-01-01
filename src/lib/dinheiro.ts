/* Dinheiro em centavos: formatar e ler. */
const nf = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
/** 123456 → "R$ 1.234,56" (negativo: "−R$ 1.234,56") */
export const brl = (c: number) => `${c < 0 ? '−' : ''}R$\u00a0${nf.format(Math.abs(c) / 100)}`
/** 123456 → "1.234,56" */
export const soNumero = (c: number) => nf.format(c / 100)
/** versão curta para gráficos: 123456 → "1,2 mil" */
export const curto = (c: number) => {
  const v = Math.abs(c) / 100, s = c < 0 ? '−' : ''
  return s + (v >= 1e6 ? `${(v / 1e6).toFixed(1).replace('.', ',')} mi` : v >= 1000 ? `${(v / 1000).toFixed(1).replace('.', ',')} mil` : String(Math.round(v)))
}
/** Campo que preenche da direita para a esquerda, como maquininha: "4590" → 4590 centavos → "45,90" */
export const lerDigitos = (s: string) => Math.min(Number(s.replace(/\D/g, '') || 0), 99_999_999_999)
/** 12.3 → "+12,3%" */
export const pct = (v: number, sinal = false) => `${sinal && v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1).replace('.', ',').replace(',0', '')}%`
