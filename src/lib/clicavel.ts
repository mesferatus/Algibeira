import type { KeyboardEvent, MouseEvent } from 'react'

/** Torna um <div> clicável acessível: foco pelo Tab e Enter/Espaço ativam, como um botão. */
export function clicavel(fn: (e: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>) => void) {
  return {
    role: 'button' as const, tabIndex: 0, onClick: fn,
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); fn(e) } },
  }
}
