import { TRACOS } from '../lib/icones'

/** Ícone de linha no meio do texto: herda a cor e acompanha o tamanho da letra. */
export const Ic = ({ n }: { n: string }) =>
  <svg className="ic-l" width="1.15em" height="1.15em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={TRACOS[n]} /></svg>
