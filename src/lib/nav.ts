/** Troca de tela de qualquer lugar: irPara('compras') */
export const irPara = (tela: string) => window.dispatchEvent(new CustomEvent('algibeira:ir', { detail: tela }))
